// SPDX-License-Identifier: MIT

// Straw that has given up. When a tuft lets go of the ground the wind rolls it
// up with others, and it runs west, toward the sun, as everything here does
// that is not held on to. Most evenings there is one now and then. On an
// evening with a wind of its own the whole herd goes home.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { phone, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { limb } from "../props.ts";
import { evening, seconds } from "./evenings.ts";
import { flock, piece } from "./flock.ts";
import type { Passer } from "./passers.ts";

const MOST=phone ? 9 : 16, BOX=96;

/** A ball of loops, more air than straw. */
function ball() {
  const pale=new THREE.Color(0xe0b080), dark=new THREE.Color(0x6e4630), shade=new THREE.Color(), loops=phone ? 11 : 20;
  return mergeGeometries(Array.from({length:loops},(_,i)=>{
    const tilt=new THREE.Euler(6.28*speck(i,1),6.28*speck(i,2),6.28*speck(i,3)), wide=.62+.38*speck(i,4), far=2.4+2.6*speck(i,5);
    const points=Array.from({length:5},(_,k)=>{ const turn=far*k/4, r=wide*(1+.16*Math.sin(k*2.1+i)); return new THREE.Vector3(r*Math.sin(turn),r*Math.cos(turn),.24*Math.sin(k*1.7+i*3)).applyEuler(tilt).toArray(); });
    return piece(limb(points,.024,.012,3,phone ? 5 : 9),0,[0,0,0],(x,y,z)=>shade.copy(dark).lerp(pale,rise(.35,1,Math.hypot(x,y,z))));
  }))!;
}

/** How far off a ball of straw goes round something as large as a Pacer, in meters. */
const ROUND=3.4;

export function tumbling({realm,group,height,sound}: Stage,middle: number,clear: (x: number,z: number) => number) {
  const {place,done}=flock(group,"tumbleweed",ball(),new THREE.MeshLambertMaterial({vertexColors:true}),MOST), aside=new Float32Array(MOST);
  const rolled=Array.from({length:MOST},()=>0), before=Array.from({length:MOST},()=>0);
  let quiet=0;
  return ({focus,dt,still,there: {creatures}}: Now,passers: readonly Passer[])=>{
    const t=still ? 0 : seconds(), many=evening()==="straw" ? MOST : 2;
    if ((quiet-=dt)<-1) quiet=-1;
    let n=0;
    for (let i=0;i<many;i++) {
      // A gust takes hold of all of them, one after the other.
      const pace=2.1+1.5*speck(i,2), rush=t+1.6*Math.sin(t*.37+i*.35), box=(at: number,from: number)=>from+(((at-from)%BOX)+BOX)%BOX-BOX/2;
      const x=box(BOX*speck(i,3)-pace*rush+BOX/2,focus.x), from=box(BOX*speck(i,5)-.23*t+BOX/2,focus.z), z=from+aside[i]!, east=x-middle, radius=.2+.3*speck(i,6);
      const there=rise(-470,-380,east)*(1-rise(120,170,east))*clear(x,z)*(1-rise(BOX*.36,BOX*.47,Math.max(Math.abs(x-focus.x),Math.abs(z-focus.z))));
      const went=before[i]!-x;
      before[i]=x;
      if (Math.abs(went)<3) rolled[i]!+=went/radius;
      let wants=0, over=0;
      for (const one of passers) {
        const dx=x-one.x, dz=z-one.z, off=Math.hypot(dx,dz);
        if (off>2.4) continue;
        // It has no plan. It only never manages to hit anybody.
        wants+=(from-one.z<0 ? -1 : 1)*Math.max(0,radius+.5-Math.abs(from-one.z));
        over=Math.max(over,.35*(1-rise(.4,1.6,off)));
        if (one.me && off<1.8 && quiet<0) { quiet=2.4; sound.rustle(.5,.05,1500); }
      }
      // Feet as wide as a table are another matter, and it goes round those in good time.
      for (const [who,[ax,az]] of creatures.entries()) if (realm.creatures[who]==="pacer" && Math.abs(x-ax)<9 && Math.abs(from-az)<ROUND+radius) wants+=(from<az ? -1 : 1)*(ROUND+radius-Math.abs(from-az))*(1-rise(5,9,Math.abs(x-ax)));
      aside[i]!+=(wants-aside[i]!)*Math.min(1,dt*3);
      if (there<.02) continue;
      const hop=Math.abs(Math.sin(rolled[i]!*.62+i))**.7*radius*(.55+.5*speck(i,8));
      place(n++,x,height(x,z)+radius*.84+hop+over,z,Math.PI/2+.4*Math.sin(t*.3+i),radius*there,-rolled[i]!);
    }
    done(n);
  };
}
