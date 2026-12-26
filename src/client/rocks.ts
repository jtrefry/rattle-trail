// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The valley's rocks, and its three caves, which are heaps of them. Somebody
// can walk into a cave, so there is room in it: a hollow with walls of its own.
// Its rock opens before a hiker who is in there, as leaves do, so that whoever
// looks from behind sees the hiker and not the roof.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { standardSurface } from "./maps.ts";
import type { WorldMaps } from "./maps.ts";
import { partLeaves } from "./part.ts";
import { rework } from "./rework.ts";

export function rockGeometry(seed: number) {
  const geometry = new THREE.IcosahedronGeometry(0.72, 2);
  const phase = seed * 2.718;
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // A nonindexed icosahedron repeats each corner. Keep all copies together.
    const n = 0.98 + 0.14 * Math.sin(x * 6 + z * 4 + phase) + 0.08 * Math.cos(y * 8 - phase);
    pos.setXYZ(i, x * n + y * 0.16, Math.min(y * n, 0.54 + x * 0.16) * 0.82, z * n);
  }
  geometry.computeVertexNormals();
  return geometry;
}

type Ground = (x: number, z: number) => number;
type Three = readonly [x: number, y: number, z: number];

/** A rock in its place. */
function rockAt(seed: number,at: Three,size: Three,turn: Three=[0,0,0]) {
  return rockGeometry(seed).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at),new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),new THREE.Vector3(...size)));
}

/** The middle of the hollow from where the cave stands, and half its size. It is wider and deeper than the place where one can stand, corners included. */
const MIDDLE = new THREE.Vector3(0, .45, -.5), HALF = new THREE.Vector3(1.7, 1.85, 1.66);
/** How square it is. 2 is a ball. */
const SQUARE = 4;
/** How far from the middle to the wall that goes this way, for a wall without bumps. */
const wallAt = (x: number, y: number, z: number) => (Math.abs(x) ** SQUARE + Math.abs(y) ** SQUARE + Math.abs(z) ** SQUARE) ** (-1 / SQUARE);
/** How far the wall comes in, at most. */
const BUMPS = .07;
/** Whether there is air there, from where the cave stands. */
export function inHollow(x: number, y: number, z: number) {
  const [a, b, c] = [(x - MIDDLE.x) / HALF.x, (y - MIDDLE.y) / HALF.y, (z - MIDDLE.z) / HALF.z];
  return wallAt(a, b, c) > 1 / (1 - BUMPS);
}
/** The hollow ends here, and the rocks around its mouth begin. */
const MOUTH = .98;

/** The names of the parts that a story may build on. */
export const CAVE_FRONT = "cave-front", CAVE_DUSK = "cave-dusk";

export function cave(scene: THREE.Object3D, maps: WorldMaps, ground: Ground, x: number, z: number) {
  const group = new THREE.Group();
  group.name = "cave";
  group.position.set(x, ground(x, z), z);
  scene.add(group);

  const heap = [
    [0.05, 1.85, -1.45, 2.15, 1.65, 1.8, 11],
    [-1.85, 1.45, -0.8, 1.55, 1.45, 1.4, 17],
    [1.9, 1.48, -0.75, 1.58, 1.48, 1.42, 19],
    [-1.15, 2.35, -0.55, 1.28, 1.05, 1.15, 23],
    [1.2, 2.4, -0.5, 1.3, 1.08, 1.18, 29],
    [0.0, 2.85, -0.95, 1.55, 0.92, 1.3, 31],
    [-2.25, 1.05, -0.25, 1.25, 1.15, 1.2, 37],
    [2.3, 1.08, -0.2, 1.28, 1.18, 1.22, 41],
    [-1.55, 0.72, 0.55, 0.95, 0.7, 0.85, 43],
    [1.6, 0.74, 0.52, 0.98, 0.72, 0.88, 47],
    [0.1, 0.55, -2.05, 1.7, 0.85, 1.15, 53],
  ].map(([dx, dy, dz, sx, sy, sz, seed]) => rockAt(Math.round(x * seed! + z), [dx!, dy!, dz!], [sx!, sy!, sz!], [seed! * 0.07, seed! * 0.11, seed! * 0.03]));
  for (const [dx, dz, s] of [[-1.8, -0.2, 1.8], [1.8, -0.1, 1.9], [0.1, -1.6, 1.7]] as const) {
    heap.push(rockAt(Math.round((x + z + s) * 10), [dx, s * 0.48, dz], [s * 0.95, s * 0.88, s * 0.92]));
  }
  // Two rocks beside the mouth, and one above it.
  const front = [
    rockAt(Math.round(x * 5 + z), [-0.95, 0.82, 1.08], [0.68, 1.12, 0.58]),
    rockAt(Math.round(x * 7 + z * 2), [0.96, 0.8, 1.05], [0.66, 1.1, 0.56]),
    rockAt(Math.round(x * 9 + z), [0, 1.82, 0.92], [1.45, 0.46, 0.68]),
  ];
  const rock = () => partLeaves(standardSurface(maps.rock, { bumpScale: 0.24, color: 0xb4aea4 }), "built");
  const middle = { value: group.position.clone().add(MIDDLE) };
  const cut = rework(rock(), "hollow", (shader) => {
    shader.uniforms.middle = middle;
    shader.vertexShader = "varying vec3 vRock;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvRock=(modelMatrix*vec4(position,1.)).xyz;");
    shader.fragmentShader = "varying vec3 vRock;uniform vec3 middle;\n" + shader.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      {
        vec3 q=pow(abs(vRock-middle)/vec3(${HALF.toArray().map((n) => n.toFixed(3)).join()}),vec3(${SQUARE.toFixed(2)}));
        if (q.x+q.y+q.z<1.) discard;
      }`);
  });
  for (const [stones, look, name] of [[heap, cut, "cave-heap"], [front, rock(), CAVE_FRONT]] as const) {
    const mesh = new THREE.Mesh(mergeGeometries(stones), look);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.add(walls(maps), dusk(group.position, ground));
}

/** The hollow, seen from inside. Its walls are as dark as it is deep. */
function walls(maps: WorldMaps) {
  const shape = new THREE.SphereGeometry(1, 40, 26).rotateY(Math.PI / 2), spots = shape.attributes.position!, uvs = shape.attributes.uv!, colors: number[] = [], one = new THREE.Vector3(), kept: number[] = [];
  for (let i = 0; i < spots.count; i++) {
    one.fromBufferAttribute(spots, i);
    const { x: a, y: b, z: c } = one;
    const rough = 1 - BUMPS * (.35 * (1 + Math.sin(a * 7 + c * 5) * Math.cos(b * 6 + a * 3)) + .15 * (1 + Math.sin(b * 17 + c * 13)));
    one.multiplyScalar(wallAt(a, b, c) * rough).multiply(HALF).add(MIDDLE);
    spots.setXYZ(i, one.x, one.y, one.z);
    uvs.setXY(i, Math.atan2(one.x, one.y + .6) * .62, one.z * .62);
    const day = THREE.MathUtils.smoothstep(one.z, -1.1, 1.2);
    colors.push(...[.62, .58, .54].map((tint) => tint * (.26 + .5 * day * day)));
  }
  const faces = shape.index!;
  for (let i = 0; i < faces.count; i += 3) {
    const three = [0, 1, 2].map((k) => faces.getX(i + k));
    if (Math.min(...three.map((k) => spots.getZ(k))) < MOUTH) kept.push(...three);
  }
  shape.setIndex(kept);
  shape.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  const mesh = new THREE.Mesh(shape, partLeaves(standardSurface(maps.rock, { bumpScale: .24, vertexColors: true, side: THREE.DoubleSide, envMapIntensity: .12 }), "built"));
  mesh.name = "cave-walls";
  mesh.receiveShadow = true;
  return mesh;
}

/** The daylight gives up a little farther in, on the floor as well. */
export function dusk({ x, y, z }: THREE.Vector3, ground: Ground) {
  const shape = new THREE.PlaneGeometry(3.2, 3.2, 8, 14).rotateX(-Math.PI / 2).translate(0, 0, -.5), fades: number[] = [], spots = shape.attributes.position!;
  for (let i = 0; i < spots.count; i++) {
    spots.setY(i, ground(x + spots.getX(i), z + spots.getZ(i)) - y + .02);
    fades.push(.03, .025, .02, .9 * (1 - THREE.MathUtils.smoothstep(spots.getZ(i), -1.1, 1.05)));
  }
  shape.setAttribute("color", new THREE.Float32BufferAttribute(fades, 4));
  const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  mesh.name = CAVE_DUSK;
  return mesh;
}
