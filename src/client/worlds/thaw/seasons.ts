// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The year on Thaw. Nothing is built twice: the snow, the lake, and every
// leaf read a few shared numbers, and grow or go by themselves.
import { overHole } from "../ledge.ts";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { hills, noise, rise, phone } from "../painter.ts";
export { phone };
import type { Now, Stage } from "../painter.ts";
import { grain, weld } from "../props.ts";
import { swept, X } from "./crack.ts";

export { X };
export const LAKE={x:X+148,z:-16}, STAIR={x:X-290,z:-40}, SPRING={x:X-136,z:36};
/** Where the Long Mound and the bell are: high rocks, with a view over the whole valley. */
export const ROCKS={x:X+418,z:-16,high:24};
/** How much of the climb up to the rocks is done: 0 below, 1 on top. */
export const climbed=(x: number,z: number)=>rise(-92,-7,x-ROCKS.x)*(1-rise(52,100,x-ROCKS.x))*(1-rise(44,92,Math.abs(z-ROCKS.z)));

/** The Rill: from the mound down the hillside, and through the valley to the lake. How far from the middle of Thaw, and how wide. `RILL` in thaw.rt has the same. */
const RILL=[[398,-31,1.1],[374,-43,1.8],[342,-51,2.8],[312,-47,4],[280,-50,5.5],[248,-40,6.5],[216,-42,8],[188,-32,10]] as const;
/** How far down each point of it is, in meters. */
const DOWN=RILL.map((_,i)=>RILL.slice(1,i+1).reduce((sum,[x,z],k)=>sum+Math.hypot(x-RILL[k]![0],z-RILL[k]![1]),0));
export const MOUTH=DOWN[DOWN.length-1]!;
/** The great crack in the lake, from the mouth of the Rill: to the middle, on to the west shore, and to both ends along the old crack. For each piece, where it begins, where it goes, how long it is, and how far the crack has run when it gets there. */
export const BRANCH=([[188,-32,148,-14,0],[148,-14,100,-2,1],[148,-14,146,-102,1],[148,-14,151,70,1]] as const).map(([x,z,tx,tz,after])=>({x,z,dx:tx-x,dz:tz-z,long:Math.hypot(tx-x,tz-z),from:MOUTH+after*Math.hypot(40,18)}));
/** To each side of it the ice breaks much later than along it, or nobody would see that there is a crack. */
const SLOW=4.5;
/** How far the crack has run when it comes to a place in the lake. */
export const ranTo=(x: number,z: number)=>Math.min(...BRANCH.map(one=>{ const t=THREE.MathUtils.clamp(((x-X-one.x)*one.dx+(z-one.z)*one.dz)/one.long**2,0,1); return one.from+t*one.long+SLOW*Math.hypot(x-X-one.x-t*one.dx,z-one.z-t*one.dz); }));
/** When all of it is broken. */
export const SPREAD=MOUTH+Math.hypot(40,18)+88+SLOW*46;
const RAN=`float ran(vec2 p){ float least=9999.;`+BRANCH.map(one=>`{ vec2 a=vec2(${one.x.toFixed(1)},${one.z.toFixed(1)}),b=vec2(${one.dx.toFixed(1)},${one.dz.toFixed(1)}); float t=clamp(dot(p-a,b)/dot(b,b),0.,1.); least=min(least,${one.from.toFixed(1)}+t*${one.long.toFixed(1)}+${SLOW.toFixed(1)}*length(p-a-t*b)); }`).join("")+" return least; }\n"
  // How far a place is from the line of it, in meters, and a little crooked, as ice breaks.
  +`float beside(vec2 p){ p+=vec2(1.6*sin(p.y*.31)+.7*sin(p.y*1.1),1.6*sin(p.x*.27)+.7*sin(p.x*.9)); float least=999.;`+BRANCH.map(one=>`{ vec2 a=vec2(${one.x.toFixed(1)},${one.z.toFixed(1)}),b=vec2(${one.dx.toFixed(1)},${one.dz.toFixed(1)}); least=min(least,length(p-a-b*clamp(dot(p-a,b)/dot(b,b),0.,1.))); }`).join("")+" return least; }\n";
/** How far its ice reaches over its banks. */
const BANK=1.1;
/** Place `s` meters down the Rill: where that is in the world, how wide it is there, and which way it runs. */
export function rillAt(s: number) {
  let i=0;
  while (i<RILL.length-2 && DOWN[i+1]!<=s) i++;
  const [ax,az,a]=RILL[i]!, [bx,bz,b]=RILL[i+1]!, t=THREE.MathUtils.clamp((s-DOWN[i]!)/(DOWN[i+1]!-DOWN[i]!),0,1);
  return {x:X+ax+t*(bx-ax),z:az+t*(bz-az),wide:a+t*(b-a),turn:Math.atan2(bx-ax,bz-az)};
}
/** How far a point is from the edge of the Rill. Below zero is in it. */
export const rillward=(x: number,z: number)=>beside(x,z).out+(nearRill(x,z) ? .8*noise(x/4,z/4) : 0);
const nearRill=(x: number,z: number)=>x>=X+176 && x<=X+408 && z>=-72 && z<=-12;
const bank={out:40,x:0,z:0};
/** The nearest place in the middle of the Rill, and how far out from its edge a point is. */
function beside(x: number,z: number) {
  bank.out=40;
  if (nearRill(x,z)) for (let i=0;i<RILL.length-1;i++) {
    const [ax,az,a]=RILL[i]!, [bx,bz,b]=RILL[i+1]!, dx=bx-ax, dz=bz-az, t=THREE.MathUtils.clamp(((x-X-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
    const out=Math.hypot(x-X-ax-t*dx,z-az-t*dz)-a-t*(b-a);
    if (out<bank.out) { bank.out=out; bank.x=X+ax+t*dx; bank.z=az+t*dz; }
  }
  return bank;
}

/** A small lake left behind by the ice, between the ring and the sun. */
export const TARN={x:X-31,z:-30,level:-.2};
/** How far out in it a point is: 0 in the middle, 1 at the shore. */
export const tarnward=(x: number,z: number)=>Math.hypot((x-TARN.x)/21,(z-TARN.z)/11.5)+.14*noise(x/5,z/5);
/** The sun does not set here. It only comes and goes. It stands in the northwest. */
export const SUN=new THREE.Vector3(-.79,.41,-.46).normalize();
/** The minute of the year when the ice goes, and when it is back. `frozen` in thaw.rt has the same two. */
export const YEAR=47, BREAK=23, FREEZE=45;

/** The hour of the year. All but `minute` and `light` run from 0 to 1, and are shared by every material below. */
export const season={
  minute:0,
  /** How strong the sun is. On Earth it is 1. */
  light:1,
  snow:{value:0},
  bloom:{value:0},
  /** 1 is solid. Below that, floes with water between them. */
  ice:{value:1},
  /** The lake cracks more and more before it breaks. */
  strain:{value:0},
  /** The first flower is out. */
  first:{value:0},
  time:{value:0},
};

/** Once in a while somebody wakes spring too early. It goes out from a place: where that is, from the middle of Thaw, how far it has come, and how much of it there is. */
export const early={value:new THREE.Vector4(0,0,0,0)};
/** How far down the Rill and the lake the ice has broken, in meters, before its time. */
export const split={value:-1};
/** The sound of a bell, going out over the snow: where it was rung, how far it is, and how loud. */
export const toll={value:new THREE.Vector4(0,0,0,0)};
/** From 0 to 1, how much of the ice has been shaken out of the air: then one sees from one end of the valley to the other. */
export const clearer={value:0};
/** How far apart the rings of its three strokes are, in meters: the sound goes this far from one to the next. */
export const STROKE=2.6, SOUND=24, STROKES=STROKE*SOUND;
/** The rings it makes in the snow, two for each stroke: how high the snow stands in them, from 0 to 1. */
export const TOLLS=`uniform vec4 toll;
  float tolls(vec2 p){ float behind=toll.z-distance(p,toll.xy),high=0.; for (int k=0;k<3;k++) { float d=(behind-${STROKES.toFixed(1)}*float(k))/1.3,e=d-3.6; high+=exp(-d*d)+.6*exp(-e*e); } return toll.w*high; }\n`;
/** `sprung` is how much of the early spring has reached a place, and `late` is how many meters it comes behind the first of it. */
export const SPRUNG=`uniform vec4 early;
  float sprung(vec2 at,float late){ return early.w*smoothstep(0.,14.,early.z-late-distance(at,early.xy)); }\n`;
/** The same, for whoever asks about one place. */
export const sprungAt=(x: number,z: number,late=0)=>early.value.w*rise(0,14,early.value.z-late-Math.hypot(x-X-early.value.x,z-early.value.y));
/** Where the root of a thing is, from the middle of Thaw, for a shader that draws many or only one. */
export const ROOT=`
  #ifdef USE_INSTANCING
    vec2 root=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz-vec2(${X}.,0.);
  #else
    vec2 root=modelMatrix[3].xz-vec2(${X}.,0.);
  #endif\n`;

export function follow({there,time}: Now) {
  const minute=season.minute=there.phase*YEAR;
  season.snow.value=there.dials[0] ?? 0;
  // Where spring is early something grows, so none of it may be left out.
  season.bloom.value=Math.max(early.value.w ? .03 : 0,there.dials[1] ?? 0);
  season.light=there.dials[2] ?? 1;
  const solid=minute<BREAK || minute>=FREEZE;
  season.ice.value=solid ? 1 : Math.max(.94-rise(BREAK,BREAK+4,minute),.94*rise(FREEZE-2.5,FREEZE,minute));
  season.strain.value=minute<BREAK ? rise(BREAK-4,BREAK,minute) : 0;
  season.first.value=rise(BREAK,BREAK+.3,minute)*(1-rise(BREAK+3,BREAK+3.4,minute));
  season.time.value=time;
}

export const isFrozen=()=>season.ice.value===1;

/** How far out in the lake a point is: 0 in the middle, 1 at the shore. */
export const lakeward=(x: number,z: number)=>Math.hypot((x-LAKE.x)/46,(z-LAKE.z)/84);

/** A material for things that grow from nothing to full size with one of the season's numbers. `thin` is how much light shines through it, and `how` is what `now`, from 0 to 1, does to each point. */
export function grows(by: { value: number },look: THREE.MeshStandardMaterialParameters,thin=0,{needs="",how="transformed*=now;"}={}): THREE.MeshStandardMaterial {
  const material=new THREE.MeshStandardMaterial({roughness:.9,...look}), now=by===season.snow ? "min(grown,1.-sprung(root,0.))" : by===season.bloom ? "max(grown,sprung(root,16.))" : "grown";
  // Each piece grows from its own root, so none may be joined to another.
  material.userData.alone=true;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{grown:by,early});
    shader.vertexShader="uniform float grown;\n"+needs+SPRUNG+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>"+ROOT+`float now=${now};\n${how}`);
    shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*${thin.toFixed(2)};`);
  };
  // Two that differ only here must not share a program.
  material.customProgramCacheKey=()=>"grows"+thin+now+how;
  return material;
}

/** What is seen through ice or water has some light of its own, in its own colors. */
export function lamplit(model: THREE.Object3D,light: number): THREE.Group {
  const one=weld(model), look=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7});
  look.onBeforeCompile=shader=>{ shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*${light.toFixed(2)};`); };
  look.customProgramCacheKey=()=>"lamplit"+light;
  for (const mesh of one.children as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[]) if (mesh.material.vertexColors && !mesh.material.transparent) mesh.material=look;
  return one;
}

/** Many shapes, each with its own color, as one. A meadow of these is drawn in one go. */
export function bunch(parts: [shape: THREE.BufferGeometry, color: number][]): THREE.BufferGeometry {
  return mergeGeometries(parts.map(([shape,color])=>{
    const plain=shape.index ? shape.toNonIndexed() : shape, {r,g,b}=new THREE.Color(color);
    // Some shapes come with a place for a picture, and some do not. None here has one.
    plain.deleteAttribute("uv");
    const shades=new Float32Array(plain.attributes.position!.count*3);
    for (let i=0;i<shades.length;i+=3) shades.set([r,g,b],i);
    plain.setAttribute("color",new THREE.BufferAttribute(shades,3));
    return plain;
  }));
}

/** Let a shader know where on Thaw it is, in meters from the middle. */
function located(material: THREE.MeshStandardMaterial,uniforms: Record<string, { value: unknown }>,head: string,color: string,vertexHead="",vertex="") {
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader="varying vec3 spot;\n"+head+vertexHead+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nspot=position;\n"+vertex);
    shader.fragmentShader="varying vec3 spot;\n"+head+shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n"+color);
  };
  material.customProgramCacheKey=()=>color;
  return material;
}

// ---- The snow ----


/** The same squares as the ground in `far.ts`, so that the two fit exactly. */
const REACH=102, CELL=1.5, STEP=12;
/** It is drawn in this many parts each way, because most of it is behind the player. */
const PARTS=4;

/** One blanket of snow that lies wherever the player is. In spring it goes from the lake outward. */
export function snowfield({group,height,realm}: Stage) {
  const across=2*REACH/CELL, shape=new THREE.PlaneGeometry(2*REACH,2*REACH,across,across);
  shape.rotateX(-Math.PI/2);
  const at=shape.attributes.position as THREE.BufferAttribute, flat=at.clone();
  const lasts=new THREE.BufferAttribute(new Float32Array(at.count),1);
  shape.setAttribute("lasts",lasts);
  const trails=realm.trails.map(([a,b,c,d])=>new THREE.Vector4(a-X,b,c-X,d));
  // A shader has no empty lists. This trail is where nobody ever comes.
  if (!trails.length) trails.push(new THREE.Vector4(1e5,1e5,1e5+1,1e5));
  const head=SPRUNG+TOLLS+`uniform float snow; uniform vec4 trails[${trails.length}]; varying float late;
    float beaten(vec2 p) {
      float away=99.;
      for (int i=0;i<${trails.length};i++) { vec2 a=trails[i].xy, b=trails[i].zw-a; away=min(away,length(p-a-b*clamp(dot(p-a,b)/dot(b,b),0.,1.))); }
      return 1.-smoothstep(.6,1.5,away+.16*sin(p.x*2.6+p.y));
    }
    uniform sampler2D grain;
    float hash(vec2 p) { return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5); }
    float soft(vec2 p) { vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
    float carved(vec2 p) { vec2 q=vec2(p.x*.5+p.y*.86,p.x*.86-p.y*.5); float s=soft(q*vec2(.35,1.3)+soft(q*.4)*2.); return abs(fract(s*3.)-.35)*.5+.5*soft(q*vec2(1.1,3.2)); }\n`;
  const material=located(new THREE.MeshStandardMaterial({roughness:.82,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),{snow:season.snow,early,toll,trails:{value:trails},grain:{value:grain()}},head,`
    float ragged=late+.05*sin(spot.x*1.9+2.*sin(spot.z*1.3))*sin(spot.z*2.3);
    float green=sprung(spot.xz,0.);
    // Never more than the season has left, or a green place turns white for the moment in which spring comes to it.
    float left=min(snow-ragged,1.03-1.1*green-ragged*(1.-green));
    if (left<=0.) discard;
    float path=beaten(spot.xz);
    // The wind cuts it into long low steps, steep on the side it comes from. They catch the sun, or stand in their own shadow.
    float cut=carved(spot.xz),lean=cut-carved(spot.xz+vec2(-.16,-.09)),far=1.-smoothstep(20.,60.,length(vViewPosition));
    float crisp=.5*(texture2D(grain,spot.xz*.35).r+texture2D(grain,spot.xz*1.9).r)-.5;
    diffuseColor.rgb=mix(vec3(.70,.82,.97),vec3(1.,.985,.96),clamp(.62+2.6*lean*(.35+.65*far)+.5*crisp*far,0.,1.));
    // Here and there one flat crystal looks straight at you.
    vec2 grit=floor(spot.xz*34.);
    float wink=fract(sin(dot(grit,vec2(12.99,78.23)))*4375.5+dot(cameraPosition.xz,vec2(.31,.27)));
    diffuseColor.rgb+=1.6*step(.9965,wink)*far;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.62,.78)*(1.+.7*crisp),.75*path);
    // The sound of the bell lifts it, knee high, in rings: white on top, and blue in the shadow behind.
    if (toll.w>0.) {
      float wave=tolls(spot.xz); vec2 out_=normalize(spot.xz-toll.xy); float fall=tolls(spot.xz+out_*.9)-tolls(spot.xz-out_*.9);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.33,.70),clamp(1.5*abs(fall)*(fall>0. ? 1. : .6),0.,.95));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.35),smoothstep(.55,1.,wave));
      diffuseColor.rgb+=2.*wave*step(.95,fract(wink*7.))*far;
    }
    // Wet at the edge.
    diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,.05,left));`,"attribute float lasts;\n","late=lasts; transformed.y+=.95*tolls(position.xz);");
  const each=across/PARTS, wide=each*CELL, parts=Array.from({length:PARTS*PARTS},(_,n)=>{
    const part=new THREE.BufferGeometry(), faces: number[]=[], west=n%PARTS, north=Math.floor(n/PARTS);
    for (let i=0;i<each;i++) for (let j=0;j<each;j++) { const a=(north*each+j)*(across+1)+west*each+i, b=a+across+1; faces.push(a,b,a+1, b,b+1,a+1); }
    for (const [name,values] of Object.entries(shape.attributes)) part.setAttribute(name,values);
    part.setIndex(faces);
    part.boundingSphere=new THREE.Sphere(new THREE.Vector3(),0);
    const mesh=new THREE.Mesh(part,material);
    mesh.receiveShadow=true;
    // Thin as paper: whatever lies on the ground, and a warning most of all, must never be under it.
    mesh.position.set(X,.01,0);
    group.add(mesh);
    return {mesh,faces,ball:part.boundingSphere,east:(west-PARTS/2+.5)*wide,south:(north-PARTS/2+.5)*wide,least:0};
  });
  let cx=NaN, cz=NaN;
  /** The middle of it, from the middle of Thaw, and how far it reaches to each side. */
  const edge={value:new THREE.Vector3(0,0,REACH)};
  function lay(x: number,z: number) {
    cx=x; cz=z;
    for (let i=0;i<at.count;i++) {
      const px=flat.getX(i)+cx, pz=flat.getZ(i)+cz;
      at.setXYZ(i,px-X,height(px,pz),pz);
      // None over the crack in the ice.
      lasts.setX(i,overHole(realm.ledges,px,pz) ? 2 : melts(px,pz));
    }
    at.needsUpdate=lasts.needsUpdate=true;
    shape.computeVertexNormals();
    for (const part of parts) {
      let low=Infinity, high=-Infinity;
      part.least=Infinity;
      for (const n of part.faces) { const y=at.getY(n); low=Math.min(low,y); high=Math.max(high,y); part.least=Math.min(part.least,lasts.getX(n)); }
      part.ball.center.set(x-X+part.east,(low+high)/2,z+part.south);
      part.ball.radius=Math.hypot(wide*Math.SQRT1_2,(high-low)/2);
    }
  }
  /** `clear` is how far one can see from here: what is far away is then drawn by `outlook.ts`, and on a phone it begins sooner. */
  return {edge,follow(focus: THREE.Vector3,clear: number) {
    // It moves in whole steps, so that no point of it ever slides.
    if (!(Math.hypot(focus.x-cx,focus.z-cz)<STEP)) lay(STEP*Math.round(focus.x/STEP),STEP*Math.round(focus.z/STEP));
    const near=phone && clear>.01, {x,y,z,w}=early.value;
    edge.value.set(cx-X,cz,near ? wide : REACH);
    for (const {mesh,ball,east,south,least} of parts) {
      const inside=Math.max(Math.abs(east),Math.abs(south))<wide, gone=w>.99 && Math.hypot(ball.center.x-x,ball.center.z-y)+ball.radius+60<z;
      mesh.visible=(inside || !near) && !gone && season.snow.value>Math.max(.01,least-.07);
    }
  }};
}

/** How little snow is left on the day a place comes clear. Above 1, none ever lies there. */
export function melts(x: number,z: number) {
  const spring=Math.min(1,Math.hypot(x-LAKE.x,z-LAKE.z)/340);
  const day=THREE.MathUtils.clamp(.78-.5*spring+.42*hills(x/8,z/8,3),.04,.93);
  // The wind keeps the ice clear, and the spring keeps its bank green.
  const bare=Math.max(1-rise(1,1.1,lakeward(x,z)),1-rise(-.6,.6,rillward(x,z)),1-rise(.9,1.02,tarnward(x,z)),swept(x,z),1-rise(11,19,Math.hypot(x-SPRING.x,z-SPRING.z)+4*noise(x/5,z/5)));
  return day+(2.2-day)*bare;
}

// ---- The lake ----

/** How far its sheet reaches from the middle, how high it lies, and how far the ice of the Rill stands over its bed. */
const SHEET={x:56,z:96,y:.015}, RILL_ICE=.17;
/** How high the ice is that carries whoever walks there. It reaches a little way over the shore. As it breaks, they are let down. */
export function iceOver(x: number,z: number,height: Stage["height"]): number {
  const holds=rise(0,.9,season.ice.value), ground=height(x,z);
  let top=ground;
  if (Math.hypot((x-LAKE.x)/SHEET.x,(z-LAKE.z)/SHEET.z)<1) top=SHEET.y;
  if (tarnward(x,z)<1.4) top=Math.max(top,TARN.level);
  const {out,x: mx,z: mz}=beside(x,z);
  if (out<BANK) top=Math.max(top,height(mx,mz)+RILL_ICE);
  return ground+holds*Math.max(0,top-ground);
}

/** One sheet that is ice, then floes, then water. The Rill is a part of it. */
export function lakeSheet({group,height}: Stage) {
  const wide=new THREE.CircleGeometry(1,96);
  wide.rotateX(-Math.PI/2);
  wide.scale(SHEET.x,1,SHEET.z);
  wide.translate(LAKE.x-X,0,LAKE.z);
  // How far down each place is, how steep, and how far across. The lake has no across, and works out for itself how far down it is.
  wide.setAttribute("run",new THREE.BufferAttribute(new Float32Array(3*wide.attributes.position!.count),3));
  const shape=mergeGeometries([wide,rill(height)]);
  const head="uniform float ice, strain, time, split; varying vec3 down;\n"+SPRUNG+TOLLS+RAN;
  const material=located(new THREE.MeshStandardMaterial({roughness:.16,transparent:true,depthWrite:false}),{ice:season.ice,strain:season.strain,time:season.time,split,toll},head,`
    // Where the great crack has been, the ice is in pieces before its time.
    bool open_=down.z<=0.; float since=split-(open_ ? ran(spot.xz) : down.x), own=min(ice,mix(1.,.8,smoothstep(0.,40.,since))), pull=max(strain,smoothstep(-6.,0.,since));
    vec2 p=spot.xz/mix(5.5,2.2,step(.001,down.z)), cell=floor(p), off=p-cell;
    float near=9., next=9.;
    for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++) {
      vec2 g=vec2(i,j), k=cell+g, r=fract(sin(vec2(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3))))*43758.5453);
      r=.5+(r-.5)*(1.+.25*(1.-own)*sin(time*1.4+k.x*2.1+k.y));
      float d=length(g+r-off);
      if (d<near) { next=near; near=d; } else next=min(next,d);
    }
    float edge=next-near, gap=own>.999 ? -1. : 1.15*(1.-own);
    float floe=smoothstep(gap-.015,gap+.015,edge);
    float crack=(1.-smoothstep(0.,.02+.07*pull,edge))*(.35+.65*pull);
    // The one long crack. It ends in a flourish.
    float z=spot.z, line=148.+3.*sin(z/9.)+4.*sin(z*.9)*(1.-smoothstep(-76.,-68.,z));
    float slope=length(vec2(1.,dFdx(line)/max(1e-4,fwidth(z))));
    crack=max(crack,(1.-smoothstep(.05,.16,abs(spot.x-line)/slope))*step(-84.,z)*step(z,36.)*step(spot.x,170.));
    float bubble=smoothstep(.93,1.,sin(spot.x*3.1+sin(z*1.7))*sin(z*2.9+sin(spot.x*2.3)));
    vec3 frost=mix(vec3(.42,.72,.90),vec3(.70,.90,1.),.5+.5*sin(spot.x*.13+2.*sin(z*.09)));
    // A stream freezes in curtains, one over the other.
    float fall=down.y, curtain=.5+.5*sin(down.z*9.+3.*sin(down.x*.7+down.z*3.)+2.*sin(down.x*.23));
    frost=mix(frost,mix(vec3(.36,.70,.92),vec3(.93,.98,1.),curtain),fall);
    frost=mix(frost,vec3(.95,.98,1.),clamp(crack+.35*bubble,0.,1.));
    float ripple=sin(spot.x*1.7+time*.9+sin(z*.8))*sin(z*1.3-time*.7);
    vec3 water=mix(vec3(.05,.20,.27),vec3(.10,.32,.38),.5+.5*ripple);
    float glint=sin(spot.x*5.3+time*1.3+2.*sin(z*1.9))*sin(z*6.1-time*1.1+2.*sin(spot.x*1.3));
    water=mix(water,vec3(.75,.88,.92),.22*smoothstep(.86,1.,glint));
    // Where it is steep, water is white.
    float rush=sin(down.z*17.+2.*sin(down.x*1.1-time*6.))*sin(down.x*2.3-time*9.+3.*down.z);
    water=mix(water,vec3(.90,.97,1.),fall*smoothstep(-.3,.7,rush)*.85);
    // It comes up through the crack as foam.
    float foam=step(0.,since)*(1.-smoothstep(0.,26.,since))*(.5+.5*sin(spot.x*4.1+time*5.)*sin(z*3.7-time*4.));
    // The great crack itself: black water, wider and wider, between two white edges.
    if (open_ && split>0. && ice>.5) {
      float gone_=beside(spot.xz),came=split-ran(spot.xz)+4.5*gone_,gape_=1.7*smoothstep(0.,60.,came)*step(0.,came);
      floe*=smoothstep(gape_-.1,gape_+.1,gone_+step(gape_,.01)*9.); foam=max(foam*.4,step(.01,gape_)*(1.-smoothstep(.15,1.1,abs(gone_-gape_)))*(1.-.6*smoothstep(60.,260.,came)));
    }
    // The sound of the bell goes through it, and every ring is full of small cracks for a moment.
    if (toll.w>0.) frost=mix(frost,vec3(1.),clamp(tolls(spot.xz),0.,1.)*(.55+.45*step(.4,sin(spot.x*7.+3.*sin(z*5.)))));
    diffuseColor=vec4(mix(mix(water,frost,floe),vec3(1.),foam*(1.-.6*floe)),mix(mix(.68,.92,fall),.78+.2*crack,floe));
    if (down.z>0.) diffuseColor.a*=smoothstep(0.,.12,down.z)*smoothstep(1.,.88,down.z);`,"attribute vec3 run;\n","down=run;");
  const mesh=new THREE.Mesh(shape,material);
  mesh.position.x=X;
  mesh.receiveShadow=true;
  mesh.renderOrder=1;
  group.add(mesh);
  // The melt raises it, so summer hides the shallows under a little water.
  return ()=>{ mesh.position.y=SHEET.y+.12*(1-Math.min(season.ice.value,split.value>MOUTH ? .8 : 1)); };
}

/** The Rill: a ribbon that lies on the hillside and across the valley. */
function rill(height: Stage["height"]) {
  const every=1.6, rows=Math.round(MOUTH/every), across=6, spots: number[]=[], ways: number[]=[], runs: number[]=[], faces: number[]=[], marks: number[]=[];
  for (let j=0;j<=rows;j++) {
    const s=MOUTH*j/rows, {x,z,wide}=rillAt(s), before=rillAt(s-4), after=rillAt(s+4), turn=Math.atan2(after.x-before.x,after.z-before.z), level=height(x,z)+RILL_ICE;
    const steep=rise(.08,.26,(height(before.x,before.z)-height(after.x,after.z))/8);
    for (let i=0;i<=across;i++) {
      const out=(2*i/across-1)*(wide+BANK), px=x+Math.cos(turn)*out, pz=z-Math.sin(turn)*out;
      spots.push(px-X,Math.max(level,height(px,pz)-.3),pz);
      ways.push(.3*steep*Math.sin(turn),1,.3*steep*Math.cos(turn));
      runs.push(s,steep,.02+.96*i/across);
      marks.push(0,0);
      if (j<rows && i<across) { const a=j*(across+1)+i, b=a+across+1; faces.push(a,b,a+1, b,b+1,a+1); }
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(marks,2));
  shape.setAttribute("run",new THREE.Float32BufferAttribute(runs,3));
  shape.setIndex(faces);
  return shape;
}
