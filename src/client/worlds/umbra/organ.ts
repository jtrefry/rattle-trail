// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Organ, when somebody plays it. Each of three vents has a moon beside it,
// in its own color and size. A boot on the vent sends the breath up a pipe
// instead, and that is the moon's note. `organ.rt` listens for the order.
// Whoever plays without sound sees which pipe it is, and which moons are right:
// those have the same rings round them as the ones in the sky.
import * as THREE from "three";
import { noise, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { put, rock } from "../props.ts";
import { playing } from "../scene.ts";
import { play } from "./band.ts";
import { haze } from "./moments.ts";
import { BEAT } from "./score.ts";
import { cry, echoes, shade, X } from "./waves.ts";

/** The small moon, the middle one, and the great one: how large its stone is, its color in the sky, its note, and its vent. As in `organ.rt` and `sky.ts`. */
export const MOONS=[
  {wide:.36,color:0xd69e7a,key:60,x:X-190,z:-22},
  {wide:.48,color:0x9eb8cc,key:57,x:X-190,z:-46},
  {wide:.64,color:0xc7bdad,key:53,x:X-190,z:-4},
] as const;
/** The pipes stand from north to south, every second one further back. As in `umbra.rt`. */
const PIPES=24, pipeAt=(i: number)=>({x:X-201-1.4*(i%2),z:-36+(i-11.5)*2.9,tall:7.5*(1.6-.075*Math.abs(i-11.5)),wide:1.6-.075*Math.abs(i-11.5)});
/** The one that a vent blows is the one behind it. */
const behind=(z: number)=>THREE.MathUtils.clamp(Math.round((z+36)/2.9+11.5),0,PIPES-1);
/** The lowest notes are in the middle, where the tallest pipes are. They go up to both sides in turn. */
const pipeFor=(key: number)=>{ const out=THREE.MathUtils.clamp(key-50,0,22); return THREE.MathUtils.clamp(Math.round(11.5+(key%2 ? .5 : -.5)*out),0,PIPES-1); };

/** What it knows: the first two bars of the Long Piece, and then the knock that everybody knows. When, which note, and for how long, in seconds. */
const TUNE=([[0,69,1.5],[1.5,74,.5],[2,72,1],[3,69,1],[4,70,1.5],[5.5,69,.5],[6,67,2.2],[0,50,4],[4,55,4]] as const).map(([at,key,long])=>[at*BEAT,key-(key>60 ? 12 : 0),long*BEAT] as const);
/** The same as somebody would knock it on a door. The door knows the rest. */
export const KNOCK=[0,.36,.54,.72,1.08] as const;
const ASKS=[65,60,60,62,60] as const;

/** The holes in each moon, as shares of its width. */
const HOLES=MOONS.map((_,which)=>Array.from({length:11},(_,i)=>{ const turn=i*2.4+which, out=.88*Math.sqrt(speck(i,which+90)); return {x:out*Math.sin(turn),y:out*Math.cos(turn),r:.08+.17*speck(which,i+91)}; }));
/** How high the stone is here, and how dark. */
function face(which: number,x: number,y: number): [high: number, dark: number] {
  const r=Math.hypot(x,y);
  let high=.16*Math.sqrt(Math.max(0,1-r*r*.96)), dark=.3*rise(-.2,.6,noise(x*3+which*7,y*3))+.25*rise(.8,1,r);
  for (const hole of HOLES[which]!) {
    const near=Math.hypot(x-hole.x,y-hole.y)/hole.r, rim=(1-rise(1,1.35,near))*rise(.7,1,near);
    high+=hole.r*(.34*rim-.4*(1-rise(.25,1,near)));
    dark+=.62*(1-rise(.55,1,near))-.4*rim;
  }
  return [high,THREE.MathUtils.clamp(dark,0,1)];
}
/** What each is made of. While it is right it shines, holes and all. */
const stones: (THREE.MeshStandardMaterial | undefined)[]=[];
function glowing(which: number): THREE.MeshStandardMaterial {
  const known=stones[which];
  if (known) return known;
  // The stones that hold it have a color of their own: they use a corner of the same picture, which is white by day and never shines.
  const wide=96, base=new THREE.Color(MOONS[which]!.color), deep=base.clone().multiplyScalar(.34), shade=new THREE.Color();
  const [map,shines]=[1,0].map(corner=>{
    const dots=new Uint8Array(4*wide*wide);
    for (let i=0;i<wide*wide;i++) {
      const x=2*(i%wide+.5)/wide-1, y=2*(Math.floor(i/wide)+.5)/wide-1;
      if (Math.hypot(x,y)>1.12) shade.setScalar(corner); else shade.copy(base).lerp(deep,face(which,x,y)[1]).convertLinearToSRGB();
      dots.set([255*shade.r,255*shade.g,255*shade.b,255],4*i);
    }
    const one=new THREE.DataTexture(dots,wide,wide);
    one.colorSpace=THREE.SRGBColorSpace;
    one.magFilter=THREE.LinearFilter;
    one.minFilter=THREE.LinearFilter;
    one.needsUpdate=true;
    return one;
  });
  const look=new THREE.MeshStandardMaterial({map:map!,emissiveMap:shines!,vertexColors:true,emissive:0xffffff,emissiveIntensity:0,roughness:.86});
  look.onBeforeCompile=echoes(1.4);
  look.customProgramCacheKey=()=>"moon";
  return stones[which]=look;
}

/** A moon, carved round and set on its edge, with all of its holes. */
export function moonStone(which: number): THREE.Group {
  const {wide}=MOONS[which]!, one=new THREE.Group(), look=glowing(which), around=40, rows=12, spots: number[]=[], places: number[]=[], faces: number[]=[];
  for (let j=0;j<=rows;j++) for (let i=0;i<=around;i++) {
    const r=j/rows, turn=2*Math.PI*(i%around)/around, x=r*Math.sin(turn), y=r*Math.cos(turn);
    spots.push(x*wide,y*wide,face(which,x,y)[0]*wide);
    places.push(.5+.49*x,.5+.49*y);
    if (j<rows && i<around) { const a=j*(around+1)+i, b=a+around+1; faces.push(a,b,a+1, b,b+1,a+1); }
  }
  const front=new THREE.BufferGeometry();
  front.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  front.setAttribute("uv",new THREE.Float32BufferAttribute(places,2));
  front.setIndex(faces);
  front.computeVertexNormals();
  const disc=new THREE.Group(), edge=new THREE.CylinderGeometry(wide,wide*.9,.2*wide,around,1).rotateX(Math.PI/2).translate(0,0,-.07*wide);
  put(disc,front,look);
  put(disc,edge,look);
  disc.position.y=.92*wide;
  disc.rotation.x=-.2;
  one.add(disc);
  // Two stones hold it where it is.
  for (const side of [-1,1]) {
    const stone=rock(.24+.12*wide,which*5+side+60,{color:0x5c5674,top:0xa094ac,detail:2}), corners=stone.attributes.position!.count;
    stone.setAttribute("uv",new THREE.BufferAttribute(new Float32Array(2*corners).fill(.01),2));
    put(one,stone,look,side*.55*wide,.04,.02).scale.y=.8;
  }
  return one;
}

/** Light and breath at the pipes that sound, rings on the moons that are right, and the tune. */
export function buildOrgan({group,height,phone}: Stage) {
  const pale=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:THREE.AdditiveBlending});
  const lips=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.17,.52,4,10).scale(.34,1,1),pale,PIPES), spot=new THREE.Object3D(), tint=new THREE.Color(), WARM=new THREE.Color(0xffc890), SOUR=new THREE.Color(0x9ab04a);
  lips.frustumCulled=false;
  for (let i=0;i<PIPES;i++) {
    const {x,z,wide}=pipeAt(i);
    spot.position.set(x+.87*wide,height(x,z)+1.6*wide,z);
    spot.scale.setScalar(wide);
    spot.updateMatrix();
    lips.setMatrixAt(i,spot.matrix);
    lips.setColorAt(i,tint.setScalar(0));
  }
  // All of a pipe rings with its note.
  const body=new THREE.InstancedMesh(new THREE.CylinderGeometry(.98,1.08,1,14,1,true).translate(0,.5,0),pale,PIPES);
  body.frustumCulled=false;
  for (let i=0;i<PIPES;i++) {
    const {x,z,wide,tall}=pipeAt(i);
    spot.position.set(x,height(x,z),z);
    spot.scale.set(wide,tall,wide);
    spot.updateMatrix();
    body.setMatrixAt(i,spot.matrix);
    body.setColorAt(i,tint.setScalar(0));
  }
  // Its breath rolls out of the mouth, and goes up from the top like steam. Each puff turns to whoever looks.
  const PUFFS=phone ? 32 : 60, soft=new THREE.MeshBasicMaterial({map:haze(),color:0xf6f0ff,transparent:true,depthWrite:false,opacity:.62}), steam=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),soft,PUFFS);
  const puffs=Array.from({length:PUFFS},()=>({from:-99,x:0,y:0,z:0,size:1,up:0}));
  steam.frustumCulled=false;
  // The same rings as round a moon that hums. The stones stand beside the vents, where nobody's back hides them.
  const rings=MOONS.map(({wide,x,z},which)=>{
    const beside=which===2 ? -1.7 : 1.7;
    const look=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{hum:{value:0},hour:{value:0}},vertexShader:"varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:"varying vec2 p;uniform float hum,hour;void main(){float r=length(p)*2.4;float a=(.5+.5*cos(r*14.-hour*2.4))*exp(-(r-1.)*1.2)*step(1.,r)*smoothstep(2.4,1.7,r)*hum;gl_FragColor=vec4(.74,.88,1.,a);}"});
    const one=put(group,new THREE.PlaneGeometry(4.8*wide,4.8*wide),look,x-1.12,height(x-1.2,z+beside)+.92*wide,z+beside);
    one.rotation.set(-.2,Math.PI/2,0,"YXZ");
    one.castShadow=one.receiveShadow=one.visible=false;
    return {one,look};
  });
  group.add(lips,body,steam);
  const loud=new Float32Array(PIPES), sour=new Float32Array(PIPES), glow=[0,0,0];
  // Its own clock: what somebody plays is seen by those who asked for less motion, too.
  let next=0, told="", age=0, time=0;
  const blow=(i: number,strong: number,wrong=false)=>{
    loud[i]=Math.max(loud[i]!,strong);
    sour[i]=Number(wrong);
    const {x,z,wide,tall}=pipeAt(i), y=height(x,z);
    for (let k=0;k<4;k++) {
      const top=k>0;
      Object.assign(puffs[next++%PUFFS]!,{from:time+.13*k,x:top ? x : x+wide,y:top ? y+tall : y+1.6*wide,z:z+.5*(speck(next,k)-.5),size:(top ? 1.1 : .8)*(.6+.4*strong)*wide,up:Number(top)});
    }
  };
  /** Notes that are still to come: when, and what then happens. They wait for the scene, so that somebody who comes late does not hear all of them at once. */
  const notes=[...TUNE.map(([at,key,long])=>({step:"plays",at,key,long,loud:key<56 ? .1 : .085})),...KNOCK.flatMap((at,i)=>[0,-12].map(down=>({step:"knock",at,key:ASKS[i]!+down,long:.34,loud:.12})))];
  const done=new Set<number>();
  return (now: Now)=>{
    const marks=now.there.marks, scene=playing(now,"door"), {dt}=now;
    time+=dt;
    // Somebody stands on a vent.
    const sounds=marks.find(({kind})=>kind==="pipe" || kind==="sour");
    if (sounds && (told!==sounds.kind+sounds.which || sounds.value<age-.5)) {
      const wrong=sounds.kind==="sour", moon=MOONS[sounds.which], i=behind(moon?.z ?? 0), at=pipeAt(i);
      told=sounds.kind+sounds.which;
      if (moon && sounds.value<2) {
        blow(i,1,wrong);
        play("pipe",moon.key,wrong ? 1.1 : 3.4,at,{loud:.16});
        cry(at.x+1.5,at.z,wrong ? 9 : 24,1,"none",3);
        // The one beside it thinks that it knows better. Then neither of them wants to go on.
        if (wrong) { blow(Math.min(PIPES-1,i+1),.8,true); play("pipe",moon.key+1,.9,at,{loud:.15,delay:.1}); play("sigh",3,1.6,at,{loud:.16,delay:1}); }
      }
    }
    if (!sounds) told="";
    age=sounds?.value ?? 0;
    if (!scene) done.clear();
    else notes.forEach(({step,at,key,long,loud: strong},n)=>{
      const since=scene.since(step)-at;
      if (since<0 || done.has(n)) return;
      done.add(n);
      if (since>.8) return;
      const i=pipeFor(key), from=pipeAt(i);
      blow(i,1);
      play("pipe",key,long+.35,from,{loud:strong,reach:70});
      if (key<58) cry(from.x+1.5,from.z,26,.9,"none",2.4);
    });
    for (let i=0;i<PIPES;i++) {
      loud[i]=loud[i]!*Math.exp(-dt*(scene ? 2.6 : 1));
      lips.setColorAt(i,tint.copy(sour[i] ? SOUR : WARM).multiplyScalar(1.5*loud[i]!));
      body.setColorAt(i,tint.multiplyScalar(.22));
    }
    lips.instanceColor!.needsUpdate=body.instanceColor!.needsUpdate=true;
    lips.visible=body.visible=loud.some(one=>one>.01);
    steam.visible=puffs.some(({from})=>time-from<3);
    if (steam.visible) {
      spot.quaternion.copy(now.camera.quaternion);
      puffs.forEach(({from,x,y,z,size,up},i)=>{
        const t=(time-from)/3, out=1-(1-Math.min(1,Math.max(0,t)))**2, here=t>0 && t<1;
        if (up) spot.position.set(x+.8*out*Math.sin(z),y+5.5*out,z+.7*out*Math.cos(x+from));
        else spot.position.set(x+2.8*out,y-.5*t+.9*t*t,z+.5*Math.sin(t*3+z));
        spot.scale.setScalar(here ? size*(.7+3*out)*(1-rise(.45,1,t))+.001 : .0001);
        spot.updateMatrix();
        steam.setMatrixAt(i,spot.matrix);
      });
      spot.quaternion.identity();
      steam.instanceMatrix.needsUpdate=true;
    }
    MOONS.forEach((_,i)=>{
      const right=scene ? 1-scene.through("shuts",3) : Number(marks.some(({kind,which})=>kind==="moon" && which===i));
      glow[i]=glow[i]!+(right-glow[i]!)*Math.min(1,dt*4);
      glowing(i).emissiveIntensity=glow[i]!*(.75+.35*shade(now));
      const {one,look}=rings[i]!;
      one.visible=glow[i]!>.01;
      look.uniforms.hum!.value=.85*glow[i]!;
      look.uniforms.hour!.value=now.time;
    });
  };
}
