// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Two flowers that never meet. The frost flower grows in the east. It is a knot
// of ice until the light touches it, and then it opens, for as long as the
// light stays. The desert flower grows in the west, sleeps as long as there is
// light, and opens in the dark with a lamp in its throat. After a flare, for as
// long as the sky is full of color, both of them are open, and each sees the
// other for the only time.
import * as THREE from "three";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Cover, Model } from "../painter.ts";
import { limb } from "../props.ts";
import { hour } from "./bells.ts";
import { REACH, X } from "./river.ts";

/**
 * How far one is open where it grows: from 0 to 1, by how long ago the edge of
 * the day went over it. A flower takes its time, and no two are equally quick.
 */
const OPENS=`
  uniform float hour;varying float open_;
  float opens(vec2 root){
    float mood=fract(root.x*.317+root.y*.713),reach=clamp((root.x-${X.toFixed(1)})/${REACH.toFixed(1)},-1.,1.),comes=asin(reach)/6.28319;
    // Shares of a swing of the light: since it came, and how long it stays.
    float since=fract(hour-comes),stays=.5-2.*comes,lit=smoothstep(.004+.010*mood,.016+.016*mood,since)*(1.-smoothstep(stays+.002+.01*mood,stays+.014+.014*mood,since));
    if (root.x>${(X+REACH).toFixed(1)}) lit=0.;
    if (root.x<${(X-REACH).toFixed(1)}) lit=1.;
    float color=max(smoothstep(.0925+.002*mood,.096,hour)*(1.-smoothstep(.168,.180,hour)),smoothstep(.8025+.002*mood,.806,hour)*(1.-smoothstep(.878,.890,hour)));
    return OPEN;
  }`;

/** Petals turn about where they are fixed. `uv` says which way each one points, in turns, and how high it is fixed. Beyond 2 it is no petal. */
const turning=(open: string,far: number)=>(shader: THREE.WebGLProgramParametersWithUniforms)=>{
  shader.uniforms.hour=hour;
  shader.vertexShader="attribute vec2 petal;varying float along;"+OPENS.replace("OPEN;",open+";")+shader.vertexShader.replace("vec3 root=",`
      open_=opens((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz);
      along=petal.x<2. ? max(.002,position.y-petal.y) : 0.;
      if (petal.x<2.) {
        float a=petal.x*6.28319,turn=${far.toFixed(2)}*open_*(1.+.08*sin(breeze*1.1+a*3.+position.x));
        vec3 out_=vec3(sin(a),0.,cos(a)),at=transformed-vec3(0.,petal.y,0.);
        float o=dot(at,out_),s=sin(turn),c=cos(turn);
        // Closed, a petal stands straight up. It falls outward, the tip more than the root.
        transformed=at-out_*o+out_*(o*c+at.y*s)+vec3(0.,at.y*(c-1.)-o*s+petal.y,0.);
      }
      vec3 root=`);
  shader.fragmentShader="varying float open_;varying float along;\n"+shader.fragmentShader;
};

/** It keeps the shape as it is, with what each petal knows. `cover` has a look of its own for it. */
const ASIDE=new THREE.MeshBasicMaterial();
ASIDE.userData.alone=true;
/** Petals that stand up in rings, and what they stand on. */
function flower(rings: readonly { count: number; long: number; wide: number; out: number; from: number; root: number; tip: number; notch?: number }[],rest: THREE.BufferGeometry[],seed: number): Model {
  return ()=>{
    const spots: number[]=[], ways: number[]=[], shades: number[]=[], petals: number[]=[], faces: number[]=[], shade=new THREE.Color();
    rings.forEach(({count,long,wide,out,from,root,tip,notch=0},r)=>{
      const low=new THREE.Color(root), high=new THREE.Color(tip);
      for (let i=0;i<count;i++) {
        const share=(i+.5*(r%2))/count+.02*(speck(i,seed+r)-.5), a=2*Math.PI*share, dx=Math.sin(a), dz=Math.cos(a), size=long*(.86+.28*speck(i,seed+r+7)), first=spots.length/3;
        // Four rows of two, and a tip.
        [[0,.3],[.34,.86],[.68,1],[.92,.62]].forEach(([v,w])=>{
          for (const side of [-1,1]) {
            const o=out+.16*wide*Math.sin(Math.PI*v!)-.05*size*v!, s=side*wide/2*w!;
            spots.push(dx*o+dz*s,from+size*v!,dz*o-dx*s);
            ways.push(-dx+.5*side*dz,.35,-dz-.5*side*dx);
            shade.copy(low).lerp(high,v!); shades.push(shade.r,shade.g,shade.b); petals.push(share,from);
          }
        });
        spots.push(dx*(out-.05*size),from+size*(1-notch),dz*(out-.05*size)); ways.push(-dx,.35,-dz); shades.push(high.r,high.g,high.b); petals.push(share,from);
        for (let k=0;k<3;k++) { const n=first+2*k; faces.push(n,n+1,n+2, n+1,n+3,n+2); }
        faces.push(first+6,first+7,first+8);
      }
    });
    for (const one of rest) {
      const first=spots.length/3, whole=one.index ? one : one.clone(), at=whole.attributes.position!, way=whole.attributes.normal!, color=whole.attributes.color!;
      for (let i=0;i<at.count;i++) { spots.push(at.getX(i),at.getY(i),at.getZ(i)); ways.push(way.getX(i),way.getY(i),way.getZ(i)); shades.push(color.getX(i),color.getY(i),color.getZ(i)); petals.push(3,0); }
      if (whole.index) for (let i=0;i<whole.index.count;i++) faces.push(first+whole.index.getX(i)); else for (let i=0;i<at.count;i++) faces.push(first+i);
    }
    const shape=new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
    shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
    shape.setAttribute("petal",new THREE.Float32BufferAttribute(petals,2));
    shape.setIndex(faces);
    shape.normalizeNormals();
    return new THREE.Group().add(new THREE.Mesh(shape,ASIDE));
  };
}
/** One color all over, for whatever is not a petal. */
function tinted(shape: THREE.BufferGeometry,low: number,high=low) {
  const at=shape.attributes.position!, shades=new Float32Array(3*at.count), a=new THREE.Color(low), b=new THREE.Color(high), shade=new THREE.Color();
  shape.computeBoundingBox();
  const {min,max}=shape.boundingBox!;
  for (let i=0;i<at.count;i++) { shade.copy(a).lerp(b,(at.getY(i)-min.y)/Math.max(1e-4,max.y-min.y)); shades.set([shade.r,shade.g,shade.b],3*i); }
  return shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
}

/** Ice that has decided to be a flower: two rings of clear blades, and a yellow heart that somebody lent it. */
const frostFlower=(seed: number)=>flower([
  {count:phone ? 6 : 8,long:.19,wide:.085,out:.022,from:.10,root:0x4f86d0,tip:0xcfe6fa},
  {count:phone ? 5 : 7,long:.12,wide:.06,out:.014,from:.115,root:0x8cc4f0,tip:0xe6f3ff},
],[
  tinted(new THREE.SphereGeometry(.024,6,5).translate(0,.118,0),0xffc860,0xfff0b0),
  tinted(limb([[0,-.02,0],[.01,.06,0],[0,.11,0]],.012,.009,4,3),0x3a5a78,0xa8c8e0),
  // Leaves of rime at its foot.
  ...Array.from({length:phone ? 3 : 5},(_,i)=>{ const a=i*2.4+seed, x=Math.sin(a), z=Math.cos(a); return tinted(new THREE.ConeGeometry(.022,.16,3).scale(1,1,.35).rotateZ(-1.05).rotateY(-a+Math.PI/2).translate(.075*x,.03,.075*z),0xb8d4ee,0xf4fbff); }),
],seed);

/** A trumpet on a stalk as thick as a finger, among thorns. It has slept all day and smells of rain, which nobody here has met. */
const nightFlower=(seed: number,tall: number)=>flower([
  {count:phone ? 6 : 9,long:.21,wide:.10,out:.030,from:tall,root:0xffb860,tip:0xb48ae0},
  {count:phone ? 5 : 7,long:.24,wide:.075,out:.034,from:tall-.012,root:0x6a2f4a,tip:0xa8447c},
],[
  tinted(new THREE.ConeGeometry(.036,.10,phone ? 6 : 9).rotateX(Math.PI).translate(0,tall-.04,0),0x3d5a48,0x7a3c52),
  tinted(limb([[0,-.03,0],[.03,.4*tall,.01],[0,tall-.06,0]],.022,.014,phone ? 4 : 6,4),0x2e3f36,0x4a6a54),
  ...Array.from({length:phone ? 4 : 7},(_,i)=>{ const a=i*2.4+seed, up=.12*tall+.6*tall*i/7; return tinted(new THREE.ConeGeometry(.007,.05,3).rotateZ(-1.2).rotateY(-a+Math.PI/2).translate(.035*Math.sin(a),up,.035*Math.cos(a)),0xd8c8a0); }),
  // What is left of its last evening lies round it, dry.
  ...Array.from({length:phone ? 3 : 5},(_,i)=>{ const a=i*2.4+seed*2, x=Math.sin(a), z=Math.cos(a); return tinted(new THREE.PlaneGeometry(.07,.17,1,2).rotateX(-1.35).rotateY(a).translate(.12*x,.035,.12*z),0x5a3a40,0x9a6a5a); }),
],seed);

/** What makes one open or close, and what shines in it. */
const FROST=turning("lit+(1.-lit)*color",1.25), NIGHT=turning("max(1.-lit,color)",1.05);
const frosty=(shader: THREE.WebGLProgramParametersWithUniforms)=>{
  FROST(shader);
  // Light goes in at the blades, and collects at their edges.
  shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    totalEmissiveRadiance+=vec3(.20,.42,.75)*(.10+.42*open_)*smoothstep(.02,.18,along)+vec3(.9,.5,.12)*.5*open_*(1.-smoothstep(.0,.05,along));`);
};
const nightlit=(shader: THREE.WebGLProgramParametersWithUniforms)=>{
  NIGHT(shader);
  shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    totalEmissiveRadiance+=open_*(vec3(1.3,.62,.16)*(1.-smoothstep(.02,.13,along))*step(.001,along)+vec3(.34,.11,.62)*smoothstep(.05,.22,along));`);
};

/** For the small caps that grow on both sides: they fold up and go out when the light comes, and one after the other they wake when it has gone. */
export const wakes=(shader: THREE.WebGLProgramParametersWithUniforms)=>{
  shader.uniforms.hour=hour;
  shader.vertexShader="varying float breath_;"+OPENS.replace("OPEN;","1.-lit;")+shader.vertexShader.replace("vec3 root=",`
      open_=opens((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz);
      transformed.y*=.5+.5*open_;
      vec3 root=`).replace("transformed*=grown","breath_=.82+.18*sin(breeze*.7+root.x*.8+root.z*.6);transformed*=grown");
  shader.fragmentShader="varying float open_,breath_;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    totalEmissiveRadiance+=diffuseColor.rgb*(open_*breath_*vec3(.75,1.5,1.35)-.4);`);
};

type Share=(x: number,z: number)=>number;
/** Both of them, for `cover`. `dry` is where something can grow at all, and they come in patches, as if somebody had planted them and left. */
export function blooms(dry: Share): Cover[] {
  const patch=(x: number,z: number,wide: number,seed: number)=>rise(.05,.42,noise(x/wide+seed,z/wide-seed)+.35*noise(x/wide*3.3,z/wide*3.3+seed));
  const cold=(x: number)=>rise(30,85,x-X)*(1-rise(230,250,x-X)), hot=(x: number)=>1-rise(-105,-55,x-X);
  // Along the river there is the most of both, for as long as it is a river.
  return [
    {is:"frost-flower",models:[frostFlower(1),frostFlower(4)],apart:.85,reach:34,sizes:[.8,1.7],also:frosty,where:(x,z,trail)=>.6*cold(x)*dry(x,z)*rise(.7,1.7,trail)*patch(x,z,11,41)},
    {is:"night-flower",models:[nightFlower(2,.34),nightFlower(5,.52)],apart:1.05,reach:36,sizes:[.75,1.6],also:nightlit,where:(x,z,trail)=>.6*hot(x)*dry(x,z)*rise(.8,1.9,trail)*patch(x,z,13,23)},
  ];
}
