// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { FISH_COUNT, species } from "../fishing.ts";
import { waterSurface } from "../layout.ts";
import { mulberry32 } from "./maps.ts";
import type { Ground } from "./actor.ts";
import type { FishSeen } from "./api.ts";
import type { Point } from "../layout.ts";

/** A blade of grass. `kind` runs from 0 to 1, and chooses its size and color. */
export interface Blade extends Point {
  kind: number;
}

function painted(geometry: THREE.BufferGeometry, color: number) {
  const tint = new THREE.Color(color);
  const values = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < values.length; i += 3) tint.toArray(values, i);
  geometry.setAttribute("color", new THREE.BufferAttribute(values, 3));
  return geometry;
}

function oval(color: number, x: number, y: number, z: number, rx: number, ry: number, rz: number) {
  return painted(new THREE.SphereGeometry(1, 8, 5).scale(rx, ry, rz).translate(x, y, z), color);
}

function batch(scene: THREE.Object3D, parts: THREE.BufferGeometry[], count: number) {
  const mesh = new THREE.InstancedMesh(
    mergeGeometries(parts.map((part) => part.deleteAttribute("uv"))),
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    count,
  );
  scene.add(mesh);
  return mesh;
}

export function addWildflowers(scene: THREE.Object3D, blades: Blade[], groundHeight: Ground) {
  const rand = mulberry32(56);
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const x = rand() * 0.36 - 0.18;
    const z = rand() * 0.36 - 0.18;
    const h = 0.32 + rand() * 0.24;
    parts.push(painted(new THREE.CylinderGeometry(0.005, 0.008, h, 3, 1, true)
      .translate(x, h / 2, z), 0x739348));
    const blossom = new THREE.CircleGeometry(0.062, 10);
    const pos = blossom.attributes.position;
    for (let j = 2; j < pos.count; j += 2) pos.setXYZ(j, pos.getX(j) * 0.52, pos.getY(j) * 0.52, 0.018);
    blossom.rotateX(-1.12).rotateY(i * 2).translate(x, h, z);
    parts.push(painted(blossom, 0xfff9d7));
  }
  const spots = blades.filter((spot) => rand() < 0.046 && Math.sin(spot.x * 0.6) + Math.sin(spot.z) > -0.3);
  const flowers = batch(scene, parts, spots.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  spots.forEach(({ x, z, kind }, i: number) => {
    dummy.position.set(x, groundHeight(x, z), z);
    dummy.rotation.y = kind * 6;
    dummy.scale.setScalar(0.75 + kind * 0.64);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
    flowers.setColorAt(i, color.set(kind < 0.32 ? 0xffbb37 : kind < 0.65 ? 0xc295ff : 0xfffdf0));
  });
  return spots;
}

function fan(points: number[][], color: number) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points.flat(), 3));
  const indices: number[] = [];
  for (let i = 1; i + 1 < points.length; i++) indices.push(0, i, i + 1);
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return painted(geometry, color);
}

const fishBody = () => [
  oval(0x75af96, 0, 0, 0, 0.074, 0.081, 0.285),
  oval(0x215c55, 0, 0.036, 0, 0.067, 0.058, 0.25),
  oval(0xff9862, 0, -0.003, 0, 0.079, 0.019, 0.206),
  oval(0x131918, 0, 0.021, 0.184, 0.061, 0.016, 0.021),
  fan([[0,0.06,0.06], [0,0.125,-0.04], [0,0.06,-0.13]], 0x3b5c44),
];
const fishTail = () => [fan([[0,0,0], [0,0.092,-0.179], [0,0,-0.141], [0,-0.092,-0.179]], 0xc86b43)];

// No picture on the website yet: valley-trout. See NOT_YET in tools/pictures/shots.mjs.
/** One trout, for a picture. */
export function trout() {
  const one = new THREE.Group();
  batch(one, fishBody(), 1);
  batch(one, fishTail(), 1).setMatrixAt(0, new THREE.Matrix4().makeRotationY(.3).setPosition(0, 0, -.236));
  return one;
}

export function addWildlife(scene: THREE.Object3D, groundHeight: Ground, minX: number, maxX: number) {
  const birdCount = Math.ceil((maxX - minX) / 7);
  const birds = batch(scene, [
    oval(0x245782, 0, 0, 0, 0.084, 0.084, 0.18),
    oval(0xf3aa57, 0, -0.032, 0.052, 0.078, 0.071, 0.13),
    oval(0x183f67, 0, 0.047, 0.142, 0.076, 0.07, 0.076),
    oval(0x121722, 0, 0.059, 0.17, 0.076, 0.016, 0.015),
    painted(new THREE.ConeGeometry(0.028, 0.09, 6).rotateX(Math.PI / 2).translate(0, 0.04, 0.239), 0x251a18),
    painted(new THREE.PlaneGeometry(0.12, 0.2).rotateX(-1.48).translate(0, 0, -0.21), 0x17304e),
  ], birdCount);
  const wings = batch(scene, [
    fan([[0,0,0], [0,0,0.11], [0.21,0.04,0.08], [0.39,0.01,-0.04], [0.24,0,-0.1], [0,0,-0.08]], 0x3478ab),
    fan([[0.2,0.04,0.08], [0.46,0,-0.08], [0.31,0,-0.15], [0.18,0,-0.1]], 0x193755),
  ], birdCount * 2);
  const shoal=new Map<number, FishSeen & {at: number}>();
  const salmonColor=new THREE.Color(0xffb296),troutColor=new THREE.Color(0xbeefff);
  let last=0;
  const flock=Array.from({length:birdCount},()=>new THREE.Vector3());
  const fish = batch(scene, fishBody(), FISH_COUNT);
  const tails = batch(scene, fishTail(), fish.count);
  const dummy = new THREE.Object3D();
  const joint = new THREE.Object3D();
  const transform = new THREE.Matrix4();
  const moving = [birds, wings, fish, tails];
  // Local bounds change every frame. Four small batches span the whole scene.
  for (const mesh of moving) mesh.frustumCulled = false;
  function animate(t: number,visible: FishSeen[]=[],still=false) {
    const dt=Math.min(.15,t-last);
    last=t;
    const time=t;
    if (still) t=0;
    for (let i = 0; i < birdCount; i++) {
      const a = t * 0.56 + i * 1.9;
      const x = minX + 6 + (maxX - minX - 12) * (i / birdCount) + 5.5 * Math.sin(a);
      const z = 9 + ((i * 23) % 62) + 6 * Math.cos(a);
      const y = 3.4 + (i % 4) * 1.9 + Math.sin(2 * a) * 0.6;
      dummy.position.set(x, y + groundHeight(x, z), z);
      flock[i]!.copy(dummy.position);
      dummy.rotation.set(-0.17 * Math.cos(2 * a), a + Math.PI / 2, 0.24, "YXZ");
      dummy.updateMatrix();
      birds.setMatrixAt(i, dummy.matrix);
      const flap = 0.21 + Math.sin(24 * t + i) * Math.max(0, Math.sin(3 * t + i)) * 1.05;
      for (const side of [-1, 1]) {
        joint.position.set(0.044 * side, 0.025, 0);
        joint.rotation.set(0, side < 0 ? Math.PI : 0, flap);
        joint.updateMatrix();
        wings.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), transform.multiplyMatrices(dummy.matrix, joint.matrix));
      }
    }
    fish.count=tails.count=visible.length;
    for (let i=0;i<visible.length;i++) {
      const target=visible[i]!;
      let body=shoal.get(target.id);
      if (!body || time-body.at>.5) {
        body={...target} as FishSeen & {at: number};
        shoal.set(target.id,body);
      }
      body.at=time;
      const ease=1-Math.exp(-dt/(target.fast ? .08 : .15));
      body.x+=(target.x-body.x)*ease;
      body.z+=(target.z-body.z)*ease;
      const turn=target.heading-body.heading;
      body.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*ease;
      const beat=Math.sin(t*(target.fast ? 23 : 10)+target.id);
      const salmon=species(target.id)==="salmon";
      dummy.scale.setScalar(salmon ? 1.32 : .92);
      fish.setColorAt(i,salmon ? salmonColor : troutColor);
      body.lift=(body.lift || 0)+((target.lift || 0)-(body.lift || 0))*ease;
      dummy.position.set(body.x,(waterSurface(body.x,body.z) ?? -.12)-.125+body.lift,body.z);
      dummy.rotation.set(-body.lift*1.8,body.heading+beat*.1,0);
      dummy.updateMatrix();
      fish.setMatrixAt(i, dummy.matrix);
      joint.position.set(0, 0, -0.236);
      joint.rotation.set(0, beat * 0.52, 0);
      joint.updateMatrix();
      tails.setMatrixAt(i, transform.multiplyMatrices(dummy.matrix, joint.matrix));
    }
    if (fish.instanceColor) fish.instanceColor.needsUpdate=true;
    dummy.scale.setScalar(1);
    for (const mesh of moving) mesh.instanceMatrix.needsUpdate = true;
  }
  animate(0);
  return Object.assign(animate,{
    /** Where the birds are now. */
    flock:flock as readonly THREE.Vector3[],
  });
}
