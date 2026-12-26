// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Both sides of the bet. They have never met, because one lives where it is
// always day, and the other where it is always night. When the sun comes all the
// way up there is no reason left to stay at home: they come out of the ground
// along the whole trail, pale ones on one side of it and dark ones on the other,
// and stand and look at each other. Hundreds. And at the end they go home, two
// by two, one of each.
//
// They all follow one line, from beside the Sunstair to the second ring. A place
// on it is `s`, in meters from its west end. Every pair of snakes has a number,
// and what it does is a sum of that number and of the seconds of the scene, so
// friends who stand far apart see the same two meet. Only those near somebody
// are real snakes. The rest, out to the horizon, are small signs of one.
import * as THREE from "three";
import { phone, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { overland, parade, stranger } from "../parade.ts";
import type { Parade, Stop, Way } from "../parade.ts";
import type { Play } from "../scene.ts";

const SIZE=2.4;
/** From one snake to the next beside it, how many come out of one hole, and how far that is from the trail. */
const APART=2.5, FILE=12, HOLE=14;
/** Where they pass behind the others, where they stop, and where two noses touch: how far from the middle of the trail. */
const LANE=6.4, STOPS=2.55, NOSE=-.09;
/** In meters each second, when they come and when they go. */
const COMES=3.8, GOES=2.3;
/** The two of which everybody near sees that they touch first stand this far apart, and it runs on from them this fast. So one pair of them is a few steps east of the deckchair, with nothing in front of it. */
const FIRST=25, EVERY=41, RIPPLE=8;
/** Those from here to the west end of the line do not go back into the ground. They go after the sun. */
const WESTWARD=205;
/** How many pairs are real at once. */
const PAIRS=phone ? 30 : 84;

/** The line, from the open side of the stair round its foot, and along the trail to the ring. */
function follow(trails: readonly (readonly [number, number, number, number])[],around: readonly { x: number; z: number }[]) {
  const points=around.map(({x,z})=>[x,z] as [number, number]);
  let [x,z]=trails[0] ?? points.at(-1)!;
  if (trails.length) points.push([x,z]);
  for (const [a,b,c,d] of trails) if (a===x && b===z) { points.push([c,d]); [x,z]=[c,d]; }
  const starts=[0];
  for (let i=1;i<points.length;i++) starts.push(starts[i-1]!+Math.hypot(points[i]![0]-points[i-1]![0],points[i]![1]-points[i-1]![1]));
  const long=starts.at(-1)!;
  const on=(s: number,into: THREE.Vector2)=>{
    const i=THREE.MathUtils.clamp(starts.findIndex(from=>from>s),1,points.length-1) || points.length-1, [a,b]=[points[i-1]!,points[i]!], t=(s-starts[i-1]!)/(starts[i]!-starts[i-1]!);
    return into.set(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
  };
  const a=new THREE.Vector2(), b=new THREE.Vector2(), c=new THREE.Vector2();
  return {long,
    /** The point `s` meters along, and `south` meters to the right of whoever goes east. It has no corners. */
    at(s: number,south: number): [x: number, z: number] {
      on(s-7,a); on(s+7,b); on(s,c);
      const middle=c.lerp(a.clone().add(b).multiplyScalar(.5),.6), way=b.sub(a).normalize();
      return [middle.x-way.y*south,middle.y+way.x*south];
    },
    /** How far along somebody is. */
    beside(x: number,z: number): number {
      let best=0, least=Infinity;
      for (let s=0;s<=long;s+=4) { on(s,a); const far=Math.hypot(a.x-x,a.y-z); if (far<least) { least=far; best=s; } }
      return best;
    }};
}

/** One snake's whole evening: out of the ground, to its place, to the nose of the other, and home. */
interface Road { way: Way; stops: number; nose: number }

export interface Sides {
  /** `watcher` is where the player's eyes are. */
  play(scene: Play | null,now: Now): void;
  /** The noses that touch nearest to somebody, and which way the trail goes there. */
  pair(x: number,z: number): { x: number; z: number; east: THREE.Vector2 };
  /** How many rattles can be heard here, from 0 to 1, and how hard they argue. */
  loud: { near: number; much: number };
}

export function sides(stage: Stage,around: readonly { x: number; z: number }[],level: (x: number,z: number) => number): Sides {
  const line=follow(stage.realm.trails,around), count=Math.floor((line.long-16)/APART), loud={near:0,much:0};
  // Nobody sits down on a tent, or in the Regular's chair.
  const things=stage.realm.things.filter(({kind})=>kind!=="bell").flatMap(({at})=>at), free=new Map<number, boolean>();
  const isFree=(pair: number,south: number)=>{
    const key=2*pair+(south>0 ? 1 : 0), known=free.get(key);
    if (known!==undefined) return known;
    const [x,z]=line.at(sOf(pair),south*3.4), ok=!things.some(([a,b])=>Math.hypot(a-x,b-z)<1.5);
    free.set(key,ok);
    return ok;
  };
  const sOf=(pair: number)=>8+pair*APART;
  /** Where the hole is that this pair comes out of, and goes home to. */
  const holeOf=(pair: number)=>8+Math.floor(pair/FILE)*FILE*APART+2;
  const looks=(south: number)=>Array.from({length:PAIRS},(_,i)=>stranger(i*2+(south>0 ? 901 : 300),south>0 ? "vesper-dark" : "vesper-sun"));
  let crowd: Parade | null=null, roads: (Road | undefined)[]=[], mine: number[]=[];
  /** The road of this one, if there is time to work it out. */
  function road(pair: number,south: number,row: number): Road {
    const s=sOf(pair), hole=holeOf(pair), late=(speck(pair,south+7)-.5)*.5, side=south*(.34+.1*speck(pair,3));
    const to=(along: number,off: number): Stop=>line.at(along,south*off), stops: Stop[]=[to(hole-2,HOLE+1.5),to(hole,HOLE-1)];
    if (s-hole>6) stops.push(to(hole+4.5,LANE+3),to(hole+7,LANE)); else stops.push(to((hole+s)/2-1,LANE+3.5));
    for (let on=hole+15;on<s-5;on+=8) stops.push(to(on,LANE+.5*Math.sin(on)));
    stops.push(to(s-1.1,LANE-.4),to(s-.1,LANE-1.5),to(s+late*.3,STOPS+1),to(s+late*.3,STOPS),to(s,STOPS/2),to(s,NOSE));
    // Then both turn to the west, side by side.
    const go=(along: number,off: number): Stop=>line.at(along,off);
    stops.push(go(s-.9,side),go(s-3,side*1.1));
    if (s<WESTWARD) {
      for (let on=s-9;on>s-70;on-=9) stops.push(go(on,side*(1+.5*Math.sin(on*.7+pair))+3*Math.sin(pair*2.4)*rise(s-12,s-60,on)));
    } else {
      const home=(pair%2 ? 1 : -1)*(HOLE-1), last=hole+1;
      for (let on=s-9;on>last+9;on-=8) stops.push(go(on,side*(1+.4*Math.sin(on+pair))));
      stops.push(go(Math.min(s-4,last+7),side+home*.2),go(last+3,side+home*.6),go(last,home),go(last-1,home*1.25));
    }
    const way=overland(level,stops,SIZE), near=(x: number,z: number)=>way.steps.reduce((best,step,i)=>{ const far=Math.hypot(step[0]-x,step[2]-z); return far<best[0] ? [far,i] : best; },[Infinity,0])[1]!*.1;
    // It comes out of the ground, and at the end goes in again.
    way.steps.forEach((step,i)=>{ step[1]-=.95*(1-rise(.6,3.2,i*.1))+(s<WESTWARD ? 0 : .95*rise(way.long-3,way.long-.6,i*.1)); });
    const [sx,sz]=line.at(s+late*.3,south*STOPS), [nx,nz]=line.at(s,south*NOSE);
    return roads[row]={way,stops:near(sx,sz),nose:near(nx,nz)};
  }
  // ---- The rest of them, far away ----
  const far=signs(stage,2*count), spot=new THREE.Vector3(), other=new THREE.Vector3(), top=new THREE.Vector3(around[2]!.x,27,around[2]!.z-20), matrix=new THREE.Matrix4();
  const keyOf=(s: number)=>FIRST+Math.round((s-FIRST)/EVERY)*EVERY;
  let began=false;
  return {loud,
    pair(x,z) { const s=keyOf(Math.max(FIRST,line.beside(x,z))), pair=Math.round((s-8)/APART), [a,b]=line.at(sOf(pair),0), [c,d]=line.at(sOf(pair)+2,0); return {x:a,z:b,east:new THREE.Vector2(c-a,d-b).normalize()}; },
    play(scene,now) {
      const since=(step: string)=>scene ? scene.since(step) : -1e3, comes=since("lines"), whistle=since("whistle"), noses=since("noses"), home=since("home");
      far.mesh.visible=false;
      loud.near=loud.much=0;
      if (!scene || comes<-4) {
        if (began && crowd) crowd.draw(now);
        began=false;
        return;
      }
      if (!began) { began=true; roads=[]; mine=[]; }
      crowd??=parade(stage,[...looks(-1),...looks(1)],{middle:{x:now.focus.x,z:now.focus.z},size:SIZE,near:phone ? 5 : 14});
      const {focus,time,still}=now, here=line.beside(focus.x,focus.z), first=THREE.MathUtils.clamp(Math.round((here-8)/APART-PAIRS/2),0,Math.max(0,count-PAIRS));
      let time_=phone ? 2 : 5, argue=0, close=0;
      const real=new Set<number>();
      for (let k=0;k<PAIRS;k++) {
        // From the middle of them outward, so that the nearest are there first.
        const pair=first+Math.floor(PAIRS/2)+(k%2 ? -(k+1)/2 : k/2), place=pair%PAIRS;
        if (pair<0 || pair>=count) continue;
        if (mine[place]!==pair) { mine[place]=pair; roads[place]=roads[place+PAIRS]=undefined; }
        const s=sOf(pair), rank=FILE-1-pair%FILE, wave=4*s/line.long+speck(Math.floor(pair/FILE),4), key=Math.abs(s-keyOf(s))/RIPPLE;
        const bothFree=isFree(pair,-1) && isFree(pair,1);
        for (const south of [-1,1]) {
          const row=place+(south>0 ? PAIRS : 0);
          if (!isFree(pair,south)) continue;
          if (!roads[row]) { if (time_--<=0) continue; road(pair,south,row); }
          const {way,stops,nose}=roads[row]!, run=COMES*Math.max(0,comes-wave-rank*1.05-.6*speck(row,8));
          // It slows down before it stops.
          let at=Math.min(run,stops-3.2*Math.exp(-Math.max(0,run-stops+3.2)/3.2));
          if (run<stops-3.2) at=run;
          const there=rise(stops-2.6,stops-.2,at), touch=bothFree ? rise(0,2.3,noses-key) : rise(0,2.3,noses-key-1)*.4, leaves=home-.12*(pair%FILE)-key*.4;
          at+=(nose-stops)*touch;
          const off=GOES*(leaves>0 ? leaves*leaves/(leaves+1.4) : 0), gone=rise(.2,2.5,off);
          at+=off;
          if (at-3.2>way.long || at<.2) continue;
          real.add(2*pair+(south>0 ? 1 : 0));
          // They look at the ones across the trail, and when somebody whistles, at whoever that was.
          const across=bothFree ? crowd!.head(place+(south>0 ? 0 : PAIRS),other) : null, turned=whistle>1 && noses<key ? rise(1,2,whistle) : 0;
          const looksAt=gone>.5 || there<.3 || !across || across.distanceTo(spot.set(focus.x,1,focus.z))>1e3 ? null : turned>.5 && here<170 ? top : across;
          const calm=1-rise(4,5.5,whistle), blown=rise(.55,.75,whistle)*calm, quarrel=there*(whistle<0 ? .16+.3*rise(.2,.9,Math.sin(time*(.5+.4*speck(row,2))+9*speck(row,6))) : 0);
          const sway=still ? 0 : .035*Math.sin(time*1.3+row)*there*(1-touch);
          crowd!.put(row,{way,at,winds:1-.35*there*(1-gone),neck:(.52+.1*speck(row,5)+sway)*there*(1-gone)*(1-.55*touch)+.1*gone,tail:.34*there*(1-gone),looks:looksAt,rattles:Math.max(quarrel,blown),gape:touch>.1 ? 0 : .3*rise(.9,1,quarrel*2.4)});
          const near=1-rise(4,60,Math.hypot(way.steps[Math.floor(stops*10)]![0]-focus.x,way.steps[Math.floor(stops*10)]![2]-focus.z));
          close=Math.max(close,near*there);
          argue+=quarrel*near;
        }
      }
      crowd.draw(now);
      loud.near=close; loud.much=Math.min(1,argue/8);
      // ---- And out to the horizon ----
      const high=rise(8,20,Math.max(focus.y,now.camera.position.y));
      if (high<=0) return;
      far.mesh.visible=true;
      let shown=0;
      for (let pair=0;pair<count;pair++) for (const south of [-1,1]) {
        if (real.has(2*pair+(south>0 ? 1 : 0)) || (mine[pair%PAIRS]===pair && noses>-20 && pair>=first && pair<first+PAIRS)) continue;
        const s=sOf(pair), wave=4*s/line.long, came=rise(6,15,comes-wave-.4*(FILE-pair%FILE)), key=Math.abs(s-keyOf(s))/RIPPLE, leaves=rise(0,s<WESTWARD ? 40 : 14,home-key*.4-.5*(pair%FILE)), touch=rise(0,2.3,noses-key);
        if (came<=0 || leaves>=1) continue;
        // Those who go after the sun can be seen until it has set.
        const away=s<WESTWARD, goes=away ? GOES*Math.max(0,home-key*.4-1) : 12*leaves;
        const [x,z]=line.at(s-goes,south*((LANE+5)*(1-came)+(STOPS+1.1)*came-touch*(STOPS-.2)*(1-.6*leaves))), size=came*(away ? 1 : 1-rise(.7,1,leaves));
        matrix.makeRotationY((south>0 ? 0 : Math.PI)+leaves*south*-1.4).scale(spot.setScalar(size*(.9+.25*speck(pair,south+4)))).setPosition(x,level(x,z)+.02,z);
        far.mesh.setMatrixAt(shown,matrix);
        far.paint(shown++,pair,south);
      }
      far.mesh.count=shown;
      far.mesh.instanceMatrix.needsUpdate=true;
      far.mesh.instanceColor!.needsUpdate=true;
    }};
}

/** A snake that is too far away to have scales: a low winding back, and a head held up. It looks to the north. */
function signs({group}: Stage,most: number) {
  const spots: number[]=[], faces: number[]=[], rows=9;
  for (let i=0;i<=rows;i++) {
    const t=i/rows, z=-1.05+2.6*t, up=.5*(1-rise(0,.3,t)), x=.17*Math.sin(t*13)*rise(.15,.4,t), wide=.115*Math.sin(Math.PI*Math.min(1,.18+t*.86));
    spots.push(x-wide,up,z, x,up+1.6*wide,z, x+wide,up,z);
    if (i) { const a=3*i; faces.push(a-3,a,a-2, a-2,a,a+1, a-2,a+1,a-1, a-1,a+1,a+2); }
  }
  const shape=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(spots,3)).setIndex(faces);
  shape.computeVertexNormals();
  const mesh=new THREE.InstancedMesh(shape,new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),most), color=new THREE.Color();
  for (let i=0;i<most;i++) mesh.setColorAt(i,color.setRGB(1,1,1));
  mesh.count=0;
  mesh.frustumCulled=false;
  mesh.visible=false;
  group.add(mesh);
  return {mesh,paint(which: number,pair: number,south: number) { mesh.setColorAt(which,color.setHex(south>0 ? 0x232a45 : 0xf3dcb2).multiplyScalar(.75+.5*speck(pair,south+9))); }};
}
