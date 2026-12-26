// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { MINES } from "../mines.ts";
import * as THREE from "three";
import { STARTS, FINISHES, SIGNS } from "../layout.ts";
import type { Point } from "../layout.ts";
import type { Ground } from "./actor.ts";
import { drawOn } from "./draw-on.ts";

let planks: THREE.MeshStandardMaterial | undefined;
/** The back of a board: three planks, and the nails that somebody hit from the other side. */
function bareWood() {
  if (planks) return planks;
  const canvas = document.createElement("canvas"), wide = 512, high = 128;
  canvas.width = wide;
  canvas.height = high;
  const ctx = drawOn(canvas);
  for (let plank=0;plank<3;plank++) {
    const top = plank*high/3;
    ctx.fillStyle = ["#7d5a3c","#8a6545","#735136"][plank]!;
    ctx.fillRect(0,top,wide,high/3);
    for (let i=0;i<9;i++) {
      const y = top+3+i*4.4, bend = 3*Math.sin(plank*5+i);
      ctx.strokeStyle = `rgba(45,28,16,${0.12+0.1*Math.abs(Math.sin(i*3.7+plank))})`;
      ctx.beginPath();
      ctx.moveTo(0,y);
      ctx.bezierCurveTo(wide*0.3,y+bend,wide*0.6,y-bend,wide,y);
      ctx.stroke();
    }
    ctx.fillStyle = "#2b1c12";
    ctx.fillRect(0,top,wide,2);
    ctx.fillStyle = "#3b3632";
    for (const x of [22,wide/2,wide-22]) { ctx.beginPath(); ctx.arc(x,top+high/6,3,0,7); ctx.fill(); }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return planks = new THREE.MeshStandardMaterial({ map, roughness:0.95 });
}

/** Words on a painted board. From behind it is only a board. */
export function signFace(text: string, width: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 160;
  const ctx = drawOn(canvas);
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
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width,0.55), new THREE.MeshBasicMaterial({ map }));
  const back = new THREE.Mesh(face.geometry, bareWood());
  back.rotation.y = Math.PI;
  face.add(back);
  return face;
}

/** A board this close to where somebody looks along would be all that they see. In meters: gone, and whole again. */
const GONE = 0.35, WHOLE = 1.1;

/** Put up every sign of the valley. Call the answer for each frame, with where the picture is seen from, and what it is about. */
export function addWaymarks(scene: THREE.Object3D, ground: Ground) {
  const boards: { at: THREE.Vector3; wide: number; share: number; paints: THREE.Material[] }[] = [];
  /** It can make way for the camera. */
  function board(face: ReturnType<typeof signFace>,wide: number) {
    const back = face.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    back.material = back.material.clone();
    face.updateWorldMatrix(true,false);
    boards.push({ at:face.getWorldPosition(new THREE.Vector3()), wide:wide/2, share:1, paints:[face.material,back.material] });
  }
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
    // Whoever comes back the other way can read where they are, too.
    for (const [side,words] of [[1,start ? gate.name! : "East · Finish"],[-1,start ? gate.name! : ["North gate","Sunrise gate","South gate"][(FINISHES as Point[]).indexOf(gate)]!]] as const) {
      const label = signFace(words,3.4);
      label.position.set(0,3.36,0.14*side);
      label.rotation.y = side<0 ? Math.PI : 0;
      group.add(label);
      board(label,3.4);
    }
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
    board(face,1.75);
  }
  const line = new THREE.Line3(), nearest = new THREE.Vector3();
  return (eye: THREE.Vector3,about: THREE.Vector3) => {
    line.set(eye,about);
    for (const one of boards) {
      const gap = line.closestPointToPoint(one.at,true,nearest).distanceTo(one.at)-one.wide, share = THREE.MathUtils.smoothstep(gap,GONE,WHOLE);
      if (share===one.share) continue;
      one.share = share;
      for (const paint of one.paints) { paint.transparent = share<1; paint.depthWrite = share===1; paint.opacity = share; paint.visible = share>0; }
    }
  };
}
