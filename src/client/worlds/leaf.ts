// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The leaves of Plume, from one picture: a small green one on a stalk, and a
// golden one as wide as a door and as long as a boat, that somebody can hang from.
import * as THREE from "three";
import { rework } from "../rework.ts";
import { limb, put, weld } from "./props.ts";
import { clad, surface } from "./surfaces.ts";
import { cutOut, EDGES, letThrough } from "./thin.ts";

/** Where each part is in the picture: x, y, wide, and high, from the lower left corner. See `tools/surfaces/plume.mjs`. */
type Cell=readonly [number, number, number, number];
export const GREAT: Cell=[0,0,.5,1], STALK: Cell=[.75,0,.25,.5];
export const SMALL: Cell=[.75,.5,.25,.5], POD: Cell=[.5,0,.25,1];
export const LEAF_PICTURES=["plume-leaf-cut","plume-leaf-bump","plume-leaf-share"];

/** What every leaf and stalk wears. The color of a shape goes over the picture, and whatever is over 1 shines by itself. */
export const leafy=()=>clad("plume-leaf-cut","leafy",map=>letThrough(rework(cutOut(
  new THREE.MeshStandardMaterial({map,normalMap:surface("plume-leaf-bump"),normalScale:new THREE.Vector2(1.5,1.5),vertexColors:true,roughness:.58,...EDGES})),
"shines",shader=>{ shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=max(vColor.rgb-1.,0.);"); }),
{color:0xffce7a,much:.72,share:"plume-leaf-share",both:.16}));

/** One color all over a shape. */
export function tinted<T extends THREE.BufferGeometry>(shape: T,color: THREE.ColorRepresentation,much=1): T {
  const {r,g,b}=new THREE.Color(color).multiplyScalar(much), count=shape.attributes.position!.count;
  shape.setAttribute("color",new THREE.BufferAttribute(new Float32Array(3*count).map((_,i)=>[r,g,b][i%3]!),3));
  return shape;
}

/** A stalk, a rib, or a root. See `limb`. */
export function stalk(points: [number, number, number][],thick: number,thin: number,{around=6,steps=points.length*3,color=0xffffff as THREE.ColorRepresentation}={}) {
  const shape=limb(points,thick,thin,around,steps), uv=shape.attributes.uv!, [x,y,w,h]=STALK;
  for (let i=0;i<uv.count;i++) uv.setXY(i,x+w*(.06+.88*uv.getY(i)),y+h*(.03+.94*uv.getX(i)));
  return tinted(shape,color);
}

interface Blade { cell?: Cell; wide: number; long: number;
  /** How steeply it leaves its stalk, and how far it bends over, in radians. */
  up?: number; arch?: number;
  /** How far its two sides stand up from the rib, in radians. */
  fold?: number; parts?: readonly [number, number]; color?: THREE.ColorRepresentation }
/** One leaf. It starts at 0 and grows toward +z. */
export function blade({cell: [x,y,w,h]=SMALL,wide,long,up=.8,arch=1.1,fold=.35,parts: [across,along]=[4,5],color=0xffffff}: Blade) {
  const shape=new THREE.PlaneGeometry(1,1,across,along), at=shape.attributes.position!, uv=shape.attributes.uv!, count=across+1;
  let high=0, out=0;
  for (let j=along;j>=0;j--) {
    // The plane is counted from its top, and a leaf grows from its stalk.
    const v=1-j/along, lean=up-arch*v;
    if (v>0) { high+=Math.sin(lean)*long/along; out+=Math.cos(lean)*long/along; }
    for (let i=0;i<count;i++) {
      const n=j*count+i, s=2*i/across-1, stands=Math.abs(s)*wide*.5*Math.sin(fold)-.06*wide*s*s;
      at.setXYZ(n,s*wide*.5*Math.cos(fold),high+stands*Math.cos(lean),out-stands*Math.sin(lean));
      uv.setXY(n,x+w*(.01+.49*(s+1)),y+h*(.005+.99*v));
    }
  }
  // Seen from above, its stalk is at the lower end.
  shape.index!.array.reverse();
  shape.computeVertexNormals();
  return tinted(shape,color);
}

/** A golden one as anybody knows them, for the ground and for the wind. */
export const smallLeaf=(long: number)=>blade({cell:GREAT,wide:long*.62,long,up:.2,arch:.5,fold:.3,parts:[2,3]}).translate(0,0,-long/2);

const WIDE=1.33, LONG=4.3, MIDDLE=.55;
/** Half of it, from the rib in the middle out to one side. Out there it hangs down a little, and its edge is never still. */
function half(side: 1 | -1,fine=true) {
  const shape=new THREE.PlaneGeometry(1,1,fine ? 9 : 3,fine ? 20 : 6), at=shape.attributes.position!, uv=shape.attributes.uv!, shades=new Float32Array(3*at.count);
  for (let i=0;i<at.count;i++) {
    const u=at.getX(i)+.5, q=at.getY(i)+.5, v=(q-MIDDLE)*2, ripple=u*u*(.05*Math.sin(q*31+side)+.028*Math.sin(q*53+2*side));
    // Between two veins it bulges up, like a quilt.
    const quilt=.028*Math.sin(Math.PI*Math.min(1,u*1.6))*Math.cos((q-u*.24)*44);
    at.setXYZ(i,side*u*WIDE,-.3*u*u*WIDE-.17*v*v+ripple+quilt,(q-MIDDLE)*LONG);
    uv.setXY(i,GREAT[2]*(.5+.5*side*u*.99),q*.998+.001);
    const shade=1-.12*u*Math.abs(Math.sin(q*22));
    shades.set([shade,shade,shade],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  if (side>0) shape.index!.array.reverse();
  shape.computeVertexNormals();
  return shape;
}
const RIB=0xf0cf94;
const parts=()=>({
  sides:[half(1),half(-1)] as const,
  ribs:[
    // Its stalk is short and bends up, so that it never hangs down between a hiker's back and whoever looks from behind.
    stalk([[0,-.155,1.9],[0,-.02,1],[0,.0,0],[0,-.05,-1],[0,-.14,-1.95],[0,-.12,-2.25],[.03,-.03,-2.46]],.016,.042,{around:7,steps:18,color:RIB}),
    // Two strong side ribs, where the hands go.
    ...([-1,1] as const).map(side=>stalk([[0,-.01,-.62],[side*.3,-.075,-.05],[side*.66,-.15,.42],[side*.98,-.24,.78]],.036,.012,{around:6,steps:9,color:RIB})),
    // Where it let go of the tree, the stalk ends in a knuckle.
    stalk([[.025,-.055,-2.41],[.04,.01,-2.52],[.05,.05,-2.58]],.044,.066,{around:7,steps:3,color:0xa8784c}),
  ],
});
let shapes: ReturnType<typeof parts> | undefined;

/** It lies along z, with its tip toward +z and its middle at 0. `beat` moves its two sides: up is 1 and down is -1. */
export function greatLeaf() {
  const {sides,ribs}=shapes ??= parts(), object=new THREE.Group(), skin=leafy();
  const wings=sides.map(shape=>{ const wing=new THREE.Group(); put(wing,shape,skin); object.add(wing); return wing; });
  for (const rib of ribs) put(object,rib,skin);
  let now=0;
  const beat=(lift: number)=>{ now=lift; wings.forEach((wing,i)=>{ wing.rotation.z=(i ? -1 : 1)*lift; }); };
  // It never opens or folds at once.
  return {object,beat,ease(lift: number) { beat(now+(lift-now)*.22); }};
}
/** The same leaf for far away, with fewer folds and one rib. `lift` is how far its sides stand up, as in `beat`. */
export function plainLeaf(lift: number): THREE.Group {
  const one=new THREE.Group();
  for (const side of [1,-1] as const) put(one,half(side,false).rotateZ(side*lift),leafy());
  put(one,stalk([[0,-.15,1.9],[0,0,0],[0,-.14,-1.95],[.05,.04,-2.58]],.02,.05,{around:4,steps:7,color:RIB}),leafy());
  return one;
}
/** How far the sides of one have curled up that came down and has stayed, in radians. */
const CURLED=.36;
export function fallenLeaf() {
  const {object,beat}=greatLeaf(), far=plainLeaf(CURLED);
  beat(CURLED);
  object.position.y=far.position.y=.2;
  const whole=weld(new THREE.Group().add(object));
  whole.userData.far=weld(new THREE.Group().add(far));
  return whole;
}
/** Where the hands hold it. */
export const HOLDS=[new THREE.Vector3(.3,-.1,.06),new THREE.Vector3(-.3,-.1,.06)] as const;
