// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { takeBite, footing, staggerStep, imbalance } from "../src/balance.js";
import { showStagger, balanceBones, restoreBalance } from "../src/client/stagger.js";

test("the second bite brings earlier, longer, less predictable changes of direction",()=>{
  const player={bites:0};
  const high=n=>n-1;
  const low=()=>0;
  assert.equal(footing(player,0,low),null);
  takeBite(player,0,1500,high);
  assert.equal(footing(player,1300,low),null);
  const firstAt=player.nextStagger;
  footing(player,firstAt,high);
  const firstDuration=player.stagger.duration;
  const first=footing(player,firstAt+firstDuration/2,high);
  assert.ok(first.angle>0 && first.angle<.15);
  const later=player.nextStagger;
  assert.equal(footing(player,firstAt+firstDuration+10,high),null);
  takeBite(player,later,1500,low);
  const secondAt=player.nextStagger;
  assert.ok(secondAt-later<firstAt);
  footing(player,secondAt,low);
  const mid=secondAt+player.stagger.duration/2;
  const second=footing(player,mid,low);
  assert.ok(second.angle<0 && Math.abs(second.angle)>2*first.angle);
  assert.ok(player.stagger.duration>firstDuration);
  assert.deepEqual(footing(player,mid,high),second);
  assert.ok(second.pace<first.pace && second.pace>.5);
  const next=player.nextStagger;
  footing(player,next,high);
  assert.ok(footing(player,next+300,high).angle>0);
  assert.deepEqual(staggerStep(0,0,first),{dx:0,dz:0});
  assert.ok(imbalance(player.stagger,next+300)>0);
  player.water="swim";
  assert.equal(footing(player,next+300,high),null);
});

test("balancing the torso and arms leaves the feet planted and never accumulates tilt",()=>{
  const group=new THREE.Group();
  const model=new THREE.Group();
  group.add(model);
  const parts=["Spine1","Neck","L_UpperArm","R_UpperArm","L_Foot"].map(name=>{
    const bone=new THREE.Bone();
    bone.name="Bip01_"+name;
    model.add(bone);
    return bone;
  });
  const actor={group,balanceBones:balanceBones(model)};
  const person={bites:1,stagger:{at:0,duration:1000,side:1,force:1}};
  const rest=parts.map(b=>b.quaternion.clone());
  showStagger(actor,person,500,false);
  const first=parts[0].quaternion.angleTo(rest[0]);
  restoreBalance(actor);
  person.bites=2;
  for (let n=0;n<90;n++) {
    showStagger(actor,person,500,false);
    assert.ok(parts[0].quaternion.angleTo(rest[0])>first);
    assert.ok(parts[2].quaternion.angleTo(rest[2])>0);
    assert.ok(parts[4].quaternion.equals(rest[4]));
    restoreBalance(actor);
    assert.ok(parts.every((bone,i)=>bone.quaternion.equals(rest[i])));
  }
});
