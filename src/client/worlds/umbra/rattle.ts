// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The light in the rattles of Umbra. Living things glow in the hollow rings.
import * as THREE from "three";
import { ringsOf } from "../../../snake-model/rattle.ts";
import type { TrailAnimal } from "../../animal.ts";
import { skinOf } from "../../snake-skin.ts";

/** A round spot with a soft edge, for breath and for light. */
function softSpot() {
  const wide=32, dots=new Uint8Array(wide*wide*4);
  for (let v=0;v<wide;v++) for (let u=0;u<wide;u++) {
    const away=Math.hypot(u-(wide-1)/2,v-(wide-1)/2)/(wide/2);
    dots.set([255,255,255,255*Math.max(0,1-away)**1.6],4*(v*wide+u));
  }
  const spot=new THREE.DataTexture(dots,wide,wide);
  spot.magFilter=spot.minFilter=THREE.LinearFilter;
  spot.needsUpdate=true;
  return spot;
}
export const SOFT=softSpot();
/** Every rattle here shines by the same light: its color, and how much of the horn it covers (scales.ts). `beat` keeps them together. In a drawing it is lit. */
const shine={value:[.25,1,.72,.7]};
/** And has a glow around it, all of them in one drawing. */
const MOST=64, spots=new THREE.BufferAttribute(new Float32Array(3*MOST),3).setUsage(THREE.DynamicDrawUsage);
const halo=new THREE.PointsMaterial({map:SOFT,color:0x2dffb4,size:1.3,toneMapped:false,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending});
export const halos=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",spots),halo);
halos.frustumCulled=false;
halos.renderOrder=2;
/** Where the middle of each rattle is, or null while nobody can see it. */
const rattles=new Set<(to: THREE.Vector3)=>THREE.Vector3 | null>(), place=new THREE.Vector3();

/** How dark it is, and how far through the beat, both from 0 to 1. */
export function beat(dark: number,share: number) {
  const bright=.75+.25*share+.25*dark;
  // Never quite out, by day or by night.
  shine.value=[.25*bright,bright,.72*bright,.4+.55*dark];
  halo.opacity=(.1+.75*dark)*(.75+.25*share);
  let many=0;
  for (const middle of rattles) { const at=many<MOST && middle(place); if (at) spots.setXYZ(many++,at.x,at.y,at.z); }
  spots.needsUpdate=true;
  halos.geometry.setDrawRange(0,many);
}

const seen=(one: THREE.Object3D | null): boolean=>!one || one.visible && seen(one.parent);

/** Light the rattle that this snake has. */
export function lightRattle(animal: TrailAnimal) {
  const {uniforms}=skinOf(animal).material, [near=0,high=0,unit=0]=uniforms.uRattle!.value as number[], bones=animal.render.skeleton.bones;
  uniforms.uGlow=shine;
  // The library keeps these beside its skeleton, under a shorter name.
  const {inverses}=animal.render.skeleton as unknown as { inverses: THREE.Matrix4[] }, last=bones.findLastIndex(bone=>/^spine\d+$/.test(bone.name)), tail=bones[last], bind=inverses[last];
  if (!tail || !bind) return;
  const middle=new THREE.Vector3(0,high,near-ringsOf(Number(animal.params.rattleSegs) || 1).starts.at(-1)!*unit/2).applyMatrix4(bind);
  const mine=(to: THREE.Vector3)=>animal.object.parent && seen(animal.object) ? to.copy(middle).applyMatrix4(tail.matrixWorld) : null, dispose=animal.dispose;
  rattles.add(mine);
  animal.dispose=function () { rattles.delete(mine); dispose.call(this); };
}
