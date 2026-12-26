// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The breath-pod. When the forest breathes in, clean air comes down, and this
// plant keeps some of it for the night. Its pods are made as a lantern flower
// is, of five sheets of skin between five ribs. Full ones pull at their stalks
// like balloons. An empty one hangs its head, and is all wrinkles.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rework } from "../../rework.ts";
import { blade, leafy, POD, stalk, tinted } from "../leaf.ts";
import { rise, speck } from "../painter.ts";
import type { Source } from "../painter.ts";
import { lump } from "../props.ts";
import { clad, surface } from "../surfaces.ts";
import { cutOut, letThrough } from "../thin.ts";

const STEMS=[{long:1.5,turn:.4},{long:1.95,turn:2.5},{long:2.35,turn:4.6}] as const;
/** Each stalk bends in this many places, and its pod turns on the end of it. */
const JOINTS=5, BONES=JOINTS+1;
const GORES=5, WIDE=.37, TALL=.92;
/** How far each joint leans out, one on top of the other, while a pod is full and once it is empty. */
const PULLS=[.32,-.03,-.09,-.11,-.09,0], HANGS=[.36,.1,.22,.38,.6,.95];
/** From here on, in meters, nobody can see the difference. */
const FAR=17;

/** Every vertex goes with one bone, or with the two that it is between. */
function boned(shape: THREE.BufferGeometry,bone: (y: number) => [number, number, number]) {
  const plain=shape.index ? shape.toNonIndexed() : shape, at=plain.attributes.position!, which=new Uint16Array(4*at.count), much=new Float32Array(4*at.count);
  for (let i=0;i<at.count;i++) { const [a,b,share]=bone(at.getY(i)); which.set([a,b,0,0],4*i); much.set([1-share,share,0,0],4*i); }
  plain.setAttribute("skinIndex",new THREE.BufferAttribute(which,4));
  plain.setAttribute("skinWeight",new THREE.BufferAttribute(much,4));
  return plain;
}
const boneOf=(stem: number,joint: number)=>1+stem*BONES+joint;

/** Everything but the skin of the pods, with its stalks straight up. */
function plant(fine: boolean) {
  const all: THREE.BufferGeometry[]=[], still=()=>[0,0,0] as [number, number, number];
  const add=(shape: THREE.BufferGeometry,bone: (y: number) => [number, number, number]=still)=>all.push(boned(shape,bone));
  // It holds on to the ground with its toes.
  for (let i=0;i<6;i++) {
    const turn=i*1.05+.4*speck(i,1), out=.42+.22*speck(i,2), x=Math.sin(turn), z=Math.cos(turn);
    add(stalk([[x*.02,.13,z*.02],[x*.13,.1,z*.13],[x*out*.62,.03,z*out*.62],[x*out,-.09,z*out]],.07,.03,{around:fine ? 6 : 4,steps:fine ? 7 : 3,color:0x9a7a52}));
  }
  // A ring of broad leaves, the older ones lower.
  for (let i=0;i<(fine ? 9 : 7);i++) {
    const old=i%3, shape=blade({wide:.36+.07*old,long:.72+.17*old,up:1.15-.36*old,arch:1.15+.2*old,fold:.42,parts:fine ? [4,6] : [2,3],color:new THREE.Color(0x8cc070).lerp(new THREE.Color(0xf0c878),.42*old*speck(i,5))});
    add(shape.translate(0,.12,.05).rotateY(i*2.4+.3));
  }
  STEMS.forEach(({long,turn},s)=>{
    const seg=long/JOINTS, along=(y: number): [number, number, number]=>{
      const n=Math.min(JOINTS-1,Math.max(0,Math.floor(y/seg))), into=y/seg-n;
      // Near a joint, half of each.
      return into<.5 && n>0 ? [boneOf(s,n),boneOf(s,n-1),.5-into] : into>=.5 && n<JOINTS-1 ? [boneOf(s,n),boneOf(s,n+1),into-.5] : [boneOf(s,n),0,0];
    };
    const placed=(shape: THREE.BufferGeometry)=>shape.rotateY(turn).translate(.07*Math.sin(turn),.12,.07*Math.cos(turn)), end=()=>[boneOf(s,JOINTS),0,0] as [number, number, number];
    const line=Array.from({length:9},(_,i)=>[.012*Math.sin(i*1.9+s),long*i/8,.014*Math.cos(i*2.3+s)] as [number, number, number]);
    add(placed(stalk(line,.034,.017,{around:fine ? 7 : 4,steps:fine ? 20 : 8,color:0xd2dca0})),y=>along(y-.12));
    // A leaf at two of the joints, on opposite sides.
    for (const [n,share] of [[0,.36],[1,.63]] as const) {
      const lies=long*share, one=blade({wide:.17-.03*n,long:.4-.06*n,up:.95,arch:1.25,fold:.4,parts:fine ? [2,4] : [2,2],color:0x98c878});
      add(placed(one.translate(0,0,.015).rotateY(n*2.7+s).translate(0,lies,0)),()=>along(lies));
    }
    // The five small leaves that hold a pod, and what glows inside it.
    for (let i=0;i<GORES;i++) add(placed(blade({wide:.15,long:.3,up:.42,arch:-.95,fold:-.25,parts:fine ? [2,4] : [1,2],color:0xa8cf8a}).translate(0,0,.012).rotateY((i+.5)*2*Math.PI/GORES).translate(0,long-.012,0)),end);
    add(placed(stalk([[0,long,0],[.012,long+.16,0],[0,long+.33,.01]],.02,.012,{around:5,steps:4,color:0xe8d8a0})),end);
    for (let i=0;i<(fine ? 8 : 4);i++) {
      const round=i*2.4, high=.15+.03*i, out=.052*(1-.05*i);
      add(placed(tinted(lump(.044,i+7*s,.18,fine ? 1 : 0).scale(1,1.35,1),0xffca78,1.3).rotateZ(-.6).translate(out,0,0).rotateY(round).translate(0,long+high,0)),end);
    }
  });
  // What has no place in the picture takes the color of a stalk.
  return mergeGeometries(all.map(one=>{ if (!one.attributes.uv) one.setAttribute("uv",new THREE.BufferAttribute(new Float32Array(2*one.attributes.position!.count).map((_,i)=>i%2 ? .25 : .87),2)); return one; }));
}

/** How wide a pod is, from its stalk at 0 to its lips at 1. */
const width=(v: number)=>.03+WIDE*Math.sin(Math.PI*Math.min(1,v/.93)**.74)**.8*(1-.25*v)+.075*rise(.92,1,v);
/** A point of its skin. Empty, it falls in between its ribs, and every fold shows. */
function skinAt(turn: number,v: number,empty: number) {
  const rib=Math.abs(Math.cos(turn*GORES/2)), between=1-rib**1.6;
  const full=width(v)*(.9+.17*between), lips=rise(.88,.95,v);
  const fallen=(.02+.42*width(v))*(1.12-.62*between+.16*Math.sin(turn*15+v*9)*(1-lips))*(1+.13*Math.sin(v*34+turn*GORES));
  const out=full+(fallen-full)*empty, high=TALL*v*(1-.2*empty)+.02*empty*Math.sin(turn*10+v*17)*Math.sin(Math.PI*v);
  return new THREE.Vector3(out*Math.sin(turn),high,out*Math.cos(turn));
}
/** The skin of all three pods, full, and how it changes until they are empty. */
function skins(fine: boolean) {
  const spots: number[]=[], ways: number[]=[], places: number[]=[], moves: number[]=[], bends: number[]=[], bones: number[]=[], shares: number[]=[], faces: number[]=[];
  const [across,up]=fine ? [8,22] : [4,9], [x,y,w,h]=POD, a=new THREE.Vector3(), b=new THREE.Vector3(), tiny=.004;
  const way=(turn: number,v: number,empty: number)=>{
    const here=skinAt(turn,v,empty);
    a.copy(skinAt(turn+tiny,v,empty)).sub(here);
    b.copy(skinAt(turn,v+tiny,empty)).sub(here);
    return new THREE.Vector3().crossVectors(a,b).multiplyScalar(-1).normalize();
  };
  STEMS.forEach(({long,turn: way_},s)=>{
    const low=new THREE.Vector3(.07*Math.sin(way_),.12+long,.07*Math.cos(way_));
    for (let g=0;g<GORES;g++) {
      const first=spots.length/3;
      for (let j=0;j<=up;j++) for (let i=0;i<=across;i++) {
        // More of them where it curves most.
        const v=.996*(j/up)**(j<up/2 ? 1.15 : 1), turn=(g+i/across)*2*Math.PI/GORES, full=skinAt(turn,v,0), empty=skinAt(turn,v,1), n0=way(turn,v,0), n1=way(turn,v,1);
        empty.sub(full); n1.sub(n0);
        full.add(low);
        spots.push(full.x,full.y,full.z); ways.push(n0.x,n0.y,n0.z);
        moves.push(empty.x,empty.y,empty.z); bends.push(n1.x,n1.y,n1.z);
        places.push(x+w*(.015+.97*i/across),y+h*(.005+.99*v));
        bones.push(boneOf(s,JOINTS),0,0,0); shares.push(1,0,0,0);
        if (i<across && j<up) { const n=first+j*(across+1)+i, over=n+across+1; faces.push(n,n+1,over, n+1,over+1,over); }
      }
    }
  });
  const shape=new THREE.BufferGeometry(), three=(list: number[])=>new THREE.Float32BufferAttribute(list,3);
  shape.setAttribute("position",three(spots));
  shape.setAttribute("normal",three(ways));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(places,2));
  shape.setAttribute("skinIndex",new THREE.Uint16BufferAttribute(bones,4));
  shape.setAttribute("skinWeight",new THREE.Float32BufferAttribute(shares,4));
  shape.morphAttributes.position=[three(moves)];
  shape.morphAttributes.normal=[three(bends)];
  shape.morphTargetsRelative=true;
  shape.setIndex(faces);
  return shape;
}

/** Skin that light goes through, thickest where it is seen from the side. Low down it takes the color of the seeds. */
const skin=()=>clad("plume-leaf-cut","pod",map=>letThrough(rework(cutOut(
  new THREE.MeshStandardMaterial({map,normalMap:surface("plume-leaf-bump"),normalScale:new THREE.Vector2(1.3,1.3),color:0xa6d49a,roughness:.32,transparent:true,depthWrite:false,side:THREE.DoubleSide})),
"pod",shader=>{
  shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    float side_=1.-abs(dot(normal,normalize(vViewPosition))), up_=vMapUv.y;
    diffuseColor.a=clamp(diffuseColor.a+.5*side_*side_,0.,1.);
    totalEmissiveRadiance+=vec3(1.,.74,.34)*.5*exp(-pow((up_-.24)/.15,2.))*(.2+.8*diffuseColor.rgb)+diffuseColor.rgb*(.03+.14*side_);`);
}),{color:0xc4f09a,much:.42,share:"plume-leaf-share",both:.25}));

let shapes: { plant: THREE.BufferGeometry[]; skins: THREE.BufferGeometry[] } | undefined;

// No picture on the website yet: plume-pod. See NOT_YET in tools/pictures/shots.mjs.
export function breathPod(): Source {
  shapes ??= {plant:[plant(true),plant(false)],skins:[skins(true),skins(false)]};
  const object=new THREE.Group(), root=new THREE.Bone(), bones=[root];
  object.add(root);
  const stems=STEMS.map(({long,turn})=>Array.from({length:BONES},(_,n)=>{
    const bone=new THREE.Bone();
    if (n) { bones.at(-1)!.add(bone); bone.position.y=long/JOINTS; }
    else { root.add(bone); bone.position.set(.07*Math.sin(turn),.12,.07*Math.cos(turn)); }
    bones.push(bone);
    return bone;
  }));
  object.updateMatrixWorld(true);
  const skeleton=new THREE.Skeleton(bones), around=new THREE.Sphere(new THREE.Vector3(0,1.6,0),2.4);
  const meshes=[shapes.plant,shapes.skins].map((kinds,i)=>{
    const mesh=new THREE.SkinnedMesh(kinds[0],i ? skin() : leafy());
    mesh.castShadow=true;
    mesh.receiveShadow=!i;
    mesh.bind(skeleton,new THREE.Matrix4());
    mesh.boundingSphere=around;
    object.add(mesh);
    return mesh;
  });
  const axis=new THREE.Vector3(), lean=new THREE.Quaternion();
  let size=1, speed=0, was: boolean | null=null;
  return {object,show(full,{dt,time,focus}) {
    const goal=full ? 1 : 0;
    if (was===null) size=goal;
    was=full;
    // It fills like a balloon on a string, and goes a little too far.
    const step=Math.min(.05,dt);
    speed+=(26*(goal-size)-5.6*speed)*step;
    size+=speed*step;
    const away=Math.hypot(object.position.x-focus.x,object.position.z-focus.z), near=away<FAR ? 0 : 1;
    meshes[0]!.geometry=shapes!.plant[near]!;
    meshes[1]!.geometry=shapes!.skins[near]!;
    if (away>120) return;
    const own=object.position.x*.7, held=Math.max(0,Math.min(1,size));
    meshes[1]!.morphTargetInfluences![0]=Math.max(0,1-held+.035*Math.sin(time*1.3+own)*held);
    stems.forEach((joints,s)=>{
      // The axis that this stalk bends about.
      const {turn}=STEMS[s]!;
      axis.set(Math.cos(turn),0,-Math.sin(turn));
      joints.forEach((joint,n)=>{
        const bend=HANGS[n]!+(PULLS[n]!-HANGS[n]!)*size, sways=(.012+.011*n)*(.5+.5*held)*Math.sin(time*.95+s*2.1-n*.45+own);
        joint.quaternion.setFromAxisAngle(axis,bend+sways).multiply(lean.setFromAxisAngle(UP_Z,.8*sways*Math.cos(s+n)));
      });
    });
  }};
}
const UP_Z=new THREE.Vector3(0,0,1);
