// SPDX-License-Identifier: MIT

// What a player's snake is told on Vesper, and how somebody who ran out of air
// gets up again.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as THREE from "three";

globalThis.window ??= {};
const { warmth }=await import("../src/client/heat.ts");
const { isDown, lies, startsOver }=await import("../src/client/down.ts");

test("the gauge for heat has words for all that a snake can do about it",()=>{
  assert.deepEqual(warmth(1,false)[0],"Full of sun");
  assert.match(warmth(.1,true).join(),/Warming up.*Stay/);
  assert.match(warmth(.6,true).join(),/Lie still/);
  assert.match(warmth(.1,false).join(),/Stiff.*stone/);
  assert.notDeepEqual(warmth(.3,false),warmth(.8,false));
});

test("the page knows the same stones, and calls the same heat stiff, as the server",()=>{
  const numbers=text=>[...text.matchAll(/-?\d+(?:\.\d+)?/g)].map(([number])=>+number), read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
  const server=read("../server/src/game/worlds/vesper/visitor.rt"), stones=server.match(/STONES: \[Pt; \d+\] = \[(.*)\];/)[1], page=read("../src/client/worlds/vesper/lair.ts").match(/STONES=\[(.*)\] as const/)[1];
  assert.deepEqual(numbers(page),numbers(stones));
  assert.equal(+read("../src/client/heat.ts").match(/STIFF=(\.\d+)/)[1],+server.match(/STIFF: f64 = (0\.\d+)/)[1]);
});

/** Somebody who can fall and walk, as simply as the mixer allows. */
function somebody() {
  const group=new THREE.Group(), mixer=new THREE.AnimationMixer(group), clip=name=>new THREE.AnimationClip(name,2,[new THREE.VectorKeyframeTrack(".position",[0,2],[0,0,0,0,0,0])]);
  const [fall,idle,walk,run]=["fall","idle","walk","run"].map(name=>mixer.clipAction(clip(name)));
  fall.setLoop(THREE.LoopOnce,1); fall.clampWhenFinished=true;
  for (const action of [idle,walk,run]) action.play();
  return {group,mixer,fall,idle,walk,run,contact:null,fallen:false};
}
/** As the page does it: once they are down, the fall plays. */
function draw(actor,person,seconds) {
  let down=false;
  for (let t=0;t<seconds;t+=1/30) {
    down=isDown(actor,person);
    if (down && !actor.fallen) { actor.fallen=true; for (const action of [actor.idle,actor.walk,actor.run]) action.fadeOut(.18); actor.fall.reset().play(); }
    actor.mixer.update(1/30);
  }
  return down;
}

test("whoever is only out of air gets up again, and walks as before",()=>{
  const actor=somebody(), lying={bites:1,fallAge:200,x:0,z:0}, well={bites:1,x:0,z:0};
  assert.ok(lies(lying) && !lies(well));
  assert.ok(draw(actor,lying,3) && actor.fallen && actor.dry);
  assert.ok(!startsOver(actor,well),"the same body gets up");
  assert.ok(draw(actor,well,1),"not in one jump");
  assert.ok(!draw(actor,well,3) && !actor.fallen);
  assert.ok(actor.idle.isRunning() && actor.idle.enabled && !actor.fall.isRunning());
  // It can happen again.
  assert.ok(draw(actor,lying,1) && actor.fall.time>.5);
});

test("whoever was carried home, or begins again after three bites, stands there at once",()=>{
  const dry=somebody();
  draw(dry,{bites:0,fallAge:0,x:0,z:0},2);
  assert.ok(startsOver(dry,{bites:0,x:-6000,z:0}));
  const bitten=somebody();
  draw(bitten,{bites:3,x:0,z:0},2);
  assert.ok(!startsOver(bitten,{bites:3,x:0,z:0}) && startsOver(bitten,{bites:0,x:0,z:0}));
});
