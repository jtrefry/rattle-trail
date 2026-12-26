// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Sound that you can see. In the dark, each sound sends out a ring of pale
// light, and whatever the ring touches shows for a moment. Nothing here needs
// ears: a player with the sound off sees all of it.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { grained } from "../props.ts";
import { shy } from "../shy.ts";
import { surface } from "../surfaces.ts";
import { ears, play } from "./band.ts";

/** The server's middle of Umbra. */
export const X=15000;
/** One turn, in seconds. */
const TURN=1560;
/** The middle of the Quiet, where moss swallows sound, and how far that goes. */
export const QUIET={x:X+208,z:98,wide:40};

/** How dark it is, from 0 to 1. */
export const shade=({there}: Now)=>there.dials[0] ?? 0;
/** Seconds since this turn began: the same for everybody, and it never stands still. */
export const clock=({there}: Now)=>there.phase*TURN;

/** What made it. An `echo` is only a sound coming back, so nothing here catches it again. */
export type Voice = "step" | "word" | "clap" | "tap" | "vent" | "giant" | "echo" | "none";
export interface Cry {
  x: number;
  z: number;
  /** How far it shows, in meters. */
  reach: number;
  /** How bright it is. A clap is 1. */
  loud: number;
  voice: Voice;
  /** How many seconds it shows, if that does not follow from its reach. */
  lasts?: number;
}

/** How far a sound shows from where it is made. On the moss of the Quiet nobody can see a step, and anything louder does not get far. A rattle shows everywhere. */
export function carries({x,z,reach,voice}: Cry): number {
  if (voice==="none" || Math.hypot(x-QUIET.x,z-QUIET.z)>=QUIET.wide) return reach;
  return voice==="step" ? 0 : .3*reach;
}

const waiting: Cry[]=[];
/** Make a sound. By day it is only heard. */
export const cry=(x: number,z: number,reach: number,loud: number,voice: Voice="none",lasts?: number)=>{ waiting.push({x,z,reach,loud,voice,lasts}); };

// ---- Surfaces that show a sound as it passes ----

/** As many sounds as can be seen at once. */
export const WAVES=5;
const PALE=new THREE.Color(0xa8d4ff);
const seen={
  /** Where each sound is, as the camera sees it, and how far it has come. */
  waveAt:{value:Array.from({length:WAVES},()=>new THREE.Vector4())},
  waveLoud:{value:new Array<number>(WAVES).fill(0)},
  waveTint:{value:PALE},
};
const SHOW=`
  float heardNow=0.;
  for (int i=0;i<${WAVES};i++) {
    float gone=distance(-vViewPosition,waveAt[i].xyz)-waveAt[i].w;
    // The ring itself, and behind it a glow that fades.
    heardNow+=waveLoud[i]*(exp(-abs(gone)*1.5)+.2*step(gone,0.)*exp(min(gone,0.)*.16));
  }
  totalEmissiveRadiance+=waveTint*(.12+diffuseColor.rgb)*heardNow*echo;`;

/** For a vertex shader that must know, too: where each sound is, how far it has come, and how loud it is. */
export const LISTENS=`uniform vec4 waveAt[${WAVES}];uniform float waveLoud[${WAVES}];\n`;

/** Make any material answer. `echo` is how well. */
export const echoes=(echo: number)=>(shader: THREE.WebGLProgramParametersWithUniforms)=>{
  Object.assign(shader.uniforms,seen,{echo:{value:echo}});
  shader.fragmentShader=`uniform vec4 waveAt[${WAVES}];uniform float waveLoud[${WAVES}];uniform vec3 waveTint;uniform float echo;\n`
    +shader.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>"+SHOW);
};

const surfaces=new Map<string, THREE.MeshStandardMaterial>();
/** A plain material that lights up where a sound touches it. `echo` is how well it answers. One that is `timid` does not, near a lamp. */
export function heard(color: number,extras: THREE.MeshStandardMaterialParameters={},echo=1,timid=false): THREE.MeshStandardMaterial {
  const key=color+JSON.stringify(extras)+echo+timid;
  const known=surfaces.get(key);
  if (known) return known;
  const surface=new THREE.MeshStandardMaterial({color,roughness:.9,...extras}), answers=echoes(echo), smooth=surface.roughness<.4;
  surface.onBeforeCompile=shader=>{ answers(shader); if (!smooth) grained(shader); if (timid) shy(shader); };
  surface.customProgramCacheKey=()=>"heard"+smooth+timid;
  surface.userData.extras=extras;
  surface.userData.white=()=>heard(0xffffff,{...extras,vertexColors:true},echo,timid);
  surfaces.set(key,surface);
  return surface;
}

/** The same, covered in one of this world's pictures, with its bumps. `also` is anything more for its shader. */
export function clad(picture: string,extras: THREE.MeshStandardMaterialParameters={},echo=1,also?: (shader: THREE.WebGLProgramParametersWithUniforms) => void): THREE.MeshStandardMaterial {
  const look=new THREE.MeshStandardMaterial({map:surface(picture),normalMap:surface(picture+"-bump"),roughness:.9,...extras}), answers=echoes(echo);
  look.onBeforeCompile=shader=>{ answers(shader); also?.(shader); };
  look.customProgramCacheKey=()=>"clad"+(also ?? "");
  return look;
}

// ---- The light of the music ----

/** As many notes as send out a ring at once, and where each of them is, measured from the bare rock. */
export const NOTES=15;
export const notes={
  /** East, south, how far it has come, and how strong it is. */
  at:{value:Array.from({length:NOTES},()=>new THREE.Vector4())},
  tint:{value:Array.from({length:NOTES},()=>new THREE.Color())},
  dark:{value:0},
  /** Phones show fewer. */
  many:{value:NOTES},
};
/** Stone on which every note shows, as rain does on water. Where two rings meet, it is brighter, and that makes patterns. */
export function noted(shader: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(shader.uniforms,{noteAt:notes.at,noteTint:notes.tint,noteDark:notes.dark,noteMany:notes.many});
  shader.vertexShader="varying vec3 fromRock;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>\nfromRock=position-vec3(${(X+300.75).toFixed(2)},1.,60.75);`);
  shader.fragmentShader=`varying vec3 fromRock;uniform vec4 noteAt[${NOTES}];uniform vec3 noteTint[${NOTES}];uniform float noteDark;uniform int noteMany;\n`
    +shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    if (noteDark>.02) {
      vec3 glow=vec3(0.);float all=0.;
      for (int i=0;i<${NOTES} && i<noteMany;i++) {
        float d=length(vec3(fromRock.xz-noteAt[i].xy,fromRock.y*.8).xzy)-noteAt[i].z;
        float ripple=noteAt[i].w*(exp(-d*d*9.)+.55*exp(-(d+1.1)*(d+1.1)*12.)+.3*exp(-(d+2.1)*(d+2.1)*14.));
        glow+=noteTint[i]*ripple;all+=ripple;
      }
      totalEmissiveRadiance+=glow*(.35+1.1*all)*(.3+1.2*diffuseColor.rgb)*noteDark;
    }`);
}

// ---- The rings ----

interface Wave extends Cry {
  age: number;
  lasts: number;
  light: THREE.PointLight;
  ring: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
}

const AROUND=72;
/** A thin ring that lies on the ground: dark at both edges, and bright along the middle. */
function groundRing() {
  const shape=new THREE.BufferGeometry(), shades: number[]=[], faces: number[]=[];
  for (let i=0;i<=AROUND;i++) {
    shades.push(0,0,0, 1,1,1, 0,0,0);
    if (i<AROUND) for (const k of [0,1]) {
      const a=3*i+k, b=a+3;
      faces.push(a,b,a+1, b,b+1,a+1);
    }
  }
  shape.setAttribute("position",new THREE.BufferAttribute(new Float32Array(9*(AROUND+1)),3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  const ring=new THREE.Mesh(shape,new THREE.MeshBasicMaterial({color:PALE,vertexColors:true,transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
  ring.frustumCulled=false;
  ring.visible=false;
  return ring;
}

/** Everything that makes a sound here, and the light it gives. `also` is told of each one. */
export function makeWaves({group,height,sound}: Stage,also: (cry: Cry) => void) {
  const waves: Wave[]=Array.from({length:WAVES},()=>{
    const light=new THREE.PointLight(PALE,0,1,.35), ring=groundRing();
    group.add(light,ring);
    return {x:0,z:0,reach:1,loud:0,voice:"none",age:1,lasts:0,light,ring};
  });

  function lay(ring: Wave["ring"],wave: Wave,out: number) {
    const spots=ring.geometry.attributes.position as THREE.BufferAttribute;
    for (let i=0;i<=AROUND;i++) {
      const turn=2*Math.PI*i/AROUND;
      for (let k=0;k<3;k++) {
        const away=Math.max(0,out+.3*(k-1)), x=wave.x+away*Math.sin(turn), z=wave.z+away*Math.cos(turn);
        spots.setXYZ(3*i+k,x,height(x,z)+.07,z);
      }
    }
    spots.needsUpdate=true;
  }

  function say(one: Cry) {
    const {voice,x}=one;
    // With an echo of its own: the hills are a good way off.
    if (voice==="clap") play("clap",Math.floor(3*Math.random()),1.4,one,{loud:.3,reach:60});
    // Each tapper has a foot that sounds a little different.
    if (voice==="tap") play("knock",[74,77,81][Math.abs(Math.round(x))%3]!,.2,one,{loud:.07,reach:48});
    if (voice==="vent") sound.rustle(2.6,.05*Math.max(0,1-Math.hypot(x-ears.now!.focus.x,one.z-ears.now!.focus.z)/45),420);
    if (voice==="giant") { play("hum",29,1.9,one,{loud:.3,reach:70}); play("rattle",41,1.1,one,{loud:.1,reach:50}); }
  }

  return (now: Now)=>{
    const dark=shade(now), {camera,dt,still}=now;
    for (const one of waiting.splice(0)) {
      say(one);
      also(one);
      if (dark<.3) continue;
      const reach=carries(one);
      if (!reach) continue;
      // The one with the least left to show makes room.
      const wave=waves.reduce((a,b)=>left(a)<left(b) ? a : b);
      if (left(wave)>one.loud) continue;
      Object.assign(wave,one,{reach,age:0,lasts:one.lasts ?? .7+reach*.09});
      wave.light.position.set(one.x,height(one.x,one.z)+1.7,one.z);
    }
    waves.forEach((wave,i)=>{
      wave.age+=dt;
      const part=Math.min(1,wave.age/wave.lasts), out=still ? wave.reach : wave.reach*(1-(1-part)**2.2);
      // It comes up quickly and not at once, which is easier on the eyes.
      const strong=wave.loud*dark*rise(0,.08,wave.age)*(1-part)**1.4;
      wave.light.intensity=2.6*strong;
      wave.light.distance=out*1.25+.5;
      const at=seen.waveAt.value[i]!, spot=view.copy(wave.light.position).applyMatrix4(camera.matrixWorldInverse);
      at.set(spot.x,spot.y,spot.z,out);
      seen.waveLoud.value[i]=.8*strong;
      wave.ring.visible=!still && strong>.01;
      wave.ring.material.opacity=Math.min(1,.8*strong);
      if (wave.ring.visible) lay(wave.ring,wave,out);
    });
  };
}
const view=new THREE.Vector3();
const left=(wave: Wave)=>wave.loud*Math.max(0,1-wave.age/wave.lasts);

/** How far somebody goes between two footsteps that show. */
const STRIDE=2.7;

/** What players and snakes do that can be heard. */
export function makeEars() {
  const feet=new Map<string, { x: number; z: number; up: boolean }>();
  const spoke=new Map<string, number>();
  const rattled=new Map<string, number>();
  return ({you,view: {hikers,snakes},focus,there}: Now)=>{
    const people=hikers.filter(one=>one.id!==you.id).map(one=>({id:one.id,x:one.x,z:one.z,up:one.jumping,low:one.stance==="crouch",said:one.says?.at}));
    if (you.role==="hiker") people.push({id:you.id,x:focus.x,z:focus.z,up:you.jumping,low:you.stance==="crouch",said:you.says?.at});
    for (const {id,x,z,up,low,said} of people) {
      const foot=feet.get(id);
      if (!foot) { feet.set(id,{x,z,up}); continue; }
      // Boots coming down together are the loudest thing a hiker has.
      if (foot.up && !up) cry(x,z,27,1,"clap");
      foot.up=up;
      if (Math.hypot(x-foot.x,z-foot.z)>STRIDE) {
        foot.x=x; foot.z=z;
        if (!low && !up) cry(x,z,8,.42,"step");
      }
      if (said && spoke.get(id)!==said) {
        spoke.set(id,said);
        cry(x,z,20,.8,"word");
      }
    }
    // A rattle shows what is around it, for as long as it goes on.
    const second=Math.floor(there.phase*TURN/1.1);
    for (const snake of snakes) if (snake.rattled && rattled.get(snake.id)!==second) {
      rattled.set(snake.id,second);
      const old=(snake.size ?? 1)>3;
      cry(snake.x,snake.z,old ? 30 : 13,old ? 1 : .7,old ? "giant" : "none");
    }
    if (feet.size>60) feet.clear();
    if (rattled.size>60) rattled.clear();
  };
}
