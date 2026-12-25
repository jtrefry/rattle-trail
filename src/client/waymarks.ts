// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { MINES } from "../mines.ts";
import * as THREE from "three";
import { STARTS, FINISHES, SIGNS } from "../layout.ts";
import type { Point } from "../layout.ts";
import type { Ground } from "./actor.ts";

/** Words on a painted board. */
export function signFace(text: string, width: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#2c3022";
  ctx.fillRect(0,0,768,160);
  ctx.strokeStyle = "#ebc28b";
  ctx.lineWidth = 6;
  ctx.strokeRect(10,10,748,140);
  ctx.font = "bold 86px system-ui";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe2ad";
  ctx.fillText(text.toUpperCase(),384,109,686);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(width,0.55),
    new THREE.MeshBasicMaterial({ map, side:THREE.DoubleSide }));
}

export function addWaymarks(scene: THREE.Object3D, ground: Ground) {
  const bark = new THREE.TextureLoader().load("/bark.webp");
  bark.colorSpace = THREE.SRGBColorSpace;
  const wood = new THREE.MeshStandardMaterial({ map:bark, color:0xcf9872, roughness:0.9 });
  const blaze = new THREE.MeshStandardMaterial({ color:0xff9e32, emissive:0x682800 });
  function post(group: THREE.Object3D,x: number,h: number,z: number) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.092,0.13,h+0.6,8), wood);
    beam.position.set(x,h/2-0.3,z);
    beam.castShadow = true;
    group.add(beam);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.119,0.12,0.18,8),blaze);
    band.position.set(x,h-0.48,z);
    group.add(band);
  }
  for (const gate of [...STARTS,...FINISHES] as (Point & {name?: string})[]) {
    const start = (STARTS as Point[]).includes(gate);
    const x = gate.x + (start ? 6 : 0);
    const z = gate.z;
    const group = new THREE.Group();
    group.position.set(x,ground(x,z),z);
    group.rotation.y = -Math.PI/2;
    for (const side of [-1,1]) post(group,side*2.35,3.85,0);
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(5.3,0.26,0.22),wood);
    crossbar.position.y = 3.58;
    group.add(crossbar);
    const label = signFace(start ? gate.name! : "East · Finish",3.4);
    label.position.set(0,3.36,0.14);
    group.add(label);
    scene.add(group);
  }
  for (const mine of MINES) {
    const sign = signFace(mine.name,2.55);
    sign.position.set(mine.x,ground(mine.x,mine.z)+2.75,mine.z+1.81);
    scene.add(sign);
  }
  for (const [x,z,label] of SIGNS) {
    const group = new THREE.Group();
    post(group,0,2,0);
    const face = signFace(label,1.75);
    face.position.set(0,1.76,0.12);
    group.add(face);
    group.position.set(x,ground(x,z),z);
    group.rotation.y = -Math.PI/2;
    scene.add(group);
  }
}
