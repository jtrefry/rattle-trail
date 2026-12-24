// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The trail's marvels: finds that glint in the grass, companions, trails of
// light, great events, and the turn from day to night. All of it is drawn
// from simple shapes, so there is nothing more to download.
import * as THREE from "three";
import type { Ground } from "./actor.ts";
import type { Flair, Omen, OmenKind, View, You } from "./api.ts";
import type { Point } from "../layout.ts";

/** Where someone is drawn, and which way they face. */
type Placed = Point & { heading: number };

/** What companions and trails need to know of a player. */
interface Person {
  x: number;
  z: number;
  morphedAt?: number | null;
  id: string;
  self?: boolean;
  flair?: Flair | null;
  hidden?: boolean;
  carriedBy?: string | null;
  role?: string;
  hollow?: unknown;
}

/** The parts of the drawn world that the hour of the day changes. */
interface Stage {
  sun: THREE.Light;
  ambient: THREE.Light;
  renderer: THREE.WebGLRenderer;
  lamp: THREE.Light;
  /** The height to stand on at a point. */
  ground: Ground;
  /** Whether the player asked for less motion. */
  still: boolean;
}

interface Companion {
  group: THREE.Group;
  /** How high it flies, and how far to the side it keeps. */
  fly: number;
  side: number;
  tick(t: number, moving: boolean): void;
}

type Pet = Companion & Placed & { pet: string; due: number; last?: Point };
type Glint = ReturnType<typeof glintModel> & { rarity: number };
type Stag = ReturnType<typeof stagModel>;
type Thunder = ReturnType<typeof thunderModel>;

interface Mote {
  group: THREE.Group;
  body: THREE.Mesh;
  beam: THREE.Mesh;
  hot: number;
  lands: number;
  fallen: boolean;
}

interface Tell {
  group: THREE.Group;
  fill: THREE.Mesh;
  hits: number;
}

type Spot = [x: number, y: number, z: number];

interface GreatEvent extends Placed {
  kind: OmenKind;
  model: Stag | Thunder | null;
  lean?: number;
}

/** One light of the pool. */
interface Spark extends Record<"x" | "y" | "z" | "vx" | "vy" | "vz" | "fall" | "scale" | "life" | "r" | "g" | "b", number> {
  left: number;
}

export const RARITY_COLORS=[0xe9e2c8,0x7fe08a,0x5fb4ff,0xc98bff,0xffb52e];
const TAU=Math.PI*2;

const lit=(color: number,glow=0,extra={})=>new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow,roughness:.55,...extra});
const glowing=(color: number,opacity=1)=>new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity>=1,fog:false});
function part(group: THREE.Object3D,geometry: THREE.BufferGeometry,material: THREE.Material,x=0,y=0,z=0,sx=1,sy=sx,sz=sx) {
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  mesh.scale.set(sx,sy,sz);
  group.add(mesh);
  return mesh;
}
const ball=new THREE.SphereGeometry(1,12,9);
const cone=new THREE.ConeGeometry(1,2,9);
const rod=new THREE.CylinderGeometry(1,1,1,8);
const gem=new THREE.OctahedronGeometry(1);
const leaf=new THREE.CircleGeometry(1,12);
const ring=new THREE.RingGeometry(.82,1,40);
const disk=new THREE.CircleGeometry(1,40);

function softDot() {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext("2d")!, fade=ctx.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,"#fff");
  fade.addColorStop(.25,"#ffffffcc");
  fade.addColorStop(1,"#fff0");
  ctx.fillStyle=fade;
  ctx.fillRect(0,0,64,64);
  return new THREE.CanvasTexture(canvas);
}

// ---- Finds ----

const shapes: Record<string, (group: THREE.Object3D, color: number) => void>={
  feathers(group: THREE.Object3D,color: number) {
    for (const side of [-1,1]) {
      const blade=part(group,cone,lit(color,.35),.03*side,.02,0,.055,.2,.012);
      blade.rotation.z=-.5+side*.12;
    }
  },
  blooms(group: THREE.Object3D,color: number) {
    for (let i=0;i<6;i++) {
      const a=i*TAU/6;
      part(group,ball,lit(color,.3),.09*Math.cos(a),0,.09*Math.sin(a),.065,.022,.065);
    }
    part(group,ball,lit(0xffd65c,.5),0,.02,0,.05);
  },
  fungi(group: THREE.Object3D,color: number) {
    part(group,rod,lit(0xf3e6cd,.15),0,-.05,0,.035,.16,.035);
    part(group,new THREE.SphereGeometry(1,14,8,0,TAU,0,Math.PI/2),lit(color,.35),0,.01,0,.13,.11,.13);
  },
  stones(group: THREE.Object3D,color: number) { part(group,ball,lit(color,.25,{roughness:.2}),0,0,0,.14,.075,.11); },
  fossils(group: THREE.Object3D,color: number) {
    for (let i=0;i<22;i++) {
      const a=i*.55, r=.02+i*.0058;
      part(group,ball,lit(color,.25),r*Math.cos(a),r*Math.sin(a),0,.018+i*.0014);
    }
  },
  miners(group: THREE.Object3D,color: number) { part(group,new THREE.DodecahedronGeometry(1),lit(color,.35,{metalness:.5,roughness:.3}),0,0,0,.11); },
  sheds(group: THREE.Object3D,color: number) {
    const curve=new THREE.CatmullRomCurve3([0,1,2,3,4].map(i=>new THREE.Vector3(i*.08-.16,0,.055*(i%2 ? 1 : -1))));
    part(group,new THREE.TubeGeometry(curve,24,.025,7),lit(color,.3,{transparent:true,opacity:.8}));
  },
  lost(group: THREE.Object3D,color: number) {
    const face=part(group,rod,lit(color,.3,{metalness:.7,roughness:.3}),0,0,0,.1,.03,.1);
    face.rotation.x=Math.PI/2;
    part(group,new THREE.TorusGeometry(1,.16,7,16),lit(0xc9974c,.2,{metalness:.8}),0,.12,0,.035);
  },
  night(group: THREE.Object3D,color: number) {
    part(group,ball,glowing(color),0,0,0,.055);
    for (const side of [-1,1]) {
      const wing=part(group,leaf,lit(color,.8,{side:THREE.DoubleSide,transparent:true,opacity:.85}),.075*side,.02,0,.08,.055,1);
      wing.rotation.y=side*.6;
    }
  },
  sky(group: THREE.Object3D,color: number) { part(group,gem,glowing(color),0,0,0,.09,.15,.09); },
};

function glintModel(rarity: number,set: string) {
  const group=new THREE.Group(), color=RARITY_COLORS[rarity] ?? RARITY_COLORS[0]!;
  const thing=new THREE.Group();
  (shapes[set] || shapes.stones!)(thing,color);
  thing.scale.setScalar(1.25+rarity*.12);
  group.add(thing);
  const halo=part(group,ring,glowing(color,.55),0,.04,0,.34+rarity*.05);
  halo.rotation.x=-Math.PI/2;
  let beam=null;
  if (rarity>=1) {
    beam=part(group,new THREE.CylinderGeometry(.03+.018*rarity,.09+.03*rarity,1,10,1,true),
      new THREE.MeshBasicMaterial({color,transparent:true,opacity:.1+.05*rarity,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}));
    beam.scale.y=1.2+rarity*1.6;
    beam.position.y=beam.scale.y/2;
  }
  return {group,thing,halo,beam};
}

// ---- Companions ----

function wingPair(group: THREE.Object3D,color: number,span: number,depth: number,y=0,opacity=1) {
  return [-1,1].map(side=>{
    const hinge=new THREE.Group();
    hinge.position.y=y;
    const wing=part(hinge,leaf,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,transparent:opacity<1,opacity,emissive:color,emissiveIntensity:.15}),side*span*.55,0,0,span*.55,depth,1);
    wing.rotation.x=-Math.PI/2;
    group.add(hinge);
    return {hinge,side};
  });
}
function bird(color: number,belly: number,beak: number,size: number) {
  const group=new THREE.Group();
  part(group,ball,lit(color),0,0,0,.09,.08,.15);
  part(group,ball,lit(belly),0,-.025,.03,.07,.06,.1);
  part(group,ball,lit(color),0,.06,.14,.062);
  const bill=part(group,cone,lit(beak),0,.055,.225,.02,.035,.02);
  bill.rotation.x=Math.PI/2;
  for (const side of [-1,1]) part(group,ball,glowing(0x111111),.04*side,.075,.178,.011);
  const tail=part(group,leaf,lit(color,0,{side:THREE.DoubleSide}),0,.01,-.19,.05,.09,1);
  tail.rotation.x=-Math.PI/2;
  const wings=wingPair(group,color,.36,.1,.03);
  group.scale.setScalar(size);
  return {group,fly:1.9,side:.75,tick(t: number,moving: boolean) {
    const beat=Math.sin(t*(moving ? 15 : 9))*(moving ? .75 : .5);
    for (const {hinge,side} of wings) hinge.rotation.z=side*beat;
  }};
}
/** A small animal on four legs, seen mostly from behind. */
function beast({color,belly,ears,tail,tip,size}: Record<"color" | "belly" | "ears" | "tail" | "tip" | "size", number>) {
  const group=new THREE.Group(), legs: THREE.Object3D[]=[];
  part(group,ball,lit(color),0,.21,0,.095,.09,.2);
  part(group,ball,lit(belly),0,.17,.05,.07,.06,.14);
  part(group,ball,lit(color),0,.31,.2,.08,.075,.09);
  const nose=part(group,cone,lit(belly),0,.285,.3,.035,.05,.035);
  nose.rotation.x=Math.PI/2;
  part(group,ball,glowing(0x181008),0,.29,.352,.012);
  for (const side of [-1,1]) {
    part(group,cone,lit(color),.045*side,.405,.18,ears,ears*1.4,.02);
    part(group,ball,glowing(0x181008),.036*side,.33,.268,.012);
    for (const z of [-.12,.13]) legs.push(part(group,rod,lit(color),.055*side,.075,z,.02,.15,.02));
  }
  const brush=new THREE.Group();
  brush.position.set(0,.23,-.18);
  part(brush,ball,lit(color),0,0,-.13,tail,tail,.17);
  part(brush,ball,lit(tip),0,0,-.27,tail*.7,tail*.7,.06);
  group.add(brush);
  group.scale.setScalar(size);
  return {group,fly:0,side:.95,tick(t: number,moving: boolean) {
    for (const [i,leg] of legs.entries()) leg.rotation.x=moving ? Math.sin(t*13+(i%3 ? Math.PI : 0))*.65 : 0;
    brush.rotation.y=Math.sin(t*(moving ? 7 : 2.4))*.35;
    group.children[0]!.position.y=.21+(moving ? Math.abs(Math.sin(t*13))*.015 : 0);
  }};
}

const companions: Partial<Record<string, (dot: THREE.Texture) => Companion>>={
  raven:()=>bird(0x23232e,0x31313f,0x51483c,1.25),
  canary:()=>bird(0xffd23c,0xffeb8b,0xf08a35,.8),
  fox:()=>beast({color:0xd9662b,belly:0xf5e6d2,ears:.03,tail:.055,tip:0xf8efe0,size:1.15}),
  packrat:()=>beast({color:0x92785c,belly:0xe5d3b8,ears:.042,tail:.018,tip:0x92785c,size:.78}),
  frog() {
    const group=new THREE.Group(), body=new THREE.Group();
    part(body,ball,lit(0x5fae3f),0,.08,0,.11,.075,.13);
    part(body,ball,lit(0xdcebaa),0,.06,.05,.09,.05,.09);
    for (const side of [-1,1]) {
      part(body,ball,lit(0x5fae3f),.055*side,.145,.07,.035);
      part(body,ball,glowing(0x1b1a0c),.062*side,.155,.095,.016);
      part(body,ball,lit(0x4c9434),.11*side,.05,-.06,.05,.04,.08);
    }
    group.add(body);
    group.scale.setScalar(1.35);
    return {group,fly:0,side:.85,tick(t: number,moving: boolean) {
      const hop=moving ? Math.abs(Math.sin(t*6.5)) : Math.max(0,Math.sin(t*1.1)-.93)*4;
      body.position.y=hop*.27;
      body.rotation.x=-hop*.35;
    }};
  },
  trilobite() {
    const group=new THREE.Group(), plates: THREE.Object3D[]=[];
    for (let i=0;i<8;i++) {
      const wide=.13*Math.sin(.75+i*.3);
      plates.push(part(group,ball,lit(i ? 0x7d6a58 : 0x92785f,.08,{metalness:.3}),0,.05,.13-i*.04,wide,.045,.032));
    }
    for (const side of [-1,1]) part(group,ball,glowing(0x8ff0e0),.06*side,.09,.14,.018);
    group.scale.setScalar(1.5);
    return {group,fly:0,side:.8,tick(t: number,moving: boolean) {
      for (const [i,plate] of plates.entries()) plate.position.y=.05+(moving ? .012 : .003)*Math.sin(t*12-i*.8);
    }};
  },
  noodle() {
    const group=new THREE.Group(), beads: THREE.Object3D[]=[];
    for (let i=0;i<20;i++) beads.push(part(group,ball,lit(i%4<2 ? 0xe8b96a : 0x8a5a2f,.08),0,.04,-.035*i,i ? .034-.0011*i : .046));
    for (const side of [-1,1]) part(group,ball,glowing(0x17120a),.022*side,.065,.03,.009);
    group.scale.setScalar(1.35);
    return {group,fly:0,side:.8,tick(t: number,moving: boolean) {
      for (const [i,bead] of beads.entries()) bead.position.x=Math.sin(t*(moving ? 9 : 2)-i*.55)*.045*Math.min(1,i/4);
    }};
  },
  butterflies() {
    const group=new THREE.Group();
    const flock=[0xff9a3c,0x67b7ff,0xf48bd0].map((color,i)=>{
      const one=new THREE.Group();
      part(one,ball,lit(0x2a2019),0,0,0,.01,.01,.05);
      const wings=wingPair(one,color,.11,.07);
      group.add(one);
      return {one,wings,i};
    });
    return {group,fly:1.25,side:.65,tick(t: number) {
      for (const {one,wings,i} of flock) {
        const a=t*.9+i*2.1;
        one.position.set(.42*Math.cos(a),.2*Math.sin(a*1.7+i),.42*Math.sin(a));
        one.rotation.y=-a;
        for (const {hinge,side} of wings) hinge.rotation.z=side*(.35+.85*Math.sin(t*13+i));
      }
    }};
  },
  fireflies(dot: THREE.Texture) {
    const group=new THREE.Group();
    const lights=Array.from({length:9},()=>{
      const one=new THREE.Sprite(new THREE.SpriteMaterial({map:dot,color:0xd8ff6e,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
      group.add(one);
      return one;
    });
    return {group,fly:1.2,side:.5,tick(t: number) {
      for (const [i,one] of lights.entries()) {
        one.position.set(.6*Math.sin(t*.7+i*2.4),.45*Math.sin(t*.9+i*1.7),.6*Math.cos(t*.6+i*3.1));
        one.scale.setScalar(.07+.07*Math.max(0,Math.sin(t*2.2+i*1.9)));
      }
    }};
  },
  wisp(dot: THREE.Texture) {
    const group=new THREE.Group();
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:dot,color:0xaecbff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
    group.add(halo);
    const star=part(group,gem,glowing(0xffffff),0,0,0,.055,.1,.055);
    return {group,fly:1.65,side:.7,tick(t: number) {
      halo.scale.setScalar(.62+.1*Math.sin(t*3));
      star.rotation.y=t*2;
    }};
  },
};

// ---- Trails of light ----

const steps: Record<string, { colors: number[]; up: number; fall: number; spread: number; size: number; life: number }>={
  petals:{colors:[0xffb7d0,0xffdbe6,0xff8fb4],up:.15,fall:-.35,spread:.5,size:.11,life:2.4},
  embers:{colors:[0xff7a1f,0xffb347,0xff4416],up:.75,fall:.35,spread:.35,size:.09,life:1.5},
  frost:{colors:[0xc6f1ff,0xffffff,0x8fd4ff],up:.1,fall:-.05,spread:.45,size:.1,life:2.2},
  spores:{colors:[0x7dffb0,0x43d98b,0xcaffd9],up:.28,fall:.05,spread:.6,size:.12,life:2.6},
  starlight:{colors:[0xffffff,0xfff0b0,0xbdd2ff],up:1.1,fall:-1.1,spread:.4,size:.12,life:1.7},
  aurora:{colors:[0x5dffc0,0x59b8ff,0xc27bff],up:.9,fall:.1,spread:.25,size:.24,life:1.9},
  storm:{colors:[0x9fc4ff,0xffffff,0x7c6bff],up:.5,fall:-.9,spread:.7,size:.1,life:.6},
  goldleaf:{colors:[0xffd34d,0xffe9a0,0xd99a1e],up:.6,fall:-.6,spread:.55,size:.13,life:2.4},
};

/** One pool of soft lights for every trail, burst, and spark. */
function sparks(scene: THREE.Scene,dot: THREE.Texture) {
  const MOST=700;
  const place=new Float32Array(MOST*3), tint=new Float32Array(MOST*3), size=new Float32Array(MOST);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.BufferAttribute(place,3));
  geometry.setAttribute("tint",new THREE.BufferAttribute(tint,3));
  geometry.setAttribute("size",new THREE.BufferAttribute(size,1));
  const points=new THREE.Points(geometry,new THREE.ShaderMaterial({
    uniforms:{dot:{value:dot},scale:{value:700}},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:"attribute vec3 tint;attribute float size;uniform float scale;varying vec3 c;void main(){c=tint;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(90.,size*scale/max(.2,-p.z));gl_Position=projectionMatrix*p;}",
    fragmentShader:"uniform sampler2D dot;varying vec3 c;void main(){gl_FragColor=vec4(c*texture2D(dot,gl_PointCoord).a,1.);}",
  }));
  points.frustumCulled=false;
  scene.add(points);
  const live=Array.from({length:MOST},()=>({left:0} as Spark));
  const color=new THREE.Color();
  let next=0;
  return {
    points,
    add(x: number,y: number,z: number,vx: number,vy: number,vz: number,fall: number,hex: number,scale: number,life: number) {
      const one=live[next]!;
      next=(next+1)%MOST;
      color.set(hex);
      Object.assign(one,{x,y,z,vx,vy,vz,fall,scale,life,left:life,r:color.r,g:color.g,b:color.b});
    },
    burst(x: number,y: number,z: number,hex: number,count=26,speed=1.8) {
      for (let i=0;i<count;i++) {
        const a=Math.random()*TAU, lift=Math.random();
        this.add(x,y,z,Math.cos(a)*speed*(1-lift*.6),speed*lift*1.3,Math.sin(a)*speed*(1-lift*.6),-1.8,hex,.13,.7+Math.random()*.6);
      }
    },
    tick(dt: number) {
      for (const [i,one] of live.entries()) {
        one.left-=dt;
        if (one.left<=0) { size[i]=0; continue; }
        one.vy+=one.fall*dt;
        one.x+=one.vx*dt; one.y+=one.vy*dt; one.z+=one.vz*dt;
        const fade=Math.min(1,one.left/one.life*1.6);
        place.set([one.x,one.y,one.z],i*3);
        tint.set([one.r*fade,one.g*fade,one.b*fade],i*3);
        size[i]=one.scale;
      }
      for (const name of ["position","tint","size"]) geometry.attributes[name]!.needsUpdate=true;
    },
  };
}

// ---- Great events ----

/** Light that gathers at the edges, so a body reads as mist and not as glass. */
const spirit=()=>new THREE.ShaderMaterial({
  transparent:true,blending:THREE.AdditiveBlending,uniforms:{time:{value:0}},
  vertexShader:`varying vec3 n;varying vec3 v;varying float h;void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);
    h=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform float time;varying vec3 n;varying vec3 v;varying float h;void main(){
    float rim=pow(1.-abs(dot(normalize(n),normalize(v))),1.7);
    float drift=.8+.2*sin(h*7.-time*2.3);
    gl_FragColor=vec4(mix(vec3(.16,.42,.75),vec3(.8,.97,1.),rim)*(.16+1.15*rim)*drift,1.);}`,
});
/** A tube through points whose width is given at each of them. */
function limb(points: number[][],widths: number[],material: THREE.Material,flat=1) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as Spot)));
  const rings=points.length*7, sides=12, geometry=new THREE.TubeGeometry(curve,rings,1,sides);
  const at=geometry.attributes.position as THREE.BufferAttribute, center=new THREE.Vector3(), point=new THREE.Vector3();
  for (let i=0;i<=rings;i++) {
    const t=i/rings*(widths.length-1), k=Math.min(widths.length-2,Math.floor(t));
    const width=THREE.MathUtils.lerp(widths[k]!,widths[k+1]!,THREE.MathUtils.smoothstep(t-k,0,1));
    curve.getPointAt(i/rings,center);
    for (let s=0;s<=sides;s++) {
      const index=i*(sides+1)+s;
      point.fromBufferAttribute(at,index).sub(center).multiplyScalar(width);
      at.setXYZ(index,center.x+point.x*flat,center.y+point.y,center.z+point.z);
    }
  }
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry,material);
}
function stagModel() {
  const group=new THREE.Group(), legs=[], ghost=spirit();
  // Rump, back, chest, neck, and head in one line, so there are no joints.
  group.add(limb([[0,1.18,-.82],[0,1.28,-.55],[0,1.24,-.1],[0,1.22,.38],[0,1.5,.66],[0,1.88,.84],[0,2.08,.98],[0,2.02,1.2],[0,1.93,1.38]],
    [.05,.27,.25,.31,.2,.13,.135,.085,.045],ghost,.78));
  group.add(limb([[0,1.3,-.78],[0,1.36,-.92],[0,1.22,-1]],[.05,.065,.01],ghost));
  for (const side of [-1,1]) {
    for (const front of [0,1]) {
      const hip=new THREE.Group();
      hip.position.set(.15*side,1.12,front ? .4 : -.56);
      hip.add(limb(front ? [[0,.1,0],[0,-.32,.03],[0,-.62,0],[0,-1.02,.02],[0,-1.12,.07]] : [[0,.14,0],[0,-.24,.06],[0,-.55,-.13],[0,-1.02,-.03],[0,-1.12,.03]],
        front ? [.13,.075,.045,.032,.042] : [.2,.12,.05,.033,.042],ghost));
      group.add(hip);
      legs.push(hip);
    }
    group.add(limb([[.05*side,2.14,.93],[.22*side,2.36,.78],[.42*side,2.62,.76],[.43*side,2.95,.92],[.31*side,3.16,1.06]],[.032,.028,.024,.017,.004],ghost));
    for (const [from,to] of [[[.2,2.34,.79],[.24,2.58,1.02]],[[.4,2.6,.76],[.58,2.86,.7]],[[.44,2.86,.88],[.6,3.1,.92]]] as [Spot, Spot][])
      group.add(limb([from,from.map((v,i)=>(v+to[i]!)/2+(i===2 ? .03 : 0)),to].map(([x,y,z])=>[x!*side,y!,z!]),[.021,.016,.003],ghost));
    group.add(limb([[.07*side,2.12,.92],[.17*side,2.2,.88],[.25*side,2.2,.86]],[.02,.042,.004],ghost));
    part(group,ball,glowing(0xffffff),.075*side,2.08,1.1,.016);
  }
  return {group,legs,ghost};
}

function thunderModel() {
  const group=new THREE.Group();
  const points=[];
  for (let i=0;i<=80;i++) {
    const a=i*.235, r=2.5-1.15*i/80;
    points.push(new THREE.Vector3(r*Math.cos(a),.36+i*.0125,r*Math.sin(a)));
  }
  const canvas=document.createElement("canvas");
  canvas.width=256; canvas.height=64;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#6b4a30"; ctx.fillRect(0,0,256,64);
  for (const [color,r] of [["#e8c98c",27],["#2c1b12",22],["#93653a",11]] as const) {
    ctx.fillStyle=color;
    for (let x=32;x<256;x+=64) { ctx.beginPath(); ctx.moveTo(x-r-5,32); ctx.lineTo(x,32-r); ctx.lineTo(x+r+5,32); ctx.lineTo(x,32+r); ctx.fill(); }
  }
  const skin=new THREE.CanvasTexture(canvas);
  skin.colorSpace=THREE.SRGBColorSpace;
  skin.wrapS=skin.wrapT=THREE.RepeatWrapping;
  skin.repeat.set(16,2);
  const hide=new THREE.MeshStandardMaterial({map:skin,roughness:.5});
  part(group,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),260,.4,14),hide).castShadow=true;
  // The neck and head rise from the middle and follow whoever is near.
  const neck=new THREE.Group();
  const rise=new THREE.CatmullRomCurve3([[1.2,1.1,0],[.5,1.5,-.6],[-.2,2.1,-.5],[0,2.9,.1],[0,3.05,.8]].map(p=>new THREE.Vector3(...p as Spot)));
  part(neck,new THREE.TubeGeometry(rise,60,.3,12),hide).castShadow=true;
  const head=new THREE.Group();
  head.position.set(0,3.08,1);
  const face=lit(0x7a5535);
  part(head,ball,face,0,.05,.1,.46,.27,.6).castShadow=true;
  part(head,ball,face,0,0,.55,.27,.19,.34);
  const jaw=part(head,ball,lit(0xe8c98c),0,-.17,.35,.3,.09,.5);
  for (const side of [-1,1]) {
    part(head,ball,glowing(0xffb22e),.3*side,.17,.4,.075);
    part(head,ball,glowing(0x120805),.335*side,.175,.445,.03,.07,.03);
    const fang=part(head,cone,lit(0xfff6e0),.12*side,-.27,.72,.03,.12,.03);
    fang.rotation.x=Math.PI;
  }
  neck.add(head);
  group.add(neck);
  const rattle=new THREE.Group();
  for (let i=0;i<8;i++) part(rattle,ball,lit(0xd9bd84),0,.2*i,0,.2-.013*i,.12,.2-.013*i);
  rattle.position.set(2.75,.55,.3);
  group.add(rattle);
  return {group,neck,head,jaw,rattle};
}

/** `ground` gives the height to stand on at a point. */
export function createMarvels(scene: THREE.Scene,{sun,ambient,renderer,lamp,ground,still}: Stage) {
  const dot=softDot();
  const pool=sparks(scene,dot);
  const glints=new Map<number, Glint>(), pets=new Map<string, Pet>(), motes=new Map<number, Mote>(), tells=new Map<string, Tell>();
  const world=new THREE.Group();
  scene.add(world);
  let event: GreatEvent | null=null, sky: number | null=null, omenGlow=0;
  const tint=new THREE.Color();

  const stars=new THREE.Points(new THREE.BufferGeometry(),
    new THREE.PointsMaterial({color:0xffffff,size:1.7,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false,map:dot}));
  {
    const spots=[];
    for (let i=0;i<900;i++) {
      const a=Math.random()*TAU, up=Math.asin(.06+.94*Math.random());
      spots.push(150*Math.cos(up)*Math.cos(a),150*Math.sin(up),150*Math.cos(up)*Math.sin(a));
    }
    stars.geometry.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    stars.frustumCulled=false;
    scene.add(stars);
  }
  const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:dot,color:0xe8efff,transparent:true,opacity:0,depthWrite:false,fog:false}));
  moon.scale.setScalar(15);
  scene.add(moon);

  function drop<K, T extends { group: THREE.Group }>(map: Map<K, T>,id: K,burst?: number) {
    const one=map.get(id)!;
    if (burst!=null) pool.burst(one.group.position.x,one.group.position.y+.4,one.group.position.z,burst);
    one.group.removeFromParent();
    one.group.traverse(node=>{ if ((node as THREE.Mesh).material && (node as THREE.Mesh).isMesh) ((node as THREE.Mesh).material as THREE.Material).dispose(); });
    map.delete(id);
  }

  function drawGlints(you: You,frame: number) {
    const seen=new Set<number>();
    for (const [id,x,z,rarity,set] of you.legend?.glints || []) {
      seen.add(id);
      let one=glints.get(id);
      if (!one) {
        one={...glintModel(rarity,set),rarity};
        one.group.position.set(x,ground(x,z),z);
        world.add(one.group);
        glints.set(id,one);
      }
      const t=still ? 0 : frame+id;
      one.thing.position.y=.42+.06*Math.sin(t*2.1);
      one.thing.rotation.y=t*1.4;
      one.halo.scale.setScalar((.34+rarity*.05)*(1+.1*Math.sin(t*3)));
      if (rarity>=2 && !still && Math.random()<.05*rarity)
        pool.add(x+(Math.random()-.5)*.5,one.group.position.y+.2,z+(Math.random()-.5)*.5,0,.5,0,0,RARITY_COLORS[rarity],.07,1.2);
    }
    for (const [id,one] of [...glints]) if (!seen.has(id)) {
      // One that vanished underfoot was picked up.
      const near=Math.hypot(one.group.position.x-you.x,one.group.position.z-you.z)<4.5;
      drop(glints,id,near ? RARITY_COLORS[one.rarity] : undefined);
    }
  }

  function drawCompany(people: Person[],at: (id: string) => Placed | null | undefined,dt: number,frame: number) {
    const seen=new Set<string>();
    for (const person of people) {
      const flair=person.flair, spot=at(person.id);
      if (!flair || !spot || person.hidden || person.hollow || person.carriedBy) continue;
      const past=pets.get(person.id)?.last;
      const speed=past ? Math.hypot(spot.x-past.x,spot.z-past.z)/Math.max(dt,.001) : 0;
      const make=companions[flair.pet];
      let one: Pet | null | undefined=pets.get(person.id);
      if (one && one.pet!==flair.pet) { drop(pets,person.id); one=null; }
      if (!one) {
        const model=make ? make(dot) : {group:new THREE.Group(),fly:0,side:0,tick() {}};
        one={...model,pet:flair.pet,heading:spot.heading,x:spot.x,z:spot.z,due:0};
        world.add(one.group);
        pets.set(person.id,one);
      }
      seen.add(person.id);
      one.last={x:spot.x,z:spot.z};
      if (make) {
        // It trots a little behind and to the side, and takes its time.
        const side=one.side, back=person.role==="snake" ? .5 : .25;
        const wantX=spot.x-Math.sin(spot.heading)*back+Math.cos(spot.heading)*side;
        const wantZ=spot.z-Math.cos(spot.heading)*back-Math.sin(spot.heading)*side;
        if (Math.hypot(wantX-one.x,wantZ-one.z)>9) { one.x=wantX; one.z=wantZ; }
        const ease=1-Math.exp(-dt*11), dx=(wantX-one.x)*ease, dz=(wantZ-one.z)*ease;
        const pace=Math.hypot(dx,dz)/Math.max(dt,.001);
        one.x+=dx; one.z+=dz;
        const face=pace>.3 ? Math.atan2(dx,dz) : spot.heading;
        one.heading+=Math.atan2(Math.sin(face-one.heading),Math.cos(face-one.heading))*Math.min(1,dt*7);
        const low=person.role==="snake" ? .55 : 1;
        one.group.position.set(one.x,ground(one.x,one.z)+one.fly*low+(one.fly && !still ? .09*Math.sin(frame*2.2) : .01),one.z);
        one.group.rotation.y=one.heading;
        one.tick(still ? 0 : frame,pace>.35);
      }
      const trail=steps[flair.trail];
      if (trail && !still && speed>.6 && speed<30) {
        one.due-=dt;
        while (one.due<=0) {
          one.due+=.035;
          const far=()=>(Math.random()-.5)*trail.spread;
          pool.add(spot.x+far(),ground(spot.x,spot.z)+.12+Math.random()*(person.role==="snake" ? .15 : .7),spot.z+far(),
            far()*.6,trail.up*(.5+Math.random()*.6),far()*.6,trail.fall,trail.colors[Math.floor(Math.random()*3)]!,trail.size,trail.life);
        }
      }
    }
    for (const id of [...pets.keys()]) if (!seen.has(id)) drop(pets,id);
  }

  function drawOmen(omen: Omen | null | undefined,you: You,dt: number,frame: number) {
    if (event && event.kind!==omen?.kind) {
      event.model?.group.removeFromParent();
      for (const id of [...motes.keys()]) drop(motes,id);
      for (const id of [...tells.keys()]) drop(tells,id);
      event=null;
    }
    omenGlow+=((omen ? 1 : 0)-omenGlow)*Math.min(1,dt*.8);
    if (!omen) return;
    if (!event) {
      event={kind:omen.kind,x:omen.x,z:omen.z,heading:0,
        model:omen.kind==="stag" ? stagModel() : omen.kind==="thunder" ? thunderModel() : null};
      if (event.model) world.add(event.model.group);
    }
    const {model}=event as GreatEvent & {model: Stag & Thunder};
    if (omen.kind==="stag") {
      const dx=omen.x-event.x, dz=omen.z-event.z, away=Math.hypot(dx,dz);
      const ease=away>12 ? 1 : 1-Math.exp(-dt*3.5);
      event.x+=dx*ease; event.z+=dz*ease;
      if (away>.08) event.heading+=Math.atan2(Math.sin(Math.atan2(dx,dz)-event.heading),Math.cos(Math.atan2(dx,dz)-event.heading))*Math.min(1,dt*3);
      model.group.position.set(event.x,ground(event.x,event.z),event.z);
      model.group.rotation.y=event.heading;
      model.ghost.uniforms.time!.value=still ? 0 : frame;
      for (const [i,leg] of model.legs.entries()) leg.rotation.x=away>.08 && !still ? .42*Math.sin(frame*5+(i%3 ? Math.PI : 0)) : 0;
      if (!still && Math.random()<.5) pool.add(event.x+(Math.random()-.5)*1.4,model.group.position.y+Math.random()*2.4,event.z+(Math.random()-.5)*1.4,0,.35,0,.1,0x9fdcff,.13,1.8);
    }
    if (omen.kind==="thunder") {
      model.group.position.set(omen.x,ground(omen.x,omen.z),omen.z);
      const face=Math.atan2(you.x-omen.x,you.z-omen.z);
      event.heading+=Math.atan2(Math.sin(face-event.heading),Math.cos(face-event.heading))*Math.min(1,dt*2.5);
      model.neck.rotation.y=event.heading;
      const strike=omen.tells.length ? 1 : 0;
      event.lean=(event.lean || 0)+(strike-(event.lean || 0))*Math.min(1,dt*6);
      model.head.rotation.x=.18*Math.sin(frame*1.1)*(still ? 0 : 1)+.35*event.lean;
      model.head.position.z=1+.45*event.lean;
      model.jaw.rotation.x=.65*event.lean;
      model.rattle.rotation.z=still ? 0 : .13*Math.sin(frame*46);
    }
    const seen=new Set<number>();
    for (const [id,x,z,wait] of omen.motes) {
      seen.add(id);
      let one=motes.get(id);
      if (!one) {
        const group=new THREE.Group(), hot=omen.kind==="starfall" ? 0xbfd8ff : omen.kind==="thunder" ? 0xffc64a : 0xff9d2e;
        const body=part(group,omen.kind==="rush" ? ball : gem,omen.kind==="thunder" ? lit(hot,.7,{metalness:.8,roughness:.25}) : glowing(hot),0,.35,0,
          omen.kind==="thunder" ? .24 : .13,omen.kind==="thunder" ? .05 : .2,omen.kind==="thunder" ? .19 : .13);
        const beam=part(group,new THREE.CylinderGeometry(.05,.22,5,10,1,true),
          new THREE.MeshBasicMaterial({color:hot,transparent:true,opacity:.2,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}),0,2.5,0);
        one={group,body,beam,hot,lands:performance.now()+wait,fallen:wait<=0};
        group.position.set(x,ground(x,z),z);
        world.add(group);
        motes.set(id,one);
      }
      const left=(one.lands-performance.now())/1000;
      if (left>0) {
        // Falling: a bright head, with the spark pool as its tail.
        one.body.position.set(left*9,.35+left*17,left*4);
        one.beam.visible=false;
        if (!still) for (let i=0;i<3;i++) pool.add(x+one.body.position.x,one.group.position.y+one.body.position.y,z+one.body.position.z,(Math.random()-.5),1.5,(Math.random()-.5),0,one.hot,.4,.7);
      } else {
        if (!one.fallen) { one.fallen=true; pool.burst(x,one.group.position.y+.3,z,one.hot,60,4); }
        one.beam.visible=true;
        one.body.position.set(0,.4+(still ? 0 : .07*Math.sin(frame*2.4+id)),0);
        one.body.rotation.y=still ? 0 : frame*1.8;
      }
    }
    for (const [id,one] of [...motes]) if (!seen.has(id)) drop(motes,id,one.hot);
    const aimed=new Set<string>();
    for (const [x,z,wait] of omen.tells) {
      const id=x+","+z;
      aimed.add(id);
      let one=tells.get(id);
      if (!one) {
        const group=new THREE.Group();
        const edge=part(group,ring,glowing(0xff3b1f,.9),0,.07,0,1.45), fill=part(group,disk,glowing(0xff3b1f,.35),0,.06,0,.1);
        edge.rotation.x=fill.rotation.x=-Math.PI/2;
        one={group,fill,hits:performance.now()+wait};
        group.position.set(x,ground(x,z)+.05,z);
        world.add(group);
        tells.set(id,one);
      }
      one.fill.scale.setScalar(1.45*Math.max(.05,1-(one.hits-performance.now())/1050));
    }
    for (const id of [...tells.keys()]) if (!aimed.has(id)) drop(tells,id,0xff6a3a);
  }

  // The hours of the trail's day: light, fog, and how dark it is.
  const hours=[
    [0,   0xffc08a,2.0,0xffd0a8,.95,.55,1.0],
    [.08, 0xffd791,3.05,0xffe5bf,1.25,1,1.08],
    [.52, 0xffd791,3.05,0xffe5bf,1.25,1,1.08],
    [.64, 0xff8f4d,2.6,0xf6a877,1.0,.7,1.05],
    [.72, 0x7d8fd6,.95,0x2a3354,.62,.1,1.0],
    [.93, 0x8fa4e8,1.0,0x1d2847,.6,.07,1.0],
    [1,   0xffc08a,2.0,0xffd0a8,.95,.55,1.0],
  ].map(([at,light,strength,fog,fill,back,exposure]: number[])=>({at:at!,light:new THREE.Color(light),strength:strength!,fog:new THREE.Color(fog),fill:fill!,back:back!,exposure:exposure!}));
  function paintSky(you: You,phase: number | null | undefined,focus: THREE.Vector3,dt: number,outside: boolean) {
    sky=sky==null ? phase! : sky;
    if (phase!=null) {
      const gap=phase-sky!;
      sky=Math.abs(gap)>.02 ? phase : sky!+gap*Math.min(1,dt);
    }
    const i=Math.max(1,hours.findIndex(hour=>hour.at>=(sky ?? .3))), a=hours[i-1]!, b=hours[i]!;
    const t=THREE.MathUtils.smoothstep((sky ?? .3),a.at,b.at), mix=(x: number,y: number)=>x+(y-x)*t;
    const dark=1-Math.min(1,(mix(a.back,b.back)-.07)/.5);
    const stage=outside ? dark : 0;
    stars.material.opacity=.9*Math.max(0,dark);
    moon.material.opacity=.95*Math.max(0,dark);
    stars.visible=moon.visible=outside && dark>.02;
    stars.position.set(focus.x,0,focus.z);
    moon.position.set(focus.x+92,64,focus.z-62);
    if (!outside) {
      scene.backgroundIntensity=1;
      scene.environmentIntensity=1;
      renderer.toneMappingExposure=1.08;
      sun.color.set(0xffd791);
      return;
    }
    sun.color.copy(a.light).lerp(b.light,t);
    sun.intensity=mix(a.strength,b.strength);
    ambient.intensity=mix(a.fill,b.fill);
    renderer.toneMappingExposure=mix(a.exposure,b.exposure);
    scene.backgroundIntensity=mix(a.back,b.back);
    scene.environmentIntensity=.25+.75*mix(a.back,b.back);
    if ((scene.fog as THREE.Fog).far>30) {
      (scene.fog as THREE.Fog).color.copy(a.fog).lerp(b.fog,t);
      if (omenGlow>.01 && event) (scene.fog as THREE.Fog).color.lerp(tint.set(event.kind==="thunder" ? 0x8a4a5e : event.kind==="rush" ? 0xd08a30 : 0x5d6bb8),.32*omenGlow);
    }
    // A hiker carries a lantern after dark. A snake sees by its own means.
    if (lamp.intensity===0 && stage>.05) {
      lamp.position.set(focus.x,focus.y+.7,focus.z);
      lamp.intensity=(you.role==="snake" ? 1.6 : 5.5)*stage;
    }
  }

  /** Everyone's last change of form that was shown. */
  const morphs=new Map<string, number>();
  function drawMorphs(people: Person[]) {
    for (const {id,x,z,morphedAt} of people) {
      if (!morphedAt || morphs.get(id)===morphedAt) continue;
      morphs.set(id,morphedAt);
      // Someone seen for the first time may have changed long ago.
      if (still || Date.now()-morphedAt>2500) continue;
      for (const [height,color,count] of [[.15,0xffd58c,46],[.8,0xffb656,40],[1.4,0xa6ffc6,26]] as const)
        pool.burst(x,ground(x,z)+height,z,color,count,2.2);
    }
  }

  return {
    /** `at` gives where a player is drawn, and which way they face. */
    update({you,view,at,dt,frame,focus,outside}: {you: You, view: View, at: (id: string) => Placed | null | undefined, dt: number, frame: number, focus: THREE.Vector3, outside: boolean}) {
      world.visible=true;
      drawGlints(you,frame);
      const people: Person[]=[{...you,self:true},...(view.hikers || []),...(view.snakes || []).filter(snake=>snake.id!==you.id).map(snake=>({...snake,role:"snake"}))];
      drawCompany(people,at,dt,frame);
      drawMorphs(people);
      drawOmen(outside ? view.omen : null,you,dt,frame);
      paintSky(you,view.sky,focus,dt,outside);
      pool.points.material.uniforms.scale!.value=renderer.domElement.height;
      pool.tick(dt);
    },
  };
}
