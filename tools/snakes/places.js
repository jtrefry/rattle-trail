// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The places a snake can be born, as scenes for its pictures. The names are the
// contract's. Each place says how it is lit, what grows there, and what is
// painted behind and in front of the snake.
import * as THREE from "three";

const TAU = Math.PI * 2;
const down = (draw, from, to, ...stops) => {
  const fill = draw.createLinearGradient(0, from, 0, to);
  stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color));
  return fill;
};
const sky = (draw, size, line, ...stops) => { draw.fillStyle = down(draw, 0, line, ...stops); draw.fillRect(0, 0, size, size); };

/** Paints a layer and blurs it once. Blurring each shape by itself overloads
 * Chrome after a few pictures. */
function soft(draw, blur, paint, mode = "source-over") {
  const layer = document.createElement("canvas");
  layer.width = draw.canvas.width;
  layer.height = draw.canvas.height;
  paint(layer.getContext("2d"));
  draw.save();
  draw.setTransform(1, 0, 0, 1, 0, 0);
  draw.globalCompositeOperation = mode;
  draw.filter = `blur(${blur}px)`;
  draw.drawImage(layer, 0, 0);
  draw.restore();
  layer.width = layer.height = 0;
}

/** A soft round light. */
function glow(draw, x, y, radius, color, mode = "screen") {
  const fill = draw.createRadialGradient(x, y, 0, x, y, radius);
  fill.addColorStop(0, color);
  fill.addColorStop(1, "rgba(0,0,0,0)");
  draw.save();
  draw.globalCompositeOperation = mode;
  draw.fillStyle = fill;
  draw.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  draw.restore();
}

/** Hills or mountains across the picture. `rough` is how jagged they are. */
function ridge(draw, size, base, height, color, random, rough = 1, blur = 3) {
  const waves = [1, 2.3, 4.7, 9.1, 19].map((often, i) => [often, random() * TAU, 1 / (1 + i * (2.2 - rough))]);
  draw.save();
  draw.filter = `blur(${blur}px)`;
  draw.fillStyle = color;
  draw.beginPath();
  draw.moveTo(-20, size);
  for (let x = -20; x <= size + 20; x += 6) {
    let up = 0;
    for (const [often, start, much] of waves) up += (1 - Math.abs(Math.sin(x / size * often * 2 + start)) * 1.4) * much;
    draw.lineTo(x, base - height * (.55 + up * .3));
  }
  draw.lineTo(size + 20, size);
  draw.fill();
  draw.restore();
}

/** A far row of pines, as dark shapes. */
function pines(draw, size, base, height, color, random, blur = 4) {
  soft(draw, blur, layer => {
    layer.fillStyle = color;
    for (let x = -30; x < size + 30; x += height * (.16 + random() * .2)) {
      const tall = height * (.55 + random() * .6), wide = tall * .2;
      for (let i = 0; i < 4; i++) {
        const top = base - tall * (1 - i * .2), low = top + tall * .36;
        layer.beginPath();
        layer.moveTo(x, top);
        layer.lineTo(x + wide * (.4 + i * .24), low);
        layer.lineTo(x - wide * (.4 + i * .24), low);
        layer.fill();
      }
    }
    layer.fillRect(0, base - height * .12, size, size);
  });
}

function stars(draw, size, line, count, random) {
  for (let i = 0; i < count; i++) {
    const bright = random() ** 3, x = random() * size, y = random() * line;
    draw.fillStyle = `rgba(${215 + random() * 40},${225 + random() * 25},255,${.3 + bright * .7})`;
    draw.beginPath();
    draw.arc(x, y, .7 + bright * 2.1, 0, TAU);
    draw.fill();
    if (bright > .7) glow(draw, x, y, 14, "rgba(170,200,255,.5)");
  }
}

function clouds(draw, size, line, colors, count, random, blur = 40) {
  soft(draw, blur, layer => {
    for (let i = 0; i < count; i++) {
      layer.fillStyle = colors[Math.floor(random() * colors.length)];
      layer.beginPath();
      layer.ellipse(random() * size, random() * line * .9, size * (.08 + random() * .16), size * (.02 + random() * .045), (random() - .5) * .3, 0, TAU);
      layer.fill();
    }
  });
}

/** One curtain of northern light: many thin rays along a waving line. */
function curtain(draw, size, base, height, colors, random) {
  const [a, b, c] = [random() * TAU, random() * TAU, random() * TAU];
  soft(draw, 5, layer => {
    layer.globalCompositeOperation = "lighter";
    for (let x = -40; x < size + 40; x += 4) {
      const t = x / size, y = base + Math.sin(t * 5 + a) * size * .05 + Math.sin(t * 11 + b) * size * .02;
      const ray = height * (.55 + .3 * Math.sin(t * 23 + c) + .25 * Math.sin(t * 61 + a)), fade = .5 + .5 * Math.sin(t * 7 + b);
      const fill = layer.createLinearGradient(0, y - ray, 0, y + size * .025);
      fill.addColorStop(0, "rgba(0,0,0,0)");
      fill.addColorStop(.35, colors[1] + (.10 + .16 * fade) + ")");
      fill.addColorStop(.85, colors[0] + (.22 + .34 * fade) + ")");
      fill.addColorStop(1, "rgba(0,0,0,0)");
      layer.fillStyle = fill;
      layer.fillRect(x, y - ray, 6, ray + size * .025);
    }
  }, "lighter");
}

/** A bolt of lightning, with branches. */
function bolt(draw, x, y, end, wide, random) {
  const points = [[x, y]];
  while (y < end) {
    x += (random() - .5) * 62;
    y += 14 + random() * 26;
    points.push([x, y]);
    if (wide > 3 && random() < .2) bolt(draw, x, y, Math.min(end, y + 60 + random() * 150), wide * .4, random);
  }
  draw.save();
  draw.lineJoin = draw.lineCap = "round";
  for (const [thick, blur, color] of [[5, 22, "rgba(150,140,255,.55)"], [2.4, 7, "rgba(200,200,255,.8)"], [.8, .6, "#fff"]]) {
    draw.filter = `blur(${blur}px)`;
    draw.strokeStyle = color;
    draw.lineWidth = wide * thick;
    draw.beginPath();
    points.forEach(([px, py], i) => i ? draw.lineTo(px, py) : draw.moveTo(px, py));
    draw.stroke();
  }
  draw.restore();
}

function meteor(draw, x, y, long, wide) {
  const tail = [x + long * .86, y - long * .5], fill = draw.createLinearGradient(x, y, ...tail);
  fill.addColorStop(0, "#fff");
  fill.addColorStop(.12, "rgba(190,225,255,.9)");
  fill.addColorStop(1, "rgba(90,130,255,0)");
  draw.save();
  draw.fillStyle = fill;
  for (const [much, blur] of [[2.4, 7], [1, .8]]) {
    draw.filter = `blur(${blur}px)`;
    draw.beginPath();
    draw.moveTo(...tail);
    draw.lineTo(x - wide * much * .3, y - wide * much * .6);
    draw.arc(x, y, wide * much * .6, Math.PI, Math.PI * .5, true);
    draw.fill();
  }
  draw.restore();
  glow(draw, x, y, wide * 11, "rgba(190,220,255,.85)");
}

/** Bits in the air: sparks, flakes, leaves. The nearest are out of focus. */
function scatter(draw, size, count, random, one) {
  const bits = Array.from({ length:count }, () => ({ x:random() * size, y:random() * size, turn:random() * TAU, near:random() }));
  for (const [blur, close] of [[.8, false], [4, true]]) soft(draw, blur, layer => {
    for (const { x, y, turn, near } of bits) if (near > .84 === close) {
      layer.setTransform(1, 0, 0, 1, x, y);
      layer.rotate(turn);
      one(layer, near);
    }
  });
}
const dot = (color, least, most) => (draw, near) => {
  draw.fillStyle = color;
  draw.beginPath();
  draw.arc(0, 0, least + (most - least) * near ** 3, 0, TAU);
  draw.fill();
};

// What the light, ground and plants are unless a place says otherwise.
const DAY = { sun:[0xfff0cc, 3.7], from:[-1.1, .55, 1.6], rim:[0xffe9b8, 3.6], above:0xe4f2ff, below:0x6a5233, fill:1.4, tilt:.10,
  ground:"moss", worn:"dirt", floor:0xffffff, fog:0x9fbfa6, trees:[0, 0, 1], wood:0xc8d4bc, open:0, tall:1.25, far:2.7, fogTo:13,
  bushes:[0, 0, 0, 2], leaf:0xd2dcbe, haze:"rgba(255,250,215,.26)", edge:"#8d8478" };
const NIGHT = { ...DAY, sun:[0xcfe0ff, 2.9], rim:[0x86b0ff, 4.4], above:0x9db8ff, below:0x2a2c40, fill:1.0, tilt:.05, floor:0x8b9ac4,
  fog:0x10182c, trees:[], bushes:[], haze:"rgba(90,120,220,.12)", edge:"#5a5f78" };

export const PLACES = {
  // ---- Common ----
  fernForest: { ...DAY, warm:true, tilt:.16, sky:(draw, size, line) => sky(draw, size, line, "#8fb6a8", "#cfe3cd", "#dcebc6") },
  riverFord: { ...DAY, warm:true, tilt:.11, rim:[0xd8f2ff, 3.8], fog:0x7d9c8c, trees:[0, 1, 0, 2, 0], wood:0xc2d6c4, tall:1.7, far:6.2, bushes:[], ground:"dirt", worn:"dirt", floor:0xb9b8b0, water:true, stones:26,
    sky:(draw, size, line, random) => { sky(draw, size, line, "#5d9fd0", "#a9d3e6", "#e2f1ec"); clouds(draw, size, line, ["rgba(255,255,255,.7)"], 9, random, 34); ridge(draw, size, line, size * .12, "#7fa5ab", random); pines(draw, size, line + 10, size * .06, "#4f7a68", random); } },
  pineRidge: { ...DAY, warm:true, tilt:.055, fog:0x5b7466, trees:[1, 1, 0], wood:0xc4d0b4, open:.75, tall:1.5, bushes:[], ground:"moss", worn:"dirt", floor:0xe6dcb8, stones:20,
    sky:(draw, size, line, random) => {
      sky(draw, size, line, "#3f86c6", "#8fc1e2", "#f0e6cf");
      clouds(draw, size, line * .7, ["rgba(255,255,255,.6)", "rgba(255,240,220,.45)"], 11, random, 34);
      ridge(draw, size, line, size * .25, "#8ba6c4", random, 1.5);
      ridge(draw, size, line, size * .16, "#5f7f9c", random, 1.4);
      pines(draw, size, line + 12, size * .09, "#3a5a52", random);
    } },

  // ---- Uncommon ----
  campfire: { ...NIGHT, tilt:.07, sun:[0xffcf9a, 3.5], rim:[0xff7a24, 5.5], above:0x7d8cc0, below:0x4a2c1c, fill:1.0, fog:0x0d0e16, floor:0x9c8672, fire:true, stones:5, worn:"dirt",
    trees:[0, 1], wood:0x3a4664, open:.95, tall:1.5, haze:"rgba(255,130,40,.10)", edge:"#54443c",
    sky:(draw, size, line, random) => { sky(draw, size, line, "#070b1c", "#131c38", "#2a2a40"); stars(draw, size, line, 190, random); pines(draw, size, line + 10, size * .16, "#0b1019", random); },
    front:(draw, size, line, random) => scatter(draw, size, 46, random, dot("rgba(255,170,60,.9)", 1, 5)) },
  goldenAspens: { ...DAY, tilt:.10, sun:[0xffdf9c, 4], rim:[0xffc45c, 4.4], fog:0xd2a860, trees:[2], wood:0xffecc4, tall:1.35, bushes:[], ground:"dirt", worn:"moss", floor:0xf2cf94, leaves:true, haze:"rgba(255,210,110,.30)",
    sky:(draw, size, line, random) => { sky(draw, size, line, "#6aa7d4", "#c4dbd2", "#ffe2a0"); ridge(draw, size, line, size * .13, "#d9b878", random); },
    front:(draw, size, line, random) => scatter(draw, size, 20, random, (leaf, near) => {
      const long = 7 + near ** 3 * 17;
      leaf.fillStyle = near > .5 ? "#f6b21e" : "#e08a14";
      leaf.beginPath();
      leaf.ellipse(0, 0, long, long * .62, 0, 0, TAU);
      leaf.fill();
    }) },
  mistyDawn: { ...DAY, tilt:.08, sun:[0xffd2b8, 3.1], rim:[0xffb49a, 4.6], above:0xf4dcec, fill:1.35, fog:0xe9c6c4, trees:[0, 1, 0], wood:0xf0c8d4, open:.5, tall:1.4, fogTo:4.6, bushes:[], floor:0xd9cbc6, haze:"rgba(255,190,180,.34)", edge:"#958491",
    sky:(draw, size, line, random) => {
      sky(draw, size, line, "#7f83b4", "#dba3b4", "#ffd9b4");
      glow(draw, size * .74, line * .72, size * .34, "rgba(255,226,170,.95)");
      glow(draw, size * .74, line * .72, size * .05, "#fffbe8", "source-over");
      ridge(draw, size, line, size * .14, "#b991a6", random, 1, 8);
      ridge(draw, size, line, size * .07, "#cfa3ac", random, 1, 10);
    },
    mist:true },

  // ---- Rare ----
  gemMine: { ...NIGHT, tilt:.10, sun:[0xffd9a4, 3.3], rim:[0x4fe0ff, 6], above:0x9a7cff, below:0x2c1c30, fill:1.0, ground:"rock", worn:"rock", floor:0x9d92ac, fog:0x1a1228, wall:true, gems:true, stones:7, haze:"rgba(110,70,255,.12)", edge:"#4c4660",
    sky:(draw, size, line) => sky(draw, size, line, "#08060e", "#150f22", "#1a1228"),
    front:(draw, size, line, random) => scatter(draw, size, 26, random, dot("rgba(150,235,255,.7)", .8, 4)) },
  thunderstorm: { ...NIGHT, sun:[0xd4dcff, 3.2], rim:[0xb9a8ff, 6.5], above:0x9aa6d0, fill:1.05, floor:0x7f86a0, fog:0x232738, trees:[], wet:true, haze:"rgba(150,140,255,.12)",
    sky:(draw, size, line, random) => {
      sky(draw, size, line, "#10121f", "#2b2c46", "#5d5a7c");
      clouds(draw, size, line, ["rgba(12,13,24,.8)", "rgba(74,72,108,.7)", "rgba(36,36,58,.8)"], 34, random);
      glow(draw, size * .77, line * .3, size * .42, "rgba(160,140,255,.6)");
      bolt(draw, size * (.74 + random() * .08), 0, line + 6, 4.4, random);
      bolt(draw, size * (.10 + random() * .08), 0, line * .9, 2.2, random);
      pines(draw, size, line + 12, size * .08, "#0d101c", random);
    },
    front:(draw, size, line, random) => {
      draw.lineCap = "round";
      for (let i = 0; i < 230; i++) {
        const near = random(), x = random() * size * 1.1, y = random() * size, long = 20 + near * 58;
        draw.strokeStyle = `rgba(205,215,255,${.10 + near * .22})`;
        draw.lineWidth = .8 + near * 1.5;
        draw.beginPath();
        draw.moveTo(x, y);
        draw.lineTo(x - long * .2, y + long);
        draw.stroke();
      }
    } },
  firstSnow: { ...DAY, tilt:.08, sun:[0xfff4e4, 3.1], rim:[0xcfe6ff, 4], above:0xe6f0ff, below:0x8a96ac, fill:1.4, fog:0xd5e0ec, trees:[0, 0, 1], wood:0xe4eeff, open:.2, tall:1.35, bushes:[], berries:true, ground:"snow", worn:"moss", floor:0xb6c2d6, haze:"rgba(225,238,255,.22)", edge:"#8d99ac", snowy:true,
    sky:(draw, size, line, random) => { sky(draw, size, line, "#93a9c4", "#c6d3e2", "#edf1f6"); ridge(draw, size, line, size * .16, "#b9c8da", random, 1.4, 6); },
    front:(draw, size, line, random) => scatter(draw, size, 210, random, dot("rgba(255,255,255,.95)", 2, 11)) },

  // ---- Very rare ----
  northernLights: { ...NIGHT, rim:[0x4dffb0, 5.6], above:0x7ef0c4, below:0x262448, floor:0x7fa8ac, fog:0x0c2230, haze:"rgba(60,255,170,.10)",
    sky:(draw, size, line, random) => {
      sky(draw, size, line, "#040a1c", "#08203a", "#12454c");
      stars(draw, size, line, 220, random);
      curtain(draw, size, line * .50, size * .26, ["rgba(190,70,255,", "rgba(255,60,170,"], random);
      curtain(draw, size, line * .66, size * .32, ["rgba(50,255,150,", "rgba(90,90,255,"], random);
      curtain(draw, size, line * .84, size * .30, ["rgba(90,255,170,", "rgba(40,200,255,"], random);
      ridge(draw, size, line, size * .07, "#0a1a2a", random, 1.4);
      pines(draw, size, line + 12, size * .085, "#050d16", random);
    } },
  meteorShower: { ...NIGHT, rim:[0x9fb4ff, 5.4], above:0xa4a6ff, below:0x2c2448, floor:0x8a90c0, fog:0x151634,
    sky:(draw, size, line, random) => {
      sky(draw, size, line, "#050616", "#131442", "#4a2c6a");
      clouds(draw, size, line, ["rgba(110,80,210,.22)", "rgba(210,110,190,.14)", "rgba(80,120,230,.2)"], 22, random, 60);
      stars(draw, size, line, 420, random);
      for (let i = 0; i < 9; i++) meteor(draw, size * (.04 + i * .11 + random() * .05), line * (.12 + random() * .66), size * (.07 + random() * .12), 2 + random() * 2.4);
      meteor(draw, size * .62, line * .42, size * .36, 6.5);
      ridge(draw, size, line, size * .075, "#120f2c", random, 1.4);
      pines(draw, size, line + 12, size * .08, "#080818", random);
    } },
};

const GEMS = [0x35e4ff, 0xc04dff, 0xff4d9a, 0x5dff9c, 0xffb23c];

function canvasOf(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext("2d")];
}

/** A log fire, out of focus behind the snake. */
export function firePicture(random) {
  const [canvas, draw] = canvasOf(700, 800);
  glow(draw, 350, 520, 350, "rgba(255,110,20,.75)", "source-over");
  soft(draw, 8, layer => {
    layer.lineCap = "round";
    layer.lineWidth = 40;
    layer.strokeStyle = "#1e0d06";
    for (const [x, y, to, end] of [[190, 730, 480, 640], [510, 730, 220, 640], [260, 745, 450, 735]]) {
      layer.beginPath();
      layer.moveTo(x, y);
      layer.lineTo(to, end);
      layer.stroke();
    }
    for (const [color, count, wide, tall] of [["rgba(255,70,8,.75)", 12, 60, 430], ["rgba(255,150,24,.8)", 11, 42, 330], ["rgba(255,236,150,.9)", 8, 28, 200]]) {
      layer.fillStyle = color;
      for (let i = 0; i < count; i++) {
        const x = 350 + (random() - .5) * wide * 4, top = tall * (.45 + random() * .55) * (1 - Math.abs(x - 350) / 420), lean = (random() - .5) * 70;
        layer.beginPath();
        layer.moveTo(x - wide * .5, 700);
        layer.quadraticCurveTo(x - wide * .8, 700 - top * .5, x + lean, 700 - top);
        layer.quadraticCurveTo(x + wide * .8, 700 - top * .4, x + wide * .5, 700);
        layer.fill();
      }
    }
  });
  return canvas;
}

/** A bank of mist. */
export function mistPicture(random) {
  const [canvas, draw] = canvasOf(1024, 256);
  soft(draw, 26, layer => {
    layer.fillStyle = "rgba(255,232,226,.34)";
    for (let i = 0; i < 16; i++) {
      layer.beginPath();
      layer.ellipse(200 + random() * 624, 90 + random() * 50, 50 + random() * 90, 10 + random() * 20, 0, 0, TAU);
      layer.fill();
    }
  });
  return canvas;
}

/** Water with the light on it. */
export function waterPicture(random) {
  const [canvas, draw] = canvasOf(2048, 1024);
  draw.fillStyle = down(draw, 0, 1024, "#a8cdd2", "#4f98a4", "#2f7480", "#5b8a80");
  draw.fillRect(0, 0, 2048, 1024);
  for (const blur of [3, 2, 1]) soft(draw, blur, layer => {
    for (let i = 0; i < 300; i++) {
      const y = random() * 1024, wide = 20 + random() * 130;
      layer.fillStyle = random() < .55 ? `rgba(225,246,250,${.06 + random() * .2})` : `rgba(18,70,80,${.1 + random() * .2})`;
      layer.beginPath();
      layer.ellipse(random() * 2048, y, wide, 1.5 + y / 1024 * 6 * random(), 0, 0, TAU);
      layer.fill();
    }
  });
  return canvas;
}

/** Fresh snow. */
export function snowPicture(random) {
  const [canvas, draw] = canvasOf(1024, 1024);
  draw.fillStyle = "#eef2f8";
  draw.fillRect(0, 0, 1024, 1024);
  for (const [blur, count, wide] of [[10, 160, 34], [4, 500, 14], [1, 1500, 4]]) soft(draw, blur, layer => {
    for (let i = 0; i < count; i++) {
      const across = wide * (.4 + random() * .6);
      layer.fillStyle = random() < .5 ? "rgba(255,255,255,.55)" : "rgba(170,188,214,.30)";
      layer.beginPath();
      layer.ellipse(random() * 1024, random() * 1024, across, across * .6, random() * TAU, 0, TAU);
      layer.fill();
    }
  });
  return canvas;
}

/** Clusters of glowing crystals along the foot of the wall. `put` places a mesh
 * by how far across and how far back it is. */
export function growGems(put, random) {
  for (let i = 0; i < 27; i++) {
    const color = GEMS[i * 2 % GEMS.length], far = i % 3, across = (i - 13) * (.12 + far * .05) + (random() - .5) * .08, back = .8 + far * .5 + random() * .15, tall = (.10 + random() * .15) * (1 + far * .45);
    for (let k = 0; k < 6; k++) {
      const long = tall * (k ? .35 + random() * .5 : 1), wide = long * (.13 + random() * .05), gem = new THREE.Group();
      const material = new THREE.MeshPhysicalMaterial({ color, emissive:color, emissiveIntensity:.16 + random() * .16, roughness:.16, clearcoat:1, flatShading:true });
      gem.add(new THREE.Mesh(new THREE.CylinderGeometry(wide, wide * .8, long * .72, 6).translate(0, long * .34, 0), material),
        new THREE.Mesh(new THREE.CylinderGeometry(wide * .05, wide, long * .3, 6).translate(0, long * .85, 0), material));
      gem.rotation.set((random() - .5) * .5, random() * TAU, (random() - .5) * (k ? 1.1 : .3));
      put(gem, across + (k ? (random() - .5) * .12 : 0), back + (random() - .5) * .06);
    }
  }
}
