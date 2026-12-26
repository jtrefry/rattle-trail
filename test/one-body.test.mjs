// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A creature that is drawn as one skin must stand and move exactly as it did
// when it was a heap of pieces.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { oneBody } from "../src/client/worlds/one-body.ts";
import { lostAt } from "../src/client/worlds/haze.ts";

/** A body, a head on it, and a leg. Every piece is moved, turned, or stretched. */
function creature() {
  const object=new THREE.Group(), body=new THREE.Group(), head=new THREE.Group(), leg=new THREE.Group(), hide=new THREE.MeshStandardMaterial({color:0x806040});
  const put=(parent,shape,x,y,z)=>{ const mesh=new THREE.Mesh(shape,hide); mesh.position.set(x,y,z); parent.add(mesh); return mesh; };
  put(body,new THREE.BoxGeometry(2,1,3),0,2,0).scale.set(1,.5,1.2);
  put(head,new THREE.BoxGeometry(.5,.5,.5),0,.2,.3).rotation.x=.4;
  put(leg,new THREE.BoxGeometry(.2,1.5,.2),.1,-.75,0);
  head.position.set(0,2.4,1.8); leg.position.set(.8,1.6,-1);
  body.add(head); object.add(body,leg);
  return {object,head,leg,body};
}
const move=({object,head,leg,body})=>{ head.rotation.x=.3; leg.rotation.x=-.5; body.position.y=.12; object.position.set(6100,1.5,-40); object.rotation.y=2; object.updateMatrixWorld(true); };
/** Where every corner of it is in the world, in the order that the pieces were made. */
function corners(object) {
  const all=[];
  object.traverse(one=>{ if (one.isMesh) for (let i=0;i<one.geometry.attributes.position.count;i++) all.push(one.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(one.matrixWorld)); });
  return all;
}

test("one skin over bones stands where all the pieces stood, however it moves",()=>{
  const plain=creature(), whole=creature();
  oneBody(whole.object);
  let meshes=0;
  whole.object.traverse(one=>{ if (one.isMesh) meshes++; });
  assert.equal(meshes,1);
  for (const one of [plain,whole]) move(one);
  const was=corners(plain.object), is=corners(whole.object);
  assert.equal(is.length,was.length);
  was.forEach((at,i)=>assert.ok(at.distanceTo(is[i])<1e-3,`corner ${i} is ${at.distanceTo(is[i])} meters off`));
});

test("what is tall is lost in the haze later than what lies on the ground",()=>{
  const light={haze:[34,142],mist:.6};
  assert.ok(lostAt(light,0)<lostAt(light,8) && lostAt(light,8)<lostAt(light,20));
  assert.equal(lostAt({haze:[34,142]},3),142);
});

test("whatever the haze has taken, up to the height that was asked for, is all gone",()=>{
  // The sum that the shader does for each dot. See `fog_fragment` in haze.ts.
  const soft=x=>{ const t=Math.max(0,Math.min(1,(x+1)/14)); return t*t*(3-2*t); }, hazy=(away,y,mist)=>away*(1+mist*(.45-.75*soft(y)));
  assert.match(THREE.ShaderChunk.fog_fragment,/away\*mix\(1\.,1\.45-\.75\*smoothstep\(-1\.,13\.,high\),airMist\.y\)/);
  for (const mist of [0,.3,.6,1]) for (const high of [-2,1,6,18,40]) for (let y=-6;y<=high;y+=.5) {
    const light={haze:[34,142],mist};
    assert.ok(hazy(lostAt(light,high),y,mist)>=141.999,`something ${y} meters up shows, with mist ${mist}`);
  }
});
