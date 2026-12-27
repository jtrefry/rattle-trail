// SPDX-License-Identifier: MIT

// The rocks of Vesper, as the server knows them. A flare burns whoever is not
// in the shade, so the rules must see the same shadows as a player does. The
// models are the only source: this takes the corners of each that its shadow
// can have, and writes them down for `shadow.rt`. After a change to a model:
//   node tools/shade/corners.mjs
// `test/vesper-shade.test.mjs` fails until somebody has.
import {writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import * as THREE from "three";
import {buildLedges} from "../../src/client/worlds/ledge.ts";
import {castsOf} from "../../src/client/worlds/vesper/gate.ts";
import {vesper} from "../../src/client/worlds/vesper/index.ts";

/** Everything here that is a rock, and stands where the sun can reach it. */
const KINDS=["red-rock","stone","holed-rock"];
/** The one ledge on the sunny side, as in `vesper.rt`. */
const SHELF={id:"high-shelf",name:"",foot:{x:5745,z:30.2},shelf:{x:5745,z:36},wide:3.4,high:7};
/** Something taller than this is cut into pieces, but never into more than so many, because a pillar with a waist is not a barrel. */
const TALL=0.6, MOST=8;

/** The shapes in a model that throw its shadow, a list of triangles for each. */
function casting(model) {
  const whole=model.userData.far ?? model, parts=[];
  whole.updateMatrixWorld(true);
  whole.traverse(one=>{ if (one.isMesh && one.castShadow) parts.push(one.geometry.clone().applyMatrix4(one.matrixWorld)); });
  return parts;
}
/** For each kind the looks that it has, and for each look the shapes. */
export function shapes() {
  const ledge=buildLedges([SHELF],vesper,object=>object).solid;
  return {...Object.fromEntries(KINDS.map(kind=>[kind,[vesper.models[kind]].flat().map(model=>casting(model()))])),"gate-rock":[0,1].map(which=>[castsOf(which)]),[SHELF.id]:[casting(ledge)]};
}

/** The corners that are farthest out, whichever way one looks. The shadow of a rock is as wide as theirs. */
function farthest(all) {
  if (!all.length) return [];
  const picked=new Set();
  for (let i=0;i<12;i++) for (const up of [-.3,.3,.8,1.8]) {
    const turn=Math.PI*i/6, x=Math.sin(turn), z=Math.cos(turn);
    let best=0, most=-Infinity;
    all.forEach((at,k)=>{ const far=at[0]*x+at[1]*up+at[2]*z; if (far>most+1e-6) { most=far; best=k; } });
    picked.add(best);
  }
  return [...picked].sort((a,b)=>a-b).map(k=>all[k]);
}
function corners(shape) {
  const {position}=shape.attributes, order=shape.index?.array ?? [...Array(position.count).keys()], at=i=>[position.getX(i),position.getY(i),position.getZ(i)];
  const sides=Array.from({length:order.length/3},(_,i)=>[0,1,2].map(k=>at(order[3*i+k]))).filter(side=>side.some(([,y])=>y>0)), top=Math.max(0,...sides.flat().map(([,y])=>y));
  if (top<.05) return [];
  const pieces=THREE.MathUtils.clamp(Math.round(top/TALL),1,MOST), high=top/pieces;
  // Whatever reaches into a piece belongs to it, or there would be a gap between two of them.
  return Array.from({length:pieces},(_,i)=>farthest(sides.filter(side=>side.some(([,y])=>y>=i*high) && side.some(([,y])=>y<=(i+1)*high)).flat()));
}

/** What `corners.rt` of Vesper should say. */
export function written() {
  const number=value=>(Math.round(value*100)/100 || 0).toFixed(2), looks=Object.entries(shapes()).map(([kind,all])=>`    ("${kind}", &[\n${all.map(parts=>`        &[\n${parts.flatMap(corners).filter(part=>part.length).map(part=>`            &[${[...new Set(part.map(at=>`(${at.map(number).join(", ")})`))].join(", ")}],\n`).join("")}        ],\n`).join("")}    ]),\n`);
  return `// SPDX-License-Identifier: MIT

//! The corners of every rock on Vesper that throws a shadow, for a thing of
//! size 1 that is not turned: meters to the east, up, and to the south.
//! \`node tools/shade/corners.mjs\` takes them from the models that the page
//! draws, and writes this file. Do not change it by hand.

use crate::game::shadow::Rocks;

/// Each kind, the looks that it can have, and the pieces of each look.
pub static ROCKS: Rocks = &[
${looks.join("")}];
`;
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const text=written();
  writeFileSync(new URL("../../server/src/game/worlds/vesper/corners.rt",import.meta.url),text);
  console.log(text.split("\n").length+" lines, "+(text.match(/\(-?\d+\.\d+, /g) ?? []).length+" corners");
}
