// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import * as THREE from "three";
import { drawOn } from "./draw-on.ts";

/** Draws numbers from 0 up to 1. */
export type Rand = () => number;

/** Red, green, blue, and perhaps alpha, up to 255. */
type Pixel = [number, number, number, number?];

/** The images of one surface. */
export interface SurfaceMaps {
  map: THREE.Texture;
  bumpMap?: THREE.Texture | null;
  roughnessMap?: THREE.Texture | null;
}

export type WorldMaps = ReturnType<typeof makeWorldMaps>;

export function mulberry32(seed: number): Rand {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let next = Math.imul(state ^ (state >>> 15), 1 | state);
    next = (next + Math.imul(next ^ (next >>> 7), 61 | next)) ^ next;
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(canvas: HTMLCanvasElement, repeat: number) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) texture.repeat.set(repeat, repeat);
  return texture;
}

function dataTexture(canvas: HTMLCanvasElement, repeat: number) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  if (repeat) texture.repeat.set(repeat, repeat);
  return texture;
}

function fillNoise(ctx: CanvasRenderingContext2D, size: number, rand: Rand, paint: (x: number, y: number, rand: Rand) => Pixel) {
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      const [r, g, b, a] = paint(x, y, rand);
      image.data[i] = r;
      image.data[i + 1] = g;
      image.data[i + 2] = b;
      image.data[i + 3] = a == null ? 255 : a;
    }
  }
  ctx.putImageData(image, 0, 0);
}

function grayCanvas(size: number, rand: Rand, valueAt: (x: number, y: number, rand: Rand) => number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = drawOn(canvas);
  fillNoise(ctx, size, rand, (x, y) => {
    const v = Math.max(0, Math.min(255, valueAt(x, y, rand)));
    return [v, v, v];
  });
  return canvas;
}

function hash2(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0);
  const b = hash2(x0 + 1, y0);
  const c = hash2(x0, y0 + 1);
  const d = hash2(x0 + 1, y0 + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbm(x: number, y: number) {
  return valueNoise(x, y) * 0.55 + valueNoise(x * 2.1, y * 2.1) * 0.28 + valueNoise(x * 4.3, y * 4.3) * 0.17;
}

export function makeWorldMaps() {
  const loader = new THREE.TextureLoader();
  function texture(name: string) {
    const map = loader.load("/" + name + ".webp");
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  }
  const bark = texture("bark");
  bark.repeat.set(1, 3);
  const ground = texture("moss");
  const rock = texture("rock");
  return {
    ground: { map:ground, bumpMap:ground, roughnessMap:null },
    dirt: { map:texture("dirt") } as SurfaceMaps,
    bark: { map:bark, bumpMap:bark, roughnessMap:null },
    trees: texture("trees"),
    understory: texture("understory"),
    rock: { map:rock, bumpMap:rock, roughnessMap:null },
    wood: woodSet("plank"),
    roof: woodSet("shingle"),
    water: waterSet(),
  };
}

function woodSet(kind: string) {
  const size = 512;
  const color = document.createElement("canvas");
  color.width = size;
  color.height = size;
  const ctx = drawOn(color);
  const rand = mulberry32(kind === "shingle" ? 101 : 91);
  ctx.fillStyle = kind === "shingle" ? "#4a4036" : "#6a4a30";
  ctx.fillRect(0, 0, size, size);
  if (kind === "shingle") {
    for (let y = 0; y < size; y += 16) {
      const offset = (y / 16) % 2 === 0 ? 0 : 14;
      for (let x = -16; x < size; x += 28) {
        const shade = 62 + rand() * 34;
        ctx.fillStyle = `rgb(${shade + 22},${shade + 12},${shade + 4})`;
        ctx.fillRect(x + offset, y, 26, 14);
        ctx.fillStyle = "rgba(28,22,16,0.28)";
        ctx.fillRect(x + offset, y + 12, 26, 2);
        if (rand() > 0.82) {
          ctx.fillStyle = "rgba(58,78,42,0.28)";
          ctx.fillRect(x + offset + 4, y + 3, 10, 6);
        }
      }
    }
  } else {
    for (let y = 0; y < size; y += 22) {
      const shade = 78 + rand() * 28;
      ctx.fillStyle = `rgb(${shade + 18},${shade},${shade - 18})`;
      ctx.fillRect(0, y, size, 20);
      ctx.strokeStyle = "rgba(28,18,10,0.45)";
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
      for (let i = 0; i < 22; i += 1) {
        ctx.strokeStyle = "rgba(96,68,40,0.28)";
        ctx.beginPath();
        const gy = y + 3 + rand() * 14;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(size * 0.3, gy + 2, size * 0.6, gy - 2, size, gy);
        ctx.stroke();
      }
    }
  }
  return {
    map: canvasTexture(color, 1),
    roughnessMap: dataTexture(grayCanvas(size, mulberry32(92), (x, y, rng) => 176 + rng() * 42), 1),
    bumpMap: dataTexture(grayCanvas(size, mulberry32(93), (x, y) => 88 + ((y / 16) % 2) * 36 + (x % 9)), 1),
  };
}

function waterSet() {
  const size = 256;
  const color = document.createElement("canvas");
  color.width = size;
  color.height = size;
  const ctx = drawOn(color);
  const rand = mulberry32(111);
  fillNoise(ctx, size, rand, (x, y) => {
    const wave = Math.sin(x * 0.11 + y * 0.03) * 14 + Math.cos(y * 0.08) * 10;
    const foam = fbm(x * 0.08, y * 0.08) > 0.78 ? 28 : 0;
    return [32 + wave + foam, 132 + wave + foam, 151 + wave + foam];
  });
  return {
    map: canvasTexture(color, 4),
    roughnessMap: dataTexture(grayCanvas(size, mulberry32(112), (x, y) => 70 + fbm(x * 0.06, y * 0.06) * 50), 4),
    bumpMap: dataTexture(grayCanvas(size, mulberry32(113), (x, y) => 100 + Math.sin(y * 0.32 + 4 * fbm(x * 0.05, y * 0.06)) * 46 + fbm(x * 0.06, y * 0.12) * 54), 4),
  };
}

export function standardSurface(maps: SurfaceMaps, extras: THREE.MeshStandardMaterialParameters = {}) {
  const material = new THREE.MeshStandardMaterial({
    map: maps.map,
    roughnessMap: maps.roughnessMap,
    bumpMap: maps.bumpMap,
    bumpScale: extras.bumpScale ?? 0.08,
    roughness: extras.roughness ?? 1,
    metalness: extras.metalness ?? 0,
    color: extras.color ?? 0xffffff,
    vertexColors: Boolean(extras.vertexColors),
    transparent: Boolean(extras.transparent),
    opacity: extras.opacity ?? 1,
    side: extras.side ?? THREE.FrontSide,
    envMapIntensity: extras.envMapIntensity ?? 0.45,
    alphaTest: extras.alphaTest ?? 0,
    depthWrite: extras.depthWrite ?? true,
  });
  return material;
}

// Evaluate a single panorama by direction so the ridgelines and clouds join
// across cube faces. The same sky lights the foliage and reflects in water.
function paintSkyFace(face: string) {
  const size = 384;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = drawOn(canvas);
  const ray = new THREE.Vector3();
  const sun = new THREE.Vector3(-16, 28, 10).normalize();
  const pixel = new THREE.Color();
  const top = new THREE.Color(0x367cb8);
  const haze = new THREE.Color(0xd6e5e6);
  const cloud = new THREE.Color(0xfff9ed);
  const ridge = new THREE.Color(0x658599);
  const foothills = new THREE.Color(0x416969);
  const snow = new THREE.Color(0xf2f3ee);
  const earth = new THREE.Color(0x79855c);
  const image = ctx.createImageData(size, size);
  for (let row = 0; row < size; row++) {
    const v = 2 * row / (size - 1) - 1;
    for (let col = 0; col < size; col++) {
      const u = 2 * col / (size - 1) - 1;
      if (face === "px") ray.set(1, -v, -u);
      if (face === "nx") ray.set(-1, -v, u);
      if (face === "py") ray.set(u, 1, v);
      if (face === "ny") ray.set(u, -1, -v);
      if (face === "pz") ray.set(u, -v, 1);
      if (face === "nz") ray.set(-u, -v, -1);
      ray.normalize();
      const {x, y, z} = ray;
      if (y < -0.05) pixel.copy(earth);
      else {
        pixel.copy(haze).lerp(top, THREE.MathUtils.smoothstep(y, 0, 0.86));
        if (y > 0.15) {
          const clouds = fbm(4 * x / y, 4 * z / y);
          pixel.lerp(cloud, THREE.MathUtils.smoothstep(clouds, 0.52, 0.77) * 0.87);
        }
        if (y < 0.48) {
          const a = Math.atan2(z, x);
          const ridgeLine = 0.21 + 0.09 * Math.sin(7 * a) + 0.065 * Math.cos(13 * a)
            + 0.042 * Math.sin(29 * a) + 0.025 * Math.cos(65 * a) + 0.014 * Math.sin(157 * a);
          const nearLine = 0.092 + 0.047 * Math.sin(11 * a) + 0.019 * Math.sin(42 * a)
            + 0.014 * Math.cos(298 * a);
          if (y < ridgeLine) {
            const striation = fbm(x * 55 + 21 * y, z * 55 - 36 * y);
            pixel.copy(ridge).lerp(haze, 0.24 + striation * 0.38);
            if (y > 0.22 + striation * 0.13) pixel.lerp(snow, 0.94 - striation * 0.54);
          }
          if (y < nearLine) pixel.copy(foothills).lerp(haze, 0.16 + 0.25 * fbm(x * 65, z * 65));
          pixel.lerp(earth, 1 - THREE.MathUtils.smoothstep(y, -0.05, 0));
        }
        const glow = Math.max(0, ray.dot(sun));
        pixel.lerp(cloud, glow > 0.9993 ? 1 : Math.pow(glow, 32) * 0.54);
      }
      pixel.convertLinearToSRGB();
      const i = (row * size + col) * 4;
      image.data[i] = pixel.r * 255;
      image.data[i + 1] = pixel.g * 255;
      image.data[i + 2] = pixel.b * 255;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function makeSkyCubemap() {
  const faces = ["px", "nx", "py", "ny", "pz", "nz"].map((face) => paintSkyFace(face));
  const cube = new THREE.CubeTexture(faces);
  cube.colorSpace = THREE.SRGBColorSpace;
  cube.needsUpdate = true;
  return cube;
}

/** The sky over the valley, and the light that comes from all of it. */
export function skyLight(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const cube = makeSkyCubemap();
  scene.background = cube;
  /** The light is worked out on the graphics card and is nowhere else, so a card that has started again needs this once more. */
  function shine() {
    const room = new THREE.PMREMGenerator(renderer);
    scene.environment = room.fromCubemap(cube).texture;
    room.dispose();
  }
  shine();
  return {cube, shine};
}
