// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Takes a snake's picture for its token: the game's own snake, on the forest
// floor. draw.mjs runs this in a browser. The same traits always give the same
// scene, so a picture can be made again.
import * as THREE from "three";
import { createTrailSnake } from "../../src/client/snake.js";
import { PLACES, firePicture, growGems, mistPicture, snowPicture, waterPicture } from "./places.js";

// How far the mouth opens and the fangs swing out, in radians.
const OPEN = .65, FANGS = 1.5;
// How much of the picture each age fills, its rattle, and how late in the day
// it is: a snake grows up from morning to evening.
const AGES = {
  newborn: { size:.74, rattles:1, late:0 },
  juvenile: { size:.84, rattles:4, late:.35 },
  adult: { size:.92, rattles:8, late:1 },
};
const VIEW = 30;
const up = height => new THREE.Vector3(0, height, 0);

function sheet(width, height = width) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext("2d")];
}

function image(url) {
  return new Promise((resolve, reject) => {
    const loaded = new Image();
    loaded.onload = () => resolve(loaded);
    loaded.onerror = () => reject(new Error("missing " + url));
    loaded.src = url;
  });
}

function texture(canvas, repeat) {
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  if (repeat) {
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeat, repeat);
  }
  return map;
}

/** One plant of the three in a strip, out of focus, its foot fading into the ground. */
function plant(strip, index, blur) {
  const width = strip.width / 3, height = strip.height, edge = 60;
  const [canvas, draw] = sheet(width + 2 * edge, height + 2 * edge);
  draw.filter = `blur(${blur}px)`;
  draw.drawImage(strip, index * width, 0, width, height, edge, edge, width, height);
  draw.filter = "none";
  draw.globalCompositeOperation = "destination-in";
  const fade = draw.createLinearGradient(0, edge + height * .62, 0, edge + height * .9);
  fade.addColorStop(0, "#000");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  draw.fillStyle = fade;
  draw.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

function tiled(picture, size, count, light = 1) {
  const [canvas, draw] = sheet(size);
  if (light !== 1) draw.filter = `brightness(${light})`;
  for (let x = 0; x < count; x++) for (let y = 0; y < count; y++)
    draw.drawImage(picture, x * size / count, y * size / count, size / count, size / count);
  return canvas;
}

/** The ground, worn in the middle. */
function floorPicture(ground, worn, snowy) {
  const size = 4096, [canvas, draw] = sheet(size), [middle, wear] = sheet(size);
  draw.filter = snowy ? "none" : "brightness(1.35)";
  draw.drawImage(tiled(ground, size, 3), 0, 0);
  draw.filter = "none";
  wear.filter = "saturate(.5) brightness(.82)";
  wear.drawImage(tiled(worn, size, 3), 0, 0);
  wear.filter = "none";
  wear.globalCompositeOperation = "destination-in";
  const patch = wear.createRadialGradient(size / 2, size / 2, 300, size / 2, size / 2, 1150);
  patch.addColorStop(0, "rgba(0,0,0,.6)");
  patch.addColorStop(.5, "rgba(0,0,0,.42)");
  patch.addColorStop(1, "rgba(0,0,0,0)");
  wear.fillStyle = patch;
  wear.fillRect(0, 0, size, size);
  draw.globalAlpha = snowy ? .45 : 1;
  draw.drawImage(middle, 0, 0);
  // It fades into the ground beyond.
  draw.globalAlpha = 1;
  draw.globalCompositeOperation = "destination-in";
  const rim = draw.createRadialGradient(size / 2, size / 2, size * .3, size / 2, size / 2, size * .5);
  rim.addColorStop(0, "#000");
  rim.addColorStop(1, "rgba(0,0,0,0)");
  draw.fillStyle = rim;
  draw.fillRect(0, 0, size, size);
  return canvas;
}

/** The dark line where the body rests on the ground. */
function contactPicture(spine, center, reach, width) {
  const [canvas, draw] = sheet(1024), scale = 1024 / width;
  draw.lineCap = draw.lineJoin = "round";
  for (const [thick, blur, dark] of [[.5, 26, .55], [.3, 9, .9]]) {
    draw.filter = `blur(${blur}px)`;
    draw.strokeStyle = `rgba(10,8,3,${dark})`;
    draw.lineWidth = reach * thick * scale;
    draw.beginPath();
    let down = false;
    for (const point of spine) {
      if (point.y > reach * .3) { down = false; continue; }
      const x = (point.x - center.x) * scale + 512, y = (point.z - center.z) * scale + 512;
      if (down) draw.lineTo(x, y); else draw.moveTo(x, y);
      down = true;
    }
    draw.stroke();
  }
  return canvas;
}

/** Twists the raised tail, so the camera sees the broad side of the rattle, or
 * both rattles of a snake that has two. */
function twistTail(snake, camera, tail, split) {
  const bones = snake.motion.spine, { bones:all, bind } = snake.render.skeleton, last = bones.length - 1, from = last - 14;
  const place = bone => new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld);
  const turned = bones[last].matrixWorld.clone().multiply(bind[all.indexOf(bones[last])].clone().invert());
  const axis = new THREE.Vector3(0, 0, -1).transformDirection(turned);
  const broad = new THREE.Vector3(split ? 0 : 1, split ? 1 : 0, 0).transformDirection(turned);
  const to = camera.position.clone().sub(tail).projectOnPlane(axis).normalize();
  if (to.dot(broad) < 0) to.negate();
  const angle = Math.atan2(new THREE.Vector3().crossVectors(broad, to).dot(axis), broad.dot(to)) * .88;
  for (let i = from; i <= last; i++) {
    const at = place(bones[i]), along = i < last ? place(bones[i + 1]).sub(at).normalize() : axis;
    bones[i].matrixWorld.premultiply(new THREE.Matrix4().makeTranslation(at)
      .multiply(new THREE.Matrix4().makeRotationAxis(along, angle * THREE.MathUtils.smoothstep(i, from, last)))
      .multiply(new THREE.Matrix4().makeTranslation(at.clone().negate())));
  }
  snake.render.dqs.update();
}

/** A camera that shows all of `outline`, filling `share` of the picture. */
function framed(outline, center, front, side, share, tilt) {
  const camera = new THREE.PerspectiveCamera(VIEW, 1, .01, 60), aim = center.clone(), point = new THREE.Vector3();
  let distance = 1;
  // Small steps: the snout is close to the camera, and large ones overshoot.
  for (let turn = 0; turn < 90; turn++) {
    camera.position.copy(aim).addScaledVector(front, Math.cos(tilt) * distance).add(up(Math.sin(tilt) * distance));
    camera.lookAt(aim);
    camera.updateMatrixWorld();
    const box = new THREE.Box2(), at = new THREE.Vector2();
    for (const corner of outline) {
      point.copy(corner).project(camera);
      box.expandByPoint(at.set(point.x, point.y));
    }
    const half = Math.tan(VIEW * Math.PI / 360) * distance;
    aim.addScaledVector(side, (box.min.x + box.max.x) / 2 * half * .3);
    aim.y += ((box.min.y + box.max.y) / 2 + .1) * half * .3;
    distance *= (Math.max(box.max.x - box.min.x, box.max.y - box.min.y) / 2 / share) ** .3;
  }
  return camera;
}

async function picture(traits, stage, size) {
  const age = AGES[stage], place = PLACES[traits.birthplace] || PLACES.fernForest, seed = Math.max(1, Number(traits.markSeed) || 1);
  const canvas = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, preserveDrawingBuffer:true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(place.fog, 2.2, place.fogTo);
  // The same seed gives the same place at every age.
  let state = seed;
  const random = () => (state = state * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 9; i++) random();
  // The eyes glance about at random. Seed that too, apart from the scene.
  let glance = seed;
  Math.random = () => (glance = glance * 16807 % 2147483647) / 2147483647;

  const snake = await createTrailSnake({ ...traits, stage, stance:"coil", rattleCount:age.rattles },
    { quality:"hero", ground:()=>0, water:()=>null, position:new THREE.Vector3(), heading:0 });
  for (let i = 0; i < 180; i++) snake.update(1 / 30);
  snake.play("sit");
  for (let i = 0; i < 60; i++) snake.update(1 / 30);
  // Only the head turns: a little to the side, and down.
  const { hYaw, hPitch } = snake.motion, yaw = hYaw.step, nod = hPitch.step;
  hYaw.step = (to, ...rest) => yaw.call(hYaw, to + .12, ...rest);
  hPitch.step = (to, ...rest) => nod.call(hPitch, to - .1, ...rest);
  // The mouth is open and the fangs are out.
  const { gape, fang } = snake.motion, open = gape.step, swing = fang.step;
  gape.step = (to, ...rest) => open.call(gape, OPEN, ...rest);
  fang.step = (to, ...rest) => swing.call(fang, FANGS, ...rest);
  for (let i = 0; i < 40; i++) snake.update(1 / 30);
  // The skin is posed on the GPU, and its own shadow pass does not finish.
  // An unseen tube along the spine casts the shadow instead.
  snake.object.traverse(part => { part.castShadow = false; });
  scene.add(snake.object);
  const { px, py, pz } = snake.motion;
  const spine = Array.from(px, (x, i) => new THREE.Vector3(x, py[i], pz[i]));
  const box = new THREE.Box3().setFromPoints(spine), center = box.getCenter(new THREE.Vector3());
  const reach = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
  const caster = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spine), 220, reach * .155, 12),
    new THREE.MeshBasicMaterial({ colorWrite:false, depthWrite:false }));
  caster.castShadow = true;
  scene.add(caster);

  // Almost from the side, which shows the shape of the head.
  const head = spine.reduce((high, point) => point.y > high.y ? point : high);
  const angle = Math.atan2(head.x - center.x, head.z - center.z) + .15;
  const front = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle)), side = new THREE.Vector3(front.z, 0, -front.x);
  // A close view: the raised neck, the coils near it, the tongue and the rattle.
  const jaw = head === spine[0] ? spine[0] : spine.at(-1), ahead = jaw.clone().sub(center).setY(0).normalize();
  const tail = jaw === spine[0] ? spine.at(-1) : spine[0], { headPose, headLen } = snake.motion;
  const tongue = new THREE.Vector3(0, -.1, 1.62).multiplyScalar(headLen).applyQuaternion(headPose.quaternion).add(headPose.position);
  const outline = [jaw.clone().addScaledVector(ahead, reach * .42), jaw.clone().add(up(reach * .25)), tongue,
    tail.clone().addScaledVector(side, reach * .08), tail.clone().addScaledVector(side, -reach * .08)];
  for (const point of spine) if (point.distanceTo(head) < reach) for (const [x, y, z] of [[0, .12, 0], [0, -.1, 0], [.2, 0, 0], [-.2, 0, 0], [0, 0, .2], [0, 0, -.2]])
    outline.push(new THREE.Vector3(x, y, z).multiplyScalar(reach).add(point));

  const light = (color, power, across, near, height) => {
    const lamp = new THREE.DirectionalLight(color, power);
    lamp.position.copy(center).addScaledVector(side, across).addScaledVector(front, near).add(up(height));
    lamp.target.position.copy(center);
    scene.add(lamp, lamp.target);
    return lamp;
  };
  const evening = place.warm ? age.late : 0, sun = new THREE.Color(place.sun[0]).lerp(new THREE.Color(0xffc083), evening * .7);
  const [across, toward, height] = place.from;
  const { shadow } = Object.assign(light(sun, place.sun[1], across, toward, height - .5 * evening), { castShadow:true });
  shadow.mapSize.set(4096, 4096);
  Object.assign(shadow.camera, { left:-.6, right:.6, top:.6, bottom:-.6, near:.1, far:5 });
  Object.assign(shadow, { radius:6, normalBias:.002, intensity:.9 });
  light(new THREE.Color(place.rim[0]).lerp(new THREE.Color(0xffa860), evening * .8), place.rim[1], 1.1, -1.6, .9);
  scene.add(new THREE.HemisphereLight(place.above, place.below, place.fill));

  const pictures = Object.fromEntries(await Promise.all(["moss", "dirt", "rock", "trees", "understory"].map(async name => [name, await image(`/${name}.webp`)])));
  pictures.snow = place.ground === "snow" ? snowPicture(random) : null;
  const ground = pictures[place.ground];
  const lay = (width, depth, height, material, back = 0) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
    mesh.rotation.set(-Math.PI / 2, 0, back ? angle : 0);
    mesh.position.copy(center).addScaledVector(front, -back).setY(height);
    scene.add(mesh);
    return mesh;
  };
  const near = texture(floorPicture(ground, pictures[place.worn], place.snowy));
  const wet = place.wet ? { roughness:.32, metalness:.1 } : {};
  lay(1.9, 1.9, 0, new THREE.MeshStandardMaterial({ map:near, bumpMap:near, bumpScale:2.5, color:place.floor, transparent:true, ...wet })).receiveShadow = true;
  lay(40, 40, -.002, new THREE.MeshStandardMaterial({ map:texture(tiled(ground, 1024, 1, place.snowy ? 1 : 1.35), 60), color:place.floor, ...wet }));
  lay(reach * 4, reach * 4, .0006, new THREE.MeshBasicMaterial({ map:texture(contactPicture(spine, center, reach, reach * 4)),
    transparent:true, depthWrite:false }));
  if (place.water) lay(16, 9, .004, new THREE.MeshBasicMaterial({ map:texture(waterPicture(random)), fog:false }), 5.45);

  // Things that stand behind the snake.
  const put = (thing, across, back) => {
    thing.position.copy(center).addScaledVector(side, across).addScaledVector(front, -back);
    thing.position.y = 0;
    scene.add(thing);
    return thing;
  };
  const stand = (map, height, across, back, sink, color = 0xffffff, more = {}) => {
    const mesh = put(new THREE.Mesh(new THREE.PlaneGeometry(height * map.image.width / map.image.height, height),
      new THREE.MeshBasicMaterial({ map, transparent:true, depthWrite:false, color, ...more })), across, back);
    mesh.position.y = height / 2 - sink;
    mesh.rotation.y = angle;
    return mesh;
  };
  if (place.wall) {
    const [wall, draw] = sheet(2048, 1024);
    draw.filter = "blur(4px) brightness(1.15) saturate(.7)";
    for (let i = 0; i < 2; i++) draw.drawImage(pictures.rock, i * 1024, 0, 1024, 1024);
    draw.filter = "none";
    const foot = draw.createLinearGradient(0, 640, 0, 1010);
    foot.addColorStop(0, "rgba(26,18,40,0)");
    foot.addColorStop(1, "rgba(26,18,40,1)");
    draw.fillStyle = foot;
    draw.fillRect(0, 0, 2048, 1024);
    const face = texture(wall);
    for (const across of [-5.2, 0, 5.2]) stand(face, 2.6, across, 2.1, .05, 0x8f7fc0, { fog:false, transparent:false });
  }
  if (place.gems) {
    growGems(put, random);
    for (const [color, across] of [[0x35e4ff, -.7], [0xc04dff, .2], [0xff4d9a, .9]]) {
      const lamp = put(new THREE.PointLight(color, 1.1, 3), across, .95);
      lamp.position.y = .3;
    }
  }
  if (place.trees.length) {
    const woods = [0, 1, 2].map(index => texture(plant(pictures.trees, index, 14)));
    for (let row = 4; row >= 0; row--) for (let i = -6; i <= 6; i++) {
      const tree = woods[place.trees[Math.floor(random() * place.trees.length)]], tall = place.tall * (.75 + random() * .5) * (1 + row * .12), across = (i + random() * .8) * place.far * (.14 + row * .02);
      if (Math.abs(across - .1) > place.open) stand(tree, tall, across, place.far + row * .6, tall * .17, place.wood);
      if (place.mist && i % 3 === 0) stand(texture(mistPicture(random)), .5, across, place.far - .1 + row * .6, .12, 0xffffff, { fog:false });
    }
  }
  if (place.bushes.length) {
    const bushes = [0, 1, 2].map(index => texture(plant(pictures.understory, index, 9)));
    for (let row = 2; row >= 0; row--) for (let i = -5; i <= 5; i++) {
      const bush = bushes[place.bushes[Math.floor(random() * place.bushes.length)]];
      stand(bush, .42 + random() * .24, (i + random() * .7) * .36, 1.25 + row * .55, .06, place.leaf);
    }
  }
  if (place.berries) {
    const bush = texture(plant(pictures.understory, 2, 7));
    for (const across of [-.95, -.62, .5, .82, 1.1]) stand(bush, .26 + random() * .1, across, 1.5 + random() * .5, .04, 0xe4ecfa);
  }
  if (place.mist) for (let i = 0; i < 9; i++) stand(texture(mistPicture(random)), .34, (i - 4) * .4, .75 + random() * .9, .12, 0xffffff, { fog:false, opacity:.8 });
  if (place.leaves) for (let i = 0; i < 260; i++) {
    const far = reach * 1.2 + random() * 1.7, around = random() * Math.PI * 2, long = .006 + random() * .008;
    const leaf = new THREE.Mesh(new THREE.CircleGeometry(long, 7), new THREE.MeshStandardMaterial({ color:[0xf4b41c, 0xe08a12, 0xffd34d, 0xc96a10][i % 4], side:THREE.DoubleSide }));
    put(leaf, Math.cos(around) * far, Math.sin(around) * far);
    leaf.position.y = .003 + random() * .003;
    leaf.rotation.set(-Math.PI / 2 + (random() - .5) * .7, (random() - .5) * .7, random() * 6);
  }
  if (place.stones) {
    const skin = texture(tiled(pictures.rock, 512, 1));
    for (let i = 0; i < place.stones; i++) {
      const wide = .018 + random() ** 3 * .10, shape = new THREE.SphereGeometry(wide, 32, 20), at = shape.attributes.position;
      const bend = [random() * 6, random() * 6, random() * 6];
      for (let k = 0; k < at.count; k++) {
        const x = at.getX(k) / wide, y = at.getY(k) / wide, z = at.getZ(k) / wide;
        const grow = 1 + .16 * Math.sin(x * 2.6 + bend[0]) + .13 * Math.sin(y * 3.4 + bend[1]) + .13 * Math.sin(z * 3 + bend[2]);
        at.setXYZ(k, at.getX(k) * grow * 1.2, at.getY(k) * grow * .7, at.getZ(k) * grow);
      }
      shape.computeVertexNormals();
      const stone = put(new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ map:skin, color:place.floor, roughness:place.wet ? .3 : .85 })), (random() - .5) * 2.4, place.fire ? 1.3 + random() * .5 : .72 + random() * .8);
      stone.position.y = wide * .22;
      stone.rotation.y = random() * 6;
      stone.receiveShadow = true;
    }
  }
  if (place.fire) {
    stand(texture(firePicture(random)), .46, .28, .95, .05, 0xffffff, { fog:false });
    const lamp = put(new THREE.PointLight(0xff7a22, 1.1, 5), .28, .8);
    lamp.position.y = .22;
  }

  const camera = framed(outline, center, front, side, age.size, place.tilt);
  // The sky is painted down to where the ground ends.
  const [backdrop, paint] = sheet(size), end = center.clone().addScaledVector(front, -20).setY(0).project(camera);
  const line = (1 - end.y) / 2 * size;
  place.sky(paint, size, line, random);
  if (evening) {
    paint.globalCompositeOperation = "multiply";
    paint.fillStyle = `rgba(255,186,118,${evening * .62})`;
    paint.fillRect(0, 0, size, size);
  }
  scene.background = texture(backdrop);
  twistTail(snake, camera, tail, traits.rare === "splitRattle");
  renderer.render(scene, camera);

  // What is in the air, light haze from the sun's corner, and darker edges.
  const [finished, finish] = sheet(size);
  finish.drawImage(canvas, 0, 0);
  if (place.front) {
    finish.save();
    place.front(finish, size, line, random);
    finish.restore();
  }
  const shade = (mode, glow, ...stops) => {
    finish.globalCompositeOperation = mode;
    stops.forEach((color, i) => glow.addColorStop(i, color));
    finish.fillStyle = glow;
    finish.fillRect(0, 0, size, size);
  };
  shade("screen", finish.createRadialGradient(size * .12, 0, 0, size * .12, 0, size * .9), place.haze, "rgba(0,0,0,0)");
  shade("multiply", finish.createRadialGradient(size / 2, size * .52, size * .35, size / 2, size * .52, size * .78), "#fff", place.edge);
  const file = await new Promise(resolve => finished.toBlob(resolve, "image/webp", .8));
  snake.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return file;
}

/** Draw one picture and send it to `path` on the server that sent this page. */
window.shoot = async (traits, stage, size, path) => {
  await fetch(path, { method:"POST", body:await picture(traits, stage, size) });
};
window.ready = true;
