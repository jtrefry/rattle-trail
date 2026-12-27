// SPDX-License-Identifier: MIT

// Lookouts: small, upright, and awake in the dark, when it is safe to dig. They
// live in families, each with a burrow of its own. They come up to see who goes
// by, and go down when somebody comes too close or too fast. Whoever sits quite
// still becomes furniture, and then they come and look at it.
//
// A snake is another matter. A ground squirrel in California waves its tail at
// a rattlesnake, and the tail is hot, because a rattlesnake sees heat. Lookouts
// do the same, so a row of glowing tails says where a snake is, to anybody who
// can read. `burrows.rt` knows where the burrows are.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rework } from "../../rework.ts";
import { stony } from "../clad.ts";
import { loft } from "../loft.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Model, Now, Painter, Stage } from "../painter.ts";
import { grain, limb } from "../props.ts";
import { starlit } from "../thin.ts";
import { between, flock, furred, piece, TURNS } from "./flock.ts";
import type { Shades } from "./flock.ts";
import type { Passer } from "./passers.ts";

/** How many are drawn, and how far away, in meters. */
const MOST=phone ? 12 : 22, SEEN=40;
/** Which part of one a corner belongs to, for the card that moves it. */
const BODY=0, HEAD=1, EYE=2, TAIL=3, ARM=4;
const NECK=[0,.262,.004] as const, RUMP=[0,.04,-.06] as const, SHOULDER=[0,.2,.02] as const;
/** They are as tall as a boot. */
const TALL=1.5;

// ---- What one looks like ----

const FUR=new THREE.Color(0x565272), DARK=new THREE.Color(0x2c2840), PALE=new THREE.Color(0xd9cfd2), SKIN=new THREE.Color(0xa8707c), INK=new THREE.Color(0x0b0912), shade=new THREE.Color();
function lookout(): THREE.BufferGeometry {
  const around=phone ? 8 : 15, more=phone ? 5 : 9;
  // Dark on the back and pale in front, with a mask round the eyes.
  const coat: Shades=(x,y,z)=>shade.copy(FUR).lerp(PALE,rise(.0,.05,z-.35*Math.abs(x)+.03*noise(x*60,y*40))*rise(.29,.2,y)).lerp(DARK,.75*rise(-.03,-.07,z));
  const face: Shades=(x,y,z)=>shade.copy(FUR).lerp(PALE,rise(.05,.078,z)*rise(.335,.31,y)).lerp(DARK,.9*rise(.034,.02,Math.hypot(Math.abs(x)-.036,y-.32,.6*(z-.036)))).lerp(DARK,.5*rise(.345,.37,y));
  const plain=(color: THREE.Color): Shades=>()=>shade.copy(color);
  const ball=(wide: number,high: number,deep: number,x: number,y: number,z: number,fine=more)=>new THREE.SphereGeometry(1,fine+3,fine).scale(wide,high,deep).translate(x,y,z);
  const furry=[
    piece(loft([[.0,.05,.05,0],[.02,.076,.074,.002],[.07,.088,.085,.004],[.12,.08,.076,.002],[.165,.065,.06,-.002],[.2,.056,.05,0],[.235,.05,.045,.002],[.262,.046,.043,.004],[.285,.036,.034,.004],[.3,.02,.02,.002]].map(([y,wide,high,z])=>({at:[0,y!,z!],wide:wide!,high:high!})),{around,up:[0,0,1]}),BODY,NECK,coat),
    piece(loft([[-.06,.012,.014,.318],[-.048,.04,.042,.32],[-.018,.057,.054,.321],[.012,.055,.05,.318],[.036,.042,.038,.31],[.056,.028,.026,.304],[.074,.019,.018,.302],[.086,.009,.009,.304]].map(([z,wide,high,y])=>({at:[0,y!,z!],wide:wide!,high:high!})),{around}),HEAD,NECK,face),
    // A tail like a brush that has been used for a chimney.
    piece(limb([[0,.045,-.055],[0,.03,-.13],[0,.028,-.2],[0,.036,-.29]],.02,along=>(.014+.019*rise(.2,.65,along))*Math.sqrt(Math.max(.0004,1-rise(.62,1,along)**2)),phone ? 6 : 9,phone ? 7 : 13),TAIL,RUMP,(_x,_y,z)=>shade.copy(FUR).lerp(DARK,rise(-.18,-.24,z))),
  ];
  const bare: THREE.BufferGeometry[]=[piece(ball(.0095,.0075,.007,0,.309,.089,4),HEAD,NECK,plain(INK))];
  for (const side of [-1,1]) {
    // It sits on its heels, so its thighs are as wide as the rest of it.
    furry.push(piece(ball(.034,.056,.062,side*.062,.058,.022),BODY,NECK,coat));
    // An ear like a cupped hand, larger than it needs to be, or so one would think.
    const ear=new THREE.SphereGeometry(1,phone ? 6 : 10,phone ? 4 : 7), at=ear.attributes.position!;
    for (let i=0;i<at.count;i++) { const x=at.getX(i), y=at.getY(i), z=at.getZ(i); at.setXYZ(i,.029*x*(1-.35*Math.max(0,y)),.046*y,.007*z-.013*(1-x*x)*(1-.5*y*y)); }
    ear.rotateY(side*.55).rotateZ(-side*.3).translate(side*.045,.385,-.012);
    ear.computeVertexNormals();
    bare.push(piece(ear,HEAD,NECK,(x,_,z)=>shade.copy(SKIN).lerp(DARK,rise(-.004,-.02,z+.012-.16*(Math.abs(x)-.045)))));
    // Eyes that take up most of the face, because there is not much light to be had.
    bare.push(piece(ball(.0205,.0215,.0205,side*.036,.322,.035,more+1),EYE,[side*.036,.322,.035],plain(INK)));
    // Arms that hang before the chest, with a hand at the end that has something to do.
    furry.push(piece(limb([[side*.046,.205,.012],[side*.066,.158,.042],[side*.042,.132,.084]],.02,.0095,phone ? 5 : 7,phone ? 3 : 6),ARM,SHOULDER,(x,y,z)=>shade.copy(FUR).lerp(DARK,.6*rise(.05,.085,z))));
    bare.push(piece(ball(.0095,.013,.0085,side*.037,.123,.09,phone ? 3 : 5),ARM,SHOULDER,plain(SKIN)));
    if (!phone) for (const k of [-1,0,1]) bare.push(piece(limb([[side*.037+.005*k,.116,.092],[side*.036+.0065*k,.107,.098],[side*.036+.0065*k,.1,.096]],.0032,.0016,4,3),ARM,SHOULDER,plain(SKIN)));
    bare.push(piece(limb([[side*.045,.012,-.03],[side*.056,.014,.05],[side*.056,.009,.118]],.021,.01,phone ? 4 : 6,phone ? 3 : 5),BODY,NECK,plain(DARK)));
    for (const k of [0,1,2]) {
      const hair=new THREE.BufferGeometry(), y=.303-.004*k;
      hair.setAttribute("position",new THREE.BufferAttribute(new Float32Array([side*.014,y+.0012,.074,side*.014,y-.0012,.074,side*(.082-.008*k),.316-.018*k,.058]),3));
      hair.setAttribute("normal",new THREE.BufferAttribute(new Float32Array([0,.6,.8,0,.6,.8,0,.6,.8]),3));
      hair.setIndex([0,1,2,0,2,1]);
      bare.push(piece(hair,HEAD,NECK,plain(PALE)));
    }
  }
  // Fur lies from the nose back, and from the neck down.
  const fur=furred(mergeGeometries(furry)!,phone ? 130 : 620,phone ? .0052 : .0034,(_x,y,z,part)=>part===HEAD ? [0,.1,-1,z>.05 ? .008 : .02] : part===TAIL ? [0,.1,-1,.04] : part===ARM ? [0,-.8,.3,.014] : [0,-1,-.1,y>.23 ? .036 : .03]);
  return mergeGeometries([fur,...bare])!.scale(TALL,TALL,TALL);
}

/**
 * `pose` is how far up out of its hole one is, which way it has turned its
 * head, how far up it looks, and how hot its tail is. `mood` is how far its
 * eyes are open, how far it leans forward, when it began to wave, and how dark
 * it is there, because only then do its eyes shine.
 */
function furry() {
  return rework(starlit(new THREE.MeshLambertMaterial({vertexColors:true}),1.1),"lookout",shader=>{
    shader.uniforms.grain={value:grain()};
    shader.vertexShader=`attribute vec4 joint,pose,mood;varying vec2 glints;varying vec3 hairAt;varying float eyed;${TURNS}`+shader.vertexShader.replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
        vec3 pivot=joint.xyz*${TALL.toFixed(2)};
        bool head=joint.w>.5&&joint.w<2.5;
        mat3 bends=mat3(1.);
        if(head)bends=about(pose.y)*across(-pose.z);
        // The tail goes up, and says it again and again, from one side to the other.
        if(joint.w>2.5&&joint.w<3.5)bends=beside(pose.w*.75*sin(mood.z*13.))*across(1.75*pose.w);
        if(joint.w>3.5)bends=across(-.35*pose.w+.16*sin(mood.z*5.)*(1.-pose.w)*step(.01,mood.y));
        mat3 stoops=across(mood.y);
        objectNormal=stoops*bends*objectNormal;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        vec3 neck=vec3(0.,.262,.004)*${TALL.toFixed(2)};
        if(joint.w>1.5&&joint.w<2.5)transformed=pivot+(transformed-pivot)*vec3(1.,max(.06,mood.x),1.);
        vec3 hinge=head?neck:pivot;
        transformed=hinge+bends*(transformed-hinge);
        transformed=stoops*transformed;
        transformed.y-=(1.-pose.x)*.62;
        eyed=step(1.5,joint.w)*step(joint.w,2.5);
        // Along the hair is up and down on the body, and forward on the head and the tail.
        hairAt=joint.w<.5||joint.w>3.5?vec3(position.x*9.+position.z*7.,position.y*1.4,1.):vec3(position.x*9.+position.y*7.,position.z*1.4,1.);
        glints=vec2(joint.w>1.5&&joint.w<2.5?mood.w*step(.3,mood.x):0.,joint.w>2.5&&joint.w<3.5?pose.w:0.);`);
    shader.fragmentShader="uniform sampler2D grain;varying vec2 glints;varying vec3 hairAt;varying float eyed;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      // Hairs in tufts, and dark between them.
      float hair_=.5*texture2D(grain,hairAt.xy).r+.5*texture2D(grain,hairAt.xy*vec2(2.7,3.1)+.4).r;
      diffuseColor.rgb*=mix(.5+hair_,1.,eyed);`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      vec3 out_=normalize(vNormal),eye_=normalize(vViewPosition);
      float looks=max(0.,dot(out_,eye_));
      // The light goes into the ends of the fur, wherever one looks along it.
      diffuseColor.rgb*=1.+.7*(1.-eyed)*pow(1.-looks,2.);
      // An eye that is made for the dark gives back whatever light there is, to whoever stands where it looks. The rim of it stays dark, and one small spot is wet.
      totalEmissiveRadiance+=glints.x*vec3(1.,.7,.28)*smoothstep(.6,.9,looks)*(.3+.85*smoothstep(.8,1.,looks));
      totalEmissiveRadiance+=eyed*vec3(.5)*smoothstep(.965,.985,dot(out_,normalize(eye_+vec3(-.45,.75,.1))));
      totalEmissiveRadiance+=glints.y*vec3(1.5,.32,.06)*(.25+1.3*hair_*hair_);`);
  });
}

// ---- Where one lives ----

/** A heap of earth with a hole in it, and most of the heap on one side, where it was thrown. */
export const burrow: Model=()=>{
  const all=new THREE.Group(), profile=[[.0,-.2],[.1,-.16],[.125,-.03],[.145,.07],[.19,.1],[.27,.08],[.37,.03],[.48,-.05]].reverse().map(([r,y])=>new THREE.Vector2(r,y));
  const shape=new THREE.LatheGeometry(profile,phone ? 11 : 18), at=shape.attributes.position!, shades=new Float32Array(3*at.count);
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), out=Math.hypot(x,z), thrown=rise(.12,.3,out)*(.5+.5*z/Math.max(.01,out)), rough=1+.12*noise(x*9,z*9);
    at.setXYZ(i,x*rough*(1+.35*thrown),y*(1+.55*thrown)+.02*noise(x*14+3,z*14),z*rough*(1+.55*thrown));
    const lit=out<.135 ? .03 : .7+.5*rise(-.03,.12,y);
    shades.set([lit,lit,lit],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  const heap=new THREE.Mesh(shape,stony("vesper-trail",{size:1.1,deep:1.2,black:.5,color:0xb8a49c}));
  heap.receiveShadow=true;
  all.add(heap);
  return all;
};

/** What they are made of, for whoever draws them: a burrow, one of them with a color for each corner, and its coat. */
export const family=()=>({heap:burrow(),one:lookout(),coat:furry()});

// ---- What they do ----

interface Lookout {
  home: { x: number; y: number; z: number };
  seed: number;
  /** How far it is up, how far it has turned and looks up, and where it means to look. */
  up: number; turn: number; tilt: number; aim: number; lift: number; glances: number;
  /** Until when it stays down, and since when it has waved. */
  down: number; waves: number; hot: number;
  /** How far it has come from its hole to its seat, from 0 to 1, and whether it is on the way there. */
  out: number; bold: boolean; seat: { x: number; z: number }; hops: number;
  /** Which way its feet stand. */
  stands: number; blink: number; sleepy: number;
}

let up: ReturnType<NonNullable<Painter["around"]>>=[];
/** Those that have their heads out now, for whoever looks at one. */
export const watching=()=>up;

/** `dark(x)` is how dark it is at so many meters along x, from 0 to 1. */
export function lookouts({realm,group,height,sound}: Stage) {
  const homes: Lookout[]=realm.things.filter(one=>one.kind==="burrow").flatMap(one=>one.at).map(([x,z],i)=>({
    home:{x,y:height(x,z),z},seed:i+1,up:0,turn:0,tilt:0,aim:0,lift:0,glances:0,down:0,waves:0,hot:0,out:0,bold:false,seat:{x,z},hops:0,stands:6.28*speck(i,3),blink:1,sleepy:0,
  }));
  const shape=lookout(), pose=new THREE.InstancedBufferAttribute(new Float32Array(4*MOST),4), mood=new THREE.InstancedBufferAttribute(new Float32Array(4*MOST),4);
  shape.setAttribute("pose",pose);
  shape.setAttribute("mood",mood);
  const {place: stand,done}=flock(group,"lookouts",shape,furry(),MOST);
  let clock=0, spoke=0, thumped=0, ahead=0;

  /** What one of them does now. */
  function live(one: Lookout,passers: readonly Passer[],dark: number,away: number,dt: number,place: number) {
    const {home,seed}=one, x=home.x+(one.seat.x-home.x)*one.out, z=home.z+(one.seat.z-home.z)*one.out;
    let near: Passer | null=null, gap=Infinity, snake: Passer | null=null, danger=13;
    for (const all of passers) {
      const far=Math.hypot(all.x-x,all.z-z);
      if (all.snake) { if (far<danger) { danger=far; snake=all; } } else if (far<gap) { gap=far; near=all; }
    }
    // Somebody who runs is too close long before they are here. Somebody who sits is only a warm stone.
    const nerve=!near ? 0 : near.pace>4.6 ? 9.5 : near.low ? 1.1 : near.still>5 ? .9 : near.pace<.35 ? 2.6 : 5;
    if (gap<nerve || danger<1.6) {
      if (one.up>.4 && !one.bold && gap<nerve) { say(2500,1500,away); }
      one.bold=false;
      one.down=clock+(1.6+3.4*speck(seed,Math.floor(clock)));
    }
    // After a while somebody goes first, and then nobody wants to have missed it.
    if (!one.bold && near && !snake && dark>.8 && near.still>6+1.7*place && gap<16 && place<5) {
      // Where they can be seen: in front of whoever looks at this page.
      const turn=near.me ? ahead+(place%2 ? 1 : -1)*(.3+.34*place+.2*speck(seed,7)) : 2.4*seed+near.x, wide=1.7+.8*speck(seed,8);
      one.bold=true;
      one.seat={x:near.x+wide*Math.sin(turn),z:near.z+wide*Math.cos(turn)};
    }
    if (one.bold && (snake || !near || near.still<.2 || dark<.4)) one.bold=false;
    const long=Math.max(.5,Math.hypot(one.seat.x-home.x,one.seat.z-home.z)), going=one.bold ? one.out<1 : one.out>0;
    if (going) {
      one.out=THREE.MathUtils.clamp(one.out+(one.bold ? 1.5 : -5.2)*dt/long,0,1);
      one.hops+=dt*(one.bold ? 3.1 : 6.5);
      one.stands+=between(one.stands,Math.atan2(one.seat.x-home.x,one.seat.z-home.z)+(one.bold ? 0 : Math.PI))*Math.min(1,dt*9);
    }
    const awake=dark>.35 && clock>one.down, comes=one.out>0 || awake && (snake!==null || gap<24 || Math.sin(clock*.33+seed*2.1)>-.2);
    const was=one.up;
    one.up+=((comes ? 1 : 0)-one.up)*Math.min(1,dt*(comes ? 6 : 15));
    if (was<.5 && one.up>=.5) say(1750+420*speck(seed,6),2300+500*speck(seed,6),away);

    // Eyes go to whatever is worst, a little late, and not quite straight away.
    const worst=snake ?? near;
    if ((one.glances-=dt)<0) {
      one.glances=snake ? .18 : .5+1.5*speck(seed,Math.floor(clock*3));
      const looks=worst && Math.min(gap,danger)<26, wander=6.28*speck(seed,Math.floor(clock)+7);
      one.aim=looks ? Math.atan2(worst.x-x,worst.z-z) : wander;
      one.lift=looks && !worst.snake ? Math.min(.75,Math.atan2(worst.low ? .7 : 1.35,Math.max(.6,gap))) : .06;
    }
    // Feet follow when a head has to turn too far.
    const off=between(one.stands,one.aim);
    if (!going && Math.abs(off)>.9) one.stands+=off*Math.min(1,dt*5);
    one.turn+=(THREE.MathUtils.clamp(between(one.stands,one.aim),-1.35,1.35)-one.turn)*Math.min(1,dt*14);
    one.tilt+=(one.lift-one.tilt)*Math.min(1,dt*10);
    one.hot+=((snake && one.up>.6 ? 1 : 0)-one.hot)*Math.min(1,dt*(snake ? 3 : .7));
    if (one.hot>.02) one.waves+=dt; else one.waves=0;
    if (snake && one.up>.8 && (thumped-=dt)<0) { thumped=.62; sound.tone(86,.07,.05*(1-away/SEEN),"sine",52); sound.tone(86,.07,.04*(1-away/SEEN),"sine",52,.12); }
    // One that has sat for a while beside somebody warm finds that its eyes are closing.
    one.sleepy=one.out>=1 ? Math.min(1,one.sleepy+dt/(14+9*speck(seed,4))) : 0;
    const lids=1-.96*rise(.8,1,one.sleepy);
    one.blink=lids*(1-rise(.985,.995,Math.sin(clock*(.7+.3*speck(seed,2))+seed*9)));
    return {x,z,hop:going ? Math.abs(Math.sin(one.hops*Math.PI)) : 0,going};
  }
  /** One small word. They never all talk at once. */
  function say(from: number,to: number,away: number) {
    if (clock<spoke || away>24) return;
    spoke=clock+.16+.3*speck(Math.floor(clock*10),2);
    sound.tone(from,.055,.028*(1-away/26),"sine",to);
  }

  return (now: Now,passers: readonly Passer[],dark: (x: number) => number)=>{
    const {focus,dt}=now, step=Math.min(.1,dt);
    clock+=step;
    ahead=Math.atan2(-now.camera.matrixWorld.elements[8]!,-now.camera.matrixWorld.elements[10]!);
    const near=homes.map(one=>({one,away:Math.hypot(one.home.x-focus.x,one.home.z-focus.z)})).filter(({away})=>away<SEEN).sort((a,b)=>a.away-b.away).slice(0,MOST);
    let n=0;
    up=[];
    near.forEach(({one,away},place)=>{
      const night=dark(one.home.x), {x,z,hop,going}=live(one,passers,night,away,step,place);
      if (one.up<.03) return;
      const y=going || one.out>0 ? height(x,z)+.16*hop : one.home.y+.02;
      stand(n,x,y,z,one.stands,(.86+.3*speck(one.seed,5))*(1-rise(SEEN-6,SEEN,away)));
      pose.setXYZW(n,one.up,one.turn,one.tilt-.5*rise(.8,1,one.sleepy),one.hot);
      mood.setXYZW(n,one.blink,going ? .55-.5*hop : .03*Math.sin(clock*2.2+one.seed)+.22*rise(.8,1,one.sleepy),one.waves+clock*Number(!one.hot),night);
      n++;
      if (one.up>.6 && place<6) up.push(["lookout",x,z,.5,.3]);
    });
    done(n);
    pose.needsUpdate=mood.needsUpdate=true;
  };
}
