// SPDX-License-Identifier: MIT

// What has been pressed into the sand of the west for good. Two straight tracks
// that stop in the middle of a dune, and footprints that go out through the
// Furnace Gate. They lie on the ground wherever it goes, and the low sun leaves
// one side of each of them dark.
import * as THREE from "three";
import { rework } from "../../rework.ts";
import { rise, speck } from "../painter.ts";
import type { Stage } from "../painter.ts";

const X=6000;
/** Where the tracks end, and where they come from, as on the server. */
export const END={x:X-258,z:66};
const FROM={x:X-292,z:118};
export const LONG=Math.hypot(FROM.x-END.x,FROM.z-END.z), ALONG={x:(FROM.x-END.x)/LONG,z:(FROM.z-END.z)/LONG};
/** The dune that they stop on. */
export const dune=(x: number,z: number)=>1.3*(1-rise(.1,1,Math.hypot((x-END.x)/25,(z-END.z+1.5)/19)));

/** Where so much has been trodden down that nothing grows: 1 there, and 0 beside it. */
export function trampled(x: number,z: number) {
  const far=(x-END.x)*ALONG.x+(z-END.z)*ALONG.z, off=Math.abs((z-END.z)*ALONG.x-(x-END.x)*ALONG.z), out=X-590-x;
  return Math.max(far>-2 && far<LONG ? 1-rise(.9,1.3,off) : 0, .9*rise(-16,-9,out)*(1-rise(3.5,6,Math.abs(z-.1*out))));
}

/** Dark where it is deep, and light on the rim that has the sun. `press` says how deep it is, in GLSL, from `v` and `kind`: 1 is the bottom, and below 0 is what was pushed up beside it. */
const pressed=(name: string,press: string,also="")=>rework(new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),name,shader=>{
  shader.vertexShader="attribute vec4 mark;varying vec4 mark_;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nmark_=mark;");
  shader.fragmentShader=`varying vec4 mark_;${also}float press(vec4 v){${press}}\n`+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
    float deep_=press(mark_);
    diffuseColor=vec4(mix(vec3(.93,.66,.46),vec3(.12,.05,.03),step(0.,deep_)),mark_.w*(deep_>0. ? .86*min(1.,deep_) : .55*min(1.,-deep_)));`);
});

/** Corners that lie on the ground, each with four numbers for the shader. */
class Sheet {
  spots: number[]=[]; marks: number[]=[]; faces: number[]=[];
  height: Stage["height"]; from: { x: number; z: number };
  constructor(height: Stage["height"],from: { x: number; z: number }) { this.height=height; this.from=from; }
  add(x: number,z: number,mark: readonly [number, number, number, number]) {
    this.spots.push(x-this.from.x,this.height(x,z)+.02,z-this.from.z);
    this.marks.push(...mark);
    return this.spots.length/3-1;
  }
  mesh(look: THREE.Material) {
    const shape=new THREE.BufferGeometry(), {spots,faces}=this;
    // Every face looks up, whichever way round somebody named its corners.
    for (let i=0;i<faces.length;i+=3) {
      const [a=0,b=0,c=0]=faces.slice(i,i+3).map(corner=>3*corner), side=(k: number,axis: number)=>spots[k+axis]!-spots[a+axis]!;
      if (side(b,2)*side(c,0)-side(b,0)*side(c,2)<0) faces.splice(i+1,2,c/3,b/3);
    }
    shape.setAttribute("position",new THREE.Float32BufferAttribute(this.spots,3));
    shape.setAttribute("mark",new THREE.Float32BufferAttribute(this.marks,4));
    shape.setIndex(this.faces);
    shape.computeVertexNormals();
    const mesh=new THREE.Mesh(shape,look);
    mesh.position.set(this.from.x,0,this.from.z);
    mesh.receiveShadow=true;
    mesh.renderOrder=1;
    mesh.raycast=()=>{};
    return mesh;
  }
}

/** Two small wheels, as straight as a ruler, and no wheels. */
function ruts(height: Stage["height"]) {
  const sheet=new Sheet(height,END), long=LONG, along=ALONG, steps=Math.ceil(long/.5), half=.26;
  for (const side of [-.5,.5]) for (let i=0;i<=steps;i++) {
    const far=long*i/steps;
    for (const across of [-1,0,1]) {
      const off=side+across*half;
      // The wind has the far end already.
      sheet.add(END.x+along.x*far-along.z*off,END.z+along.z*far+along.x*off,[across,far,side,1-rise(.75,1,i/steps)]);
    }
    if (i<steps) for (const k of [0,1]) { const a=sheet.spots.length/3-3+k, b=a+3; sheet.faces.push(a,b,a+1, a+1,b,b+1); }
  }
  return sheet.mesh(pressed("ruts",`
    float out_=abs(v.x),end=smoothstep(0.,.05,v.y);
    // A pattern like a row of arrows, and all of them point the way it went.
    float bar=smoothstep(.25,.4,abs(fract((v.y+.11*out_)/.15)-.5)*2.);
    // It stood here for a moment, and was heavy.
    float stood=smoothstep(.42,.2,v.y);
    float bed=smoothstep(.66,.58,out_)*end*(.62+.38*bar+.3*stood);
    return bed>.02 ? bed : -smoothstep(.98,.72,out_);`));
}

/** Everybody walks out into the light. Every second one of these is somebody who walks back, and does it backward. */
function prints(height: Stage["height"]) {
  const from={x:X-590,z:0}, sheet=new Sheet(height,from), WALKERS=8;
  for (let who=0;who<WALKERS;who++) {
    const lane=-3.6+7.2*(who+.5)/WALKERS, big=.8+.4*speck(who,3), stride=.62+.2*speck(who,4), back=who%2;
    for (let i=0;i<Math.floor(40/stride);i++) {
      const x=from.x+13-i*stride-.1*speck(i,who), side=i%2 ? 1 : -1, z=lane+.9*Math.sin(i*stride*.16+who*2)*speck(who,5)+side*.11+.04*speck(who,i)+.1*(from.x-x);
      const turn=.12*side+.25*(speck(i,who+20)-.5), long=.2*big, wide=.1*big, corner=(u: number,v: number)=>sheet.add(x-long*v*Math.cos(turn)-wide*u*Math.sin(turn),z-long*v*Math.sin(turn)+wide*u*Math.cos(turn),[u*side,v,back,.75+.25*speck(i,who+40)]);
      const a=corner(-1,-1), b=corner(1,-1), c=corner(-1,1), d=corner(1,1);
      sheet.faces.push(a,b,c, b,d,c);
    }
  }
  // Toes are at the far end. Whoever walks backward comes down on them.
  return sheet.mesh(pressed("prints",`
    float edge=boot(v.xy),inside=smoothstep(1.,.88,edge);
    float weight=mix(smoothstep(.9,-1.,v.y),smoothstep(-1.,.8,v.y),v.z);
    // The sun is low in the west, where the toes point, and that wall leaves a shadow on the floor.
    float shade=smoothstep(.93,1.05,boot(v.xy+vec2(0.,.17)));
    // The wind has taken most of the tread.
    float bars=smoothstep(.3,.5,abs(fract(v.y*4.+.25*abs(v.x))-.5)*2.)*smoothstep(.25,.75,.5+.5*sin(v.x*5.+v.w*90.)*sin(v.y*4.+v.w*70.));
    return inside>.02 ? inside*(.22+.16*weight+.10*bars+.5*shade) : -.6*smoothstep(1.25,1.02,edge);`,
    // How far out something is: the sole, the heel, and a narrow bridge between them. 1 is the edge.
    `float boot(vec2 p){ float waist=abs(p.x-.03+.06*p.y)*(1.5-.45*smoothstep(-.35,.45,p.y)),round_=length(vec2(waist*1.02,p.y>0. ? max(0.,p.y-.42)*1.75 : max(0.,-p.y-.62)*2.6));
      return round_+.5*smoothstep(.13,0.,abs(p.y+.36))*smoothstep(.1,.45,abs(p.x-.1)); }\n`));
}

/** From farther off than this the haze hides even the near end of them, or `whole.ts` draws them. */
const FAINT=230;
export function imprints({group,height}: Stage) {
  const all=[ruts(height),prints(height)];
  group.add(...all);
  return ({x,z}: { x: number; z: number })=>{ for (const one of all) one.visible=Math.hypot(one.position.x-x,one.position.z-z)<FAINT; };
}
