// SPDX-License-Identifier: MIT

// Sends every creature that takes company on its whole way through its world,
// as a page draws that world, and looks for anything solid inside its body or
// in the place of its company. The server knows what stops a hiker. A page
// draws more than that, and players see all of it.
//   node server/tests/ways.mjs server/bazel-bin/trail_replay [world]
import { spawnSync } from "node:child_process";
import * as THREE from "three";

const [binary,only]=process.argv.slice(2), said=console.error;

// ---- As much of a browser as a world needs to be built ----

const pen=()=>new Proxy({},{get:(own,key)=>key in own ? own[key] : key==="measureText" ? ()=>({width:10}) : /ImageData$/.test(key) ? (...at)=>{ const [wide,high]=at.slice(-2); return {width:wide,height:high,data:new Uint8ClampedArray(4*Math.max(1,wide)*Math.max(1,high) || 4)}; } : /^create/.test(key) ? ()=>({addColorStop() {}}) : ()=>{},set:(own,key,value)=>{ own[key]=value; return true; }});
const element=()=>{ const own={width:300,height:150,style:{},getContext:()=>own.pen??=pen(),addEventListener:(what,then)=>{ if (what==="error") own.fails=then; },removeEventListener() {},set src(_) { queueMicrotask(()=>own.fails?.(new Error("no pictures here"))); }}; return own; };
Object.assign(globalThis,{document:{createElement:element,createElementNS:element},innerWidth:1440,innerHeight:900,devicePixelRatio:1});
let told=new Map();
globalThis.fetch=async path=>new Response(told.get(String(path).split("/").pop()),{headers:{"content-type":"application/json"}});
// Every picture is missed here, one by one.
console.error=(...words)=>{ if (!String(words[0]).startsWith("No picture")) said(...words); };

// Grass bends, so it need not grow here.
const { createFar }=await import("../../src/client/far.ts"), { PAINTERS }=await import("../../src/client/worlds/index.ts"), { underfoot }=await import("../../src/client/worlds/painter.ts");

// ---- How much room each of them takes ----

/** Boxes round what is drawn: to each side, from the ground up, and from the back to the front. Below that it steps over things. */
const BODIES={
  hauler:[[1.45,.5,3.6,-2.3,3.6]],
  pacer:[[2.1,.5,2.9,-2.7,2.8],[2.1,2.9,7.3,-4.6,5.4],[.6,6.6,8.1,4.4,5.9]],
  tapper:[[1.9,.7,1.8,-1.7,1.7],[.6,1.8,3.4,-1,1.1]],
  // Its body, and the fins that it rows with.
  drifter:[[2.1,-1.6,1.7,-5.6,5.3],[4.6,-1.4,.5,.6,2.8]],
};
const HIKER=[.3,.5,1.8,-.3,.3];
/** Grass bends, moths, Embers, and small animals get out of the way, leaves and balls of straw blow past, and the tails that stream out behind a Drifter are its own. Shadelings live under a Pacer, and the bells of its supper are what it came for. */
const SOFT=/^(cover|moths|embers|skitters|lookouts|hotfoots|furrow|skips|cutters|tumbleweed|blown-leaves|tail|shadeling|supper)$/;

// ---- The way through ----

const NAMES=["vesper","plume","thaw","umbra"].filter(name=>!only || name===only);
const run=spawnSync(binary,["worlds"],{input:NAMES.join("\n"),maxBuffer:2**28});
const lines=run.stdout.toString().trim().split("\n").map(line=>JSON.parse(line)), realms=lines.filter((_,i)=>i%2===0), dials=lines.filter((_,i)=>i%2);
told=new Map(realms.map(realm=>[realm.id,JSON.stringify(realm)]));
for (const name of NAMES) delete PAINTERS[name].cover;

const matrix=new THREE.Matrix4(), at=new THREE.Vector3(), ball=new THREE.Sphere();
/** Points all over a shape: its corners, and more between them where they are far apart. */
const dotted=new Map();
function dots(shape) {
  if (dotted.has(shape.uuid)) return dotted.get(shape.uuid);
  const corners=shape.attributes.position, index=shape.index, all=[], [a,b,c]=[0,1,2].map(()=>new THREE.Vector3());
  for (let i=0;i<(index ? index.count : corners.count)-2;i+=3) {
    [a,b,c].forEach((one,k)=>one.fromBufferAttribute(corners,index ? index.getX(i+k) : i+k));
    const parts=Math.min(12,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/.3));
    for (let u=0;u<=parts;u++) for (let v=0;v<=parts-u;v++) all.push(at.copy(a).multiplyScalar(1-(u+v)/parts).addScaledVector(b,u/parts).addScaledVector(c,v/parts).toArray());
  }
  const few=[...new Map(all.map(one=>[one.map(value=>Math.round(value*10)).join(),one])).values()];
  dotted.set(shape.uuid,few);
  return few;
}
const solid=look=>look.visible && look.depthWrite && look.blending!==THREE.AdditiveBlending && !(look.transparent && look.opacity<.5);

/** What stands within reach of the next few steps, dot by dot. */
let near=[];
function keep(mesh,world,x,z) {
  const shape=mesh.geometry;
  if (!shape.boundingSphere) shape.computeBoundingSphere();
  ball.copy(shape.boundingSphere).applyMatrix4(world);
  if (Math.hypot(ball.center.x-x,ball.center.z-z)>ball.radius+15) return;
  const spots=[];
  for (const dot of dots(shape)) {
    at.fromArray(dot).applyMatrix4(world);
    if (Math.hypot(at.x-x,at.z-z)<15) spots.push(at.x,at.y,at.z);
  }
  if (spots.length) near.push({name:called(mesh),spots});
}

/** What to call it: by its own name, or by what it is made of. */
function called(mesh) {
  for (let one=mesh;one;one=one.parent) if (one.name) return one.name;
  const look=[mesh.material].flat()[0];
  const box=mesh.geometry.boundingBox ?? (mesh.geometry.computeBoundingBox(),mesh.geometry.boundingBox), size=box.getSize(new THREE.Vector3());
  return mesh.geometry.type+"/"+(look.color?.getHexString() ?? look.type)+"/"+size.toArray().map(one=>one.toFixed(1)).join("x")+(mesh.isInstancedMesh ? "*"+mesh.count : "");
}

/** Where somebody walks who comes after it by so many meters, seen from where it is now. */
function behind(way,i,meters,left,cos,sin) {
  const count=way.length, [x,z]=way[i];
  let k=i, long=0;
  while (long<meters) { const [ax,az]=way[k], [bx,bz]=way[(k+count-1)%count]; long+=Math.hypot(ax-bx,az-bz); k=(k+count-1)%count; }
  const [ax,az]=way[k], [bx,bz]=way[(k+1)%count], one=Math.hypot(bx-ax,bz-az) || 1, fx=(bx-ax)/one, fz=(bz-az)/one;
  const dx=ax+fx*(long-meters)+fz*left-x, dz=az+fz*(long-meters)-fx*left-z;
  return [dx*cos-dz*sin,dx*sin+dz*cos];
}

/** Going round the same way again in the same season shows nothing new. */
const gone=new Set(), SEASONS=24;

let wrong=0;
for (const [n,realm] of realms.entries()) {
  const scene=new THREE.Scene(); scene.fog=new THREE.Fog(0,1,100);
  const silent=new Proxy({},{get:()=>()=>{}}), sun=new THREE.DirectionalLight();
  const far=createFar({scene,sun,ambient:new THREE.HemisphereLight(),lamp:new THREE.PointLight(),renderer:{domElement:{style:{}},shadowMap:{}},programs:{async land() {}}},silent,false), camera=new THREE.PerspectiveCamera(60,1.6,.1,400);
  const there={id:realm.id,phase:0,dials:dials[n][0],full:realm.sources.map((_,i)=>i),creatures:[],scenes:[],known:[],marks:[],acts:[],ropes:[],caches:[],wind:[0,0],haven:false};
  const you={id:"1",role:"hiker",x:realm.camp.x,z:realm.camp.z,there,stance:"stand",gear:[]}, view={hikers:[],snakes:[]};
  far.enter(you);
  for (let k=0;k<200 && !far.realm();k++) { await new Promise(done=>setTimeout(done,10)); far.enter(you); }
  // Each creature is seen to be who it is by where it is put. None of them is in its own way.
  const row=which=>-700-13*which, found=new Map();
  there.creatures=realm.creatures.map((_,which)=>[realm.camp.x,row(which),0]);
  far.move(you,.1);
  // The sky comes first, and then the ground.
  const rest=scene.children[0].children.slice(2).filter(one=>!realm.creatures.some((_,which)=>one.position.z===row(which)));
  // Two of them never meet either.
  realm.rides.forEach((ride,i)=>realm.rides.slice(0,i).forEach(other=>{
    const side=BODIES[realm.creatures[ride.which]][0][0];
    const least=Math.min(...ride.way.map(([x,z,up],k)=>{ const [ox,oz,high]=other.way[k], dx=x-ox, by=realm.loops ? dx-realm.loops*Math.round(dx/realm.loops) : dx; return Math.hypot(by,z-oz)+4*Math.abs(up-high); }));
    if (least<2*side+.5) found.set([realm.id,realm.creatures[ride.which],ride.which,"meets",other.which].join(" "),least);
  }));
  realm.rides.forEach(ride=>{
    const kind=realm.creatures[ride.which], bodies=BODIES[kind], count=ride.way.length;
    let last=[Infinity,0], drawn=[Infinity,0];
    for (let i=0;i<count;i++) {
      const [x,z,up]=ride.way[i];
      if (Math.hypot(x-last[0],z-last[1])<.8) continue;
      last=[x,z];
      const before=ride.way[(i+count-1)%count], turn=Math.atan2(x-before[0],z-before[1]);
      const place=[kind,x/1.2,z/1.2,up/2,turn/.5,SEASONS*i/count-.5].map(value=>typeof value==="number" ? Math.round(value) : value).join();
      if (gone.has(place)) continue;
      gone.add(place);
      Object.assign(there,{phase:i/count,dials:dials[n][Math.floor(200*i/count)]});
      there.creatures=realm.creatures.map((_,which)=>{ const other=realm.rides.find(one=>one.which===which); return other ? other.way[i] : [realm.camp.x,-900,0]; });
      if (Math.hypot(x-drawn[0],z-drawn[1])>5) {
        drawn=[x,z];
        Object.assign(you,{x,z});
        const focus=new THREE.Vector3(x,underfoot.height?.(x,z) ?? 0,z);
        camera.position.set(x+4,focus.y+4,z+4); camera.lookAt(focus); camera.updateMatrixWorld();
        // The first time everything goes to its place, and then a moment passes.
        far.enter(you); far.move(you,.1); far.draw(you,view,focus,camera,.1,i);
        for (const part of rest) part.updateMatrixWorld(true);
        near=[];
        for (const part of rest) part.traverseVisible(one=>{
          const looks=[one.material ?? []].flat();
          if (!one.isMesh || !looks.some(solid) || SOFT.test(one.name)) return;
          if (!one.isInstancedMesh) return keep(one,one.matrixWorld,x,z);
          for (let k=0;k<one.count;k++) { one.getMatrixAt(k,matrix); keep(one,matrix.premultiply(one.matrixWorld),x,z); }
        });
      }
      const ground=underfoot.height(x,z), cos=Math.cos(turn), sin=Math.sin(turn);
      const boxes=[...bodies.map(box=>["it",0,0,box]),...(ride.hangs ? [] : ride.places.map(([left,ahead])=>["company",...(ride.follows ? behind(ride.way,i,-ahead,left,cos,sin) : [left,ahead]),HIKER]))];
      for (const {name,spots} of near) for (let k=0;k<spots.length;k+=3) {
        const dx=spots[k]-x, dz=spots[k+2]-z;
        if (dx*dx+dz*dz>90) continue;
        const side=dx*cos-dz*sin, ahead=dx*sin+dz*cos, high=spots[k+1]-ground-up;
        for (const [who,left,fore,[wide,low,top,back,front]] of boxes) if (Math.abs(side-left)<wide && high>low && high<top && ahead-fore>back && ahead-fore<front) {
          const key=[realm.id,kind,ride.which,who,name,Math.round(spots[k]-realm.camp.x),Math.round(spots[k+2])].join(" ");
          found.set(key,Math.max(found.get(key) ?? 0,high));
        }
      }
    }
  });
  for (const [what,high] of found) console.log(what,high.toFixed(2));
  wrong+=found.size;
}
console.log(wrong+" places where one goes through another");
process.exit(wrong ? 1 : 0);
