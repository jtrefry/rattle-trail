// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Mooring kites: flat animals that hang in a wind that has never stopped, each
// on a thread that it made itself. Their wings are so thin that the sun shines
// through them. Half a minute before a flare all of them shut like books, with
// the edge to the sun, and sink. So the whole sky of kites is a clock.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { partLeaves } from "../../part.ts";
import { rework } from "../../rework.ts";
import { faceWest, noise, phone, rise } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { limb, painted, put, rock } from "../props.ts";
import { starlit } from "../thin.ts";
import { WIND, WINDY } from "../wind.ts";
import { flare, SIGNS, WHITE } from "./flare.ts";

/** Half as wide as it is, from tip to tip, in meters. */
export const SPAN=2.3;
/** The front and the back edge of a wing, this share of the way out to its tip. Ahead is where the wind comes from. */
export const FRONT=(out: number)=>.72-1.22*out**1.7, BACK=(out: number)=>-.92+.36*out+.09*Math.cos(out*15.7)*(1-out);
/** Where one hangs, from the foot of its rock. */
const HANGS=[-2.7,6.3,0] as const;
/** What a part does: the wings beat, the thread is tied at both ends, the tail streams, and the rest is stiff. */
const WING=0, THREAD=1, TAIL=2, STIFF=3;

/** Seconds since the white, for every kite there is. */
const sinceWhite={value:-999};
/** The wind that they hang in. It stands still when they do. */
const hangs={value:0};

/** One kite, seen from its own middle: x is ahead, and z is to its side. `own` keeps that, and which part it is. */
export function flyer(fine: boolean,thread: boolean) {
  const parts: THREE.BufferGeometry[]=[];
  const add=(shape: THREE.BufferGeometry,kind: number)=>{
    const at=shape.attributes.position!, one=new THREE.BufferGeometry(), own=new Float32Array(4*at.count), rest=new Float32Array(3*at.count);
    for (let i=0;i<at.count;i++) {
      const x=at.getX(i), y=at.getY(i), z=at.getZ(i);
      own.set([x,y,z,kind],4*i);
      // Where it is at rest, so that whoever asks knows how large it is.
      if (kind===THREAD) rest.set([HANGS[0]*x,.6+(HANGS[1]-.6)*x+y,z],3*i); else rest.set([HANGS[0]+x,HANGS[1]+y,HANGS[2]+z],3*i);
    }
    one.setAttribute("position",new THREE.BufferAttribute(rest,3)); one.setAttribute("normal",shape.attributes.normal!); one.setAttribute("own",new THREE.BufferAttribute(own,4));
    one.setIndex(shape.index ?? Array.from({length:at.count},(_,i)=>i));
    parts.push(one);
  };
  const across=fine ? 36 : 14, along=fine ? 7 : 3, spots: number[]=[], faces: number[]=[];
  for (let i=0;i<=across;i++) for (let k=0;k<=along;k++) {
    const s=2*i/across-1, out=Math.abs(s), c=k/along;
    spots.push(FRONT(out)+(BACK(out)-FRONT(out))*c,.2*Math.exp(-((s/.13)**2))*Math.sin(Math.PI*Math.min(1,.12+.9*c))-.1*c*c*out,s*SPAN);
    if (i<across && k<along) { const a=i*(along+1)+k, b=a+along+1; faces.push(a,a+1,b, a+1,b+1,b); }
  }
  const wing=new THREE.BufferGeometry();
  wing.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  wing.setIndex(faces);
  wing.computeVertexNormals();
  add(wing,WING);
  // A belly, two horns that push what blows past into its mouth, and eyes that see to both sides.
  add(limb([[.7,-.02,0],[.35,-.06,0],[-.25,-.05,0],[-.95,.02,0]],.2,t=>.05+.155*Math.sin(Math.PI*Math.min(1,t*1.04+.13)),fine ? 10 : 5,fine ? 10 : 4).scale(1,.8,1),STIFF);
  for (const side of [-1,1]) {
    add(limb([[.6,-.02,side*.2],[.86,-.05,side*.27],[1.08,-.12,side*.22],[1.14,-.17,side*.12]],.06,t=>.065-.045*t,fine ? 7 : 4,fine ? 8 : 3).scale(1,.7,1),STIFF);
    add(new THREE.SphereGeometry(.062,fine ? 10 : 6,fine ? 8 : 5).translate(.6,-.02,side*.27),STIFF);
  }
  // A tail with bows in it, as every kite should have.
  add(limb([[-.85,0,0],[-2.3,0,0],[-3.7,0,0],[-5.2,0,0]],.03,t=>.032-.024*t,fine ? 5 : 3,fine ? 26 : 9),TAIL);
  for (let i=0;i<6;i++) {
    const x=-1.7-.62*i, size=.2-.018*i, bow=new THREE.BufferGeometry();
    bow.setAttribute("position",new THREE.Float32BufferAttribute([x,0,0, x+.45*size,0,size, x-.6*size,.02,size*1.05, x+.45*size,0,-size, x-.6*size,.02,-size*1.05],3));
    bow.setIndex([0,2,1,0,3,4]);
    bow.computeVertexNormals();
    add(bow,TAIL);
  }
  if (thread) add(limb([[0,0,0],[.5,0,0],[1,0,0]],.011,.011,3,fine ? 20 : 8),THREAD);
  const whole=mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return whole;
}

/** How a kite moves. One that is free goes where its scene takes it, and beats its wings by `flap`. */
const flying=(free: boolean)=>`
  attribute vec4 own;uniform float sinceWhite${free ? ",flap" : ""};varying vec4 own_;${WINDY}
  /** Turn about the line from side to side: nose up. */
  vec3 lifts(vec3 p,float turn){float c=cos(turn),s=sin(turn);return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}
  void fly(out vec3 at,out vec3 out_){
    ${free ? "vec2 root=modelMatrix[3].xz;" : "#ifdef USE_INSTANCING\nvec2 root=instanceMatrix[3].xz;\n#else\nvec2 root=modelMatrix[3].xz;\n#endif"}
    float luck=fract(root.x*.377+root.y*.731),breath=breeze+luck*40.;
    // All of them at once, or nearly. Afterwards each waits until it is sure.
    float shut=${free ? "0." : `smoothstep(${-SIGNS}.+.35*luck,${-SIGNS}.+1.1+.35*luck,sinceWhite)*(1.-smoothstep(${WHITE}.+8.+9.*luck,${WHITE}.+12.+9.*luck,sinceWhite))`};
    float gust=${free ? ".5" : "length(push(root))"};
    float beats=${free ? "flap" : ".13+.10*sin(breath*1.3)+.14*gust*sin(breath*2.9+1.)"};
    vec3 mid=${free ? "vec3(0.)" : `mix(vec3(${HANGS[0].toFixed(1)}-.7*gust,${HANGS[1].toFixed(1)}+.45*sin(breath*.53)-.5*gust,.9*sin(breath*.37)+.3*sin(breath*.9)),vec3(-1.5+.1*sin(breath*1.1),2.7,.12*sin(breath*.8)),shut)`};
    float nose=${free ? ".12" : "mix(.26+.10*sin(breath*.53+1.)+.10*max(0.,sin(breath*.71))*sin(breath*6.),.62,shut)"};
    vec3 p=own.xyz,n=normal;
    if (own.w<.5) {
      // The two halves shut upward, until they are one.
      float out_s=abs(p.z)/${SPAN.toFixed(1)},side=p.z<0. ? -1. : 1.,turn=mix(beats*(.55+.9*out_s*out_s)+.05*sin(breath*5.-out_s*5.+p.x*2.)*out_s,1.53,shut),far=abs(p.z);
      p=vec3(p.x-.35*out_s*shut,p.y*(1.-.5*shut)+far*sin(turn),side*far*cos(turn));
      n=vec3(n.x,n.y*cos(turn),n.z*cos(turn)-side*sin(turn)*n.y);
    }
    if (own.w>1.5 && own.w<2.5) {
      float back=max(0.,-.85-p.x);
      p.z+=(.05+.09*back)*sin(back*1.9-breath*3.1)*(1.-.75*shut);
      p.y+=.07*back*sin(back*1.3-breath*2.3)*(1.-shut)-.25*back*shut-.05*back;
      p.x+=back*.55*shut;
    }
    p=lifts(p,nose)+mid;n=lifts(n,nose);
    ${free ? "" : `if (own.w>.5 && own.w<1.5) {
      // From the rock to its belly. When it sinks, the thread hangs loose.
      float up=own.x;vec3 low=vec3(0.,.62,0.),high=mid+vec3(.1,-.14,0.);
      p=mix(low,high,up);
      p.y-=(.35+1.5*shut)*sin(3.1416*up)*(.6+.4*up);
      p.x+=.5*shut*sin(3.1416*up);p.z+=.02*sin(up*40.-breath*21.)*sin(3.1416*up)*(1.-shut);
      p+=vec3(own.y,0.,own.z);n=normal;
    }`}
    at=p;out_=n;own_=own;
  }`;
const moves=(free: boolean,flap?: { value: number })=>(shader: Parameters<THREE.Material["onBeforeCompile"]>[0])=>{
  Object.assign(shader.uniforms,WIND,{sinceWhite,breeze:hangs},flap && {flap});
  shader.vertexShader=flying(free)+"\n"+shader.vertexShader
    .replace("void main() {","void main() {\nvec3 flown,faced;fly(flown,faced);")
    .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=faced;")
    .replace("#include <begin_vertex>","vec3 transformed=flown;");
};

/** Skin as thin as a leaf, with the bones of a hand in it. The sun comes through it. */
export function kiteSkin(flap?: { value: number }) {
  const free=Boolean(flap), look=new THREE.MeshStandardMaterial({roughness:.55,side:THREE.DoubleSide});
  rework(look,free ? "free-kite" : "kite",shader=>{
    moves(free,flap)(shader);
    shader.fragmentShader=`varying vec4 own_;float thin_;vec3 hue_;\n`+shader.fragmentShader
      .replace("#include <color_fragment>",`#include <color_fragment>
        float s_=abs(own_.z)/${SPAN.toFixed(1)};
        hue_=vec3(.16,.045,.06);thin_=0.;
        if (own_.w<.5) {
          float front=.72-1.22*pow(s_,1.7),back=-.92+.36*s_+.09*cos(s_*15.7)*(1.-s_),c=clamp((front-own_.x)/max(.02,front-back),0.,1.);
          // Long bones that run out from the shoulder, with a net of small ones between them.
          vec2 from=vec2(.55-own_.x,abs(own_.z)*1.05+.02);
          float turn=atan(from.x,from.y),far=length(from),ray=abs(fract(turn*4.6+.12*sin(far*3.))-.5)*2.;
          float bone=smoothstep(.90,.985,ray)*smoothstep(.1,.35,far),net=smoothstep(.86,1.,abs(sin(far*17.+3.*sin(turn*19.))))*.45;
          float rim=max(smoothstep(.10,.0,c),smoothstep(.93,1.,c)),body=smoothstep(.17,.05,s_);
          // Two spots, that look down at whatever looks up.
          vec2 eye=(vec2(own_.x+.30,abs(own_.z)-1.02))/vec2(.24,.28);float r=length(eye),spot=smoothstep(1.,.9,r)*(1.-smoothstep(.62,.55,r)),pupil=smoothstep(.34,.28,r);
          thin_=(1.-body)*(1.-.85*rim)*(1.-.75*bone)*(1.-.4*net);
          hue_=mix(vec3(.62,.17,.11),vec3(.98,.56,.24),smoothstep(.15,.95,s_)*.8+.2*c);
          hue_=mix(hue_,vec3(.13,.035,.055),max(max(body,rim*.85),bone*.8));
          hue_=mix(hue_,vec3(.98,.86,.62),spot*(1.-bone));hue_=mix(hue_,vec3(.07,.02,.05),pupil);thin_*=1.-pupil;
        } else if (own_.w<1.5) hue_=vec3(.93,.86,.76);
        else if (own_.w<2.5) { thin_=smoothstep(.04,.1,abs(own_.z))*.8;hue_=mix(vec3(.2,.06,.08),vec3(.98,.62,.28),thin_); }
        // Its belly is pale, so that nobody below it is afraid. Its eyes are not.
        else { hue_=mix(hue_,vec3(.78,.55,.44),smoothstep(.02,-.12,own_.y)*step(abs(own_.z),.19));if (length(own_.xyz-vec3(.6,-.02,sign(own_.z)*.27))<.075) hue_=vec3(.02); }
        diffuseColor.rgb=hue_;`)
      .replace("#include <opaque_fragment>",`
        vec3 sees=normalize((vec4(-vViewPosition,0.)*viewMatrix).xyz);
        // From behind, with the sun ahead, it is a lamp.
        float toward=max(0.,dot(sees,normalize(airSun)));
        outgoingLight+=hue_*thin_*(airLow*.55+airGlow*(.35+1.5*toward*toward));
        if (own_.w>.5 && own_.w<1.5) outgoingLight+=hue_*(airLow*.5+airGlow*(.15+1.8*pow(toward,6.)));
        #include <opaque_fragment>`);
  });
  starlit(look,.35);
  // It is drawn as it is, because its shape says more than others do, and the camera goes through it.
  look.userData.alone=look.userData.airy=true;
  // One that has folded hangs its tail down where somebody stands who holds the thread, and where the camera is behind them.
  partLeaves(look,"beast");
  look.userData.shadow=rework(new THREE.MeshDepthMaterial({side:THREE.DoubleSide}),free ? "free-kite-shadow" : "kite-shadow",moves(free,flap));
  return look;
}

/** The animal, its thread, and the rock that it chose. */
export const kite: Model=()=>{
  const one=new THREE.Group(), far=new THREE.Group(), skin=kiteSkin();
  for (const [into,fine] of [[one,true],[far,false]] as const) {
    put(into,new THREE.BufferGeometry().copy(rock(.55,14,{color:0x6b4a42,top:0x9a7360,detail:fine ? 3 : 1})),painted(),0,.2,0);
    // Threads of other years, wound round it.
    if (fine) for (let i=0;i<3;i++) { const ring=put(into,new THREE.TorusGeometry(.4-.03*i,.012,5,26),painted({color:0xe8dcc8}),0,.38+.06*i,0); ring.rotation.set(Math.PI/2+.12*noise(i,3),.1*i,0); }
    put(into,flyer(fine && !phone,true),skin);
  }
  Object.assign(one.userData,{far},phone && {plainFrom:26});
  return faceWest(one);
};

/** Where the thread is as high as a hand, seen from the rock, and where to stand for that. */
const LOW={x:-.5,y:1.38}, STANDS=LOW.x-.62;

/** Tell every kite how long it is until the white, and let whoever is near hear them. */
export function kites({realm,sound,cast,stroll}: Stage) {
  const all=realm.things.filter(one=>one.kind==="kite").flatMap(one=>one.at);
  let next=2, was=-999, went=false;
  return ({focus,there,dt,time,you,view}: Now)=>{
    hangs.value=time;
    // Whoever feels a thread goes to where it comes down, and puts a hand on it.
    const feel=there.marks.filter(one=>one.kind==="feels");
    if (!feel.some(one=>one.which===1)) went=false;
    for (const mark of feel) {
      const who=mark.which===1 ? you : (view.hikers ?? []).find(one=>Math.hypot(one.x-mark.x,one.z-mark.z)<1.5), root=all.find(([x,z])=>who && Math.hypot(x-who.x,z-who.z)<5);
      if (!who || !root) continue;
      const x=root[0]+LOW.x, z=root[1], away=Math.hypot(root[0]+STANDS-who.x,z-who.z);
      if (mark.which===1 && !went) { went=true; if (away>.35) stroll(root[0]+STANDS,z); }
      if (away<1.1) cast.push({id:who.id,faces:{x,z},hand:{x:.06,y:LOW.y,z:Math.min(.6,Math.hypot(x-who.x,z-who.z))},steady:rise(0,.5,mark.value)});
    }
    const since=there.dials[3] ?? flare();
    sinceWhite.value=since;
    const away=all.reduce((least,[x,z])=>Math.min(least,Math.hypot(x-focus.x,z-focus.z)),99), near=1-rise(4,60,away);
    if (was<-SIGNS && since>=-SIGNS && since<0 && near>0) for (let i=0;i<9;i++) sound.rustle(.09,.12*near,900+130*(i%4),.045*i+.03*(i%3));
    if (was<WHITE+9 && since>=WHITE+9 && since<40 && near>0) for (let i=0;i<5;i++) sound.rustle(.5,.04*near,520+90*i,1.4*i);
    was=since;
    // The thread sings. The nearer the flare, the higher.
    next-=dt;
    if (next<0) {
      next=2.6;
      if (away<9 && (since<-SIGNS || since>WHITE+20)) { const hz=since>0 ? 82 : 82+130*rise(-420,-SIGNS,since); sound.tone(hz,2.8,.020*(1-away/9),"triangle",hz*1.02); sound.tone(hz*3.01,2.4,.005*(1-away/9),"sine",hz*3.03); }
    }
  };
}
