// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where the water of Vesper is, and when it is ice. The river comes out from
// under the Listening Ice, runs toward the sun, and gets thinner all the way.
// `server/src/game/worlds/vesper/river.rt` has the same numbers, and says when
// the ice carries somebody. `water.ts` draws it.
import { noise, phone, rise } from "../painter.ts";
import type { Fine } from "../ground.ts";

/** The server's middle of Vesper, and how far from it the edge of the light goes. */
export const X=6000, REACH=240;
/** Where the river comes out of the ice, and where it ends, in meters east of the middle. */
export const SPRING=402, END=-240;
/** East of here the ice never goes. */
export const ALWAYS=.995*REACH;
/** How many seconds the light takes to go there and back, and how many the dark takes to make ice that holds. */
export const SWING=1500, TAKES=30;

/** How far east of the middle the edge of the light is, at a share of its swing. */
export const swing=(phase: number)=>REACH*Math.sin(2*Math.PI*phase);

/** How far south the middle of the river is. */
export function middle(east: number) {
  const bend=east>50 ? .00045 : .00024;
  return 150-bend*(east-50)**2+4*Math.sin(east/19+1.6)+1.3*Math.sin(east/7.2);
}
/** Half as wide as the river is: less and less, with a pool here and there. */
export function half(east: number) {
  const up=Math.min(1,Math.max(0,(east-END)/(SPRING-END)));
  return (.7+2.4*up+2.2*up*up)*(1+.2*Math.sin(east/11));
}
/** How high the water stands. It has cut itself in more deeply where it has less to spare. */
export const level=(east: number)=>-.14-.4*rise(SPRING,END,Math.min(SPRING,east))-.34*(1-rise(END,60,east));

/** The last pool, which the ground drinks from below, and the sun from above. */
export const POOL={x:X+END,z:middle(END),wide:5.6,level:level(END)};
/** As in `queue.rt`: where a hiker stands at the pool with this many ahead of them. */
export const LINE=[[2,-6.6],[3.4,-9.4],[4.4,-11.8],[5.6,-14],[7.2,-16.4],[13.2,-23.4],[15.4,-26.4]].map(([x,z])=>({x:POOL.x+x!,z:POOL.z+z!}));
/** From 0 to 1 where everybody has always waited, and nothing gets to grow. */
export function waited(x: number,z: number) {
  if (Math.hypot(x-LINE[4]!.x,z-LINE[4]!.z)>16) return 0;
  let least=9;
  for (let i=1;i<LINE.length;i++) {
    const a=LINE[i-1]!, b=LINE[i]!, dx=b.x-a.x, dz=b.z-a.z, on=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
    least=Math.min(least,Math.hypot(x-a.x-on*dx,z-a.z-on*dz));
  }
  return 1-rise(.7,1.7,least+.4*noise(x*.9,z*.9));
}
/** The tarn beside the camp, and half as long and as wide as it is. */
export const TARN={x:X-42,z:-15,long:31,wide:11.5,level:-.22};

/** From 0 to 1 on the stone in the middle of the tarn, which a breath-bell has to itself. */
export const onStone=(x: number,z: number)=>1-rise(.55,1.5,Math.hypot(x-TARN.x,(z-TARN.z)*1.2)+.3*noise(x*1.3,z*1.3));

/** How far a point is from the middle of the river, and half as wide as that is there. Null where it does not run. */
export function beside(x: number,z: number) {
  const east=x-X;
  if (east<END-1 || east>SPRING+16) return null;
  const slope=middle(east+.5)-middle(east-.5);
  return {away:Math.abs(z-middle(east))/Math.hypot(1,slope),wide:half(east),east};
}
const inPool=(x: number,z: number)=>Math.hypot(x-POOL.x,(z-POOL.z)*1.12)/POOL.wide+.14*noise(x/2.6,z/2.6);
/** From 0 on dry land to 1 in the middle of the tarn. */
export const inTarn=(x: number,z: number)=>1-rise(.7,1.12,Math.hypot((x-TARN.x)/TARN.long,(z-TARN.z)/TARN.wide)+.18*noise(x/6,z/6));

/** How near the water of the river is: 1 in it, and less and less over this many meters of its bank. */
export function bank(x: number,z: number,reach: number) {
  const river=beside(x,z), pool=(inPool(x,z)-1)*POOL.wide;
  return 1-rise(0,reach,Math.min(river ? river.away-river.wide : Infinity,pool));
}
/** Cut the bed of the river, and of the pool where it ends, into ground that is `lies` high. */
export function carve(x: number,z: number,lies: number) {
  const river=beside(x,z), round=inPool(x,z);
  if ((!river || river.away>river.wide+17) && round>4.4) return lies;
  let ground=lies, bed=Infinity;
  if (river) {
    const {away,wide,east}=river, top=level(east), rough=.5*noise(x/1.7,z/1.7)+.25*noise(x/.7,z/.7);
    // It has worn the land flat, and then its own way into that.
    ground*=rise(wide+1,wide+17,away);
    const out=(away+.35*rough)/wide, deep=.2+.15*wide;
    bed=out<1 ? top-deep*(1-out*out) : top+(out-1)*wide*(.42+.2*rough);
  }
  // The pool is all that is left of a larger one. Its old shores are still there, as steps.
  ground*=rise(1.6,4.4,round);
  const steps=(round-1)*POOL.wide, ledge=.11*(steps/1.15-Math.sin(steps/1.15*2*Math.PI)/(2*Math.PI));
  bed=Math.min(bed,round<1 ? POOL.level-.55*(1-round*round) : POOL.level+ledge);
  return Math.min(ground,bed);
}

/** Where the ground needs more points than elsewhere: along all of the river. */
export const SHORES: Fine[]=[];
SHORES.push({west:TARN.x-2.5,east:TARN.x+2.5,north:TARN.z-2.5,south:TARN.z+2.5,apart:phone ? .6 : .35});
for (let east=END-10;east<SPRING+8;east+=6) {
  const at=(k: number)=>middle(Math.max(END,east+k)), wide=half(east)+1.6+(east<END+8 ? POOL.wide : 0), apart=(phone ? .75 : .42)*(half(east)<2 ? .8 : 1);
  SHORES.push({west:X+east,east:X+east+6,north:Math.min(at(0),at(3),at(6))-wide,south:Math.max(at(0),at(3),at(6))+wide,apart});
}

/** How many seconds it has been light at a point, or dark. One of them is 0. `phase` is the clock of the world, from 0 to 1. */
export function hours(east: number,phase: number): { day: boolean; light: number; dark: number } {
  const comes=Math.asin(Math.min(1,Math.max(-1,east/REACH)))/(2*Math.PI), since=(phase-comes+2)%1, lit=.5-2*comes;
  return since<lit ? {day:true,light:since*SWING,dark:0} : {day:false,light:0,dark:(since-lit)*SWING};
}
/** From 0 for open water to 1 for ice as thick as it gets. From a half on, it carries whoever steps on it. The shader in `water.ts` asks the same. */
export function frozen(east: number,phase: number) {
  if (east>=ALWAYS) return 1;
  if (east<=END) return 0;
  const {day,light,dark}=hours(east,phase);
  return day ? .5*(1-rise(0,TAKES,light))+.5*(1-rise(0,TAKES*.6,light)) : .5*rise(0,TAKES,dark)+.5*rise(TAKES*.8,TAKES*2.4,dark);
}
/** Whether the ice carries somebody, as the server has it. */
export function carries(east: number,phase: number) {
  if (east>=ALWAYS) return true;
  if (east<=-REACH) return false;
  const {day,light,dark}=hours(east,phase);
  return day ? light<TAKES : dark>=TAKES;
}

/** How high the ice is that carries whoever walks there, or null if there is none. */
export function iceAt(x: number,z: number,phase: number): number | null {
  const east=x-X, river=beside(x,z);
  if (river && river.away<river.wide+.3 && carries(east,phase)) return level(east)+.03;
  return inTarn(x,z)>.3 && onStone(x,z)<.5 && carries(east,phase) ? TARN.level+.03 : null;
}
