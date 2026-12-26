// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// Marks that tell a snake to keep from a snake to avoid, by shape as well as
// color. A jagged ring shows how far a dangerous snake can bite. An unclaimed
// snake has a smooth ring and a heart above it.
import * as THREE from "three";
import type { Ground } from "./actor.ts";
import { drawOn } from "./draw-on.ts";

/** How close a player must be to claim. The server allows a little more to some. */
export const CLAIM = { hiker: 3, snake: 3.25 };
/** The longest a wild snake coils before it lunges, in milliseconds. */
const WINDUP = 620;
/** High enough to clear the sleepers of a mine railway. */
const LIFT = .1;
/** Whoever is drawn after this many layers of signs lies on top of them all. */
const TOP = 6;

type Mark = THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;

/** A mark lying on the ground, whose flat shape is kept to lay it down again. */
interface Laid { mesh: Mark; flat: Float32Array; x: number; z: number }

export interface Sign {
  group: THREE.Group;
  laid: Laid[];
  radius: number;
  fill?: Mark;
  heart?: THREE.Sprite;
}

/** One can look through it, but three.js would draw it after everything solid if it knew, and so over the snakes. */
function paint(color: number, opacity: number) {
  return new THREE.MeshBasicMaterial({ color, transparent:false, blending:THREE.CustomBlending, blendSrcAlpha:THREE.OneFactor, blendDstAlpha:THREE.OneMinusSrcAlphaFactor, opacity, depthWrite:false, side:THREE.DoubleSide, toneMapped:false });
}

/** Draw this after every sign on the ground. A ring lies higher than the lowest part of a coil, and would hide it. */
export function overSigns(object: THREE.Object3D) {
  object.traverse(one => { if ((one as THREE.Mesh).isMesh) one.renderOrder = TOP; });
}

function lay(group: THREE.Group, points: number[], material: THREE.MeshBasicMaterial, order: number): Laid {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  const mesh = new THREE.Mesh(geometry,material);
  mesh.renderOrder = order;
  // The points move with the ground, so a stored outline would be wrong.
  mesh.frustumCulled = false;
  group.add(mesh);
  return { mesh, flat:new Float32Array(points), x:NaN, z:NaN };
}

/** A flat band between two radii, in short pieces that can follow a slope. */
function band(inner: number, outer: number) {
  const points: number[] = [], count = Math.ceil(outer*20);
  const at = (i: number, r: number) => [Math.cos(i/count*Math.PI*2)*r,0,Math.sin(i/count*Math.PI*2)*r];
  for (let i=0; i<count; i++) {
    points.push(...at(i,inner),...at(i,outer),...at(i+1,outer),...at(i,inner),...at(i+1,outer),...at(i+1,inner));
  }
  return points;
}

/** Teeth that point in at the snake from the edge of its reach. */
function teeth(radius: number, long: number, grow: number) {
  const points: number[] = [], count = Math.max(10,Math.round(radius*Math.PI*2/.5));
  const at = (turn: number, r: number) => [Math.cos(turn)*r,0,Math.sin(turn)*r];
  for (let i=0; i<count; i++) {
    const mid = (i+.5)/count*Math.PI*2, half = Math.PI/count*(.78+grow);
    points.push(...at(mid-half,radius),...at(mid+half,radius),...at(mid,radius-long-grow*.4));
  }
  return points;
}

function settle(piece: Laid, x: number, z: number, ground: Ground, lift: number) {
  if (Math.hypot(x-piece.x,z-piece.z)<.02) return;
  piece.x = x;
  piece.z = z;
  const spots = piece.mesh.geometry.getAttribute("position");
  for (let i=0; i<spots.count; i++) {
    const px = x+piece.flat[i*3]!, pz = z+piece.flat[i*3+2]!;
    spots.setXYZ(i,px,ground(px,pz)+lift,pz);
  }
  spots.needsUpdate = true;
}

export function dangerSign(radius: number): Sign {
  const group = new THREE.Group();
  const laid = [
    lay(group,[...teeth(radius,.34,.16),...band(radius-.13,radius)],paint(0x1c0502,.62),3),
    lay(group,[...teeth(radius-.03,.32,0),...band(radius-.1,radius-.03)],paint(0xff4a1c,.95),4),
  ];
  const fill = lay(group,band(0,radius-.1),paint(0xff2a10,0),2);
  laid.push(fill);
  return { group, laid, radius, fill:fill.mesh };
}

let heartMap: THREE.Texture | undefined;
function heartTexture() {
  if (heartMap) return heartMap;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const pen = drawOn(canvas);
  pen.beginPath();
  pen.moveTo(64,112);
  pen.bezierCurveTo(-18,58,14,4,64,38);
  pen.bezierCurveTo(114,4,146,58,64,112);
  pen.closePath();
  pen.lineJoin = "round";
  pen.lineWidth = 16;
  pen.strokeStyle = "#17301f";
  pen.stroke();
  pen.lineWidth = 6;
  pen.strokeStyle = "#ffffff";
  pen.stroke();
  pen.fillStyle = "#7df0a8";
  pen.fill();
  heartMap = new THREE.CanvasTexture(canvas);
  heartMap.colorSpace = THREE.SRGBColorSpace;
  return heartMap;
}

export function friendSign(radius: number, nest: number): Sign {
  const group = new THREE.Group();
  const laid = [
    lay(group,band(radius-.13,radius),paint(0x0d2416,.5),3),
    lay(group,band(radius-.1,radius-.03),paint(0xa6ffc6,.85),4),
    // A pale nest, so a brown snake stands out from brown ground.
    lay(group,band(0,nest+.06),paint(0x0d2416,.4),1),
    lay(group,band(0,nest),paint(0xe9f7d2,.55),2),
  ];
  const heart = new THREE.Sprite(new THREE.SpriteMaterial({ map:heartTexture(), transparent:true, depthWrite:false, toneMapped:false, fog:false }));
  heart.renderOrder = 5;
  group.add(heart);
  return { group, laid, radius, heart };
}

export function placeSign(sign: Sign, x: number, z: number, ground: Ground) {
  for (const piece of sign.laid) settle(piece,x,z,ground,piece.mesh.renderOrder>2 ? LIFT : LIFT*.3);
}

/** Fill the ring as the snake coils, so it is full when the lunge comes. */
export function showWindup(sign: Sign, lungeIn: number | null | undefined) {
  if (!sign.fill) return;
  sign.fill.material.opacity = lungeIn == null ? 0 : .2+.4*(1-Math.min(1,lungeIn/WINDUP));
}

/** The heart floats over the snake, and stays large enough to see far away. */
export function floatHeart(sign: Sign, x: number, y: number, z: number, camera: THREE.Camera, time: number, still: boolean) {
  if (!sign.heart) return;
  const away = camera.position.distanceTo(sign.heart.position);
  const size = Math.min(.8,Math.max(.26,away*.05));
  sign.heart.scale.setScalar(size);
  sign.heart.position.set(x,y+.5+size/2+(still ? 0 : .05*Math.sin(time*2.2)),z);
}

export function removeSign(sign: Sign | undefined, scene: THREE.Scene) {
  if (!sign) return;
  scene.remove(sign.group);
  for (const { mesh } of sign.laid) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  sign.heart?.material.dispose();
}
