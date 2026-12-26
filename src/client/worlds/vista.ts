// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// For the one view in each world that makes people stop: land far beyond where
// anybody can walk, and water so still that it has the sky in it.
import * as THREE from "three";
import { hills, noise, speck } from "./painter.ts";
import type { Air, Painter } from "./painter.ts";
import { grain } from "./props.ts";
import { AIR, HEAVEN } from "./haze.ts";

/**
 * For anything in the sky that can be seen through. Things marked transparent
 * are drawn last, over every hill and tree. These blend without the mark, so
 * they are drawn first, and the ground covers them. They leave the alpha of
 * the picture alone, or the page would shine through it.
 */
export const SHEER={transparent:false,blending:THREE.CustomBlending,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,fog:false,depthWrite:false,depthTest:false} as const;

// ---- Land in the distance ----

export interface Range {
  seed: number;
  /** How high it stands, in meters, seen from 140 meters away. */
  high: number;
  kind: "hills" | "mesas" | "peaks";
  /** Its color, as a share of the horizon's: 1 is lost in the haze, and 0 is black. */
  shade: number;
  /** How far down the snow comes: none at 0, and all of it at 1. It may change with the season. */
  snow?: { value: number };
  /** Lower toward one side, in radians from north, so that something can be seen there. */
  gap?: number;
}

/** The outline of up to four ranges, for water to have in it: how steeply somebody must look up to see over each. */
export interface Outline { line: THREE.DataTexture; shades: THREE.Vector4 }
const TURNS=1024;

/** Several ranges, one behind the other, the farthest first. They belong in the sky. `lost` is how much of them the air hides, from 0 to 1. */
export function ranges(sky: THREE.Object3D,air: Air,all: Range[],lost={value:0}): Outline {
  const slopes=new Float32Array(4*TURNS), shades=new THREE.Vector4();
  all.forEach(({seed,high,kind,shade,snow={value:0},gap},order)=>{
    shades.setComponent(order,shade);
    const around=kind==="hills" ? 240 : 720, points: number[]=[], tops: number[]=[], faces: number[]=[];
    for (let i=0;i<=around;i++) {
      const turn=2*Math.PI*i/around, x=Math.sin(turn), z=-Math.cos(turn);
      let top=.45+.75*hills(seed+4*x,seed+4*z,5);
      if (kind==="mesas") {
        // Flat tops, steep sides, and a skirt of what has fallen off.
        const raw=.5+.9*hills(seed+5*x,seed+5*z,3), step=Math.floor(raw*4)/4, part=raw*4-Math.floor(raw*4);
        top=step+.25*Math.min(1,Math.max(0,(part-.72)*5))+.05*part+.025*noise(i*.7,seed);
      }
      if (kind==="peaks") {
        top=0;
        let size=.62, wide=3;
        for (let k=0;k<5;k++) { top+=size*(1-Math.abs(noise(seed+wide*x+k*9,seed+wide*z)))**2; size*=.45; wide*=2.1; }
        top=top*1.15-.35;
      }
      const near=gap===undefined ? 0 : Math.max(0,1-Math.abs(Math.atan2(Math.sin(turn-gap),Math.cos(turn-gap)))/.5);
      const y=high*Math.max(.06,top)*(1-.75*near*near);
      points.push(140*x,-9,140*z, 140*x,y,140*z);
      tops.push(0,y/high);
      if (i<around) faces.push(2*i,2*i+1,2*i+2, 2*i+1,2*i+3,2*i+2);
    }
    const shape=new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
    shape.setAttribute("tall",new THREE.Float32BufferAttribute(tops,1));
    shape.setIndex(faces);
    const mesh=new THREE.Mesh(shape,new THREE.ShaderMaterial({
      side:THREE.DoubleSide,depthWrite:false,depthTest:false,uniforms:{...AIR,top:air.top,shade:{value:shade},lost,snow,high:{value:high},rugged:{value:kind==="peaks" ? 1 : 0}},
      vertexShader:`attribute float tall;uniform vec2 airHeat;varying float up,crest;varying vec3 at;
        void main(){
          up=position.y;crest=tall;at=position;
          // The horizon trembles where the ground is hot.
          float turn=atan(position.x,position.z);
          vec3 seen=position+vec3(0.,airHeat.x*tall*(.55*sin(turn*61.+airHeat.y*3.1)+.4*sin(turn*149.-airHeat.y*4.7)),0.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(seen,1.);
        }`,
      fragmentShader:`${HEAVEN}uniform vec3 top;uniform float shade,lost,snow,high,rugged;varying float up,crest;varying vec3 at;
        float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}
        float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
        void main(){
          vec3 low=heaven(normalize(vec3(at.x,0.,at.z)));
          // Haze gathers at its foot. Gullies run down its face.
          float gully=soft(vec2(atan(at.x,at.z)*90.,up*.35)), foot=1.-smoothstep(-1.,high*.7,up);
          vec3 color=mix(low*shade,top*.8,.22)*(.86+.28*gully);
          // Snow comes down the gullies first. One side of each ridge has the sun.
          float line=1.02-1.1*snow,cap=smoothstep(line,line+.1,up/high+.3*(gully-.5))*step(.001,snow);
          vec2 face=vec2(atan(at.x,at.z)*34.+up*.22,up*.16);
          float lit=smoothstep(-.12,.16,soft(face)-soft(face+vec2(.7,.25))+.4*(soft(face*3.1)-soft(face*3.1+vec2(.7,.25))));
          color*=mix(1.,.78+.4*lit,rugged);
          color=mix(color,mix(mix(top,low,.55)*.92,mix(low,vec3(1.),.7),mix(.6,lit,rugged)),cap*.94);
          gl_FragColor=vec4(blazing(normalize(at),mix(mix(color,low,foot*.93),heaven(normalize(at)),lost)),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    mesh.renderOrder=-17+order/10;
    mesh.frustumCulled=false;
    sky.add(mesh);
    for (let i=0;i<TURNS;i++) slopes[4*i+order]=points[6*Math.round(i*around/TURNS)+4]!/140;
  });
  const line=new THREE.DataTexture(slopes,TURNS,1,THREE.RGBAFormat,THREE.FloatType);
  line.wrapS=THREE.RepeatWrapping;
  line.needsUpdate=true;
  return {line,shades};
}

// ---- Weather ----

/** Thin cloud, high up, that drifts. `share` is how much of the sky it covers, from 0 to 1. */
export function clouds(sky: THREE.Object3D,air: Air,share: number) {
  const time={value:0};
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(149,28,10,0,2*Math.PI,0,Math.PI/2),new THREE.ShaderMaterial({
    ...SHEER,side:THREE.BackSide,uniforms:{...AIR,top:air.top,grain:{value:grain()},time,share:{value:share}},
    vertexShader:"varying vec3 at;void main(){at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`${HEAVEN}uniform vec3 top;uniform sampler2D grain;uniform float time,share;varying vec3 at;
      void main(){
        vec3 way=normalize(at),low=horizon(way);
        // They lie flat, so they crowd together toward the horizon.
        vec2 p=way.xz/(max(0.,way.y)+.16);
        float large=texture2D(grain,p*vec2(.021,.034)+time*.00012).r,small=texture2D(grain,p*vec2(.083,.12)+.12*large-time*.0002).r,fine=texture2D(grain,p*.41+.05*small).r;
        float thick=.56*large+.3*small+.14*fine;
        float seen=smoothstep(.74-.5*share,1.02-.5*share,thick)*smoothstep(0.,.13,way.y);
        float bright=max(low.r,max(low.g,low.b));
        vec3 color=mix(low,vec3(bright),.5)*(1.12-.3*smoothstep(.5,.9,thick))+top*.12;
        gl_FragColor=vec4(color,.85*seen);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  // Before anything in space, and behind every hill.
  mesh.renderOrder=-17.5;
  mesh.frustumCulled=false;
  sky.add(mesh);
  return (seconds: number)=>{ time.value=seconds; };
}

// ---- Still water ----

export interface Pool {
  /** The square it lies in, and how high it stands. The ground decides where its shore is. */
  west: number; east: number; north: number; south: number; level: number;
  /** How far out this water may lie: from 0 downward there is none. Without it, every dip in the square that is low enough holds some, and is cut off where the square ends. */
  within?(x: number,z: number): number;
  /** The color of the water itself, for whoever looks straight down. */
  deep: number;
  /** How rough it is: 0 is a mirror. */
  rough: number;
  air: Air;
  /** What stands behind it. */
  land?: Outline;
  /**
   * What stands in the sky, in GLSL: `vec3 heavens(vec3 from, vec3 way, vec3 color)`
   * gives the color seen from a point on the water along a line. Without it there is only sky.
   */
  heavens?: string;
  /** Light of its own, as thick ice has at night. */
  own?: { value: THREE.Color };
  uniforms?: Record<string, { value: unknown }>;
}

/** Water with the sky in it. It draws nothing twice: the sky is worked out for each line of sight. */
export function pool(height: Painter["height"],{west,east,north,south,level,within,deep,rough,air,land,heavens,own={value:new THREE.Color(0)},uniforms={}}: Pool) {
  const cell=1.5, across=Math.ceil((east-west)/cell), down=Math.ceil((south-north)/cell), spots: number[]=[], depths: number[]=[], faces: number[]=[];
  for (let j=0;j<=down;j++) for (let i=0;i<=across;i++) {
    const x=west+i*cell, z=north+j*cell;
    spots.push(i*cell,0,j*cell);
    depths.push(Math.min(level-height(x,z),within?.(x,z) ?? Infinity));
  }
  for (let j=0;j<down;j++) for (let i=0;i<across;i++) {
    const a=j*(across+1)+i, b=a+across+1;
    if (Math.max(depths[a]!,depths[a+1]!,depths[b]!,depths[b+1]!)>0) faces.push(a,b,a+1, b,b+1,a+1);
  }
  const shape=new THREE.BufferGeometry(), time={value:0}, chop={value:rough};
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("depth",new THREE.Float32BufferAttribute(depths,1));
  shape.setIndex(faces);
  const mesh=new THREE.Mesh(shape,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{...AIR,...uniforms,own,top:air.top,low:air.low,haze:air.haze,time,deep:{value:new THREE.Color(deep)},chop,outline:{value:land?.line ?? null},shades:{value:land?.shades ?? new THREE.Vector4()}},
    vertexShader:"attribute float depth;varying float under;varying vec3 at;varying vec2 flatAt;void main(){under=depth;flatAt=position.xz;vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:`${HEAVEN}uniform vec3 top,low,deep,own;uniform vec2 haze;uniform float time,chop;uniform highp sampler2D outline;uniform vec4 shades;varying float under;varying vec3 at;varying vec2 flatAt;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      ${heavens ?? "vec3 heavens(vec3 from,vec3 way,vec3 color){return color;}"}
      void main(){
        if (under<=0.) discard;
        vec3 look=at-cameraPosition;
        float away=length(look);
        look/=away;
        vec2 p=flatAt*1.4+vec2(time*.16,time*.11), q=flatAt*4.3-vec2(time*.23,-time*.19);
        vec2 slope=chop*(vec2(soft(p)-soft(p+vec2(.35,0.)),soft(p)-soft(p+vec2(0.,.35)))+.45*vec2(soft(q)-soft(q+vec2(.35,0.)),soft(q)-soft(q+vec2(0.,.35))));
        vec3 way=reflect(look,normalize(vec3(slope.x,1.,slope.y)));
        way.y=abs(way.y);
        vec3 shore=heaven(normalize(vec3(look.x,0.,look.z))),color=heavens(at,way,heaven(way));
        ${land ? `vec4 over=texture2D(outline,vec2(atan(way.x,-way.z)/6.28318,.5))-way.y/max(.001,length(way.xz));
        for (int i=0;i<4;i++) if (shades[i]>0.) color=mix(color,mix(shore*shades[i],top*.8,.2),smoothstep(0.,.006,over[i]));` : ""}
        // The more steeply somebody looks down, the more they see of the water.
        float glance=.12+.88*pow(1.-clamp(-look.y,0.,1.),4.);
        color=mix(deep*(shore+top)*.7,color,glance)+own*(.5+soft(flatAt*.31)+.4*soft(flatAt*1.7))*(1.-.6*glance);
        color=mix(color,shore,smoothstep(haze.x,haze.y,away));
        gl_FragColor=vec4(color,smoothstep(0.,.1,under)*(.55+.45*glance));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.position.set(west,level,north);
  mesh.renderOrder=1;
  return {mesh,rough:chop,flow(seconds: number) { time.value=seconds; }};
}

/** A great arch of stone, from (0, 0, -wide) to (0, 0, wide). */
export function archShape(wide: number,high: number,thick: number,seed: number,around=16,steps=54): THREE.BufferGeometry {
  const line=new THREE.CatmullRomCurve3(Array.from({length:13},(_,i)=>{
    const turn=Math.PI*(i/12), y=Math.sin(turn)**.72;
    return new THREE.Vector3(1.2*noise(i*.8,seed),high*y-(i===0 || i===12 ? 5 : 0),-wide*Math.cos(turn));
  }));
  const shape=new THREE.TubeGeometry(line,steps,1,around), at=shape.attributes.position!, middle=new THREE.Vector3(), p=new THREE.Vector3();
  for (let i=0;i<=steps;i++) {
    line.getPointAt(i/steps,middle);
    // Thick at the feet, thin in the middle, and never quite the same on both sides.
    const foot=Math.abs(2*i/steps-1), size=thick*(.62+.75*foot**2.2+.16*(speck(Math.floor(i/6),seed)-.5));
    for (let k=0;k<=around;k++) {
      const n=i*(around+1)+k, side=k%around;
      p.fromBufferAttribute(at,n).sub(middle).normalize();
      const rough=1+.22*noise(i*.42+seed,side*.9)+.1*Math.sin((middle.y+p.y*size)*2.1);
      p.multiplyScalar(size*rough).add(middle);
      at.setXYZ(n,p.x,p.y,p.z);
    }
  }
  shape.computeVertexNormals();
  return shape;
}
