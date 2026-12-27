// SPDX-License-Identifier: MIT

// The ground between the places. A long walk needs something new underfoot
// every so often, and this world has its reasons for all of it:
//
// - In the west lies a pan, where a lake was once. Its mud has dried into
//   tiles, and each tile curls up at the edges, because its top dries first.
// - As far east as the light ever comes, it only grazes the snow. Such light
//   eats hollows into it, and what is left stands up in blades that all lean
//   toward the sun. People who saw them in the Andes said that they were monks.
// - Farther on the ground freezes and heaves, year after year. That pushes
//   stones out of the middle and into rings. Nobody has ever laid one.
//
// - Before the Sunstair the wind has blown sand at the same stones, from the
//   same side, for longer than anybody has been counting. It has ground flat
//   faces into them, with sharp edges between. Behind each lies a tail of sand,
//   and all the tails point at the sun.
//
// Tiles and blades break under a boot, and stay broken for as long as anybody
// can see them.
import * as THREE from "three";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Cover, Model } from "../painter.ts";
import type { Compiled } from "../../rework.ts";
import { rock } from "../props.ts";
import type { Passer } from "./passers.ts";

/** The middle of the world. */
const X=6000;

/** The dry lake, from 0 beyond it to 1 on it. */
export const pan=(x: number,z: number)=>1-rise(.72,1.05,Math.hypot((x-X+296)/50,(z+8)/33)+.16*noise(x/9,z/9));
/** Where blades of snow stand, and where stones lie in rings. The first ends about where the light turns back. */
export const blades=(x: number,z: number)=>{ const east=x-X+9*noise(x/16,z/16); return rise(204,216,east)*(1-rise(252,266,east)); };
export const rings=(x: number,z: number)=>{ const east=x-X+9*noise(x/16,z/16); return rise(254,272,east)*(1-rise(330,350,east)); };

/** Where the wind has ground the stones, on the way up to the Sunstair. */
export const ground=(x: number,z: number)=>{ const east=x-X+9*noise(x/16,z/16); return rise(-420,-404,east)*(1-rise(-352,-336,east)); };

/** How near a point is to the edge between two rings, from 0 in the middle of one to 1 on the edge. Each ring is three meters wide or so. */
const RING=3.1;
function edge(x: number,z: number) {
  const i=Math.floor(x/RING), j=Math.floor(z/RING);
  let first=Infinity, second=Infinity;
  for (let a=i-1;a<=i+1;a++) for (let b=j-1;b<=j+1;b++) {
    const away=Math.hypot((a+.15+.7*speck(a,b*3+1))*RING-x,(b+.15+.7*speck(a*5+2,b))*RING-z);
    if (away<first) { second=first; first=away; } else if (away<second) second=away;
  }
  return 1-rise(.12,.62,second-first);
}

/** Where the ground lies bare, and cracks: the bed of the lake, and the middle of each ring. */
export const cracked=(x: number,z: number)=>Math.max(rise(.25,.6,pan(x,z)),rings(x,z)*(1-rise(.1,.55,edge(x,z)))*rise(-.6,-.1,noise(x/7+4,z/7)));
/** The bed of a lake is pale, and flat. */
const SALT=new THREE.Color(1.7,1.52,1.34);
export const bleach=(x: number,z: number,color: THREE.Color)=>color.lerp(SALT,.85*pan(x,z));

// ---- What a boot does ----

/** The last places where somebody trod, as many as fit. */
const STEPS=24, STRIDE=.6;
const trodden={value:Array.from({length:STEPS},()=>new THREE.Vector3(0,0,0))};
let next=0;
const last=new Map<Passer, { x: number; z: number }>();
/** Remember each step of whoever goes by. It answers with the steps of this frame. */
export function tread(passers: readonly Passer[]): Passer[] {
  const stepped: Passer[]=[];
  for (const one of passers) {
    const was=last.get(one);
    if (was && Math.hypot(one.x-was.x,one.z-was.z)<STRIDE) continue;
    if (!was) { last.set(one,{x:one.x,z:one.z}); continue; }
    was.x=one.x; was.z=one.z;
    trodden.value[next]!.set(one.x,one.z,one.snake ? .3 : .42);
    next=(next+1)%STEPS;
    stepped.push(one);
  }
  if (last.size>40) for (const one of last.keys()) if (!passers.includes(one)) last.delete(one);
  return stepped;
}
/** Whatever breaks is `low` afterwards, as a share of its height. */
const breaks=(low: number)=>(shader: Compiled)=>{
  shader.uniforms.trodden=trodden;
  shader.vertexShader=`uniform vec3 trodden[${STEPS}];\n`+shader.vertexShader.replace("#include <project_vertex>",`{
    vec2 stands=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz;float whole=1.;
    for(int i=0;i<${STEPS};i++)if(trodden[i].z>0.)whole=min(whole,smoothstep(trodden[i].z*.75,trodden[i].z*1.15,distance(stands,trodden[i].xy)));
    transformed.y*=mix(${low.toFixed(2)},1.,whole);
    transformed.xz*=mix(1.18,1.,whole);
  }
  #include <project_vertex>`);
};

// ---- Shapes ----

/** One tile of dry mud, five or six corners, with its edges in the air. */
const tile=(seed: number): Model=>()=>{
  const corners=5+seed%2, around=corners*2, shape=new THREE.BufferGeometry(), spots=[0,.012,0], uv=[.5+.31*seed,.5], ways: number[]=[], faces: number[]=[];
  const reach=(k: number)=>{ const at=k/around*corners, i=Math.floor(at)%corners, t=at-Math.floor(at), r=(n: number)=>.24+.07*speck(n%corners,seed); return (r(i)*(1-t)+r(i+1)*t)*(t ? .9 : 1); };
  const lift=(k: number)=>.03+.075*speck(Math.floor(k/2)%corners,seed+9)*(k%2 ? .8 : 1);
  for (const [out,up] of [[.62,.16],[1,1]] as const) for (let k=0;k<around;k++) {
    const turn=6.2832*k/around+.2*seed, r=reach(k)*out;
    spots.push(r*Math.sin(turn),.012+lift(k)*up,r*Math.cos(turn));
    uv.push(.5+.31*seed+r*Math.sin(turn)*1.1,.5+r*Math.cos(turn)*1.1);
  }
  for (let k=0;k<around;k++) {
    const a=1+k, b=1+(k+1)%around, c=a+around, d=b+around;
    faces.push(0,a,b, a,c,b, b,c,d);
  }
  for (let i=0;i<spots.length/3;i++) { const x=spots[3*i]!, z=spots[3*i+2]!, out=Math.hypot(x,z)*1.6; ways.push(-x*out*3,1,-z*out*3); }
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  shape.setIndex(faces);
  shape.normalizeNormals();
  return new THREE.Group().add(new THREE.Mesh(shape,new THREE.MeshBasicMaterial()));
};

/** A blade of old snow, thin from north to south, and eaten away on both sides. It leans to the west. */
const blade=(seed: number): Model=>()=>{
  const up=phone ? 3 : 5, along=phone ? 4 : 6, spots: number[]=[], shades: number[]=[], faces: number[]=[], root=new THREE.Color(0x5676ac), tip=new THREE.Color(0xf6fbff), shade=new THREE.Color();
  for (const side of [-1,1]) {
    const first=spots.length/3;
    for (let j=0;j<=up;j++) for (let i=0;i<=along;i++) {
      const t=j/up, s=2*i/along-1, high=t*(1-.42*Math.abs(s+.25)**1.6+.13*Math.sin(i*2.7+seed*3)), long=.3*(1-.5*t);
      // Thickest at the foot, scooped out above it, and sharp along the top and at both ends.
      const thick=.085*(1-t)**1.4*(1-s*s*.96)*(1+.45*Math.sin(i*1.9+j*2.3+seed*5));
      spots.push(s*long-.3*high*high+.03*noise(i+seed*7,j),high-.03,side*thick+.05*Math.sin(s*2.4+seed));
      shade.copy(root).lerp(tip,rise(0,.95,high)*.85+.15*speck(i+seed,j));
      shades.push(shade.r,shade.g,shade.b);
      if (i<along && j<up) { const a=first+j*(along+1)+i, b=a+along+1; if (side>0) faces.push(a,a+1,b, a+1,b+1,b); else faces.push(a,b,a+1, a+1,b,b+1); }
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return new THREE.Group().add(new THREE.Mesh(shape,new THREE.MeshBasicMaterial({vertexColors:true})));
};
/** Snow is mostly air, so a low sun behind a blade comes through it, and most of all where it is thin. */
const lit=(shader: Compiled)=>{
  breaks(.1)(shader);
  shader.fragmentShader=shader.fragmentShader.replace("#include <lights_fragment_begin>",`#include <lights_fragment_begin>
    #if NUM_DIR_LIGHTS > 0
      reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*(.10+.42*pow(max(0.,dot(-geometryViewDir,directionalLights[0].direction)),2.))*vec3(1.,.78,.66);
    #endif`);
};

/** One stone that stands on its edge, as they do when frost has pushed them there. */
const shard=(seed: number): Model=>()=>{
  const one=rock(.15,seed,{color:0xffffff,top:0xffffff,cut:.7,detail:phone ? 0 : 1}).scale(.62,1.15,1.05).rotateZ(.25*(speck(seed,1)-.5)).translate(0,.05,0), at=one.attributes.position!, uv=new Float32Array(2*at.count);
  for (let k=0;k<at.count;k++) uv.set([(at.getX(k)+.5*at.getY(k))*1.6+.37*seed,(at.getZ(k)-.8*at.getY(k))*1.6+.61*seed],2*k);
  one.setAttribute("uv",new THREE.BufferAttribute(uv,2));
  return new THREE.Group().add(new THREE.Mesh(one,new THREE.MeshBasicMaterial()));
};

/** One stone with three faces, and its edge toward the wind. The tail of sand behind it is as long as it is high, four times over. */
const faceted=(seed: number): Model=>()=>{
  const detail=phone ? 1 : 2, one=rock(.2,seed,{color:0xffffff,top:0xffffff,cut:.3,detail}).scale(1.15,1,.95), at=one.attributes.position!, p=new THREE.Vector3(), uv: number[]=[], behind: number[]=[];
  const faces=[[.66,.66,.36+.2*speck(seed,1),.088],[.62,.62,-.42-.15*speck(seed,2),.082],[-.75,.6,.05,.115]].map(([x,y,z,far])=>({way:new THREE.Vector3(x,y,z).normalize(),far:far!}));
  for (let i=0;i<at.count;i++) {
    p.fromBufferAttribute(at,i);
    for (const {way,far} of faces) p.addScaledVector(way,-Math.max(0,p.dot(way)-far));
    at.setXYZ(i,p.x,p.y+.03,p.z);
    uv.push((p.x+.4*p.y)*1.1+.37*seed,(p.z-.4*p.y)*1.1+.61*seed);
    behind.push(0);
  }
  one.deleteAttribute("color");
  const spots=[...at.array], order=one.index ? [...one.index.array] : Array.from({length:at.count},(_,i)=>i), first=at.count, along=phone ? 3 : 5, across=4;
  for (let i=0;i<=along;i++) for (let k=0;k<=across;k++) {
    const t=i/along, s=2*k/across-1, wide=.15*(1-t)**.8+.004, x=-.02-.72*t, z=s*wide+.05*t*Math.sin(t*4+seed);
    spots.push(x,.1*(1-t)**1.5*(1-s*s)-.012,z);
    uv.push(x*1.5,z*1.5);
    behind.push(1);
    if (i<along && k<across) { const a=first+i*(across+1)+k, b=a+across+1; order.push(a,a+1,b, a+1,b+1,b); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  shape.setAttribute("tail",new THREE.Float32BufferAttribute(behind,1));
  shape.setIndex(order);
  shape.computeVertexNormals();
  return new THREE.Group().add(new THREE.Mesh(shape,new THREE.MeshBasicMaterial()));
};
/** All of it wears the picture of the sand that made it, but the faces of the stone are polished dark. */
const drifted=(shader: Compiled)=>{
  shader.vertexShader="attribute float tail;varying float sand;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nsand=tail;");
  shader.fragmentShader="varying float sand;\n"+shader.fragmentShader.replace("#include <alphatest_fragment>",`{
    float speckle=dot(diffuseColor.rgb,vec3(.33));
    // Wind and sand have polished all of it to the same warm dark.
    diffuseColor.rgb=mix(vec3(.21,.105,.072)*(.35+1.7*speckle),diffuseColor.rgb*.94,smoothstep(.35,.65,sand));
  }
  #include <alphatest_fragment>`);
};

type Share=(x: number,z: number)=>number;
/** Whatever else grows there makes room. */
const LEAVES: Record<string, Share>={frost:(x,z)=>1-.8*blades(x,z)-.88*rings(x,z),rime:(x,z)=>1-.75*blades(x,z)-.8*rings(x,z),pebbles:(x,z)=>1-pan(x,z)-.7*blades(x,z)-rings(x,z)-.8*ground(x,z),succulent:(x,z)=>1-.96*pan(x,z),straw:(x,z)=>1-.93*pan(x,z),"night-flower":(x,z)=>1-.96*pan(x,z),"flare-flower":(x,z)=>1-.96*pan(x,z),"frost-flower":(x,z)=>1-.7*blades(x,z)-.85*rings(x,z)};
export const roomy=(all: Cover[])=>all.map(one=>{ const share=LEAVES[one.is]; return share ? {...one,where:(x: number,z: number,trail: number)=>one.where(x,z,trail)*share(x,z)} : one; });
/** `dry` is 0 wherever there is water, ice, or a place to sit, and 1 elsewhere. */
export function covering(dry: Share): Cover[] {
  const patch=(x: number,z: number,wide: number,which: number,from: number,to: number)=>rise(from,to,noise(x/wide+which*31,z/wide-which*17)+.4*noise(x/wide*3.1-which*7,z/wide*3.1));
  // A phone draws less of everything that grows. Of these there is little else to see, so it gets nearly as many.
  return [
    {is:"mud-tile",picture:"vesper-sand",tint:new THREE.Color(.92,.74,.6),models:[tile(1),tile(2),tile(4)],apart:phone ? .36 : .43,reach:phone ? 32 : 24,shade:.22,sizes:[.85,1.3],also:breaks(.25),where:(x,z,trail)=>dry(x,z)*rise(.5,.9,pan(x,z))*rise(1.1,1.8,trail)*(.3+.7*patch(x,z,6,11,-.7,-.3))},
    {is:"snow-blade",models:[blade(1),blade(2),blade(3)],apart:phone ? .5 : .62,reach:phone ? 50 : 40,glow:.03,fixed:true,sizes:[.34,1.15],also:lit,where:(x,z,trail)=>dry(x,z)*blades(x,z)*rise(1.6,3.2,trail)*patch(x,z,7,13,-.25,.25)},
    {is:"stone-ring",picture:"vesper-rock",tint:new THREE.Color(2.3,2.5,3),models:[shard(3),shard(8),shard(12)],apart:phone ? .36 : .44,reach:phone ? 36 : 27,shade:.2,sizes:[.55,1.7],where:(x,z,trail)=>dry(x,z)*rings(x,z)*rise(.8,1.5,trail)*rise(.35,.8,edge(x,z))},
    {is:"wind-stone",picture:"vesper-sand",tint:new THREE.Color(1.02,.86,.74),models:[faceted(5),faceted(9),faceted(14)],apart:phone ? .8 : .9,reach:phone ? 44 : 38,shade:.16,fixed:true,sizes:[.28,2.1],also:drifted,where:(x,z,trail)=>dry(x,z)*ground(x,z)*rise(1.2,2,trail)*(.06+.5*patch(x,z,5,17,.05,.6))},
  ];
}
