// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The smaller things that happen on Umbra, each while everybody there
// watches. Most of them can be heard as well as seen, and none has to be read.
// `umbra.rt` says when each step begins, and `concert.ts` has the great one.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { noise, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { overland, parade, stranger } from "../parade.ts";
import { limb, put, rock, weld } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { hush, play } from "./band.ts";
import { byRattle, tutti, youngest } from "./concert.ts";
import { clear, shards } from "./glass.ts";
import { clock, cry, heard, shade, X } from "./waves.ts";

/** What a scene does to all of the light, from 0 to 1. `index.ts` reads it. */
export const mood={rain:0};

/** Up at once, and down again: a thing seen for `seconds`. */
const glimpse=(since: number,seconds: number)=>since<0 ? 0 : rise(0,.07,since)*(1-rise(seconds-.12,seconds+.12,since));
/** Light drawn on the dark: it adds itself to what is there. */
const shining=(color: number,opacity=1)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,fog:false,toneMapped:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});

// ---- They are knots ----

/** Where the tree is, as in `umbra.rt`. Nobody drew faces on it. */
const TREE={x:X+225.6,z:111};
/** A knot on its trunk, by its number: how high, which way, and how large. The trunk is a little narrower higher up. */
export const knot=(i: number)=>({up:.42+.115*i,turn:i*2.4,size:.7+.55*speck(i,61),out:.63-.052*(.42+.115*i)});
export const KNOTS=19;

/** Every trunk round it, as `mossTree` in `land.ts` bends them, and where on it a face is: up, and round from the side of whoever claps. */
const LOOKS=[[.62,-.5],[.95,.55],[1.3,-.15],[1.62,.75],[1.95,-.7]] as const;
/** The rest of the wood has knots as well, and they were watching, too. */
function audience({realm,group,height,phone}: Stage,white: THREE.Material,dark: THREE.Material) {
  const trunks=realm.things.find(({kind})=>kind==="moss-tree")?.at.filter(([x,z])=>Math.hypot(x-TREE.x,z-TREE.z)<(phone ? 13 : 19)) ?? [], many=trunks.length*LOOKS.length;
  const eye=(size: number,shift: number)=>[-.082,.082].map(x=>new THREE.CircleGeometry(size,14).scale(1,1.15,1).translate(x,.055,shift));
  const set=(shape: THREE.BufferGeometry,look: THREE.Material)=>{ const all=new THREE.InstancedMesh(shape,look,many); all.frustumCulled=false; group.add(all); return all; };
  const round=new THREE.TorusGeometry(.038,.012,5,14).scale(1,1.3,1).translate(0,-.11,.012);
  const lit=set(mergeGeometries([...eye(.056,.012),round])!,white), pupils=set(mergeGeometries(eye(.026,.016))!,dark);
  const rings=set(mergeGeometries([.04,.085].map(wide=>new THREE.TorusGeometry(wide,.013,4,12)))!,heard(0x8d7c78,{},3));
  const spot=new THREE.Object3D(), middle=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
  trunks.forEach(([x,z,,size,turn],t)=>LOOKS.forEach(([high,round],k)=>{
    const bend=1+Math.floor(2*speck(Math.round(x*9),Math.round(z*9))), way=Math.atan2(TREE.x-1.6-x,TREE.z-1-z)+round+.5*(speck(t,k+63)-.5), y=high+.2*speck(k,t+64);
    // Where the middle of a bent trunk is, at this height.
    middle.set(y<1.2 ? .12*bend*(y+.2)/1.4 : .12*bend+(-.08-.12*bend)*(y-1.2)/1.2,0,y<1.2 ? .1*(y+.2)/1.4 : .1-.1*(y-1.2)/1.2).applyAxisAngle(up,turn).multiplyScalar(size);
    const out=size*(.415-.2*(y+.2)/3.6);
    spot.position.set(x+middle.x+out*Math.sin(way),height(x,z)+size*y,z+middle.z+out*Math.cos(way));
    spot.rotation.set(0,way,0);
    spot.scale.setScalar(size*(.85+.5*speck(k,t+65)));
    spot.updateMatrix();
    for (const all of [lit,pupils,rings]) all.setMatrixAt(t*LOOKS.length+k,spot.matrix);
  }));
  lit.renderOrder=3;
  pupils.renderOrder=4;
  return (seen: boolean,near: boolean)=>{ lit.visible=pupils.visible=seen; rings.visible=near; };
}

function faces(stage: Stage) {
  const {group,height}=stage, tree=new THREE.Group(), white=shining(0xeaf4ff), dark=new THREE.MeshBasicMaterial({color:0x04060c,transparent:true,depthWrite:false}), drawn=new THREE.Group(), looks: { face: THREE.Object3D; at: THREE.Vector3 }[]=[];
  tree.position.set(TREE.x,height(TREE.x,TREE.z),TREE.z);
  for (let i=0;i<KNOTS;i++) {
    const {up,turn,size,out}=knot(i), face=new THREE.Group(), kind=Math.floor(4*speck(i,62));
    for (const x of [-.082,.082]) {
      // Each eye is wide open. You did clap.
      put(face,new THREE.CircleGeometry(.056,20),white,x,.055,.012).scale.y=1.15;
      looks.push({face,at:new THREE.Vector3(x,.055,.016)});
      const brow=put(face,new THREE.TorusGeometry(.07,.009,5,14,Math.PI*.7),white,x,.078,.012);
      brow.rotation.z=Math.PI*.15+(x<0 ? .22 : -.22);
    }
    put(face,new THREE.CapsuleGeometry(.013,.05,4,8),white,0,-.012,.014);
    // Some are surprised, one is pleased, and one has been waiting for you to do that.
    if (kind<2) put(face,new THREE.TorusGeometry(.038,.012,6,18),white,0,-.11,.012).scale.y=1.3;
    else { const mouth=put(face,new THREE.TorusGeometry(.066,.011,6,16,Math.PI*.8),white,0,kind===2 ? -.075 : -.145,.012); mouth.rotation.z=kind===2 ? Math.PI*1.1 : Math.PI*.1; }
    face.scale.setScalar(size*1.25);
    face.position.set((out+.03)*Math.sin(turn),up,(out+.03)*Math.cos(turn));
    face.rotation.y=turn;
    face.updateMatrix();
    drawn.add(face);
  }
  const pupils=new THREE.InstancedMesh(new THREE.CircleGeometry(.024,14),dark,looks.length), spot=new THREE.Matrix4();
  pupils.frustumCulled=false;
  tree.add(weld(drawn),pupils);
  tree.traverse(one=>{ one.castShadow=one.receiveShadow=false; one.renderOrder=3; });
  pupils.renderOrder=4;
  group.add(tree);
  const wood=audience(stage,white,dark), cue=cues(), eye=new THREE.Vector3(), own=new THREE.Vector3();
  return (now: Now)=>{
    const scene=playing(now,"faces");
    cue(scene,"clap",()=>{ cry(scene!.x,scene!.z,12,1.7,"clap"); play("sigh",3,.5,TREE,{loud:.1,delay:.1,rate:1.5}); });
    cue(scene,"again",()=>cry(scene!.x,scene!.z,12,1.7,"clap"));
    const seen=scene ? glimpse(scene.since("clap")-.06,.62) : 0;
    tree.visible=seen>.01;
    wood(tree.visible,Math.hypot(now.focus.x-TREE.x,now.focus.z-TREE.z)<60);
    if (!tree.visible) return;
    white.opacity=.95*seen; dark.opacity=seen;
    // All of them look at whoever did that.
    tree.worldToLocal(eye.copy(now.camera.position));
    looks.forEach(({face,at},i)=>{
      own.copy(eye).applyMatrix4(spot.copy(face.matrix).invert()).normalize().multiplyScalar(.026);
      pupils.setMatrixAt(i,spot.makeTranslation(at.x+own.x,at.y+own.y,at.z).premultiply(face.matrix));
    });
    pupils.instanceMatrix.needsUpdate=true;
  };
}

// ---- It has never rained here ----

const RAINS={x:X+118,z:-114}, WET=9.5;
function rain({group,height,phone}: Stage) {
  const many=phone ? 260 : 620, spots: number[]=[], seeds: number[]=[], lands: number[]=[], out=new THREE.Group();
  const spot=(i: number)=>{ const away=WET*Math.sqrt(speck(i,72)), turn=2*Math.PI*speck(i,73); return [away*Math.sin(turn),away*Math.cos(turn)] as const; };
  for (let i=0;i<many;i++) {
    const [x,z]=spot(i), y=height(RAINS.x+x,RAINS.z+z)-height(RAINS.x,RAINS.z), when=speck(i,74);
    spots.push(x,y,z,x,y,z); seeds.push(when,0,when,1);
    // Where it lands, a small ring.
    for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]] as const) lands.push(x,y+.045,z,u,v,when);
  }
  const uniforms={time:{value:0},much:{value:0},dark:{value:0}};
  // Against a bright sky rain is dark, and against a dark one it is bright.
  const falling=new THREE.BufferGeometry();
  falling.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  falling.setAttribute("seed",new THREE.Float32BufferAttribute(seeds,2));
  const look=(vertex: string,fragment: string)=>new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:"uniform float time,much;varying vec2 at;varying float strong;"+vertex,
    fragmentShader:"uniform float dark;varying vec2 at;varying float strong;"+fragment+"\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"});
  const drops=new THREE.LineSegments(falling,look(`attribute vec2 seed;void main(){
      float t=fract(time*.95+seed.x*7.31),up=8.5*(1.-t)+seed.y*(.34+.2*seed.x);
      at=vec2(seed.y);strong=step(seed.x*.999,much)*smoothstep(8.6,7.,up);
      vec4 p=modelViewMatrix*vec4(position+vec3(0.,up,0.),1.);gl_Position=projectionMatrix*p;}`,
    "void main(){gl_FragColor=vec4(mix(vec3(.2,.24,.42),vec3(.55,.76,1.),dark),strong*(1.-.6*at.x)*.9);"));
  const splash=new THREE.BufferGeometry(), stride=6, all=new THREE.InterleavedBuffer(new Float32Array(lands),stride);
  splash.setAttribute("position",new THREE.InterleavedBufferAttribute(all,3,0));
  splash.setAttribute("corner",new THREE.InterleavedBufferAttribute(all,3,3));
  const rings=new THREE.Mesh(splash,look(`attribute vec3 corner;void main(){
      float t=fract(time*.95+corner.z*7.31);at=corner.xy;
      strong=step(corner.z*.999,much)*pow(1.-t,2.)*step(.0,t);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position+vec3(corner.x,0.,corner.y)*(.06+.42*sqrt(t)),1.);}`,
    "void main(){float r=length(at);float line=smoothstep(.62,.86,r)*smoothstep(1.,.9,r);gl_FragColor=vec4(mix(vec3(.95,.97,1.),vec3(.6,.85,1.),dark),strong*line);"));
  drops.frustumCulled=rings.frustumCulled=false;
  out.add(drops,rings);
  out.position.set(RAINS.x,height(RAINS.x,RAINS.z),RAINS.z);
  group.add(out);
  const cue=cues();
  let next=0;
  return (now: Now)=>{
    const scene=playing(now,"rain"), much=scene ? scene.through("rain",4.5)*(1-scene.through("dry",4)) : 0;
    out.visible=much>0;
    mood.rain=much;
    // First, your ear against cold stone, and in there, something ticks.
    cue(scene,"listen",()=>{ hush(20); for (let i=0;i<6;i++) play("drop",84+[0,3,-2,5,1,7][i]!,.2,RAINS,{loud:.05+.012*i,delay:.35*i+.2*speck(i,75)}); });
    cue(scene,"rain",()=>play("rain",0,9.5,null,{loud:.13}));
    cue(scene,"rain",()=>play("rain",1,9.5,null,{loud:.12}),7.2);
    if (!scene || much<=0) return;
    uniforms.time.value=now.still ? 3.3 : scene.age;
    uniforms.much.value=much;
    uniforms.dark.value=shade(now);
    if ((next-=now.dt)<0) {
      next=.05+.09*Math.random();
      const [x,z]=spot(Math.floor(many*Math.random()));
      play("drop",76+Math.floor(16*Math.random()),.2,{x:RAINS.x+x,z:RAINS.z+z},{loud:.055*much,reach:22});
    }
  };
}

// ---- The last pipe ----

/** The pipe that is a door. As in `umbra.rt`. It has turned this far from east toward the vent of the great moon, so that whoever has just played looks in. */
export const DOOR={x:X-198.2,z:6,wide:.86,open:.5,high:2.05,turn:.8};
export const TALL=5;
/** The wall of a pipe. In the one that is a door, a piece of it is loose, and hangs on a hinge. */
export function tube(door: boolean,tall: number): { wall: THREE.BufferGeometry; loose: THREE.BufferGeometry } {
  const wall=door ? new THREE.CylinderGeometry(.82,.9,tall,40,24,true) : new THREE.CylinderGeometry(.78,.9,tall,18,14,true), at=wall.attributes.position!, shades=new Float32Array(3*at.count), low=new THREE.Color(0x4f4860), high=new THREE.Color(door ? 0xd0bccc : 0xb0a4bc), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    // It grew a ring at a time, as a stalagmite does, and it was never quite straight.
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), turn=Math.atan2(x,z), k=1+.05*Math.sin(y*5.3)+.05*noise(turn*2,y*.8);
    at.setXYZ(i,x*k+.05*Math.sin(y*.9),y,z*k);
    shade.copy(low).lerp(high,.45+.35*Math.sin(y*5.3)+.4*noise(turn*2+4,y*1.7));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  wall.setAttribute("color",new THREE.BufferAttribute(shades,3));
  wall.computeVertexNormals();
  const loose=wall.clone();
  if (door) {
    // Whole squares, of two triangles each, so that it has a straight edge.
    const faces=[...wall.index!.array], kept: number[]=[], cut: number[]=[];
    for (let i=0;i<faces.length;i+=6) {
      const square=faces.slice(i,i+6), mid=(get: (k: number) => number)=>square.reduce((sum,k)=>sum+get(k)/6,0);
      const off=Math.abs(Math.atan2(mid(k=>at.getZ(k)),mid(k=>at.getX(k))));
      (off<DOOR.open && mid(k=>at.getY(k))+tall/2<DOOR.high ? cut : kept).push(...square);
    }
    wall.setIndex(kept);
    loose.setIndex(cut);
  }
  return {wall,loose};
}
/** The light that falls out of a door: as wide as the door at first, then wider, and weaker toward its sides and its end. */
function spilled(ground: (x: number,z: number) => number): THREE.BufferGeometry {
  const shape=new THREE.PlaneGeometry(1,1,12,14), at=shape.attributes.position!, shades=new Float32Array(3*at.count);
  for (let i=0;i<at.count;i++) {
    const out=at.getY(i)+.5, side=2*at.getX(i), x=.8+4.6*out, z=side*(.5+1.5*out), left=(1-side*side)**1.5*(1-out)**1.6;
    at.setXYZ(i,x,ground(x,z),z);
    shades.fill(left,3*i,3*i+3);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  return shape;
}
function door(stage: Stage) {
  const {group,height}=stage;
  const whole=new THREE.Group(), hinge=new THREE.Group();
  whole.position.set(DOOR.x,height(DOOR.x,DOOR.z),DOOR.z);
  whole.rotation.y=DOOR.turn;
  const east=Math.cos(DOOR.turn), north=Math.sin(DOOR.turn);
  // The piece that was cut out of the pipe. It swings on its north edge. East is a quarter turn from south.
  const edge=Math.PI/2+DOOR.open, px=(DOOR.wide+.03)*Math.sin(edge), pz=(DOOR.wide+.03)*Math.cos(edge), {loose}=tube(true,TALL);
  // A little larger than its hole, as a lid is, with an edge that catches the light.
  put(hinge,loose.translate(0,TALL/2,0).scale(1.03,1,1.03).translate(-px,0,-pz),heard(0xffffff,{vertexColors:true,side:THREE.DoubleSide,roughness:.75},1.6));
  for (let i=0;i<3;i++) put(hinge,new THREE.SphereGeometry(.045,10,8),heard(0xe6cf9a,{},4),DOOR.wide+.07-px,1.28+.15*i,-pz);
  hinge.position.set(px,.02,pz);
  whole.add(hinge);
  // Light on the ground in front of it, and the breath that comes out.
  const warm=shining(0xffb468,0), spill=put(whole,spilled((x,z)=>height(DOOR.x+x*east+z*north,DOOR.z-x*north+z*east)-whole.position.y+.05),warm);
  warm.vertexColors=true;
  const glow=new THREE.MeshBasicMaterial({color:0xffd9a0,fog:false,toneMapped:false}), lamp=put(whole,new THREE.SphereGeometry(.055,12,10),glow,-.42,1.62,.1);
  const mist=new THREE.SpriteMaterial({map:haze(),color:0xffe6c4,transparent:true,depthWrite:false}), puffs=Array.from({length:8},()=>{ const one=new THREE.Sprite(mist); whole.add(one); return one; });
  for (const one of [spill,lamp]) one.castShadow=one.receiveShadow=false;
  group.add(whole);
  const cue=cues(), front={x:DOOR.x+east,z:DOOR.z-north};
  // The Organ has asked, with the knock that everybody knows: see `organ.ts`. Everybody knows the answer, too.
  const ANSWER=[0,.36];
  return (now: Now)=>{
    const scene=playing(now,"door");
    // Whoever played it is turned to the last pipe, as everybody turns to a door that somebody knocks on. It is not behind their own back.
    if (scene?.mine) cue(scene,"answers",()=>stage.glance(Math.atan2(now.focus.x-DOOR.x,now.focus.z-DOOR.z),-.06,.3),.05);
    cue(scene,"answers",()=>{
      ANSWER.forEach((at,i)=>play("knock",[52,53][i]!,.2,front,{loud:.3,delay:at}));
      play("pipe",53,4.5,DOOR,{loud:.09,delay:.5});
      play("hum",41,6,null,{loud:.07,delay:.4});
      cry(DOOR.x,DOOR.z,16,1,"echo",3);
    });
    cue(scene,"opens",()=>{ play("grind",1,1.5,DOOR,{loud:.2}); play("sigh",5,2.8,DOOR,{loud:.2,delay:.5}); });
    cue(scene,"room",()=>[53,57,60,65].forEach((key,i)=>play("pipe",key,5.5-.4*i,DOOR,{loud:.045,delay:.3*i})));
    cue(scene,"shuts",()=>play("grind",2,1.5,DOOR,{loud:.18}));
    cue(scene,"shuts",()=>play("knock",48,.3,DOOR,{loud:.25}),1.5);
    const open=scene ? scene.through("opens",1.5)*(1-scene.through("shuts",1.5)) : 0;
    // Each knock from inside makes it jump a little.
    const jumps=scene ? ANSWER.reduce((sum,at)=>sum+.03*glimpse(scene.since("answers")-at,.1),0) : 0;
    hinge.rotation.y=-1.9*open+jumps;
    warm.opacity=.45*open*(.35+.65*shade(now));
    spill.visible=lamp.visible=open>.01;
    mist.opacity=.2*open;
    puffs.forEach((one,i)=>{
      const out=((scene?.age ?? 0)*.22+i/8)%1;
      one.visible=open>.02;
      one.position.set(.2+2.2*out,.5+1.1*speck(i,81)+.7*out,(speck(i,82)-.5)*(.7+1.4*out));
      one.scale.setScalar((.5+1.5*out)*(1-rise(.7,1,out))+.01);
    });
  };
}
/** What stands in the very small room behind the door, for as long as that is open. It stands there when it is shut, too. */
export function smallRoom(): THREE.Group {
  const room=new THREE.Group(), wood=heard(0x8a5f42,{roughness:.8},.7), cloth=heard(0x9c4a3c,{},.5);
  /** Lit by the one lamp, which hangs at the left: brightest close to it. */
  const lit=(shape: THREE.BufferGeometry,color: (turn: number,y: number) => number)=>{
    const at=shape.attributes.position!, shades=new Float32Array(3*at.count), tint=new THREE.Color();
    for (let i=0;i<at.count;i++) {
      const x=at.getX(i), y=at.getY(i), z=at.getZ(i), near=1/(1+2.2*((x+.42)**2+(y-1.62)**2+(z-.1)**2));
      tint.set(color(Math.atan2(x,z),y)).multiplyScalar(.12+.88*near);
      shades.set([tint.r,tint.g,tint.b],3*i);
    }
    shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
    return shape;
  };
  const glows=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false});
  put(room,lit(new THREE.CylinderGeometry(.79,.79,.05,28,1).translate(0,.06,0),()=>0x9a7450),glows);
  // Behind it all, a rug on the wall, with a pattern that somebody has worn off in the middle. Somebody lives here, now and then.
  const rug=new THREE.CylinderGeometry(.75,.75,1.2,60,44,true,Math.PI*1.14,Math.PI*.72).toNonIndexed().translate(0,1.2,0);
  put(room,lit(rug,(turn,y)=>{
    const u=((turn+Math.PI*2)%(Math.PI*2)-Math.PI*1.5)*.75, v=y-1.2, edge=Math.max(Math.abs(u)/.8,Math.abs(v)/.58), diamond=(Math.abs(((u/.3+.5)%1+1)%1-.5)*2+Math.abs(((v/.36+.5)%1+1)%1-.5)*2);
    return edge>.88 ? 0xe0b878 : edge>.8 ? 0x5a2c38 : diamond<.32 ? 0xf0d49a : diamond<.62 ? 0x4a5a78 : diamond<.8 ? 0xe0b878 : 0xa8462c;
  }),glows);
  // A stool, a small table, and a cup for each of you.
  put(room,new THREE.CylinderGeometry(.17,.15,.05,12),wood,-.1,.42,-.42);
  for (let i=0;i<3;i++) put(room,limb([[-.1+.05*Math.sin(i*2.1),.4,-.42+.05*Math.cos(i*2.1)],[-.1+.15*Math.sin(i*2.1),.03,-.42+.15*Math.cos(i*2.1)]],.018,.014,5,2),wood);
  put(room,new THREE.CylinderGeometry(.24,.24,.04,14),wood,-.34,.62,.12);
  put(room,new THREE.CylinderGeometry(.03,.05,.6,8),wood,-.34,.32,.12);
  for (const z of [.02,.22]) put(room,new THREE.CylinderGeometry(.045,.035,.08,10),heard(0xe8dcc8,{emissive:0xff9a48,emissiveIntensity:.25},.4),-.27,.68,z);
  put(room,new THREE.SphereGeometry(.17,12,8),cloth,-.1,.49,-.42).scale.y=.35;
  put(room,limb([[-.42,1.95,.1],[-.42,1.68,.1]],.008,.008,4,2),wood);
  for (const node of room.children) node.castShadow=false;
  return room;
}

// ---- Two hum, and the third never can ----

const VIEW={x:X+510,z:-60};
function chord(stage: Stage) {
  const {group,height,phone}=stage, small=36, stones=new THREE.InstancedMesh(rock(.07,5,{color:0x6a6280,top:0xb8acc0,detail:0}),heard(0xffffff,{vertexColors:true}),small), spot=new THREE.Object3D();
  stones.frustumCulled=false;
  group.add(stones);
  // They have gathered here every dark for as long as there have been two notes. They keep their heads down, and wait for a third.
  const guests=Array.from({length:phone ? 7 : 11},(_,i)=>{ const turn=.35+i*2*Math.PI/(phone ? 7 : 11), away=6.4+3*speck(i,91); return {x:VIEW.x+away*Math.sin(turn),z:VIEW.z+away*Math.cos(turn)}; });
  const crowd=parade(stage,guests.map((_,i)=>stranger(i+500,"umbra")),{middle:VIEW,size:2.4,near:phone ? 3 : 8,shine:0x35ffb8,also:byRattle}), ways=guests.map(({x,z})=>overland(height,[[x-3,z],[x,z,"coil"]],2.4));
  const cue=cues(), look=new THREE.Vector3();
  let shakes=0;
  return (now: Now)=>{
    const scene=playing(now,"chord"), away=Math.hypot(now.focus.x-VIEW.x,now.focus.z-VIEW.z), dark=shade(now), near=away<70;
    cue(scene,"third",()=>{ hush(30); [41,45,48].forEach((key,i)=>{ play("hum",key,11,null,{loud:.1,delay:i===2 ? .1 : 0}); play("hum",key,11,null,{loud:.09,delay:9.4}); play("hum",key,11,null,{loud:.07,delay:18.6}); }); cry(scene!.x,scene!.z,60,1.2,"none",6); });
    cue(scene,"closer",()=>[65,69,72,77].forEach((key,i)=>play("pipe",key,6,null,{loud:.018,delay:.9*i})));
    stones.visible=near;
    if (!near) { crowd.draw(now); return; }
    const whole=scene ? scene.through("third",2)*(1-scene.through("back",4)) : 0, calm=scene ? scene.through("still",2)*(1-scene.through("back",3)) : 0;
    for (let i=0;i<3;i++) if (scene) tutti.moons[i]=Math.max(tutti.moons[i]!,.75*whole);
    // Each moon shakes the ground with its note, a little, all day. What is loose hops.
    const humming=now.there.dials[1] ?? 0;
    shakes+=((humming>.5 && !now.still ? .4+.6*Math.min(1,humming/2) : 0)*(1-calm)-shakes)*Math.min(1,now.dt*3);
    for (let i=0;i<small;i++) {
      const turn=i*2.4, out=1.6+5.4*Math.sqrt(speck(i,92)), x=VIEW.x+out*Math.sin(turn), z=VIEW.z+out*Math.cos(turn), hop=Math.abs(Math.sin(clock(now)*(7+4*speck(i,93))+i));
      spot.position.set(x,height(x,z)+.03+.16*shakes*hop*(.4+.6*speck(i,94)),z);
      spot.rotation.set(shakes*hop*.7+i,i,shakes*hop*.5);
      spot.scale.setScalar(.6+speck(i,95));
      spot.updateMatrix();
      stones.setMatrixAt(i,spot.matrix);
    }
    stones.instanceMatrix.needsUpdate=true;
    // Everything turns to look.
    ways.forEach((way,i)=>{
      const up=calm*rise(.15*speck(i,96),.6+.4*speck(i,96),calm), sky=scene ? scene.through("closer",3)*(1-scene.through("back",3)) : 0;
      look.set(scene?.x ?? VIEW.x,height(VIEW.x,VIEW.z)+1.2,scene?.z ?? VIEW.z);
      look.lerp(new THREE.Vector3(VIEW.x+80,height(VIEW.x,VIEW.z)+34,VIEW.z-45),.9*sky);
      crowd.put(i,{way,at:way.rests[0]!,neck:.06+.62*up,tail:.12+.34*up,looks:up>.05 ? look : null,glow:.25+dark*(.35+1.2*up),rattles:0});
    });
    crowd.draw(now);
  };
}

// ---- Somebody with a wrench ----

const VALVE={x:X+431,z:-13};
function wrench({group,height}: Stage) {
  const here=new THREE.Group(), {one: figure,line}=somebody(), iron=heard(0x8a7f88,{metalness:.5,roughness:.45},2), wheel=new THREE.Group();
  here.position.set(VALVE.x,height(VALVE.x,VALVE.z),VALVE.z);
  // A pipe that nobody on Umbra could have made, with a wheel on it that somebody has just turned.
  put(here,limb([[.1,-.3,-.75],[.1,.62,-.75],[.1,.86,-.62],[.1,.9,-.32]],.085,.075,12,12),iron);
  put(here,new THREE.TorusGeometry(.095,.03,8,16),iron,.1,.9,-.33);
  put(here,new THREE.CylinderGeometry(.12,.12,.1,12),iron,.1,.5,-.75);
  put(wheel,new THREE.TorusGeometry(.15,.022,8,22),heard(0xb8543a,{metalness:.3,roughness:.5},2.4));
  for (let i=0;i<4;i++) put(wheel,new THREE.BoxGeometry(.28,.02,.02),iron).rotation.z=i*Math.PI/4;
  wheel.position.set(.1,.5,-.62);
  here.add(wheel);
  put(here,rock(.5,31,{color:0x5c5674,top:0xa094ac,detail:2}),heard(0xffffff,{vertexColors:true}),.1,-.12,-.8).scale.set(1.3,.5,1);
  const steam=new THREE.SpriteMaterial({map:haze(),color:0xd8f0f4,transparent:true,depthWrite:false}), puffs=Array.from({length:7},()=>{ const puff=new THREE.Sprite(steam); here.add(puff); return puff; });
  figure.position.set(-.45,0,-.2);
  figure.rotation.y=Math.atan2(X+420-VALVE.x,-16-VALVE.z);
  here.add(figure);
  group.add(here);
  const cue=cues();
  let fixed=0, leaks=1, whistled=0;
  return (now: Now)=>{
    const scene=playing(now,"wrench"), away=Math.hypot(now.focus.x-VALVE.x,now.focus.z-VALVE.z);
    cue(scene,"clap",()=>cry(scene!.x,scene!.z,30,1.5,"clap"));
    // One turn of a wheel, in the dark, by somebody who has been asked not to be here.
    cue(scene,"clap",()=>play("grind",3,.7,VALVE,{loud:.16}),1.3);
    cue(scene,"again",()=>cry(scene!.x,scene!.z,30,1.5,"clap"));
    if (scene && scene.since("clap")>1.4) fixed=150;
    fixed-=now.dt;
    leaks+=((fixed>0 ? 0 : 1)-leaks)*Math.min(1,now.dt*2.4);
    here.visible=away<150;
    if (leaks>.3 && away<45 && (whistled-=now.dt)<0) { whistled=1.5; play("pipe",91,2.1,VALVE,{loud:.05*leaks,reach:42}); }
    wheel.rotation.z=1.9*(scene ? scene.through("clap",2.1) : fixed>0 ? 1 : 0);
    steam.opacity=.3*leaks;
    puffs.forEach((puff,i)=>{
      const out=(now.time*.55+i/7)%1;
      puff.visible=leaks>.03;
      puff.position.set(.1+.1*Math.sin(i*2),.92+.9*out,-.25+1.3*out);
      puff.scale.setScalar((.12+.75*out)*(1-rise(.7,1,out))+.01);
    });
    const seen=scene ? glimpse(scene.since("clap")-.12,.95) : 0;
    figure.visible=seen>.01;
    line.uniforms.seen!.value=seen;
  };
}
/** Whoever does the repairs, as a sound would draw them: only the edges, and the lines that the ring has just passed. */
function somebody() {
  const one=new THREE.Group(), line=new THREE.ShaderMaterial({transparent:true,uniforms:{seen:{value:0}},
    vertexShader:"varying vec3 n,v,p;void main(){vec4 at=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-at.xyz;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*at;}",
    fragmentShader:`uniform float seen;varying vec3 n,v,p;void main(){
      float rim=pow(1.-abs(dot(normalize(n),normalize(v))),2.6),lines=smoothstep(.42,.5,abs(fract(p.y*13.)-.5));
      // Dark in the middle, so that what is in front can be told from what is behind.
      gl_FragColor=vec4(mix(vec3(.012,.02,.05),vec3(.62,.82,1.),clamp(.05+1.25*rim+.16*lines,0.,1.)),seen);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  for (const x of [-.25,.25]) put(one,new THREE.CapsuleGeometry(.12,.42,5,14),line,x,.12,0).rotation.x=Math.PI/2;
  put(one,new THREE.BoxGeometry(.36,.12,.4),line,0,.26,0);
  put(one,new THREE.CylinderGeometry(.2,.27,.62,24),line,0,.63,0).scale.z=.82;
  put(one,new THREE.SphereGeometry(.2,24,12,0,Math.PI*2,0,Math.PI/2),line,0,.94,0).scale.set(1,.5,.82);
  put(one,new THREE.CylinderGeometry(.05,.06,.14,12),line,0,1.08,0);
  const head=new THREE.Group();
  put(head,new THREE.CapsuleGeometry(.125,.15,6,18),line).rotation.z=Math.PI/2;
  put(head,new THREE.CapsuleGeometry(.092,.15,6,18),line,0,0,.06).rotation.z=Math.PI/2;
  put(head,new THREE.CylinderGeometry(.008,.008,.16,6),line,.15,.17,-.03);
  put(head,new THREE.SphereGeometry(.022,8,6),line,.15,.26,-.03);
  head.position.y=1.24;
  // It has heard you, and has turned its head to see who claps at this hour.
  head.rotation.set(.05,.35,.12);
  one.add(head);
  put(one,limb([[-.24,.92,0],[-.42,.72,.1],[-.36,.55,.32]],.045,.036,8,8),line);
  put(one,limb([[.24,.92,0],[.44,1.0,.12],[.46,1.28,.2]],.045,.036,8,8),line);
  // The wrench, held up, as if the clap had been a question.
  put(one,new THREE.BoxGeometry(.05,.44,.03),line,.46,1.48,.2);
  put(one,new THREE.TorusGeometry(.075,.026,6,16,4.4),line,.46,1.76,.2).rotation.z=2.5;
  one.traverse(node=>{ node.castShadow=node.receiveShadow=false; });
  return {one,line};
}

// ---- A spark, for a jar ----

const STRIKES={x:X+94,z:-98};
function spark({group,height}: Stage) {
  const here=new THREE.Group(), stones=[-1,1].map(()=>{ const one=new THREE.Group(), held=shards(clear(),.055,2,1,.17).children[0]!; one.add(held); here.add(one); return one; });
  here.position.set(STRIKES.x,height(STRIKES.x,STRIKES.z)+.62,STRIKES.z);
  const blue=new THREE.SpriteMaterial({map:haze(),color:0x8fb8ff,transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:THREE.AdditiveBlending}), light=new THREE.Sprite(blue), core=new THREE.Mesh(new THREE.OctahedronGeometry(.03),new THREE.MeshBasicMaterial({color:0xf2f8ff,fog:false,toneMapped:false}));
  here.add(light,core);
  const jar=new THREE.Group(), glass=new THREE.MeshStandardMaterial({color:0xcfe2f0,transparent:true,opacity:.26,roughness:.08,side:THREE.DoubleSide,depthWrite:false});
  put(jar,new THREE.CylinderGeometry(.13,.13,.26,20,1,true),glass);
  put(jar,new THREE.CylinderGeometry(.095,.13,.05,20,1,true),glass,0,.155,0);
  put(jar,new THREE.CylinderGeometry(.1,.1,.045,20),heard(0xb8904e,{metalness:.6,roughness:.4}),0,.2,0);
  put(jar,new THREE.CylinderGeometry(.128,.128,.012,20),glass,0,-.13,0);
  here.add(jar);
  for (const one of jar.children) one.castShadow=false;
  group.add(here);
  const cue=cues();
  return (now: Now)=>{
    const scene=playing(now,"spark");
    here.visible=Boolean(scene);
    if (!scene) { cue(null,"",()=>{}); return; }
    cue(scene,"strike",()=>play("knock",89,.2,STRIKES,{loud:.1,delay:.3}));
    cue(scene,"spark",()=>{ play("spark",1,1.1,STRIKES,{loud:.3}); play("glass",89,2.2,STRIKES,{loud:.12}); cry(STRIKES.x,STRIKES.z,18,1.7,"none",1.6); });
    cue(scene,"jar",()=>play("cup",84,1.6,STRIKES,{loud:.1,delay:.12}));
    // Two stones come together, and part again.
    const hit=scene.since("strike")-.4, apart=.05+.5*Math.min(1,Math.abs(hit)/.4)**1.5, gone=1-rise(.5,.9,hit);
    stones.forEach((one,i)=>{ const side=i ? 1 : -1; one.visible=gone>.01; one.position.set(side*apart,.22,.02*side); one.rotation.set(.2,side,side*1.05); one.scale.setScalar(.35+.65*gone); });
    // It lasts for one second. It is in no hurry.
    const lit=scene.since("spark"), inJar=scene.through("jar",.35), up=.24+.34*Math.sin(Math.min(1,lit/.75)*Math.PI*.55), t=now.still ? 0 : scene.age, left=scene.ending(.7);
    core.visible=light.visible=lit>0;
    core.position.set(.1*Math.sin(lit*3)*(1-inJar)+inJar*.055*Math.sin(t*7),up*(1-inJar)+inJar*(.4+.05*Math.sin(t*9.3)),inJar*.055*Math.cos(t*7));
    light.position.copy(core.position);
    core.rotation.set(t*5,t*7,0);
    core.scale.setScalar(left*(1+.3*Math.sin(t*31)));
    light.scale.setScalar((1.5-.75*inJar)*left);
    jar.visible=scene.since("jar")>-.35;
    jar.position.set(0,.4+.55*(1-rise(-.35,.15,scene.since("jar"))),0);
    jar.scale.setScalar(.2+.8*left);
  };
}

// ---- One drop, on the beat ----

function cup({group,height}: Stage,id: string,at: { x: number; z: number }) {
  const here=new THREE.Group(), blue=new THREE.MeshBasicMaterial({color:0x7ab8ff,fog:false,toneMapped:false}), line=shining(0xa8d4ff,0);
  here.position.set(at.x,height(at.x,at.z)+.7,at.z);
  const drop=put(here,new THREE.SphereGeometry(.022,12,9),blue), pool=put(here,new THREE.CircleGeometry(.105,20),blue,0,-.09,0);
  pool.rotation.x=-Math.PI/2;
  const rings=Array.from({length:4},()=>{ const ring=put(here,new THREE.TorusGeometry(1,.012,5,48),line.clone()); ring.rotation.x=Math.PI/2; return ring; });
  for (const one of [drop,pool,...rings]) one.castShadow=one.receiveShadow=false;
  group.add(here);
  const cue=cues(), KEY=86, spots=rings.map(ring=>ring.geometry.attributes.position!.clone());
  return (now: Now)=>{
    const scene=playing(now,id);
    here.visible=Boolean(scene);
    if (!scene) { cue(null,"",()=>{}); return; }
    // It puts its head to the cup, and taps it once.
    cue(scene,"listens",()=>play("knock",86,.2,at,{loud:.05,delay:.6}));
    // Flat. Then nearly. Then right.
    cue(scene,"bites",()=>{ play("cup",KEY,2.4,at,{loud:.16,rate:.945}); cry(at.x,at.z,12,.9); });
    cue(scene,"tunes",()=>{ play("cup",KEY,2.4,at,{loud:.13,rate:.975}); play("cup",KEY,3.4,at,{loud:.18,rate:1,delay:1.3}); play("glass",KEY-12,3,at,{loud:.08,delay:1.3}); });
    cue(scene,"tunes",()=>cry(at.x,at.z,18,1.2),1.3);
    cue(scene,"drop",()=>{ play("drop",91,.3,at,{loud:.2,delay:.42}); play("glass",91,2.4,at,{loud:.07,delay:.44}); });
    const bitten=scene.since("bites"), flat=1-.6*scene.through("tunes",.2)-.4*rise(1.2,1.5,scene.since("tunes"));
    rings.forEach((ring,i)=>{
      // The rim shows its note: a ring that is out of shape, until it is in tune.
      const age=((Math.max(0,bitten)*.8+i/4)%1), shape=ring.geometry.attributes.position!, from=spots[i]!;
      for (let k=0;k<shape.count;k++) { const x=from.getX(k), y=from.getY(k), turn=Math.atan2(y,x), k1=1+.22*flat*Math.sin(turn*5+now.time*9)*Math.sin(turn*2-now.time*5); shape.setXY(k,x*k1,y*k1); }
      shape.needsUpdate=true;
      ring.scale.setScalar(.14+.75*age);
      ring.position.y=.02+.1*age;
      (ring.material as THREE.MeshBasicMaterial).opacity=bitten>0 ? .9*(1-age)*rise(0,.2,bitten)*(1-rise(3.4,4.4,scene.since("tunes")))*(1-.4*flat) : 0;
    });
    const falls=scene.since("drop"), t=Math.max(0,falls-.05);
    drop.visible=falls>-.6 && t<.36;
    drop.position.y=.5-Math.min(.58,4.6*t*t);
    drop.scale.set(1,1.25,1).multiplyScalar(rise(-.6,0,falls));
    pool.visible=t>.34;
    pool.scale.setScalar(.35+.65*rise(.34,.8,t));
  };
}

// ---- One note, over and over ----

const QUIETLY={x:X+188,z:116};
function pupil(stage: Stage) {
  const {group,height}=stage, crowd=parade(stage,[youngest()],{middle:QUIETLY,size:1.35,near:1,shine:0xffc860,also:byRattle}), way=overland(height,[[QUIETLY.x+3,QUIETLY.z+1],[QUIETLY.x,QUIETLY.z,"coil"]],1.35);
  const pebble=put(group,rock(.13,9,{color:0x8a8298,top:0xd4cad8,cut:.2,detail:3}),heard(0xffffff,{vertexColors:true},1.5),QUIETLY.x-.52,height(QUIETLY.x-.52,QUIETLY.z-.62)+.06,QUIETLY.z-.62);
  const WRONG=[-.9,.7,-.45,1.2,-.6,.35], EVERY=3.6, cue=cues(), look=new THREE.Vector3(), own=new THREE.Vector3(QUIETLY.x,height(QUIETLY.x,QUIETLY.z)+.4,QUIETLY.z);
  let tried=-1, sings=0, neck=.3, tail=.2;
  /** It plays its one note, this many half steps beside it. */
  const note=(off: number,loud: number)=>{ sings=1; play("young",77,.8,QUIETLY,{loud,reach:20,also:off}); cry(QUIETLY.x,QUIETLY.z,off ? 3.4 : 24,off ? .3 : .9,"echo",off ? 1 : 2.4); };
  return (now: Now)=>{
    const away=Math.hypot(now.focus.x-QUIETLY.x,now.focus.z-QUIETLY.z), scene=playing(now,"practice"), concert=playing(now,"encore"), dark=shade(now);
    // On one evening it has somewhere else to be.
    if (away>70 || concert) { crowd.draw(now); return; }
    const count=Math.floor(clock(now)/EVERY);
    if (!scene && count!==tried) { tried=count; if (away<22) note(WRONG[count%WRONG.length]!,.12); }
    // The first look: it stops in the middle of a note, and nobody moves.
    cue(scene,"sees",()=>{ sings=0; play("knock",84,.2,QUIETLY,{loud:.06}); });
    // It was the pebble.
    cue(scene,"points",()=>play("young",70,.25,QUIETLY,{loud:.09,also:.3}));
    cue(scene,"points",()=>play("young",70,.25,QUIETLY,{loud:.07,also:.3}),.7);
    // You are still there. Very well. Once more.
    cue(scene,"right",()=>{ note(0,.26); play("glass",65,2.6,QUIETLY,{loud:.05}); });
    sings*=Math.exp(-now.dt*2.2);
    const sees=scene ? scene.through("sees",.25)*scene.ending(1) : 0, points=scene ? scene.through("points",.4)*(1-scene.through("right",.5)) : 0, proud=scene ? scene.through("right",1.2)*scene.ending(1) : 0;
    look.copy(now.focus).setY(own.y+.8);
    // While it points, it looks at the pebble as if that had done it, and now and then at you.
    const glances=points*(scene && Math.sin(scene.age*2.3)>.55 ? .15 : 1);
    look.lerp(pebble.position,glances);
    if (!scene) look.set(own.x+.5*Math.sin(now.time*.8),own.y+.25,own.z-1);
    neck+=(.26+.3*sees+.12*proud-neck)*Math.min(1,now.dt*(sees ? 12 : 4));
    tail+=(.2+.22*points+.12*sings-tail)*Math.min(1,now.dt*7);
    pebble.rotation.x=points*.05*Math.sin(now.time*30)*rise(.4,.5,points);
    crowd.put(0,{way,at:way.rests[0]!,neck,tail,looks:look,rattles:now.still ? 0 : Math.max(sings,points*.8*(Math.sin(now.time*4)>0 ? 1 : 0)),glow:.45+(.5+2.6*sings)*Math.max(.35,dark)});
    crowd.draw(now);
  };
}

/** A round spot with a soft edge. */
export function haze() {
  const wide=32, dots=new Uint8Array(wide*wide*4);
  for (let v=0;v<wide;v++) for (let u=0;u<wide;u++) dots.set([255,255,255,255*Math.max(0,1-Math.hypot(u-15.5,v-15.5)/16)**1.7],4*(v*wide+u));
  const spot=new THREE.DataTexture(dots,wide,wide);
  spot.magFilter=spot.minFilter=THREE.LinearFilter;
  spot.needsUpdate=true;
  return spot;
}

export function buildMoments(stage: Stage) {
  const all=[faces(stage),rain(stage),door(stage),chord(stage),wrench(stage),spark(stage),cup(stage,"cup",{x:X-116,z:-6}),cup(stage,"far-cup",{x:X+322,z:14}),pupil(stage)];
  return (now: Now)=>{ for (const one of all) one(now); };
}
