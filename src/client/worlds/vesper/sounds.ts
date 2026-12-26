// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What Vesper sounds like when nobody says anything. The wind goes by in the
// same gusts that bend the straw. The river runs, and stops. Ice sings while it
// grows, and cracks before it goes.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Now, Sound } from "../painter.ts";
import { gustAt } from "../wind.ts";
import { frozen, half, hours, inTarn, middle, POOL, TAKES, TARN, X } from "./river.ts";

const right=new THREE.Vector3();
/** Where a sound comes from, from -1 on the left of the picture to 1 on its right. */
export function side({camera}: Now,x: number,z: number) {
  right.setFromMatrixColumn(camera.matrixWorld,0);
  const dx=x-camera.position.x, dz=z-camera.position.z;
  return .8*(right.x*dx+right.z*dz)/Math.max(4,Math.hypot(dx,dz));
}

/** The nearest water: where it is, how far away, and whether it runs. */
function water(x: number,z: number) {
  let best={x:TARN.x,z:TARN.z,away:Infinity,runs:false};
  for (let east=-200;east<=402;east+=6) {
    if (Math.abs(X+east-x)>40) continue;
    const away=Math.max(0,Math.hypot(X+east-x,middle(east)-z)-half(east));
    if (away<best.away) best={x:X+east,z:middle(east),away,runs:true};
  }
  const tarn=inTarn(x,z)>.3 ? 0 : Math.max(0,Math.hypot((x-TARN.x)/TARN.long,(z-TARN.z)/TARN.wide)-1)*18;
  if (tarn<best.away) best={x:TARN.x,z:TARN.z,away:tarn,runs:false};
  return best;
}

export function sounds(sound: Sound) {
  let next=0, dripped=0, count=0, was=NaN;
  return (now: Now)=>{
    const {x,z}=now.focus, phase=now.there.phase, blows=gustAt(x,z), east=x-X;
    // It has sand in it in the west, and nothing at all to stop it in the east.
    const cold=rise(60,300,east), hot=rise(60,300,-east);
    sound.keep("wind",(.010+.030*blows)*(1+.5*cold),230+190*blows+90*cold,.7,.25);
    sound.keep("whine",.012*rise(.55,1.3,blows)*(.35+cold),620+420*blows,7,-.3);
    if (hot) sound.keep("sand",.014*hot*blows,3100,.8,.1);

    const near=water(x,z), at=near.x-X, loud=(1-rise(0,near.runs ? 26 : 12,near.away))**2, ice=frozen(at,phase), {day,light,dark}=hours(at,phase), pan=side(now,near.x,near.z);
    if (loud>0) {
      const open=1-rise(.15,.5,ice), wide=near.runs ? .4+.6*rise(1,5,half(at)) : .12;
      // What still runs under the ice can be heard through it.
      sound.keep("river",(.045*open+.006*Number(near.runs)*Number(ice>.4))*wide*loud,open>.3 ? 520 : 240,.7,pan);
      sound.keep("ripples",.020*open*wide*loud,1500+260*Math.sin(now.time*1.3),1.1,pan);
      if (near.runs && open>.4 && (dripped-=now.dt)<0) {
        dripped=.12+.5*speck(++count,3);
        const hz=380+520*speck(count,5);
        sound.tone(hz,.07,.010*loud*open,"sine",hz*1.7);
      }
    }
    // Seconds until something in the ice gives: often while it grows and while it goes, and now and then in between.
    if (ice>.05 && loud>.02) {
      const busy=day ? 1-rise(TAKES,2.4*TAKES,light) : 1-.86*rise(TAKES,4*TAKES,dark);
      if ((next-=now.dt)<0) {
        const roll=speck(++count,7), again=speck(count,8);
        next=(day ? .35 : 1.4)+(day ? 1.6 : 7)*again/Math.max(.12,busy);
        if (day) {
          // A dry crack, and what falls after it.
          sound.rustle(.05,.22*loud,1900+1800*roll);
          sound.tone(140+90*roll,.16,.10*loud,"triangle",60);
          sound.rustle(.22,.05*loud,3800,.05);
        } else {
          // High notes run through ice faster than low ones, so far off a crack is a chirp that falls.
          const high=1500+1300*roll;
          sound.tone(high,.55,.030*loud,"sine",130+60*roll);
          sound.tone(high*.98,.75,.016*loud,"sine",110+60*roll,.09);
        }
      }
      // The moment when it begins to carry.
      if (was<TAKES && dark>=TAKES && dark<TAKES+3) { sound.tone(74,1.6,.16*loud,"sine",58); sound.tone(311,.9,.03*loud,"triangle",233,.05); }
    }
    was=dark;
    // Somebody is always drinking at the last pool.
    const pool=1-rise(3,16,Math.hypot(x-POOL.x,z-POOL.z));
    if (pool>0) sound.keep("sips",.012*pool*(.5+.5*Math.sin(now.time*5)*Math.sin(now.time*1.7)),900,2,side(now,POOL.x,POOL.z));
  };
}
