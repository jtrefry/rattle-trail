// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Takes a snake's picture for its token: the game's own snake, on the forest
// floor. draw.mjs runs this in a browser. The same traits always give the same
// scene, so a picture can be made again.
import * as THREE from "three";
import { createTrailSnake } from "../../src/client/snake.js";

// How far the mouth opens and the fangs swing out, in radians.
const OPEN = .65, FANGS = 1.5;
// How each age is lit, how much of the picture it fills, and its rattle.
const AGES = {
  newborn: { sky:0xdfeccb, fog:0xc4d8a8, sun:0xfff0c4, power:3.3, height:1.6, rim:0xe9ffd0, above:0xe8f7ff, fill:1.5,
    floor:0xffffff, plants:0xdfe8c4, haze:"rgba(255,250,215,.3)", size:.74, rattles:1 },
  juvenile: { sky:0xbcd9d6, fog:0x9fbfa6, sun:0xfff3d8, power:3.8, height:1.6, rim:0xffe2ae, above:0xdff0ff, fill:1.4,
    floor:0xffffff, plants:0xc4d0b8, haze:"rgba(255,250,215,.3)", size:.84, rattles:4 },
  adult: { sky:0xf3c08a, fog:0xb9a582, sun:0xffdcb0, power:4, height:1, rim:0xffa860, above:0xe9e4ff, fill:1.15,
    floor:0xc4d0cc, plants:0xe6cdac, haze:"rgba(255,190,120,.24)", size:.92, rattles:8 },
};
const VIEW = 30, TILT = .16;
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

function tiled(picture, size, count) {
  const [canvas, draw] = sheet(size);
  for (let x = 0; x < count; x++) for (let y = 0; y < count; y++)
    draw.drawImage(picture, x * size / count, y * size / count, size / count, size / count);
  return canvas;
}

/** Moss, worn to bare earth in the middle. */
function floorPicture(moss, dirt) {
  const size = 4096, [canvas, draw] = sheet(size), [worn, wear] = sheet(size);
  draw.filter = "brightness(1.35)";
  draw.drawImage(tiled(moss, size, 3), 0, 0);
  draw.filter = "none";
  wear.filter = "saturate(.5) brightness(.82)";
  wear.drawImage(tiled(dirt, size, 3), 0, 0);
  wear.filter = "none";
  wear.globalCompositeOperation = "destination-in";
  const patch = wear.createRadialGradient(size / 2, size / 2, 300, size / 2, size / 2, 1150);
  patch.addColorStop(0, "rgba(0,0,0,.6)");
  patch.addColorStop(.5, "rgba(0,0,0,.42)");
  patch.addColorStop(1, "rgba(0,0,0,0)");
  wear.fillStyle = patch;
  wear.fillRect(0, 0, size, size);
  draw.drawImage(worn, 0, 0);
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
function framed(outline, center, front, side, share) {
  const camera = new THREE.PerspectiveCamera(VIEW, 1, .01, 60), aim = center.clone(), point = new THREE.Vector3();
  let distance = 1;
  // Small steps: the snout is close to the camera, and large ones overshoot.
  for (let turn = 0; turn < 90; turn++) {
    camera.position.copy(aim).addScaledVector(front, Math.cos(TILT) * distance).add(up(Math.sin(TILT) * distance));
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
  const age = AGES[stage], seed = Math.max(1, Number(traits.markSeed) || 1);
  const canvas = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, preserveDrawingBuffer:true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(age.sky);
  scene.fog = new THREE.Fog(age.fog, 2.2, 13);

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
  const { shadow } = Object.assign(light(age.sun, age.power, -1.1, .55, age.height), { castShadow:true });
  shadow.mapSize.set(4096, 4096);
  Object.assign(shadow.camera, { left:-.6, right:.6, top:.6, bottom:-.6, near:.1, far:5 });
  Object.assign(shadow, { radius:6, normalBias:.002, intensity:.9 });
  light(age.rim, 3.6, 1.1, -1.6, .9);
  scene.add(new THREE.HemisphereLight(age.above, 0x6a5233, age.fill));

  const [moss, dirt, trees, bushes] = await Promise.all(
    ["moss", "dirt", "trees", "understory"].map(name => image(`/${name}.webp`)));
  const lay = (width, height, material) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(center.x, height, center.z);
    scene.add(mesh);
    return mesh;
  };
  const near = texture(floorPicture(moss, dirt));
  lay(1.9, 0, new THREE.MeshStandardMaterial({ map:near, bumpMap:near, bumpScale:2.5, color:age.floor })).receiveShadow = true;
  lay(40, -.002, new THREE.MeshStandardMaterial({ map:texture(tiled(moss, 1024, 1), 60), color:age.floor }));
  lay(reach * 4, .0006, new THREE.MeshBasicMaterial({ map:texture(contactPicture(spine, center, reach, reach * 4)),
    transparent:true, depthWrite:false }));

  let state = seed;
  const random = () => (state = state * 16807 % 2147483647) / 2147483647;
  const stand = (map, height, across, back, sink) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(height * map.image.width / map.image.height, height),
      new THREE.MeshBasicMaterial({ map, transparent:true, depthWrite:false, color:age.plants }));
    mesh.position.copy(center).addScaledVector(side, across).addScaledVector(front, -back);
    mesh.position.y = height / 2 - sink;
    mesh.rotation.y = angle;
    scene.add(mesh);
  };
  const woods = [0, 1, 2].map(index => texture(plant(trees, index, 14)));
  const [fern, berries] = [0, 2].map(index => texture(plant(bushes, index, 9)));
  for (let row = 4; row >= 0; row--) for (let i = -6; i <= 6; i++) {
    const tree = woods[random() < .12 ? 2 : random() < .5 ? 0 : 1];
    stand(tree, 3.4 + random() * 1.3, (i + random() * .8) * (.62 + row * .16), 3.2 + row * 1.3, .05);
  }
  for (let row = 2; row >= 0; row--) for (let i = -5; i <= 5; i++)
    stand(random() < .25 ? berries : fern, .42 + random() * .24, (i + random() * .7) * .36, 1.25 + row * .55, .06);

  const camera = framed(outline, center, front, side, age.size);
  twistTail(snake, camera, tail, traits.rare === "splitRattle");
  renderer.render(scene, camera);

  // Light haze from the sun's corner, and darker edges.
  const [finished, finish] = sheet(size);
  finish.drawImage(canvas, 0, 0);
  const shade = (mode, glow, ...stops) => {
    finish.globalCompositeOperation = mode;
    stops.forEach((color, i) => glow.addColorStop(i, color));
    finish.fillStyle = glow;
    finish.fillRect(0, 0, size, size);
  };
  shade("screen", finish.createRadialGradient(size * .12, 0, 0, size * .12, 0, size * .9), age.haze, "rgba(0,0,0,0)");
  shade("multiply", finish.createRadialGradient(size / 2, size * .52, size * .35, size / 2, size * .52, size * .78), "#fff", "#8d8478");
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
