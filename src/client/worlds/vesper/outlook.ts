// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The view from the top of the Sunstair. Only what is near is ever built, and
// the haze hides where it ends. Up there somebody looks over the haze, so this
// is the rest of the world: the shape of the land and its colors, the trail,
// the lake, a mark for each tree and each bell, and the line of light with the
// dark behind it. It is all drawn no farther off than the camera can see, and
// as much smaller, which looks the same.
import * as THREE from "three";
import { AIR, HEAVEN } from "../haze.ts";
import { noise, rise, toLine } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { bloom } from "./flare.ts";
import { ALONG, END, LONG } from "./trodden.ts";

/** Where the real land ends in the haze, and where this one begins. What stands on it goes on for longer. */
const BEGINS=92, WHOLE=126, STANDS=136, ALONE=156, FARTHEST=136;
const SAND=new THREE.Color(0xb87a50), CRUST=new THREE.Color(0x4b2f24), LEAVES=new THREE.Color(0x241822), FROST=new THREE.Color(0x8d9cb4), TRAIL=new THREE.Color(0xd9b48e);
/** How large, in meters, and in which color, each kind of thing is that one can make out from there. */
const SEEN: Record<string, readonly [tall: number, color: number, glows: number]>={
  "sail-tree":[8.5,0x0a070b,0],"red-rock":[2.6,0x6a2c1e,0],"ice-tree":[2.4,0x9fc0d8,0],"glass-wave":[1,0x3a9a5a,0],bell:[1.1,0x2c5a52,1],
};

/** The part that both have: where a corner is drawn, how much sun there is, and what the air makes of it. */
const PULLED=`uniform float line;varying float away_,meters_;varying vec3 way_;
  vec4 pulled(vec3 at){
    vec3 off=at-cameraPosition;
    away_=length(off);way_=off;meters_=line-at.x;
    // Where both lie, it lies on top, and it is clear there.
    return projectionMatrix*viewMatrix*vec4(cameraPosition+off*min(.98,${FARTHEST}./away_),1.);
  }`;
const SHADED=`${HEAVEN}uniform float open;varying float away_,meters_;varying vec3 way_;
  float day(){return smoothstep(-25.,110.,meters_);}
  vec3 lit(vec3 color){return color*(mix(vec3(1.5,.34,.13),vec3(1.7,1.25,.95),smoothstep(10.,330.,meters_))*day()+vec3(.05,.06,.11));}
  vec3 aired(vec3 color){
    vec3 flat_=normalize(vec3(way_.x,.001,way_.z));
    return mix(color,horizon(flat_)*mix(.16,1.,day()),1.-exp(-away_/760.));
  }
  float seen(float begins,float whole){return open*smoothstep(begins,whole,away_);}`;
const DONE=`#include <tonemapping_fragment>
        #include <colorspace_fragment>`;

/** `middle` is the middle of the world, `line` how far east of it the light goes, and `wet` where there is a lake or ice, from 0 to 1. */
export function outlook({group,height,realm,phone}: Stage,middle: number,wet: (x: number,z: number) => number,wood: (x: number,z: number) => number) {
  const cell=phone ? 15 : 9, [west,east,north,south]=realm.ground, across=Math.ceil((east-west)/cell), down=Math.ceil((south-north)/cell);
  const spots: number[]=[], shades: number[]=[], waters: number[]=[], faces: number[]=[], shade=new THREE.Color();
  for (let j=0;j<=down;j++) for (let i=0;i<=across;i++) {
    const x=west+i*cell, z=north+j*cell, out=x-middle+26*noise(x/40,z/40), water=wet(x,z);
    spots.push(x,height(x,z),z);
    shade.copy(SAND).lerp(CRUST,rise(-250,-120,out)).lerp(FROST,rise(120,250,out)).lerp(LEAVES,.8*wood(x,z)).multiplyScalar(1+.35*noise(x/23,z/19));
    if (realm.trails.some(way=>toLine(x,z,way)<cell*.55)) shade.lerp(TRAIL,.7);
    shades.push(shade.r,shade.g,shade.b);
    waters.push(water);
    if (i<across && j<down) { const a=j*(across+1)+i, b=a+across+1; faces.push(a,b,a+1, a+1,b,b+1); }
  }
  const shape=new THREE.BufferGeometry(), open={value:0}, line={value:0}, uniforms={...AIR,open,line,bloom}, look={transparent:true,depthWrite:false,uniforms};
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setAttribute("water",new THREE.Float32BufferAttribute(waters,1));
  shape.setIndex(faces);
  const land=new THREE.Mesh(shape,new THREE.ShaderMaterial({...look,
    vertexShader:`attribute vec3 color;attribute float water;varying vec3 tint;varying vec2 lies;varying float wet;${PULLED}void main(){tint=color;wet=water;lies=position.xz-vec2(${END.x}.,${END.z}.);gl_Position=pulled(position);}`,
    fragmentShader:`${SHADED}uniform float bloom;varying vec3 tint;varying vec2 lies;varying float wet;
      void main(){
        vec3 color=lit(tint),up=normalize(way_*vec3(1.,-1.,1.));
        // The two tracks, a little farther apart than they are, and never thinner than the picture can show.
        float far=dot(lies,vec2(${ALONG.x},${ALONG.z})),off=abs(dot(lies,vec2(${ALONG.z},${-ALONG.x}))),thin=max(.3,.6*fwidth(off));
        color*=1.-.75*step(0.,far)*step(far,${LONG})*(1.-smoothstep(thin*.6,thin*1.5,abs(off-1.3)));
        color=mix(color,heaven(up)*mix(.3,1.,day())+bloom*vec3(.05,.42,.22),smoothstep(.4,.6,wet)*.85);
        // Where the light ends, the ground burns.
        color+=vec3(1.1,.26,.07)*exp(-meters_*meters_/160.)*.5;
        gl_FragColor=vec4(aired(color),seen(${BEGINS}.,${WHOLE}.));
        ${DONE}
      }`}));
  const marks: number[]=[], sizes: number[]=[], tints: number[]=[], glows: number[]=[];
  for (const {kind,at} of realm.things) {
    const how=SEEN[kind];
    if (how) for (const [x,z,,size] of at) {
      const tall=how[0]*size;
      marks.push(x,height(x,z)+.5*tall,z);
      sizes.push(tall);
      shade.set(how[1]);
      tints.push(shade.r,shade.g,shade.b);
      glows.push(how[2]);
    }
  }
  const dots=new THREE.BufferGeometry(), lines={value:900};
  dots.setAttribute("position",new THREE.Float32BufferAttribute(marks,3));
  dots.setAttribute("tall",new THREE.Float32BufferAttribute(sizes,1));
  dots.setAttribute("color",new THREE.Float32BufferAttribute(tints,3));
  dots.setAttribute("glows",new THREE.Float32BufferAttribute(glows,1));
  const things=new THREE.Points(dots,new THREE.ShaderMaterial({...look,uniforms:{...uniforms,lines},
    vertexShader:`attribute vec3 color;attribute float tall,glows;uniform float lines;varying vec3 tint;varying float glow,leaf;${PULLED}
      void main(){tint=color;glow=glows;leaf=step(5.,tall)*(1.-glows);gl_Position=pulled(position);gl_PointSize=max(glows>0. ? 3. : 1.5,.5*tall*projectionMatrix[1][1]*lines/away_);}`,
    fragmentShader:`${SHADED}uniform float bloom;varying vec3 tint;varying float glow,leaf;
      void main(){
        vec2 v=gl_PointCoord*2.-1.;
        // A leaf is broad below its middle and comes to a point. A stone is broad at its foot.
        float wide=mix(.95*sqrt(max(0.,1.-pow(max(0.,-v.y)/.8,2.)))-.12*sin(v.y*5.+tint.r*40.),.66*pow(max(0.,1.-v.y*v.y),.75)*(1.+.2*v.y),leaf),edge=abs(v.x)/max(.01,wide);
        if (edge>1.||(leaf<.5&&v.y<-.8)) discard;
        // A bell is lit where the light has just been, and everywhere under a sky full of color.
        float full=glow*max(bloom,exp(-pow(abs(meters_)/45.,2.)));
        // Whatever stands there has the sun behind it, or on it.
        vec3 color=lit(tint)+vec3(1.3,.35,.1)*day()*smoothstep(.5,1.,edge)*.45*(1.-glow);
        gl_FragColor=vec4(aired(color)+full*vec3(.25,1.1,.65),seen(${STANDS}.,${ALONE}.));
        ${DONE}
      }`}));
  land.renderOrder=2;
  things.renderOrder=3;
  for (const one of [land,things]) { one.frustumCulled=false; one.raycast=()=>{}; one.visible=false; group.add(one); }
  return ({focus,there}: Now)=>{
    open.value=above(focus.y);
    land.visible=things.visible=open.value>.01;
    line.value=middle+(there.dials[0] ?? 0);
    lines.value=innerHeight*Math.min(2,devicePixelRatio);
  };
}
/** How far somebody up there has come out of the haze, from 0 to 1. `high` is how high the eyes are, in meters. */
export const above=(high: number)=>rise(10,25,high);
