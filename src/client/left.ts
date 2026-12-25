// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What somebody left for whoever needs it: a tank of air, or a medicine. It
// stands by a cane with a pennant and a small light, so that it can be found
// from a way off, in the fog and in the dark. The rule is in
// `server/src/game/pack.rt`.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Parcel } from "./api.ts";
import { inHand } from "./dressings.ts";
import { lying } from "./gear/alone.ts";
import { approach } from "./motion.ts";
import { drawOn } from "./draw-on.ts";
import { meet, onItsWay, setDown } from "./settle.ts";
import type { Setter } from "./settle.ts";

const CANE=1.36, PENNANT=.46, STEPS=9;
/** A pennant's folds, so that every cane has the same geometry and one of its own only for the cloth. */
const wood=new THREE.MeshStandardMaterial({color:0xb98d55,roughness:.8});
const stone=new THREE.MeshStandardMaterial({color:0x8b8780,roughness:.95,flatShading:true});
const cloth=new THREE.MeshStandardMaterial({color:0xd8422f,roughness:.85,side:THREE.DoubleSide,emissive:0x5a1208,emissiveIntensity:.5});
const lamp=new THREE.MeshBasicMaterial({color:0xffe2a0,fog:false});

/** Light that fades to nothing at the edge. */
let fade: THREE.Texture | undefined;
function fading() {
  if (fade) return fade;
  const canvas=document.createElement("canvas"), pen=drawOn(canvas), light=pen.createRadialGradient(32,32,1,32,32,32);
  canvas.width=canvas.height=64;
  for (const [part,much] of [[0,.9],[.12,.5],[.4,.16],[1,0]] as const) light.addColorStop(part,`rgba(255,190,96,${much})`);
  pen.fillStyle=light;
  pen.fillRect(0,0,64,64);
  fade=new THREE.CanvasTexture(canvas);
  fade.colorSpace=THREE.SRGBColorSpace;
  return fade;
}
/** Round the lamp, and on the ground below it. In daylight neither can be seen. */
const shines={map:undefined as THREE.Texture | undefined,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true};
let halo: THREE.SpriteMaterial | undefined, pool: THREE.MeshBasicMaterial | undefined;

function part(group: THREE.Object3D,shape: THREE.BufferGeometry,look: THREE.Material,x=0,y=0,z=0) {
  const mesh=new THREE.Mesh(shape,look);
  mesh.position.set(x,y,z);
  mesh.castShadow=true;
  group.add(mesh);
  return mesh;
}
/** Four flat stones round the foot of the cane, and one to lie on. */
function stones() {
  const shapes=[[.13,.05,.1,.13],[-.12,.045,.08,.11],[.02,.05,-.14,.12],[-.05,.04,.17,.1],[.2,.035,-.09,.09]].map(([x,y,z,size],i)=>
    new THREE.DodecahedronGeometry(size,0).scale(1,.5,.85).rotateY(i*1.3).translate(x!,y!,z!));
  return mergeGeometries(shapes)!;
}

const spot=new THREE.Vector3(), lies=new THREE.Vector3(), UP=new THREE.Vector3(0,1,0);
interface Standing {
  parcel: Parcel;
  object: THREE.Group;
  flag: THREE.BufferAttribute;
  light: THREE.Mesh;
  /** The tank, or the medicine, and where it belongs. Everything else goes in after it. */
  what: THREE.Object3D;
  place: THREE.Vector3;
  rest: THREE.Object3D[];
  /** From 0 to 1, as it is set down, and back when somebody takes it. */
  there: number;
  at: readonly [x: number, z: number];
}

function build(parcel: Parcel): Standing {
  const object=new THREE.Group(), cane=new THREE.Group();
  part(object,stones(),stone);
  part(cane,new THREE.CylinderGeometry(.011,.016,CANE,8).translate(0,CANE/2,0),wood);
  const shape=new THREE.PlaneGeometry(PENNANT,.19,STEPS,1), spots=shape.attributes.position as THREE.BufferAttribute;
  part(cane,shape,cloth,0,CANE-.15,0);
  const light=part(cane,new THREE.SphereGeometry(.026,12,9),lamp,0,CANE+.025,0);
  shines.map??=fading();
  halo??=new THREE.SpriteMaterial({...shines,fog:false,opacity:.75});
  pool??=new THREE.MeshBasicMaterial({...shines,opacity:.3,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const shine=new THREE.Sprite(halo), below=new THREE.Mesh(new THREE.CircleGeometry(1.1,24).rotateX(-Math.PI/2),pool);
  shine.scale.setScalar(.8);
  light.add(shine);
  below.position.y=.05;
  object.add(below);
  cane.position.set(-.03,0,-.04);
  cane.rotation.z=.05;
  object.add(cane);
  const what=parcel.what==="tank" ? lying("tank","") : inHand(parcel.what);
  if (parcel.what==="tank") {
    // The same tank that a hiker carries, a little larger, because the eye is farther from it here.
    what.scale.setScalar(1.45);
    what.position.set(.16,.27,.12);
    what.rotation.set(-.09,0,.05);
  }
  else {
    // A medicine is small. It lies on a stone of its own, a little nearer to the eye.
    part(object,new THREE.DodecahedronGeometry(.17,0).scale(1,.62,.9),stone,.17,.06,.13);
    what.position.set(.17,.19,.13);
    what.scale.setScalar(1.7);
  }
  const rest=[...object.children];
  object.add(what);
  // Each one stands its own way round.
  object.rotation.y=parcel.id*2.4;
  return {parcel,object,flag:spots,light,what,place:what.position.clone(),rest,there:0,at:[parcel.x,parcel.z]};
}

/** The pennant: a long triangle that swings from the cane, and ripples to its end. */
function wave(flag: THREE.BufferAttribute,time: number,own: number) {
  for (let i=0;i<=STEPS;i++) {
    const t=i/STEPS, tall=.095*(1-t*.94), swing=.1*t*Math.sin(time*3.1-t*5+own)+.05*t*Math.sin(time*1.3+own);
    const droop=-.09*t*t;
    flag.setXYZ(i,PENNANT*t,tall+droop,swing);
    flag.setXYZ(i+STEPS+1,PENNANT*t,-tall+droop,swing);
  }
  flag.needsUpdate=true;
}

/** Everything that others left near here. */
export function drawLeft(scene: THREE.Scene,ground: (x: number,z: number) => number) {
  const all=new Map<number, Standing>();
  return (parcels: Parcel[],setters: readonly Setter[],time: number,dt: number)=>{
    meet(setters,dt);
    const now=new Set(parcels.map(one=>one.id));
    // Several left at one place stand round the first of them.
    const beside=(one: Parcel)=>{
      const before=parcels.filter(other=>other.id<one.id && Math.hypot(other.x-one.x,other.z-one.z)<.6).length;
      return [one.x+.72*Math.sqrt(before)*Math.sin(before*2.4),one.z+.72*Math.sqrt(before)*Math.cos(before*2.4)] as const;
    };
    for (const parcel of parcels) if (!all.has(parcel.id)) {
      const one=build(parcel);
      one.at=beside(parcel);
      one.flag.needsUpdate=true;
      scene.add(one.object);
      all.set(parcel.id,one);
      const [x,z]=one.at, middle=spot.copy(one.place).applyAxisAngle(UP,one.object.rotation.y);
      // If somebody is seen putting it there, it has its full size from the start.
      if (setDown(parcel,setters,middle.add(lies.set(x,ground(x,z),z)))) one.there=1;
    }
    for (const [id,one] of all) {
      const stays=now.has(id);
      one.there=approach(one.there,stays ? 1 : 0,dt,stays ? .16 : .09);
      if (!stays && one.there<.03) {
        scene.remove(one.object);
        one.object.traverse(piece=>{ if (piece instanceof THREE.Mesh && piece.geometry!==undefined) piece.geometry.dispose(); });
        all.delete(id);
        continue;
      }
      const [x,z]=one.at;
      one.object.position.set(x,ground(x,z)-.01,z);
      one.object.scale.setScalar(Math.max(.02,one.there));
      const [away,cane]=onItsWay(id,spot);
      one.what.position.copy(one.place);
      if (away) one.what.position.add(away.applyAxisAngle(UP,-one.object.rotation.y));
      for (const piece of one.rest) piece.scale.setScalar(Math.max(.02,cane));
      wave(one.flag,time,id*1.7);
      one.light.scale.setScalar(1+.22*Math.sin(time*2.2+id));
    }
  };
}
