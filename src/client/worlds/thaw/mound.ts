// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Long Mound. It is a rattlesnake of fifteen meters who lay down for a
// moment, so long ago that moss has grown on it, and every winter the snow
// comes on top. Whoever looks can see it: the coils, the head on the edge of
// the bed, a nightcap, and the snow that goes up and down. `ending.ts` says
// what happens when somebody rings its bell, and puts the snake itself here.
import * as THREE from "three";
import { noise, rise, speck } from "../painter.ts";
import type { Creature, Now } from "../painter.ts";
import { LONG as USUAL, overland, widthAt } from "../parade.ts";
import type { Stop } from "../parade.ts";
import { grain, limb, lump, matte, painted, put, weld } from "../props.ts";
import { playing } from "../scene.ts";
import type { Play } from "../scene.ts";
import { mossy } from "./land.ts";
import { plateIce, slab } from "./plates.ts";
import { phone, season } from "./seasons.ts";

/** As long as its bed at the Sleepers. Nobody on any world is longer. */
export const LONG=15;
/** From its bed to the bell, and the side on which its head lies, so that whoever stands at the bell sees it from the side. */
const BELLWARD={x:-.74,z:.67}, HEADWARD={x:-.67,z:-.74};
/** How it comes to bed and lies down, from the middle of the bed. The same each time, so that its moss still fits. */
export const LIES: readonly Stop[]=[[-2,-6.5],[0,0,"coil",1],[4.5*HEADWARD.x,4.5*HEADWARD.z]];
/** How far past the middle of its coil the head goes to rest on the edge, in meters. */
export const RESTS=2.55;
/** So many snows have come and gone here that it lies on a low hill of its own by now. */
const HILL={high:.95,top:2.1,foot:5};
/** How much higher the ground is on that hill, this far from its middle. */
export const raised=(out: number)=>HILL.high*(1-rise(HILL.top,HILL.foot,out));

/** Whether the snake under the moss is built yet. Until then there is no hill, or one could look through it. */
export const under={it:false};

/** It snores: how far it has breathed in, from 0 to 1, and out again with a whistle. */
export const BREATH={long:6.4,out:.52};
export function breathes(time: number) {
  const t=(time/BREATH.long)%1;
  return t<BREATH.out ? rise(0,.42,t) : 1-rise(BREATH.out,.86,t);
}

/** Where the body lies in its bed: the middle of each piece of it, and how thick it is there. */
function coils() {
  const way=overland(()=>0,LIES,LONG/USUAL), head=way.rests[0]!+RESTS, out: { x: number; y: number; z: number; r: number }[]=[];
  for (let d=.8;d<LONG;d+=.15) {
    const [x,y,z]=way.steps[Math.max(0,Math.round((head-d)*10))] ?? [0,0,0], r=1.35*widthAt(d/LONG)*LONG/USUAL;
    out.push({x,y:y+.62*r,z,r});
  }
  return out;
}

/** The moss on it. It lies over the coils like a blanket that is too small: one sees a flank all round, and a few holes. */
function blanket() {
  const body=coils(), round=phone ? 56 : 104, rows=phone ? 15 : 30, WIDE=2.65, spots: number[]=[], faces: number[]=[], tops: number[]=[];
  const point=(row: number,k: number)=>{ const out=WIDE*row/rows, turn=2*Math.PI*k/round; return [out*Math.sin(turn),out*Math.cos(turn)] as const; };
  for (let row=0;row<=rows;row++) for (let k=0;k<round;k++) {
    const [x,z]=point(row,k);
    let top=0;
    for (const one of body) { const d2=(x-one.x)**2+(z-one.z)**2, r2=one.r**2; if (d2<r2) top=Math.max(top,one.y+Math.sqrt(r2-d2)); }
    tops.push(top);
  }
  const at=(row: number,k: number)=>tops[Math.min(rows,row)*round+(k+round)%round]!;
  for (let row=0;row<=rows;row++) for (let k=0;k<round;k++) {
    const [x,z]=point(row,k), near=[at(row+1,k),at(Math.max(0,row-1),k),at(row,k+2),at(row,k-2)], fills=near.reduce((sum,y)=>sum+y,0)/near.length;
    // It fills the grooves a little, and no more: the coils have to be seen through it.
    spots.push(x,Math.max(at(row,k),fills-.11)+.03+.03*noise(x*2.3,z*2.3),z);
    if (row<rows) { const a=row*round+k, b=row*round+(k+1)%round, c=a+round, d=b+round; faces.push(a,c,b, b,c,d); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/** The hill that it lies on: moss, and in winter the snow on that. The snow is thickest in the middle, so in spring it goes from its edge inward. */
function ground(white: boolean) {
  const round=phone ? 40 : 72, rows=phone ? 9 : 18, WIDE=HILL.foot+.9, spots: number[]=[], rims: number[]=[], faces: number[]=[];
  for (let row=0;row<=rows;row++) for (let k=0;k<round;k++) {
    const out=WIDE*row/rows, turn=2*Math.PI*k/round, far=out*(1+.2*noise(1.6*Math.sin(turn)+9,1.6*Math.cos(turn))*rise(2.2,4.5,out)), x=far*Math.sin(turn), z=far*Math.cos(turn), bump=rise(1.2,2.4,out)*(1-rise(HILL.foot-1,WIDE,out));
    spots.push(x,raised(out)+bump*(.13*noise(x*1.1,z*1.1)+.05*noise(x*3.1,z*3.1))+(white ? .1 : 0)-.28*rise(HILL.foot-.3,WIDE,out),z);
    rims.push(.1+.9*(1-rise(HILL.foot-1.6,WIDE-.3,out))+.14*noise(x*1.4+5,z*1.4));
    if (row<rows) { const a=row*round+k, b=row*round+(k+1)%round, c=a+round, d=b+round; faces.push(a,c,b, b,c,d); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("rim",new THREE.Float32BufferAttribute(rims,1));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return white ? shape : mossy(shape);
}

/** How far a place on it is from the edge of the moss, in meters. Below zero there is none, and one sees scales. */
function covered(x: number,z: number) {
  const out=Math.hypot(x,z), edge=1.8+.26*noise(x*1.5+3,z*1.5)+.12*noise(x*4.4,z*4.4);
  return Math.min(edge-out,.85*(.46-noise(x*1.2+11,z*1.2-4)));
}

/** A hill that is a little nearer than last year. */
export function mound(): Creature {
  const object=new THREE.Group(), hill=new THREE.Group(), moss=blanket(), at=moss.attributes.position!;
  const shades=new Float32Array(3*at.count), rims=new Float32Array(at.count), tones=[0x4d6a2c,0x7c9a44,0xb4be62,0x6a5438].map(hex=>new THREE.Color(hex)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color], tone=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    // Cushions of moss, with a little earth between them.
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), tuft=noise(x*2.3+y,z*2.3-y), fine=noise(x*6,z*6+y*3);
    tone.copy(tones[0]).lerp(tones[1],rise(-.5,.3,tuft)).lerp(tones[2],.8*rise(.1,.7,tuft+.4*fine)).lerp(tones[3],.8*(1-rise(-.75,-.35,tuft)));
    shades.set([tone.r,tone.g,tone.b],3*i);
    rims[i]=covered(x,z);
  }
  moss.setAttribute("color",new THREE.BufferAttribute(shades,3));
  moss.setAttribute("rim",new THREE.BufferAttribute(rims,1));
  const torn={value:0}, turf=painted({roughness:1,side:THREE.DoubleSide});
  turf.userData.alone=true;
  turf.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{torn,grain:{value:grain()}});
    shader.vertexShader="attribute float rim;varying float in_;varying vec3 lies,faces;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nin_=rim;lies=position;faces=normal;");
    shader.fragmentShader="uniform sampler2D grain;uniform float torn;varying float in_;varying vec3 lies,faces;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      // Seen from three sides, so that it is not drawn out where the hill is steep.
      vec3 side=faces*faces/dot(faces,faces);
      float tuft=side.y*texture2D(grain,lies.xz*.55).r+side.x*texture2D(grain,lies.zy*.55).r+side.z*texture2D(grain,lies.xy*.55).r, inside=in_-.15*(tuft-.35)-.8*torn;
      if (inside<0.) discard;
      // It is thin at its edge, and dark where one looks under it.
      diffuseColor.rgb*=mix(.42,1.,smoothstep(0.,.1,inside))*(.62+.76*tuft);`);
  };
  turf.customProgramCacheKey=()=>"turf";
  put(hill,moss,turf);
  hill.position.y=HILL.high;
  // The snow on it lies in slabs, each with a crack round it.
  const crisp=slabSnow();
  put(object,ground(false),painted({roughness:1})).castShadow=false;
  put(object,ground(true),crisp).castShadow=false;
  const slabs=Array.from({length:9},(_,i)=>{
    const turn=i<8 ? 2*Math.PI*i/8 : 0, top=i===8, shape=cap(moss,turn,top), mesh=put(hill,shape,crisp);
    return {mesh,way:new THREE.Vector3(top ? .4 : Math.sin(turn),0,top ? .3 : Math.cos(turn)),begins:top ? .5 : 1.3+.42*((i*5)%8)};
  });
  object.add(hill);
  const window_=pane();
  window_.object.position.set(2.2*HEADWARD.x+1.5*BELLWARD.x,HILL.high-.2,2.2*HEADWARD.z+1.5*BELLWARD.z);
  window_.object.scale.setScalar(.8);
  window_.object.rotation.y=Math.atan2(BELLWARD.x,BELLWARD.z);
  object.add(window_.object);
  return {object,move(now) {
    const play=playing(now,"wake"), up=play?.through("rises",3) ?? 0, back=play?.through("dozes",24) ?? 0, open=up*(1-rise(.72,1,back));
    // Creatures look where they go. This one goes nowhere, as far as anybody can prove, and it looks at its bell.
    object.rotation.y=0;
    hill.visible=under.it;
    // Nobody is under it now, so it lies there like a blanket that somebody has thrown back.
    const wide=1+.1*open, high=(1-.82*open)*(1+.035*breathes(now.time)*(1-open));
    hill.scale.set(wide,high,wide);
    torn.value=.5*open;
    hill.position.x=play && !up ? .05*Math.sin(now.time*31)*play.through("eye",3) : 0;
    slabs.forEach(({mesh,way,begins})=>{
      const t=play ? Math.max(0,play.age-begins) : 0, gone=Math.min(6,.5*2.6*t*t);
      mesh.position.set(way.x*gone,-1.6*rise(.2,2.4,gone)-HILL.high*rise(1,4.4,gone),way.z*gone);
      mesh.rotation.set(.1*gone*way.z,0,-.1*gone*way.x);
      mesh.scale.setScalar(1-rise(3.8,6,gone));
      mesh.visible=gone<6 && season.snow.value>.02;
    });
    window_.show(now,play);
    window_.object.visible&&=under.it;
  }};
}

/** One slab of snow, cut from the shape of what is under it. `rim` is how far it is from each point to the edge of the slab: the material cuts there, so that the edge is smooth. */
function cap(under: THREE.BufferGeometry,turn: number,top: boolean) {
  const at=under.attributes.position!, way=under.attributes.normal!, faces=under.index!, spots: number[]=[], ways: number[]=[], rims: number[]=[], p=new THREE.Vector3();
  /** Neighbors ask the same question, so there is never a gap between two of them. */
  const inside=(n: number)=>{
    p.fromBufferAttribute(at,n);
    const out=Math.hypot(p.x,p.z), from=Math.atan2(p.x,p.z)+.16*noise(p.x*1.6+7,p.z*1.6)-turn, edge=.85+.15*noise(p.x*1.8,p.z*1.8);
    return Math.min(covered(p.x,p.z)+.07,top ? edge-out : Math.min(out-edge,(Math.PI/8-Math.abs(Math.atan2(Math.sin(from),Math.cos(from))))*out));
  };
  for (let i=0;i<faces.count;i+=3) {
    const corners=[0,1,2].map(k=>faces.getX(i+k)), rim=corners.map(inside);
    if (Math.max(...rim)<0) continue;
    corners.forEach((n,k)=>{
      p.fromBufferAttribute(at,n);
      // Thick, soft, and a little uneven, and thin where it ends.
      const thick=.04+.14*rise(-.03,.22,rim[k]!);
      spots.push(p.x*1.02,p.y+thick+.04*noise(p.x*1.7,p.z*1.7),p.z*1.02);
      ways.push(way.getX(n),way.getY(n)+.3,way.getZ(n));
      rims.push(rim[k]!);
    });
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("rim",new THREE.Float32BufferAttribute(rims,1));
  shape.normalizeNormals();
  return shape;
}

/** How far a thing that was thrown has come after `t` seconds. It lies still where it lands. */
function thrown(out: THREE.Vector3,from: THREE.Vector3,speed: THREE.Vector3,t: number,floor: number,pull=9) {
  out.copy(from).addScaledVector(speed,t);
  out.y-=pull/2*t*t;
  if (out.y<floor) out.y=floor;
  return out;
}

/** The same snow as on the ground, in slabs. In spring each one goes from its edges inward. */
function slabSnow() {
  const snow=new THREE.MeshStandardMaterial({roughness:.82,side:THREE.DoubleSide});
  snow.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{snow:season.snow,grain:{value:grain()}});
    shader.vertexShader="attribute float rim;varying float in_;varying vec3 lies;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nin_=rim;lies=position;");
    shader.fragmentShader="uniform sampler2D grain;uniform float snow;varying float in_;varying vec3 lies;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float fine=texture2D(grain,lies.xz*.5+lies.y*.3).r, crumbs=texture2D(grain,lies.xz*2.1+lies.y).r, inside=in_-.03*(fine-.5)-1.3*(1.-snow);
      if (inside<0.) discard;
      // Steps that the wind has cut, and blue where one looks into the edge.
      float cut=abs(fract(lies.y*2.6+.9*fine+.25*sin(lies.x*1.3+lies.z))-.4);
      diffuseColor.rgb=mix(vec3(.70,.82,.97),vec3(1.,.985,.96),clamp(.35+.9*cut+.55*crumbs,0.,1.));
      diffuseColor.rgb=mix(vec3(.42,.66,.90),diffuseColor.rgb,smoothstep(0.,.07,inside));`);
  };
  return snow;
}

/** Clear old ice, as large as a door and as thick as a lens. Whatever lies behind it looks enormous. */
function pane() {
  const object=new THREE.Group(), wall=new THREE.Group(), wide=.78, high=1.12, uniforms={solid:{value:0},open:{value:0},gaze:{value:new THREE.Vector2()},pupil:{value:.05},frost:{value:1},time:season.time};
  // It stands in what is left of a wall of ice.
  for (const [x,y,wide_,lean] of [[-1.02,.5,.62,.2],[1.0,.45,.58,-.26],[-.86,1.35,.4,.42],[.92,1.2,.36,-.4],[-1.5,.2,.42,.5],[1.5,.16,.4,-.55],[-.35,-.02,.5,1.2],[.4,-.04,.46,-1.3]] as const)
    put(wall,slab(wide_,.2,Math.round(90+x*20)).rotateZ(lean),plateIce,x,y,-.16);
  object.add(weld(wall));
  const bulge=new THREE.SphereGeometry(1,40,28,0,Math.PI).scale(wide,high,.3), glass=new THREE.MeshStandardMaterial({roughness:.06,metalness:0,transparent:true});
  glass.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader="varying vec3 at;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nat=position;");
    shader.fragmentShader=`varying vec3 at;uniform float solid,open,pupil,frost,time;uniform vec2 gaze;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      vec3 shine=vec3(0.);\n`+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 p=at.xy-gaze; float r=length(p*vec2(1.,.92)),turn=atan(p.y,p.x);
      // Scales round the eye, each as large as a hand behind this much ice.
      vec2 g=vec2(turn*3.2+floor(r*7.)*.5,r*7.),f=fract(g)-.5;
      vec3 color=mix(vec3(.10,.15,.22),vec3(.46,.56,.66),smoothstep(.55,.2,length(f)))*(.6+.6*hash(floor(g)));
      color=mix(color,vec3(.015,.02,.03),smoothstep(.66,.62,r));
      // The iris: gold, with fibers that run to the slit.
      float fibers=soft(vec2(turn*26.,r*5.))*.6+.4*soft(vec2(turn*70.,r*9.));
      vec3 iris=mix(vec3(.95,.52,.06),vec3(1.,.86,.34),smoothstep(.55,.15,r)*.7+.3*fibers)*(.35+.9*fibers);
      iris=mix(iris,vec3(.25,.08,.01),smoothstep(.46,.6,r));
      float slit=abs(p.x)/max(.001,pupil*sqrt(max(0.,1.-pow(p.y/.52,2.))))-1.,hole=smoothstep(.12,-.05,abs(p.y)<.52 ? slit : 1.);
      vec3 eye=mix(iris,vec3(.004),hole);
      color=mix(color,eye,smoothstep(.62,.6,r));
      // It opens from the middle, and what is over it still sleeps.
      float lids=smoothstep(-.03,.03,abs(p.y+.05*sin(p.x*3.))-.68*open*sqrt(max(0.,1.-p.x*p.x*1.9)));
      vec3 lid=mix(vec3(.16,.22,.30),vec3(.40,.50,.60),smoothstep(.5,.1,abs(fract(p.y*8.+.4*sin(p.x*9.))-.5)));
      color=mix(color,lid*(.8+.4*soft(at.xy*9.)),lids);
      shine=color*(1.-lids)*smoothstep(.62,.5,r)*.55;
      // The ice over it: blue, cracked, and white with frost until something warm looks through.
      float rim=smoothstep(.55,1.02,length(at.xy/vec2(${wide.toFixed(2)},${high.toFixed(2)})));
      color=mix(color,vec3(.35,.68,.90),.14+.5*rim);
      float feather=soft(at.xy*7.)+.5*soft(at.xy*21.)+.25*soft(at.xy*53.);
      float white=smoothstep(-.12,.12,feather/1.75-1.15+1.35*frost+.55*rim*frost);
      diffuseColor.rgb=mix(color,vec3(.74,.86,.98)*(.62+.38*feather),white); shine*=1.-white;
      // While it sleeps one looks right through the middle of the ice, and sees who it is.
      float ferns=clamp(.16+.62*smoothstep(.25,.95,rim+.55*(feather-.8))+.25*smoothstep(1.1,1.5,feather),0.,1.);
      diffuseColor.rgb=mix(mix(vec3(.50,.76,.92),vec3(.88,.95,1.),ferns),diffuseColor.rgb,solid);
      diffuseColor.a=mix(ferns,1.,solid);`)
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(.05,.7,white);")
      .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=shine;");
  };
  const lens=put(object,bulge,glass,0,high+.02,0);
  lens.castShadow=false;
  // It breaks from inside.
  const pieces=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1).scale(1,1.3,.3),matte(0xbfe6f8,{roughness:.08,transparent:true,opacity:.8,emissive:0x2a78a8,emissiveIntensity:.3}),18), piece=new THREE.Object3D();
  pieces.frustumCulled=pieces.visible=false;
  object.add(pieces);
  const shards=Array.from({length:pieces.count},(_,i)=>{
    const u=2*speck(i,31)-1, v=speck(i,32);
    return {wide:.16+.2*speck(i,33),from:new THREE.Vector3(u*wide*.8,.2+v*2*high*.9,.15),speed:new THREE.Vector3(u*2.2,1.5+3.5*speck(i,34),2.5+3*speck(i,35)),spin:3+6*speck(i,36)};
  });
  const spot=new THREE.Vector3();
  return {object,show({time,camera}: Now,play: Play | null) {
    const t=play ? play.since("eye") : -1, broke=play ? play.since("rises") : -1;
    object.visible=season.snow.value>.05 && broke<6;
    lens.visible=!(broke>0);
    uniforms.solid.value=play ? rise(0,1.8,play.age) : 0;
    wall.scale.setScalar(Math.max(.01,rise(.05,.6,season.snow.value)));
    uniforms.frost.value=play ? .66-.66*rise(-2.5,1.2,t) : .66+.02*Math.sin(time*.6);
    uniforms.open.value=rise(.9,2,t)*(1-.75*rise(2.6,2.75,t)*(1-rise(2.8,3.1,t)));
    // Bright, after so long: the slit goes from wide to very narrow.
    uniforms.pupil.value=.045+.34*rise(.9,1.6,t)*(1-rise(2,2.7,t));
    object.worldToLocal(spot.copy(camera.position)).normalize();
    const sees=rise(3.6,4.1,t), looks=.13*Math.sin(t*2.6)*rise(1.6,2,t)*(1-sees);
    uniforms.gaze.value.set(looks+.16*spot.x*sees,.12*spot.y*sees);
    pieces.visible=broke>0 && broke<6;
    if (!pieces.visible) return;
    shards.forEach(({wide: size,from,speed,spin},i)=>{
      piece.position.copy(thrown(spot,from,speed,broke,.05));
      piece.rotation.set(i+spin*Math.min(broke,1.1),spin*Math.min(broke,1.1),i);
      piece.scale.setScalar(size*(1-rise(3.5,6,broke)));
      piece.updateMatrix();
      pieces.setMatrixAt(i,piece.matrix);
    });
    pieces.instanceMatrix.needsUpdate=true;
  }};
}

// ---- What it wears ----

/** A nightcap, in the red of the blanket on its bed. It stands on y = 0, looks at +z, and is 1 wide. */
export function nightcap() {
  const one=new THREE.Group(), all=new THREE.Group(), red=matte(0xb4452f,{roughness:1}), cream=matte(0xe9dcc0,{roughness:1});
  // It is pulled down over the back of the head, and its end hangs to one side.
  const line: [number, number, number][]=[[0,-.02,-.12],[0,.3,-.2],[.05,.55,-.36],[.22,.66,-.56],[.44,.5,-.68],[.56,.22,-.7]];
  put(one,limb(line,.44,along=>.05+.4*(1-along)**.8,14,18),red);
  for (const [t,wide] of [[.26,.385],[.5,.285],[.72,.18]] as const) {
    const at=new THREE.CatmullRomCurve3(line.map(([x,y,z])=>new THREE.Vector3(x,y,z))), ring=put(one,new THREE.TorusGeometry(wide,.05,6,16),cream);
    ring.position.copy(at.getPointAt(t));
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),at.getTangentAt(t));
  }
  put(one,new THREE.TorusGeometry(.43,.1,8,20).rotateX(Math.PI/2),cream,0,0,-.12).rotation.x=-.18;
  put(one,lump(.17,8,.22,2),cream,.57,.1,-.7);
  // It sits on the back of the head, or one could not see that the eyes are shut.
  weld(one).scale.set(.8,.62,.72);
  one.position.set(0,-.06,-.3);
  one.rotation.x=-.2;
  return all.add(one);
}
