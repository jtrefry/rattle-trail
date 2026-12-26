// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Whoever walks under a Pacer looks at its legs from an arm's length away, from
// behind and from in front. Skin that faces inward looks nearly right from
// behind, and like an empty trouser leg from in front.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { makeLegs } from "../src/client/worlds/legs.ts";

const LOOK={hips:[[1.2,4.35,0],[-1.2,4.35,1.9]],thigh:2.2,shin:2.05,thick:[.52,.27,.29,.255,.17],foot:.34,skin:0x6e4a52,band:0x40262f,sole:0x33202a};
const plain=new THREE.MeshStandardMaterial(), claw={shape:new THREE.BoxGeometry(.1,.1,.2),look:plain,many:3};
/** Both legs, with one foot on the ground and one as high as it goes, or the other way round. */
function legs(fine,up) {
  const made=makeLegs(LOOK,plain,claw,fine);
  made.bend([{x:1.85,y:.42*up,z:-.6,up},{x:-1.85,y:.42*(1-up),z:2.5,up:1-up}],0);
  return made.object.children[0].geometry;
}

test("the skin of a leg faces outward all over",()=>{
  const a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3(), way=new THREE.Vector3();
  for (const fine of [true,false]) for (const up of [0,1]) {
    const shape=legs(fine,up), {position,normal}=shape.attributes, faces=shape.index;
    let inward=0;
    for (let i=0;i<faces.count;i+=3) {
      const [p,q,r]=[0,1,2].map(k=>faces.getX(i+k));
      a.fromBufferAttribute(position,p); b.fromBufferAttribute(position,q).sub(a); c.fromBufferAttribute(position,r).sub(a);
      way.fromBufferAttribute(normal,p).add(new THREE.Vector3().fromBufferAttribute(normal,q)).add(new THREE.Vector3().fromBufferAttribute(normal,r));
      const side=b.cross(c);
      if (side.length()>1e-7 && side.dot(way)<0) inward++;
    }
    assert.equal(inward,0,`${inward} of ${faces.count/3} faces`);
  }
});

test("a leg is closed all over, at the hip and below the foot",()=>{
  const shape=legs(true,1), {position}=shape.attributes, faces=shape.index, name=i=>[position.getX(i),position.getY(i),position.getZ(i)].map(one=>one.toFixed(4)).join();
  const edges=new Map();
  for (let i=0;i<faces.count;i+=3) {
    const three=[0,1,2].map(k=>name(faces.getX(i+k)));
    if (new Set(three).size<3) continue;
    three.forEach((from,k)=>{ const edge=[from,three[(k+1)%3]].sort().join("|"); edges.set(edge,(edges.get(edge) ?? 0)+1); });
  }
  // Every edge has a face on both of its sides.
  const open=[...edges].filter(([,many])=>many===1).map(([edge])=>Number(edge.split(",")[1]).toFixed(1));
  assert.ok(edges.size>1000 && !open.length,`open at ${[...new Set(open)].join(", ")} meters`);
});
