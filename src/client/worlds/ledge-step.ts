// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// One step of a stair, for somebody very large: courses of cut stone, and a
// tread that stands out over them. It is worn hollow where a foot came down.
import * as THREE from "three";
import type { Ledge } from "../api.ts";
import type { LedgeLook } from "./ledge.ts";
import { between, rings, rubble, WAY } from "./ledge-rocks.ts";
import { hills, noise, phone, rise, speck } from "./painter.ts";

/** Where stones of one course can meet, along a side that goes from -1 to 1. */
const SEAMS=[-.78,-.42,-.08,.3,.7];
/** Half of the gap between two stones, along the same side. */
const GAP=.013;
const TREAD=.92;

export function step({wide,high}: Ledge,look: LedgeLook,seed: number,side: number) {
  const colors=look.layers.map(one=>new THREE.Color(one)), dust=new THREE.Color(look.top), quarter=Math.PI/2;
  // The courses, from the ground up. The last one is the tread.
  const under=high-TREAD, courses=[0,.6,.6+(under-.6)*.36,.6+(under-.6)*.7,under,high];
  /** Which side this is on, and where along it. */
  const along=(turn: number)=>{ const off=between(turn,side), face=Math.round(off/quarter); return {face:(face+4)%4,u:Math.tan(off-face*quarter)}; };
  // A square with its corners cut, so that nobody walks through one.
  const square=(turn: number)=>{ const c=Math.abs(Math.cos(turn-side)), s=Math.abs(Math.sin(turn-side)); return Math.min(1/Math.max(c,s),1.68/(c+s)); };
  const seams=(course: number)=>course===courses.length-2 ? [-.42,.3] : SEAMS.filter((_,i)=>(i+course)%2===0);
  /** How deep in a gap this is, from 0 to 1, and which stone it is on. */
  const stone=(turn: number,course: number)=>{
    const {face,u}=along(turn), all=seams(course);
    const gap=Math.max(0,...all.map(at=>1-Math.max(0,Math.abs(u-at)-GAP)/GAP/1.4));
    return {gap,which:face*7+course*31+all.filter(at=>u>at).length,u,face};
  };
  const near=(turn: number)=>1-rise(.13,.27,Math.abs(between(turn,side)));
  const rows=courses.slice(1).flatMap((to,course)=>{
    const low=courses[course]!, tall=to-low;
    return [0,.035/tall,.12,.34,.62,.88,1-.035/tall].map(part=>({y:low+tall*part,part,course,gap:part===0}));
  });
  rows.push({y:high-.012,part:1,course:courses.length-2,gap:false});
  const reach=(turn: number,{y,part,course,gap}: typeof rows[number])=>{
    const tread=course===courses.length-2, one=stone(turn,course), worn=near(turn), x=Math.sin(turn)*wide, z=Math.cos(turn)*wide;
    let out=.2+(course===0 ? .13 : tread ? .2 : .05*(speck(one.which,seed)-.5));
    // Its front edge is round, and stones lose their corners first.
    out-=tread ? .16*Math.max(0,(part-.55)/.45)**2+.05*Math.max(0,1-part/.12) : .035*(Math.abs(part-.5)*2)**8;
    out-=.05*Math.max(0,noise(turn*17+seed,y*3.1)-.25)+.035*hills(x*1.4+seed,z*1.4+y*1.7,2);
    if (gap && !tread) out-=.07;
    out-=.08*one.gap;
    // A corner of the tread is gone. It lies in the grass now.
    const broken=tread ? Math.max(0,1-Math.abs(between(turn,side+2.36))/.34) : 0;
    out-=.62*broken**.7*(.7+.3*noise(turn*11,y*2));
    out=out*(1-worn)+worn*(WAY-(gap ? .03 : 0)-.02*one.gap);
    return {out:wide*(square(turn)-1)+wide+out,one,worn,broken};
  };
  const color=(shade: THREE.Color,turn: number,row: typeof rows[number])=>{
    const {one,worn,broken}=reach(turn,row), {y,part,course,gap}=row;
    shade.copy(colors[one.which%colors.length]!).multiplyScalar(1.3+.22*speck(one.which,seed+3)+.12*noise(turn*15,y*4));
    shade.multiplyScalar(1-.62*Math.max(one.gap,gap ? 1 : 0)*(1-.4*worn));
    // Dark under the tread, where it is wet in winter, and at the foot, where the grass leans on it.
    if (course===courses.length-3) shade.multiplyScalar(1-.45*rise(.5,1,part));
    shade.multiplyScalar(1-.3*Math.max(0,.2+noise(turn*9+seed,y*.35))*(1-worn)*rise(0,1.4,high-y));
    shade.multiplyScalar(1-.35*Math.max(0,1-y/.9));
    shade.lerp(dust,.45*worn*(.5+.5*noise(turn*30,y*1.4))+.4*broken);
  };
  // Closer together at every gap, and at the corners.
  const steps=phone ? 6 : 11, places=[...SEAMS.flatMap(at=>[at-2.2*GAP,at-GAP,at+GAP,at+2.2*GAP]),...Array.from({length:steps*2+1},(_,i)=>-1+i/steps),-.67,.67].filter(u=>u>-1).sort((a,b)=>a-b);
  const turns=[0,1,2,3].flatMap(face=>places.map(u=>face*quarter+Math.atan(u)));
  const first=turns[0]!, at=(i: number)=>{ const n=turns.length; return side+2*Math.PI+(i<n ? turns[i]! : first+2*Math.PI); };
  const last=rows.at(-1)!, count=rows.length;
  const wall=rings(count,turns.length,(turn,row)=>{
    const one=rows[row];
    return one ? [reach(turn,one).out,one.y] : [wide-.3,high-.25];
  },(shade,turn,_,__,row)=>color(shade,turn,rows[Math.min(row,count-1)]!),{crease:.55,at});
  const inward=[0,.03,.1,.115,.13,.3,.5,.7,.86,1];
  const floor=rings(inward.length-1,turns.length,(turn,row)=>{
    const out=(reach(turn,last).out-.01)*(1-inward[row]!), off=between(turn,side), x=out*Math.sin(off), z=out*Math.cos(off);
    // One foot, many times, in the middle of the front.
    const hollow=Math.max(0,1-Math.hypot(x/2.1,(z-wide*.62)/1.5));
    return [out,high-(row ? 0 : .03)-(row===3 ? .02 : 0)-.07*hollow*hollow+.012*hills(x*1.6+seed,z*1.6,2)];
  },(shade,turn,_,out,row)=>{
    const off=between(turn,side), x=out*Math.sin(off), z=out*Math.cos(off);
    shade.copy(dust).multiplyScalar((1.05+.22*hills(x*.8+seed,z*.8,3)+.12*Math.max(0,1-Math.hypot(x/2.1,(z-wide*.62)/1.5)))*(row===3 ? .6 : 1));
  },{flat:true,at});
  const fallen=rubble(phone ? 12 : 20,seed,look,i=>{
    // The corner itself, and what came down with it.
    const turn=side+2.36+(i ? 1.5*(speck(i,seed+30)-.5) : 0), size=i ? .12+.4*speck(i,seed+31)**3 : 1.05, out=wide*1.2+.4+size*.4+(i ? 1.3*speck(i,seed+32)**2 : .3);
    return [out*Math.sin(turn),out*Math.cos(turn),size];
  });
  return [wall,floor,fallen];
}
