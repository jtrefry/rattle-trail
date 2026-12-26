// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everybody who sleeps through the winter: rolled up in a bowl of moss, nose to
// tail, and as hard as glass. In spring each one unrolls, shakes the frost off,
// looks round, and hops away. In the Laying Down they all come back to bed.
//
// One shape does all of it. It is kept straight, and the graphics card bends it.
import * as THREE from "three";
import type { Model } from "../painter.ts";
import { early, phone, ROOT, season, SPRUNG } from "./seasons.ts";

/** How fast an early spring goes over the land, in meters each second. */
export const PACE=9;

/** The minutes of the year in which they get up, and in which they lie down again. Each has its own time in them. */
const UP={from:23.5,over:1.6}, DOWN={until:43,over:1.8};
/** The longest that one of them takes to be out of sight, in seconds. */
const LEAVES=14.5;
/** What one of their beds is called at a minute of the year, in `looks.rt`. */
export function bedNow(minute: number) {
  if (minute<UP.from || minute>DOWN.until) return "sleeper";
  if (minute<UP.from+UP.over+LEAVES/60) return "morning-bed";
  return minute>DOWN.until-DOWN.over-LEAVES/60 ? "evening-bed" : "empty-bed";
}
/** The same after an early spring, by how many meters ago it went over the bed. */
export const bedAfter=(gone: number)=>gone<0 ? "sleeper" : gone<PACE*(LEAVES+.8) ? "morning-bed" : "empty-bed";

/** Tail, body, neck, head, and nose: how far along, where 0 is the root of the tail and 1 is the nose, and how thick. */
const PROFILE=[[-.55,.012],[-.46,.062],[-.32,.088],[-.14,.06],[-.03,.055],[.04,.12],[.14,.165],[.3,.18],[.46,.166],[.6,.135],[.7,.105],[.78,.12],[.86,.112],[.92,.074],[.98,.04],[1.005,.004]] as const;
const SIDES=phone ? 6 : 11, BED=phone ? 8 : 11, LONG=.9;
const Part={Body:0,Ear:1,Leg:2,Bed:3,Pillow:4} as const;

/** `position` is not a place yet: for the body it is how far along, how far round, and how thick. */
function shape() {
  const at: number[]=[], part: number[]=[], faces: number[]=[];
  const add=(kind: number,x: number,y: number,z: number)=>{ at.push(x,y,z); part.push(kind); return part.length-1; };
  const skin=(kind: number,rows: number,round: number,spot: (row: number,k: number) => [number, number, number])=>{
    for (let row=0;row<rows;row++) for (let k=0;k<=round;k++) {
      const n=add(kind,...spot(row,k));
      if (row<rows-1 && k<round) faces.push(n,n+1,n+round+1, n+1,n+round+2,n+round+1);
    }
  };
  // On a phone, two of three of these rows are enough.
  const rows=PROFILE.filter((_,row)=>!phone || row%3!==1 || row>12);
  skin(Part.Body,rows.length,SIDES,(row,k)=>[rows[row]![0],2*Math.PI*k/SIDES-Math.PI/2,rows[row]![1]]);
  // An ear is a leaf: x is the side it is on, y how far up, and z how far across.
  for (const side of [-1,1]) { const a=add(Part.Ear,side,0,-1), b=add(Part.Ear,side,0,1), c=add(Part.Ear,side,.6,1.1), d=add(Part.Ear,side,1,0); faces.push(a,b,c, a,c,d); }
  // A leg: which of the four, how far down, and how far round.
  for (let leg=0;leg<4;leg++) skin(Part.Leg,2,4,(row,k)=>[leg,row,2*Math.PI*k/4]);
  // The bed: a floor, a bowl of moss, and its rim.
  skin(Part.Bed,5,BED,(row,k)=>[[0,.33,.45,.57,.70][row]!,2*Math.PI*k/BED,[.04,.05,.21,.18,-.04][row]!]);
  // A pillow, where its head was. One sees it once somebody has got up.
  const round=phone ? 6 : 10;
  skin(Part.Pillow,4,round,(row,k)=>[[0,.6,.95,1][row]!,2*Math.PI*k/round,[1,.8,.35,0][row]!]);
  const one=new THREE.BufferGeometry();
  one.setAttribute("position",new THREE.Float32BufferAttribute(at,3));
  one.setAttribute("normal",new THREE.Float32BufferAttribute(at.map(()=>0),3));
  one.setAttribute("part",new THREE.Float32BufferAttribute(part,1));
  one.setIndex(faces);
  return one;
}

const POSE=SPRUNG+`uniform float minute,time; attribute float part;
  float dice(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5); }
  /** Seconds since this one woke. Below zero it is asleep. */
  float woken(vec2 root){
    float own=dice(root),rose=minute<33. ? (minute-${UP.from.toFixed(1)}-${UP.over.toFixed(1)}*own)*60. : (${DOWN.until.toFixed(1)}-${DOWN.over.toFixed(1)}*own-minute)*60.;
    return early.w>0. ? max(rose,(early.z-distance(root,early.xy))/${PACE.toFixed(1)}-.8*own) : rose;
  }
  void pose(vec2 root,out vec3 spot,out vec3 facing,out float up){
    float t=woken(root),own=dice(root+3.); up=smoothstep(.7,2.4,t);
    if (part>3.5) {
      float side=own*6.283; vec2 lies=vec2(.17*position.x*sin(position.y),.115*position.x*cos(position.y));
      spot=vec3(.21*sin(side),.07,.21*cos(side))+vec3(lies.x*cos(side)+lies.y*sin(side),.09*position.z,lies.y*cos(side)-lies.x*sin(side));
      facing=normalize(vec3(.8*position.x*sin(position.y),.5+position.z,.8*position.x*cos(position.y)));
      return;
    }
    if (part>2.5) {
      spot=vec3(position.x*(1.+.06*sin(position.y*3.+own*6.))*sin(position.y),position.z*(1.+.3*sin(position.y*5.+own*9.)),position.x*cos(position.y));
      facing=normalize(vec3(.35*sin(position.y),1.,.35*cos(position.y)));
      return;
    }
    // Off it goes, in hops, and the flowers close behind it.
    float away=max(0.,t-5.5-2.5*own),gone=smoothstep(4.5,6.5,away),hop=away>0. ? abs(sin(away*6.5)) : 0.;
    float s=part<.5 ? position.x : part<1.5 ? .79 : position.x<1.5 ? .2 : .64;
    // It shakes, stands, and looks to both sides.
    float shake=.05*sin(time*48.+s*9.)*smoothstep(.2,.6,t)*smoothstep(2.6,1.6,t);
    float turned=.5*sin(t*2.1+own*6.)*up*smoothstep(.55,.95,s)*(1.-min(1.,away));
    // Rolled up a little more than once round, so that its head lies on its own tail.
    const float ROUND=.2; float along=(s-.2)*${LONG.toFixed(2)},bend=max(1e-3,(1.-up)/ROUND),turn=bend*along+turned;
    vec2 line=vec2(sin(bend*along)/bend,(1.-cos(bend*along))/bend-(1.-up)*ROUND);
    line.y+=.16*turned*smoothstep(.55,.95,s);
    vec3 ahead=vec3(cos(turn),0.,sin(turn)),side=vec3(-sin(turn),0.,cos(turn));
    float high=.31+.17*smoothstep(.55,.82,s)+.12*smoothstep(-.05,-.5,s)-.05*smoothstep(.9,1.,s),low=.1+.02*sin(s*3.);
    float laid=1.-up,head=smoothstep(.68,.84,s);
    vec3 middle=vec3(line.x,mix(low+.05+.085*head-.035*smoothstep(-.1,-.35,s),high,up)+.22*hop,line.y);
    if (part<.5) {
      vec3 round=side*cos(position.y)+vec3(0.,1.,0.)*sin(position.y);
      // Asleep it is a little flat, and its winter coat is thick.
      float thick=position.z*(1.+.22*laid+.16*laid*head)*(1.+.035*sin(position.y*9.+s*31.));
      spot=middle+round*thick*vec3(1.,mix(.8,1.,up),1.)+side*shake;
      facing=round;
    } else if (part<1.5) {
      float tall=own<.45 ? .27 : own<.75 ? .13 : .06;
      vec3 out_=normalize(side*position.x*.45+vec3(0.,1.,0.)-ahead*mix(.95,.25,up));
      spot=middle+side*position.x*.06+vec3(0.,.085,0.)+out_*position.y*tall+(ahead*.3+side*position.x)*position.z*mix(.05,.036,up)*(1.-position.y*.6)+side*shake;
      facing=normalize(ahead+side*position.x);
    } else {
      float left=mod(position.x,2.)<.5 ? -1. : 1.,stride=away>0. ? .55*sin(away*6.5+(position.x<1.5 ? 0. : 2.6)) : 0.;
      vec3 round=ahead*cos(position.z)+side*sin(position.z);
      vec3 foot=middle+side*left*.085+ahead*stride*.24; foot.y=.22*hop+.02;
      spot=mix(middle+side*left*.07*up,foot,position.y*up)+round*.034*up*(1.-.25*position.y);
      facing=round;
    }
    spot=spot*(1.-gone)+vec3(1.9,0.,.7*sin(own*20.))*away;
  }`;

const uniforms={minute:{value:0},time:season.time,early};
const look=new THREE.MeshStandardMaterial({roughness:.95,side:THREE.DoubleSide});
look.userData.alone=true;
look.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=POSE+"varying vec3 vAt; varying float vPart,vUp,vOwn; vec3 spot;\n"+shader.vertexShader
    .replace("#include <beginnormal_vertex>",ROOT+"vec3 objectNormal; pose(root,spot,objectNormal,vUp); vAt=position; vPart=part; vOwn=dice(root+3.);")
    .replace("#include <begin_vertex>","vec3 transformed=spot;");
  shader.fragmentShader=`varying vec3 vAt; varying float vPart,vUp,vOwn;
    float fleck(vec2 p){ return fract(sin(dot(floor(p),vec2(12.99,78.23)))*4375.5); }
    float tuft(vec2 p){ vec2 f=fract(p); f=f*f*(3.-2.*f); return mix(mix(fleck(p),fleck(p+vec2(1.,0.)),f.x),mix(fleck(p+vec2(0.,1.)),fleck(p+1.),f.x),f.y); }\n`+shader.fragmentShader.replace("#include <color_fragment>",`
    float over=sin(vAt.y),s=vAt.x,shiny=0.; vec3 totalLit=vec3(0.);
    if (vPart>3.5) {
      // Made of what comes off a sheep, and somebody has slept on it.
      diffuseColor.rgb=vec3(.93,.88,.76)*(.86+.2*tuft(vec2(vAt.y*9.,vAt.x*14.)));
    } else if (vPart>2.5) {
      diffuseColor.rgb=mix(vec3(.16,.12,.07),mix(vec3(.20,.32,.08),vec3(.58,.70,.26),tuft(vec2(vAt.y*38.,vAt.x*70.))),smoothstep(.31,.44,vAt.x));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,1.),(1.-vUp)*smoothstep(.45,.62,vAt.x)*(.35+.6*tuft(vec2(vAt.y*17.,vAt.x*40.))));
    } else {
      // Hares, foxes, and marmots. The color says which, and so do the ears.
      vec3 coat=vOwn<.45 ? mix(vec3(.52,.36,.22),vec3(.72,.58,.40),fleck(vec2(vOwn*90.,1.))) : vOwn<.75 ? vec3(.86,.34,.09) : mix(vec3(.36,.25,.17),vec3(.58,.46,.33),fleck(vec2(vOwn*70.,2.)));
      vec3 pale=vec3(.96,.90,.78);
      if (vPart<.5) {
        // Fur lies along it, and is darker down its back.
        coat*=.85+.5*tuft(vec2(s*16.,vAt.y*30.))+.34*tuft(vec2(s*42.,vAt.y*9.))-.22*smoothstep(.55,1.,over);
        coat=mix(coat,pale,smoothstep(-.1,-.75,over));
        coat=mix(coat,vOwn<.45 || (vOwn<.75 && s<-.38) ? pale : coat*.5,step(s,-.36));
        coat=mix(coat,pale,vOwn<.75 ? smoothstep(.84,.9,s)*smoothstep(.35,-.2,over) : 0.);
        // Its eyes: two lines while it sleeps.
        float cheek=abs(abs(vAt.y-1.5708)-1.05)*.11; vec2 eye=vec2((s-.865)*.9,cheek);
        float open=1.-smoothstep(.013,.017,length(eye*mix(vec2(.42,2.6),vec2(1.),vUp)+vec2(0.,(1.-vUp)*.9*eye.x*eye.x*30.*.1)));
        coat=mix(coat,vec3(.012),open); shiny=open*vUp;
        coat=mix(coat,vec3(.02),smoothstep(.984,.99,s));
      } else if (vPart<1.5) coat*=.7+.3*vAt.y; else coat*=vOwn<.75 ? mix(1.,.35,vAt.y) : .6;
      // Hard as glass.
      float rime=(1.-vUp)*(vPart<.5 ? smoothstep(.35,1.25,over+.75*tuft(vec2(s*30.,vAt.y*14.))-.1)*(1.-.75*smoothstep(.76,.84,s)) : vPart<1.5 ? .7*smoothstep(.55,1.,vAt.y) : .3);
      // Low as they lie, most of what reaches them comes from the snow around.
      totalLit=coat*.16*(1.-vUp);
      diffuseColor.rgb=mix(coat,vec3(.88,.95,1.),.42*rime); shiny=max(shiny,.55*(1.-vUp));
    }`).replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(roughness,.15,shiny);")
    .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=totalLit;");
};
const shade=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
shade.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=POSE+"\n"+shader.vertexShader.replace("#include <begin_vertex>",ROOT+"vec3 transformed,facing_; float up_; pose(root,transformed,facing_,up_);");
};

look.userData.shadow=shade;

/** One of them, in its bed. */
export const sleeper: Model=()=>{
  const mesh=new THREE.Mesh(shape(),look), one=new THREE.Group().add(mesh);
  mesh.receiveShadow=true;
  mesh.castShadow=!phone;
  return one;
};
/** For each frame. */
export function dream() { uniforms.minute.value=season.minute; }
