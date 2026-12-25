// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The ring at Cedar Run, late in the night, when nobody is talking. Eleven
// stones hum one low note. The marks on them light up in turn, and the dust on
// the floor finds the places where the note is still, as dust does.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import { RING_STONES } from "../props.ts";
import { playing } from "../scene.ts";
import type { Build } from "./setting.ts";

/** D, two octaves under the middle one, and what a small speaker can play of it. */
const LOW=73.4;
const GRAINS=720;

/** The nearest place to `r` where the note does not move the floor, along the direction `turn`. */
function quiet(r: number,turn: number) {
  let best=9;
  for (const [mean,wave] of [[.62,.05],[1.18,.2],[1.86,-.24],[2.3,.04]] as const) {
    const line=mean+wave*Math.cos(RING_STONES*turn);
    if (Math.abs(line-r)<Math.abs(best-r)) best=line;
  }
  return best;
}

export const ring: Build=(_,{sound})=>{
  const object=new THREE.Group(), one=new THREE.Object3D(), tone=new THREE.Color();
  const marks=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.082),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),RING_STONES*3);
  for (let i=0;i<RING_STONES;i++) for (let k=0;k<3;k++) {
    const turn=2*Math.PI*i/RING_STONES, tall=1.3+.5*speck(i,3);
    one.position.set(2.71*Math.sin(turn),tall*(.35+.17*k)-.05,2.71*Math.cos(turn));
    one.scale.set(1,1.4,1);
    one.updateMatrix();
    marks.setMatrixAt(i*3+k,one.matrix);
  }
  const dust=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.011),new THREE.MeshStandardMaterial({color:0xe2cfa4,roughness:1}),GRAINS);
  dust.receiveShadow=true;
  object.add(marks,dust);
  let next=0, stone=0, settled=0;
  return {object,reach:26,move(now) {
    const scene=playing(now,"ring-hum"), near=1-rise(6,7.6,now.away), loud=scene ? rise(0,2.5,scene.age)*scene.ending(3)*near : 0;
    marks.visible=loud>.01;
    settled=scene ? Math.max(settled,rise(1,7,scene.age)*near) : Math.max(0,settled-now.dt*.06);
    dust.visible=settled>.02;
    if (loud>.01) {
      for (let i=0;i<RING_STONES;i++) {
        const sings=now.still ? .6 : .28+.72*Math.max(0,Math.cos((scene!.age*.5-i/RING_STONES)*2*Math.PI))**3;
        tone.setHex(0xffa53c).multiplyScalar(1.7*loud*sings);
        for (let k=0;k<3;k++) marks.setColorAt(i*3+k,tone);
      }
      marks.instanceColor!.needsUpdate=true;
      // Each stone has the note a very little different, so that together they beat.
      if ((next-=now.dt)<0) {
        next=.36;
        stone=(stone+4)%RING_STONES;
        const hz=LOW*(1+.007*(speck(stone,5)-.5));
        sound.tone(hz,1.9,.085*loud,"sine",hz);
        sound.tone(hz*2,1.9,.05*loud,"triangle",hz*2);
        sound.tone(hz*3,1.6,.012*loud,"sine",hz*3);
      }
    }
    if (dust.visible) {
      for (let i=0;i<GRAINS;i++) {
        const turn=speck(i,1)*2*Math.PI, r0=.25+2.1*Math.sqrt(speck(i,2)), r=THREE.MathUtils.lerp(r0,quiet(r0,turn)+.045*(speck(i,4)-.5),settled*(.86+.14*speck(i,6)));
        // Wherever the floor still moves, they hop.
        const hop=now.still ? 0 : loud*Math.min(1,Math.abs(r-quiet(r,turn))*5+.12)*Math.abs(Math.sin(now.time*(31+9*speck(i,7))+i));
        one.position.set(r*Math.sin(turn),.028+.05*hop,r*Math.cos(turn));
        one.rotation.set(i,i*2.1+hop,i*.7);
        one.scale.setScalar(Math.min(1,settled*4)*(.6+.9*speck(i,8)));
        one.updateMatrix();
        dust.setMatrixAt(i,one.matrix);
      }
      dust.instanceMatrix.needsUpdate=true;
    }
  }};
};
