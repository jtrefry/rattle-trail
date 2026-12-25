// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The rules of the air gauge test: a flat world, a light line that moves, air,
// and the way home. Nothing here draws, so measure.mjs can play it too.

export interface Point { x: number; z: number }

/** 1,200 m from end to end. The ring is in the middle. */
export const WORLD={west:-600,east:600,north:-120,south:120};
export const RING: Point={x:0,z:0};
/** The air is free this close to the ring. */
export const CAMP=12;
/** Meters a second. */
export const TRAIL_PACE=5.5, OPEN_PACE=3.4, RUN=1.45;
/** Seconds of air. */
export const TANK=150, TANKS=2;
/** A bell gives a quarter of a tank. */
export const BELL=TANK/4;
/** The light line rocks across and back once in this many seconds. */
export const YEAR=25*60;
const SWING=260;
/** Past these it is too hot or too cold, and air goes twice as fast. */
export const HOT=-450, COLD=450;

/** Winding trails, each from the ring to a far end. */
export const TRAILS: Point[][]=[
  [[0,0],[-70,30],[-150,18],[-230,-32],[-320,-20],[-400,44],[-500,30],[-590,0]],
  [[0,0],[60,-34],[150,-40],[240,20],[330,36],[420,-24],[510,-30],[590,8]],
  [[-150,18],[-190,86],[-290,100],[-400,44]],
  [[150,-40],[200,-96],[310,-90],[420,-24]],
].map(trail=>trail.map(([x,z])=>({x:x!,z:z!})));

/** A river from north to south, and the two places to ford it. */
export const RIVER={x:270,half:7};
export const FORDS=[29,-92];

/** Two rows of bells beside each trail. */
export const BELLS: Point[]=[-470,-390,-300,-215,-130,-60,55,130,205,330,400,480].map((x,i)=>({x,z:trailAt(x)+(i%2 ? 11 : -11)}));

function trailAt(x: number) {
  const trail=TRAILS[x<0 ? 0 : 1]!;
  for (let i=1;i<trail.length;i++) {
    const a=trail[i-1]!, b=trail[i]!;
    if ((x-a.x)*(x-b.x)<=0) return a.z+(b.z-a.z)*(x-a.x)/(b.x-a.x);
  }
  return 0;
}

/** Where the light ends, `t` seconds in. West of it is day. */
export const lightLine=(t: number)=>SWING*Math.sin(2*Math.PI*t/YEAR);

/** When the light line last crossed `x`, or null if it never has. */
export function lastCrossing(x: number,t: number) {
  if (Math.abs(x)>SWING) return null;
  const up=Math.asin(x/SWING)*YEAR/(2*Math.PI), down=YEAR/2-up;
  const last=Math.max(...[up,down].map(at=>at+YEAR*Math.floor((t-at)/YEAR)));
  return last<0 ? null : last;
}

/** A bell is full once the line has crossed it since it was last used. */
export function bellFull(bell: Point,used: number,t: number) {
  // The outer bells are beyond the line, and fill slowly by themselves.
  const crossed=lastCrossing(bell.x,t);
  return Math.abs(bell.x)>SWING ? t-used>YEAR/4 : crossed!==null && crossed>used;
}

function toSegment(p: Point,a: Point,b: Point) {
  const dx=b.x-a.x, dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);
}
export const onTrail=(p: Point)=>TRAILS.some(trail=>trail.some((b,i)=>{
  const a=trail[i-1];
  return a && p.x>Math.min(a.x,b.x)-3 && p.x<Math.max(a.x,b.x)+3 && toSegment(p,a,b)<3;
}));
export const wet=(p: Point)=>Math.abs(p.x-RIVER.x)<RIVER.half && !FORDS.some(z=>Math.abs(p.z-z)<5);
export const harsh=(p: Point)=>p.x<HOT || p.x>COLD;

/** Ground nobody can stand on. */
export const blocked=(p: Point)=>p.x<WORLD.west || p.x>WORLD.east || p.z<WORLD.north || p.z>WORLD.south || wet(p);

// ---- The way home ----

const CELL=4, COLS=(WORLD.east-WORLD.west)/CELL, ROWS=(WORLD.south-WORLD.north)/CELL;
const middle=(i: number): Point=>({x:WORLD.west+(i%COLS+.5)*CELL,z:WORLD.north+(Math.floor(i/COLS)+.5)*CELL});
const cellAt=(p: Point)=>Math.max(0,Math.min(ROWS-1,Math.floor((p.z-WORLD.north)/CELL)))*COLS+Math.max(0,Math.min(COLS-1,Math.floor((p.x-WORLD.west)/CELL)));

/** Seconds of air to cross a meter here. */
const toll=(p: Point)=>(harsh(p) ? 2 : 1)/(onTrail(p) ? TRAIL_PACE : OPEN_PACE);

/** Seconds of air from each cell to the ring, found from the ring outward. */
const HOME=(()=>{
  const cost=Float64Array.from({length:COLS*ROWS},(_,i)=>{
    // A cell is as slow as its slowest part, and shut if any part of it is.
    const {x,z}=middle(i);
    const parts=[-1,0,1].flatMap(dx=>[-1,0,1].map(dz=>({x:x+dx*CELL*.45,z:z+dz*CELL*.45})));
    return parts.some(blocked) ? Infinity : Math.max(...parts.map(toll));
  });
  const home=new Float64Array(COLS*ROWS).fill(Infinity), open=new Set([cellAt(RING)]);
  home[cellAt(RING)]=0;
  for (let round=[...open];round.length;round=[...open]) {
    open.clear();
    for (const i of round) for (const dx of [-1,0,1]) for (const dz of [-1,0,1]) {
      const x=i%COLS+dx, z=Math.floor(i/COLS)+dz, j=z*COLS+x;
      if (x<0 || z<0 || x>=COLS || z>=ROWS || cost[j]===Infinity) continue;
      // A step across a corner is as slow as the cells beside it, or shut.
      const next=home[i]!+CELL*Math.hypot(dx,dz)*Math.max(cost[i]!,cost[j]!,cost[i+dx]!,cost[i+dz*COLS]!);
      if (next<home[j]!-1e-9) { home[j]=next; open.add(j); }
    }
  }
  return home;
})();

/** Up to nine cells around `p` that can be reached from it. */
function around(p: Point) {
  const at=cellAt(p), col=at%COLS;
  return [-1,0,1].flatMap(dx=>[-1,0,1].map(dz=>[dx,dz] as const))
    .filter(([dx])=>col+dx>=0 && col+dx<COLS)
    .map(([dx,dz])=>at+dx+dz*COLS)
    .filter(i=>i>=0 && i<HOME.length && HOME[i]!<Infinity);
}

const atCamp=(p: Point)=>Math.hypot(p.x-RING.x,p.z-RING.z)<CAMP;

/** Where to walk next to get home from `p`: the nearby cell closest to the ring. */
export const homeward=(p: Point)=>atCamp(p) ? RING : middle(around(p).reduce((best,i)=>HOME[i]!<HOME[best]! ? i : best));

/** Seconds of air to walk home. Nobody walks a perfect line, so it asks for
 *  a little more: if unsure, it says that you need more. */
export function wayHome(p: Point) {
  if (atCamp(p)) return 0;
  const to=homeward(p), slowest=(harsh(p) ? 2 : 1)/OPEN_PACE;
  return (HOME[cellAt(to)]!+Math.hypot(to.x-p.x,to.z-p.z)*slowest)*1.04+2;
}

// ---- A trip ----

export interface Trip {
  at: Point;
  /** Seconds since the light began to move. */
  t: number;
  air: number;
  /** When each bell was last used. */
  bells: number[];
  /** Air breathed since leaving camp. */
  used: number;
  furthest: number;
  over: boolean;
}

export const setOut=(t=0): Trip=>({at:{x:RING.x,z:RING.z+4},t,air:TANK*TANKS,bells:BELLS.map(()=>-YEAR),used:0,furthest:0,over:false});

/** Walk for `dt` seconds toward `way`, which has length 0 or 1. */
export function step(trip: Trip,way: Point,running: boolean,dt: number) {
  if (trip.over) return;
  const pace=(onTrail(trip.at) ? TRAIL_PACE : OPEN_PACE)*(running ? RUN : 1);
  const next={x:trip.at.x+way.x*pace*dt,z:trip.at.z+way.z*pace*dt};
  // Slide along whatever is in the way.
  for (const to of [next,{x:next.x,z:trip.at.z},{x:trip.at.x,z:next.z}]) if (!blocked(to)) { trip.at=to; break; }
  trip.t+=dt;
  const out=Math.hypot(trip.at.x-RING.x,trip.at.z-RING.z);
  trip.furthest=Math.max(trip.furthest,out);
  if (out<CAMP) { trip.air=TANK*TANKS; trip.used=0; return; }
  const breath=dt*(running && (way.x || way.z) ? 2 : 1)*(harsh(trip.at) ? 2 : 1);
  trip.air=Math.max(0,trip.air-breath);
  trip.used+=breath;
  if (!trip.air) trip.over=true;
}

/** The full bell within reach, or -1. */
export const bellNear=(trip: Trip)=>BELLS.findIndex((bell,i)=>Math.hypot(bell.x-trip.at.x,bell.z-trip.at.z)<2.5 && bellFull(bell,trip.bells[i]!,trip.t));

/** Breathe from a bell. */
export function cup(trip: Trip) {
  const i=bellNear(trip);
  if (i<0 || trip.over) return false;
  trip.bells[i]=trip.t;
  trip.air=Math.min(TANK*TANKS,trip.air+BELL);
  return true;
}

/** What the gauge says in words. */
export function advice(air: number,home: number) {
  if (!home) return "Free air";
  const spare=air-home;
  return spare<0 ? "Not enough to walk home" : spare<20 ? "Turn back now" : spare<60 ? "Think about home" : "Room to explore";
}
