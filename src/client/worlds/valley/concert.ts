// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Every third Tuesday, beside any hollow log that lies in the dry. A vole, two
// quail, a toad, and a very old raccoon come up, walk past in single file, and
// play for as long as they like. It is in F major at 80 beats a minute, as
// everything in this valley is.
import * as THREE from "three";
import type { Animal } from "procedural-animals";
import { LOGS } from "../../../layout.ts";
import { carpentry } from "../../cellar.ts";
import { standardSurface } from "../../maps.ts";
import { sawnPine } from "../../timber.ts";
import { loft } from "../loft.ts";
import type { Ring } from "../loft.ts";
import { rise, speck } from "../painter.ts";
import { matte, put, weld } from "../props.ts";
import { playing } from "../scene.ts";
import { quail, raccoon, toad, vole } from "./bodies.ts";
import { rest } from "./setting.ts";
import type { Build, Now, Setting } from "./setting.ts";

const V=THREE.Vector3;
type Spot=readonly [x: number, z: number];
/** All of it is written for the log by the river. At the other logs it lies the same way, or turned about. */
const HOME: Spot=[48,36];
/** Past whoever stands by the log, to the seats. Here they come from a burrow, and everywhere else out of the log. */
const PAST: Spot[]=[[46.75,36.93],[48,36.86],[49.4,36.8],[50.4,36.4],[50.9,35.5],[51,34.4]];
const FROM_BURROW: Spot[]=[[44.8,37.0],[46.0,37.02]], FROM_LOG: Spot[]=[[47.1,36],[45.98,36.03],[45.94,36.62]];
const PACE=.74;

/** Which log somebody's seats belong to, and how a place by the river is found there. */
function layout(place: { x: number; z: number }) {
  const log=LOGS.reduce((best,one)=>Math.hypot(one.x-place.x,one.z-place.z)<Math.hypot(best.x-place.x,best.z-place.z) ? one : best);
  const east=place.x>log.x ? 1 : -1, north=place.z<log.z ? 1 : -1, burrow=log.x===HOME[0] && log.z===HOME[1];
  const there=(x: number,z: number): [number, number]=>[log.x+east*(x-HOME[0]),log.z+north*(z-HOME[1])];
  const way=[...burrow ? FROM_BURROW : FROM_LOG,...PAST].map(([x,z])=>{ const [a,b]=there(x,z); return new V(a,0,b); });
  const path=new THREE.CatmullRomCurve3(way,false,"centripetal");
  return {log,burrow,there,path,long:path.getLength()};
}
type Layout=ReturnType<typeof layout>;

interface Player { name: string; make: typeof vole; seat: [x: number, z: number]; behind: number; high: number }
/** In the order they walk, how far each is behind the first, and where each sits. */
const BAND: Player[]=[
  {name:"vole",make:vole,seat:[50.1,33.62],behind:0,high:.1},
  {name:"quail",make:quail,seat:[50.5,33.0],behind:.52,high:.05},
  {name:"quail",make:o=>quail({...o,seed:7}),seat:[51.72,33.0],behind:.98,high:.05},
  {name:"toad",make:toad,seat:[52.05,33.62],behind:1.45,high:.16},
  {name:"raccoon",make:raccoon,seat:[51.1,32.72],behind:2.25,high:0},
];

const BEAT=.75;
/** One bar in each: the note of the toad, and four of the vole. 0 is a rest. */
const TUNE: [bass: number, melody: number[]][]=[
  [87.3,[698,880,1047,880]],[73.4,[1175,1047,880,698]],[116.5,[784,932,1175,932]],[65.4,[1047,784,659,784]],
  [87.3,[698,880,1047,1397]],[73.4,[1175,1397,1175,880]],[98,[932,1175,1047,932]],[65.4,[784,659,523,0]],
  [87.3,[880,1047,1397,1047]],[116.5,[1175,932,784,932]],[65.4,[1047,1319,1568,1319]],[87.3,[1397,0,0,0]],
];
interface Note { at: number; play(sound: Setting["sound"],loud: number): void }
const NOTES: Note[]=TUNE.flatMap(([bass,melody],bar)=>{
  const notes: Note[]=[], from=bar*4*BEAT, last=bar===TUNE.length-1;
  for (const beat of last ? [0] : [0,2]) notes.push({at:from+beat*BEAT,play(sound,loud) { sound.tone(bass,.5,.1*loud,"sawtooth",bass*.93); sound.tone(bass*2,.34,.05*loud,"square",bass*1.88); }});
  melody.forEach((hz,beat)=>{
    if (!hz) return;
    // A fiddle the length of a thumb: a bright note, and a softer one that is not quite the same.
    const long=last ? 2.4 : beat===3 ? .5 : .68;
    notes.push({at:from+beat*BEAT,play(sound,loud) { sound.tone(hz,long,.028*loud,"sawtooth",hz); sound.tone(hz*1.004,long,.03*loud,"triangle",hz*1.004); }});
  });
  if (!last) for (const beat of [1,3]) for (const [k,step] of [[0,1.25],[.25,1.5]] as const) notes.push({at:from+(beat+k)*BEAT,play(sound,loud) { const hz=bass*16*(bass<70 ? 2 : 1)*step; sound.tone(hz,.13,.024*loud,"sine",hz*1.12); }});
  for (let beat=0;beat<(last ? 1 : 4);beat++) notes.push({at:from+beat*BEAT,play(sound,loud) { if (beat%2) sound.rustle(.09,.09*loud,2400); else { sound.tone(118,.2,.2*loud,"sine",62); sound.rustle(.05,.07*loud,700); } }});
  if (bar%4===3) notes.push({at:from+3.5*BEAT,play(sound,loud) { sound.rustle(.07,.07*loud,2100); }});
  return notes;
}).sort((a,b)=>a.at-b.at);

/** What they play on, how it is held, and how it moves with the beat. */
function instruments() {
  const wood=sawnPine(0xb47a3e), dark=sawnPine(0x5b3a20), pale=matte(0xe5d5b1,{roughness:.75}), reed=matte(0xb59a52,{roughness:.8});
  // Half a walnut, a twig, and two hairs from somebody's tail.
  const fiddle=new THREE.Group();
  put(fiddle,loft([[-.019,.004,.003],[-.015,.0125,.007],[-.005,.0145,.0085],[.002,.011,.008],[.01,.013,.008],[.017,.008,.005],[.02,.002,.002]].map(([z,wide,high]): Ring=>({at:[0,0,z!],wide:wide!,high:high!})),{around:16}),wood);
  put(fiddle,loft([[.015,.0022],[.036,.0016],[.04,.003],[.044,.0012]].map(([z,wide]): Ring=>({at:[0,.005,z!],wide:wide!,high:wide!})),{around:8}),dark);
  for (const x of [-1,1]) put(fiddle,new THREE.CylinderGeometry(.0002,.0002,.05,3),pale,x*.0016,.0095,.012).rotation.x=Math.PI/2;
  const bow=new THREE.Group();
  put(bow,loft([[-.04,.0004,0],[-.03,.0012,.0035],[0,.0013,.0055],[.03,.0012,.0035],[.04,.0004,0]].map(([x,wide,y]): Ring=>({at:[x!,y!,0],wide:wide!,high:wide!})),{around:6}),dark);
  put(bow,new THREE.BoxGeometry(.078,.0005,.001),pale);
  // Reeds in a row, cut to length, for a quail.
  const pipes=new THREE.Group();
  for (let i=0;i<7;i++) { const tall=.105-.009*i; put(pipes,new THREE.CylinderGeometry(.0052,.0052,tall,10,1,true),matte(0xb59a52,{side:THREE.DoubleSide,roughness:.8}),(i-3)*.0108,.115-tall/2,0); }
  for (const y of [.075,.095]) put(pipes,new THREE.BoxGeometry(.078,.006,.0125),dark,0,y,0);
  for (const x of [-1,1]) put(pipes,new THREE.CylinderGeometry(.0024,.0018,.13,6),dark,x*.043,.05,0);
  // A poppy head full of seeds, for the other.
  const pod=new THREE.Group();
  put(pod,loft([[0,.0016],[.085,.0019],[.09,.006],[.1,.0135],[.115,.0165],[.13,.013],[.137,.0165],[.141,.012]].map(([y,wide]): Ring=>({at:[0,y!,0],wide:wide!,high:wide!})),{around:14,up:[0,0,1]}),matte(0xa88f5f,{roughness:.8}));
  // A drum: a slice of a hollow branch, with a skin that nobody has asked about.
  const drum=new THREE.Group();
  put(drum,loft([[0,.076],[.01,.084],[.09,.086],[.1,.08]].map(([y,wide]): Ring=>({at:[0,y!,0],wide:wide!,high:wide!})),{around:30,up:[0,0,1]}),matte(0x7a5638,{roughness:.95}));
  put(drum,new THREE.CylinderGeometry(.083,.085,.006,30),pale,0,.104,0);
  for (const y of [.018,.09]) put(drum,new THREE.TorusGeometry(.087,.0036,6,36),dark,0,y,0).rotation.x=Math.PI/2;
  for (let i=0;i<14;i++) { const a=i/14*2*Math.PI, lace=put(drum,new THREE.CylinderGeometry(.0014,.0014,.078,4),reed,.0885*Math.sin(a),.054,.0885*Math.cos(a)); lace.rotation.set(0,a,(i%2 ? 1 : -1)*.24,"YXZ"); }
  const sticks=[-1,1].map(()=>{
    const one=new THREE.Group();
    put(one,loft([[0,.0038],[.1,.003],[.118,.0065],[.128,.0055],[.133,.001]].map(([z,wide]): Ring=>({at:[0,0,z!],wide:wide!,high:wide!})),{around:9}),wood);
    return one;
  });
  return {fiddle,bow,pipes,pod,drum:weld(drum),sticks};
}

/** Five small seats that are always there, with a card. Somebody sweeps. */
function seats({forest,ground}: Setting,at: THREE.Vector3,{there,burrow}: Layout) {
  const fixed=new THREE.Group(), {maps}=forest, bark=standardSurface(maps.bark,{color:0xb99573,bumpScale:.12}), cut=sawnPine(0xdcb283), rock=standardSurface(maps.rock,{color:0xa7a08f,bumpScale:.05});
  const place=(one: THREE.Object3D,...from: Spot)=>{ const [x,z]=there(...from); one.position.set(x-at.x,ground(x,z)-at.y,z-at.z); fixed.add(one); return one; };
  for (const {name,seat: [x,z],high} of BAND) {
    if (!high) continue;
    const one=new THREE.Group();
    if (name==="toad") {
      // Bass voices get the stone.
      const stone=new THREE.SphereGeometry(1,28,16), spots=stone.attributes.position!;
      for (let i=0;i<spots.count;i++) { const px=spots.getX(i), y=spots.getY(i), pz=spots.getZ(i), n=1+.07*Math.sin(px*4+pz*3); spots.setXYZ(i,px*.17*n,Math.min(high,y*high*1.2+.02),pz*.14*n); }
      stone.computeVertexNormals();
      put(one,stone,rock);
      rest(one,.55,.46,.006);
    } else {
      const wide=name==="vole" ? .075 : .095;
      put(one,loft([[-.03,wide*1.08],[high*.5,wide],[high-.004,wide*1.02]].map(([y,r]): Ring=>({at:[0,y!,0],wide:r!,high:r!})),{around:20,up:[0,0,1]}),bark);
      put(one,new THREE.CylinderGeometry(wide*.97,wide*.97,.006,24),cut,0,high-.002,0);
      rest(one,wide*3.6,wide*3.6,.006);
    }
    place(one,x,z).rotation.y=speck(x,z)*3;
  }
  // A clearing somebody keeps, with pebbles round the edge of it.
  const pebbles=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,2),rock,44), one=new THREE.Object3D();
  for (let i=0;i<44;i++) {
    const a=-2.5+5*i/43, [x,z]=there(51.08+(1.42+.06*speck(i,1))*Math.sin(a+Math.PI),33.35+(1.12+.05*speck(i,2))*Math.cos(a+Math.PI));
    one.position.set(x-at.x,ground(x,z)-at.y+.012,z-at.z);
    one.rotation.set(speck(i,3)*6,speck(i,4)*6,0);
    one.scale.set(.03+.02*speck(i,5),.022+.012*speck(i,6),.028+.016*speck(i,7));
    one.updateMatrix();
    pebbles.setMatrixAt(i,one.matrix);
  }
  pebbles.castShadow=pebbles.receiveShadow=true;
  // They pull the grass out of it, so that everybody can see the drum.
  const [midX,midZ]=there(51.08,33.3), blade=new THREE.Matrix4(), none=new THREE.Matrix4().makeScale(0,0,0);
  for (const tuft of forest.surface.getObjectByName("grass")?.children ?? []) {
    if (!(tuft instanceof THREE.InstancedMesh)) continue;
    for (let i=0;i<tuft.count;i++) {
      tuft.getMatrixAt(i,blade);
      const {12:x,14:z}=blade.elements;
      if (((x!-midX)/1.36)**2+((z!-midZ)/1.08)**2>1) continue;
      tuft.setMatrixAt(i,none);
      tuft.instanceMatrix.needsUpdate=true;
    }
  }
  // A music stand of twigs, with a leaf on it. The leaf is upside down.
  const stand=new THREE.Group(), twigs=carpentry(stand,sawnPine(0x6b4a2d));
  twigs.finish();
  for (const [x,z,lean] of [[-.025,.012,.18],[.025,.012,-.18],[0,-.03,0]] as const) { const leg=put(stand,new THREE.CylinderGeometry(.0028,.004,.2,6),bark,x,.095,z); leg.rotation.z=lean; if (!lean) leg.rotation.x=-.3; }
  const edge=new THREE.Shape().moveTo(0,-.066).bezierCurveTo(.05,-.05,.062,.01,0,.074).bezierCurveTo(-.062,.01,-.05,-.05,0,-.066);
  const leaf=put(stand,new THREE.ShapeGeometry(edge,14),new THREE.MeshStandardMaterial({color:0xa8602c,side:THREE.DoubleSide,roughness:.8}),0,.2,.012), vein=new THREE.MeshStandardMaterial({color:0x6e3a1a,roughness:.9});
  leaf.rotation.x=-.4;
  put(leaf,new THREE.BoxGeometry(.0022,.15,.0022),vein,0,.012,0);
  for (let i=0;i<5;i++) for (const side of [-1,1]) {
    const long=[.03,.036,.034,.026,.015][i]!, one=put(leaf,new THREE.BoxGeometry(long,.0014,.0016),vein,side*long*.42,-.04+i*.021+long*.24,0);
    one.rotation.z=side*.55;
  }
  place(stand,50.33,33.86).rotation.y=2.9;
  if (!burrow) return weld(fixed).add(pebbles);
  // The burrow, under the roots of the pine.
  const mouth=new THREE.Group(), earth=standardSurface(maps.dirt,{color:0x8a6f55}), hole=put(mouth,new THREE.CircleGeometry(.27,28),new THREE.MeshBasicMaterial({color:0x080503}),0,.17,0);
  hole.castShadow=false;
  hole.scale.set(1.05,.95,1);
  put(mouth,loft(Array.from({length:29},(_,i): Ring=>{ const t=i/28*2*Math.PI, r=1+.07*Math.sin(3*t)+.05*Math.sin(5*t+1); return {at:[.31*Math.cos(t)*r,.17+.28*Math.sin(t)*r,.01-.05*Math.sin(t)],wide:.075+.03*speck(i%28,3),high:.07}; }),{around:10,open:true,up:[0,0,1]}),earth);
  for (let i=0;i<5;i++) put(mouth,loft(Array.from({length:7},(_,k): Ring=>{ const t=k/6; return {at:[(i-2)*.14+.1*Math.sin(t*4+i),.52-.1*Math.abs(i-2)*.6-.5*t*t*(.4+.3*speck(i,6)),.03+.09*t],wide:.021*(1.1-t),high:.021*(1.1-t)}; }),{around:8,up:[1,0,0]}),bark);
  // The bank that it goes into. It comes down again behind, to the river.
  const mound=new THREE.SphereGeometry(1,36,24), lumps=mound.attributes.position!, moss=mound.attributes.uv!;
  for (let i=0;i<lumps.count;i++) {
    const x=lumps.getX(i), y=lumps.getY(i), z=lumps.getZ(i), n=1+.07*Math.sin(5*x+3*z)+.05*Math.cos(7*z-4*x+3*y);
    lumps.setXYZ(i,.82*x*n,-.12+.78*y*n,Math.min(-.015-.06*speck(i,4),-.34+.8*z*n));
    moss.setXY(i,.36*x+.1,.3*z+.2*y);
  }
  mound.computeVertexNormals();
  put(mouth,mound,standardSurface(maps.ground,{color:0xb9b48c,bumpScale:.1}));
  rest(mouth,1,.8,.01).position.z=.25;
  place(mouth,45.82,37.02).rotation.y=Math.PI/2;
  return weld(fixed).add(pebbles);
}

/** There is only one band. It plays beside whichever log somebody waits at, and has the ground under its feet there. */
interface Company { tools: ReturnType<typeof instruments>; kit: THREE.Group; band: (Animal | null)[]; floor(x: number,z: number): number }
const companies=new WeakMap<object, Company>();
function company({forest,scene: world,ground}: Setting) {
  const found=companies.get(forest);
  if (found) return found;
  const tools=instruments(), kit=new THREE.Group(), one: Company={tools,kit,band:[],floor:ground};
  kit.add(tools.fiddle,tools.bow,tools.pipes,tools.pod,tools.drum,...tools.sticks);
  kit.visible=false;
  world.add(kit);
  companies.set(forest,one);
  return one;
}

export const concertGround: Build=(place,setting)=>{
  const here=layout(place), {log,burrow,there,path,long}=here, at=new V(place.x,place.y,place.z), object=seats(setting,at,here);
  const {ground,sound,scene: world}=setting, all=company(setting), {tools,kit}=all, chairs=BAND.map(one=>({...one,seat:there(...one.seat)}));
  // Under the ground beside the burrow, up to its mouth, and then as the valley is.
  const seatAt=(x: number,z: number)=>chairs.find(({seat,high})=>high && Math.hypot(seat[0]-x,seat[1]-z)<.13)?.high ?? 0;
  const floor=(x: number,z: number)=>ground(x,z)-(burrow && x<46.12 && z>36 ? Math.min(1.1,(46.12-x)*1.25) : 0)+seatAt(x,z);
  let played=0, was="", waited=0, stirred=0, near=0;
  const stood=new V(), middle=new V(), seenFrom=new V();
  const spot=new V(), next=new V(), speed=new V(), eye=new V(), [door,doorZ]=burrow ? there(45.9,37) : there(46,36), [hallX,hallZ]=there(51,33.2), [lookX,lookZ]=there(50.3,36.6);
  const hide=()=>{ if (was) { for (const one of all.band) if (one) one.object.visible=false; kit.visible=false; } was=""; waited=near=0; };
  function come() {
    if (all.band.length) return;
    all.band=BAND.map(()=>null);
    BAND.forEach(({make},i)=>void make({ground:(x,z)=>all.floor(x,z),position:new V(door,0,doorZ),heading:Math.PI/2}).then(one=>{ one.object.visible=false; world.add(one.object); void setting.warm(one.object); all.band[i]=one; }).catch(error=>console.error("Somebody from the band is missing",error)));
  }
  /** They are in there already, and they are not quite ready. Whoever keeps still can hear that there is somebody to wait for. */
  function stir(now: Now) {
    const away=Math.hypot(now.you.x-log.x,now.you.z-log.z), loud=Math.max(0,1-away/5);
    waited=away<4.6 ? waited+now.dt : 0;
    if (waited<9) { stirred=9; return; }
    if (waited<stirred) return;
    const turn=Math.floor(stirred), quiet=waited>50 ? .5 : 1;
    stirred=waited+2.6+3.4*speck(turn,4);
    if (waited<24) for (let i=0;i<5;i++) sound.rustle(.05,.1*loud*(1-.12*i),1500+300*speck(turn,i),.11*i);
    else if (speck(turn,2)<.45) { sound.tone(118,.18,.2*loud*quiet,"sine",64); sound.tone(118,.16,.13*loud*quiet,"sine",64,.375); }
    else { const flat=.94+.05*speck(turn,3); sound.tone(698*flat,.5,.022*loud*quiet,"sawtooth",698); sound.tone(700,.6,.02*loud*quiet,"triangle",702,.5); }
  }
  /** Where one of them is, `t` seconds after the first set out, and whether they walk. */
  function walk(who: Player,t: number,nod: number,home: number,out: THREE.Vector3) {
    // The toad stops to nod, so whoever is behind it has to wait.
    const waits=who.behind>1.4 ? 1.5*rise(0,1,(t-nod)/1.5) : 0, went=home<0 ? (t-waits)*PACE-who.behind : long-Math.max(0,home*.95-(BAND.at(-1)!.behind-who.behind));
    const along=THREE.MathUtils.clamp(went/long,0,1);
    path.getPointAt(along,out);
    const near=home<0 ? rise(0,1.35,went-long) : 1-rise(0,1.35,home*.95-(BAND.at(-1)!.behind-who.behind)*.4);
    if (near>0) out.lerp(next.set(who.seat[0],0,who.seat[1]),near);
    return {hidden:went<=0 || (home>0 && along<=.02),seated:near>=1};
  }
  return {object,reach:46,leave:hide,move(now) {
    if (now.away<18) come();
    const scene=playing(now,"concert"), band=all.band;
    if (!scene || Math.hypot(scene.x-log.x,scene.z-log.z)>3) { if (was) hide(); if (!scene) stir(now); return; }
    all.floor=floor;
    const t=scene.age, song=scene.since("play"), home=scene.since("home"), bow=THREE.MathUtils.clamp(scene.since("bow")/1.2,0,1)*(1-rise(2.6,3.6,scene.since("bow"))), beat=song/BEAT, on=song>0 && song<TUNE.length*4*BEAT-1.6;
    // It is dark under the trees, so a little light finds its way down to them.
    const lit=rise(-3,0,song)*(1-rise(0,3,home));
    if (lit>0) now.lamp(hallX,ground(hallX,hallZ)+1.5,hallZ,0xffe2b4,5*lit);
    // They come from one side, and sit down on another. For the music the view goes to them, until the listener walks.
    if (was!=="on") stood.set(now.you.x,0,now.you.z);
    if (scene.mine) {
      const listens=Math.hypot(now.you.x-stood.x,now.you.z-stood.z)<.4 && home<.5;
      if (home<0) { if (song>-6) now.turn(hallX,hallZ); else now.turn(door,doorZ); }
      near+=((listens && song>-1 ? 1 : 0)-near)*(1-Math.exp(-now.dt*1.6));
      if (near>.01) {
        const x=now.you.x-hallX, z=now.you.z-hallZ, far=Math.max(.1,Math.hypot(x,z));
        const atX=hallX+x/far*1.75, atZ=hallZ+z/far*1.75;
        now.close(middle.set(hallX,ground(hallX,hallZ)+.16,hallZ),seenFrom.set(atX,ground(atX,atZ)+.72,atZ),near);
      }
    }
    if (was!=="on") { was="on"; played=NOTES.findIndex(note=>note.at>song); if (played<0) played=NOTES.length; }
    const loud=Math.max(0,1-Math.hypot(hallX-now.you.x,hallZ-now.you.z)/26)**1.4;
    while (played<NOTES.length && NOTES[played]!.at<=song) NOTES[played++]!.play(sound,loud);
    kit.visible=true;
    chairs.forEach((who,i)=>{
      const one=band[i];
      if (!one) return;
      const {hidden,seated}=walk(who,t,scene.since("nod")+t<0 ? 99 : t-scene.since("nod"),home,spot);
      one.object.visible=!hidden;
      const later=walk(who,t+.25,t-scene.since("nod"),home<0 ? home : home+.25,eye);
      speed.copy(eye).sub(spot).multiplyScalar(4);
      const nodding=who.name==="toad" && scene.since("nod")>0 && scene.since("nod")<1.5;
      const facing=seated && home<0 ? Math.atan2(lookX-who.seat[0],lookZ-who.seat[1]) : nodding ? Math.atan2(now.you.x-spot.x,now.you.z-spot.z) : speed.lengthSq()>.002 ? Math.atan2(speed.x,speed.z) : one.heading;
      spot.y=floor(spot.x,spot.z);
      if (now.still && !seated) one.position.copy(spot);
      one.follow(spot,seated || nodding ? speed.set(0,0,0) : speed,{heading:facing});
      const play=seated && song>-1.4 && home<0 && !later.hidden, doing=(one.object.userData.doing ?? "") as string, want=!play ? "" : who.name==="vole" ? "rear" : who.name==="raccoon" ? "sit" : who.name==="toad" && on ? "croak" : "";
      if (want!==doing) {
        if (doing) one.stopAction(doing);
        if (want) void one.play(want,{loop:true});
        else if (doing==="sit" || doing==="rear") void one.play("stand");
        one.object.userData.doing=want;
      }
      one.update(Math.min(.1,now.dt));
      // On top of whatever its body does: a nod, a bow, and the time.
      const head=one.attachments.head!, bob=on && !now.still ? .035*Math.sin(beat*Math.PI*(who.name==="raccoon" ? 1 : 2)+i) : 0, dip=(nodding ? Math.sin(Math.min(1,scene.since("nod")/1.3)*Math.PI*2)**2*.42 : 0)+bow*.5;
      one.object.rotation.set(0,0,0);
      one.object.position.set(0,0,0);
      if (dip+Math.abs(bob)>.001) {
        // Turn it about its own feet: forward for a bow, and from side to side for the music.
        const feet=one.position, forward=new V(Math.cos(facing),0,-Math.sin(facing)), turn=new THREE.Quaternion().setFromAxisAngle(forward,dip).multiply(new THREE.Quaternion().setFromAxisAngle(new V(Math.sin(facing),0,Math.cos(facing)),bob));
        one.object.quaternion.copy(turn);
        one.object.position.copy(feet).sub(feet.clone().applyQuaternion(turn));
      }
      one.object.updateMatrixWorld(true);
      head.getWorldPosition(eye);
      const fx=Math.sin(facing), fz=Math.cos(facing), rx=-fz, rz=fx;
      const hold=(tool: THREE.Object3D,ahead: number,aside: number,up: number,turn=0)=>{ tool.position.set(eye.x+fx*ahead+rx*aside,eye.y+up,eye.z+fz*ahead+rz*aside); tool.rotation.set(0,facing+turn,0,"YXZ"); };
      if (who.name==="vole") {
        tools.fiddle.visible=tools.bow.visible=!hidden;
        if (play) {
          hold(tools.fiddle,.028,-.012,-.03,.7);
          tools.fiddle.rotation.x=.15;
          hold(tools.bow,.03+.0,.004,-.02,-.75);
          const pull=on ? Math.sin(beat*Math.PI) : 0;
          tools.bow.position.x+=Math.cos(facing-.75)*.026*pull; tools.bow.position.z-=Math.sin(facing-.75)*.026*pull;
        } else { hold(tools.fiddle,-.06,0,.018,Math.PI); hold(tools.bow,-.06,.0,.032,Math.PI/2+.2); }
      } else if (who.name==="quail") {
        const mine=i===1 ? tools.pipes : tools.pod;
        mine.visible=play;
        if (play) {
          const [x,z]=who.seat;
          mine.position.set(x+fx*.15,ground(x+fx*.15,z+fz*.15)+(i===1 ? .055 : .03),z+fz*.15);
          mine.rotation.set(i===1 ? -.25 : 0,facing,i===1 ? 0 : on && !now.still ? .32*Math.sin(beat*Math.PI*4)*(Math.floor(beat)%2 ? 1 : .25) : .1);
        }
        const plume=head.getObjectByName("plume");
        if (plume) plume.rotation.x=now.still ? 0 : .16*Math.sin(now.time*7+i*2);
      } else if (who.name==="raccoon") {
        tools.drum.visible=!hidden;
        const [x,z]=who.seat, low=ground(x+fx*.27,z+fz*.27);
        if (seated && home<0) { tools.drum.position.set(x+fx*.27,low-.005,z+fz*.27); tools.drum.rotation.set(0,facing,0); }
        // On its back, on the way there and on the way home.
        else { const back=one.attachments.back!.getWorldPosition(new V()); tools.drum.position.copy(back).add(new V(0,.045,0)); tools.drum.rotation.set(Math.PI/2-.2,facing,0,"YXZ"); }
        tools.sticks.forEach((stick,k)=>{
          stick.visible=play;
          const s=k ? 1 : -1, hit=on && !now.still ? Math.max(0,Math.cos((beat+k)*Math.PI))**5 : 0;
          stick.position.set(x+fx*.155+rx*s*.062,low+.2-.012*hit,z+fz*.155+rz*s*.062);
          stick.rotation.set(-.35+.92*hit,facing-s*.22,0,"YXZ");
        });
      }
    });
  }};
};
