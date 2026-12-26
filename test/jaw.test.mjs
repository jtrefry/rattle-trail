// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The lower jaw is a shape of its own. Where a neck stands upright and the head
// looks ahead, the back of the jaw has to bend with the skin beside it, or
// whoever stands below looks through a hole into the snake.
import assert from "node:assert/strict";
import test from "node:test";
import {MAT,places,sort} from "../src/snake-model/skin.ts";

const BONES=["head","jaw","spine0","spine1"], [HEAD,JAW,NECK]=[0,1,2];

/** A head one meter long that looks along z, as single corners: how far along, how high, and what moves each. */
function shapeOf(corners) {
  const nV=corners.length, each=(size,make)=>Float32Array.from({length:nV*size},(_,i)=>make(corners[Math.floor(i/size)],i%size));
  return {nV,joints:{v0:[0,0,0],nose:[0,.2,1]},bones:BONES.map(name=>({name})),
    pos:each(3,({along,high=.1},i)=>[.1,high,along][i]),nrm:each(3,(_,i)=>i===0 ? 1 : 0),tint:each(4,(_,i)=>i===3 ? MAT.skin : 0),
    coat:each(4,()=>0),pat:each(4,()=>0),surf:each(4,()=>.5),
    skinIndex:Uint16Array.from(each(4,({by},i)=>by[i]?.[0] ?? 0)),skinWeight:each(4,({by},i)=>by[i]?.[1] ?? 0)};
}

test("the back of a jaw follows the neck as much as the skin beside it, and its front only the head",()=>{
  const steps=[0,.05,.1,.15,.2,.25,.3,.35,.4,.6], follows=along=>Math.max(0,.8-2*along);
  const skin=steps.map(along=>({along,by:follows(along) ? [[NECK,follows(along)],[HEAD,1-follows(along)]] : [[HEAD,1]]}));
  const jaw=steps.map(along=>({along,by:[[JAW,1]]})), end={along:-5,by:[[NECK+1,1]]};
  const shape=shapeOf([...skin,...jaw,end]), by=(i,bone)=>[0,1,2,3].reduce((sum,k)=>sum+(shape.skinIndex[i*4+k]===bone ? shape.skinWeight[i*4+k] : 0),0);
  sort(shape,places(shape),{markSeed:1});
  steps.forEach((along,i)=>{
    const below=steps.length+i;
    assert.ok(Math.abs(by(i,NECK)-by(below,NECK))<.09,`${along} along: ${by(i,NECK).toFixed(2)} beside ${by(below,NECK).toFixed(2)}`);
    assert.ok(Math.abs([0,1,2,3].reduce((sum,k)=>sum+shape.skinWeight[below*4+k],0)-1)<1e-5,"all of a corner is moved by something");
  });
  assert.ok(by(steps.length,NECK)>.3);
  assert.equal(by(2*steps.length-1,JAW),1);
});
