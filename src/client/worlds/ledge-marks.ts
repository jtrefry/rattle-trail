// SPDX-License-Identifier: MIT

// Somebody was here before. What they left shows where a rope goes: an iron
// stake with a rag on it that is seen from the trail, a ring in the wall, and
// the scratches of everybody's boots.
import * as THREE from "three";
import type { Ledge } from "../api.ts";
import { noise, speck } from "./painter.ts";
import { matte, put, weld } from "./props.ts";

/** Where the stake stands, out from the middle of the shelf, and how far to one side of where people step over. */
export const TIED={rock:-1.5,hole:2.05,aside:.6};
const TALL=1.3, LONG=.95, FOLDS=10;

/** A strip of cloth on top of a stake. It hangs, or flies, as the wind has it. */
function rag(color: number) {
  const shape=new THREE.PlaneGeometry(1,1,FOLDS,1), at=shape.attributes.position!, cloth=new THREE.Mesh(shape,matte(color,{side:THREE.DoubleSide,roughness:1}));
  cloth.castShadow=true;
  // It is found within this however the wind has it.
  shape.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1.2*LONG);
  return {cloth,
    fly(time: number,[wx,wz]: readonly [number, number],turned: number) {
      const hard=Math.min(1,Math.hypot(wx,wz)/3), droop=1.45-1.2*hard;
      cloth.rotation.y=(hard ? Math.atan2(-wz,wx) : .6)-turned;
      let x=0, y=0;
      for (let i=0;i<=FOLDS;i++) {
        const part=i/FOLDS, wave=(.25+.75*hard)*part, slope=droop+.4*wave*Math.sin(time*(2+4*hard)-part*4.6), side=.09*wave*Math.sin(time*(2.6+4.4*hard)-part*5.4+1);
        // Its end has been torn by many winters.
        const half=.12*(1-.3*part)*(i===FOLDS ? .6 : 1), sx=half*Math.sin(slope), sy=half*Math.cos(slope);
        at.setXYZ(i,x+sx,y+sy,side);
        at.setXYZ(i+FOLDS+1,x-sx+(i===FOLDS ? .09*sy/half : 0),y-sy-(i===FOLDS ? .09*sx/half : 0),side+.03*part);
        x+=LONG/FOLDS*Math.cos(slope);
        y-=LONG/FOLDS*Math.sin(slope);
      }
      at.needsUpdate=true;
      shape.computeVertexNormals();
    }};
}

/** The marks on one ledge. `rock` is its model, with y = 0 at the ground beside it, and `pale` what a scratch in it looks like. */
export function makeMarks(rock: THREE.Object3D,{wide,high,foot,shelf}: Ledge,pale: number,color: number) {
  const whole=new THREE.Group(), side=Math.atan2(foot.x-shelf.x,foot.z-shelf.z), up=high>0, top=Math.max(0,high);
  whole.rotation.y=side;
  whole.updateMatrixWorld(true);
  rock.updateMatrixWorld(true);
  const iron=matte(0x4a4039,{metalness:.55,roughness:.62}), rust=matte(0x7d452c,{roughness:.95}), ray=new THREE.Raycaster();
  /** The nearest surface from one point toward another, both in front of the way up. */
  const hit=(from: THREE.Vector3,to: THREE.Vector3)=>{
    ray.set(from.applyMatrix4(whole.matrixWorld),to.applyMatrix4(whole.matrixWorld).sub(from).normalize());
    const first=ray.intersectObject(rock,true)[0];
    return first?.face ? {at:whole.worldToLocal(first.point.clone()),way:first.face.normal.clone().applyAxisAngle(new THREE.Vector3(0,1,0),-side)} : null;
  };
  const v=(x: number,y: number,z: number)=>new THREE.Vector3(x,y,z);

  // The stake. It leans a little, away from everybody who has hung from it.
  const stake=new THREE.Group(), out=wide+(up ? TIED.rock : TIED.hole);
  stake.position.set(TIED.aside,top,out);
  stake.rotation.x=up ? -.07 : .07;
  whole.add(stake);
  put(stake,new THREE.CylinderGeometry(.02,.027,TALL,8),iron,0,TALL/2-.08,0);
  put(stake,new THREE.CylinderGeometry(.036,.036,.03,8),rust,0,TALL-.075,0);
  put(stake,new THREE.TorusGeometry(.062,.011,6,16),iron,0,.3,.058).rotation.set(.35,0,0);
  const {cloth,fly}=rag(color);
  put(stake,new THREE.TorusGeometry(.029,.014,6,12),cloth.material as THREE.Material,0,TALL-.17,0).rotation.x=Math.PI/2;

  // A ring in the wall, at the height of a hand, and what is left of somebody's rope.
  const spot=hit(up ? v(-.5,1.5,wide+3) : v(-.5,-.75,0),up ? v(-.5,1.5,0) : v(-.5,-.75,wide+3));
  if (spot) {
    const ring=new THREE.Group();
    ring.position.copy(spot.at);
    ring.rotation.y=up ? 0 : Math.PI;
    whole.add(ring);
    put(ring,new THREE.CylinderGeometry(.02,.02,.14,8),rust,0,0,.02).rotation.x=Math.PI/2;
    put(ring,new THREE.TorusGeometry(.032,.012,6,12),iron,0,0,.1).rotation.y=Math.PI/2;
    put(ring,new THREE.TorusGeometry(.12,.015,8,24),iron,0,-.115,.1).rotation.x=-.1;
    const old=matte(0x9b8b70,{roughness:1}), knot=put(ring,new THREE.TorusGeometry(.026,.015,6,10),old,.045,-.226,.113);
    knot.rotation.set(.3,1.1,0);
    put(ring,new THREE.CylinderGeometry(.013,.015,.3,6),old,.055,-.378,.111).rotation.z=.07;
    for (let i=0;i<5;i++) put(ring,new THREE.CylinderGeometry(.0015,.004,.09,4),old,.066+.007*(i-2),-.563,.111+.005*(i%2)).rotation.z=.12*(i-2);
  }

  // Everybody's boots.
  const spots: number[]=[], ways: number[]=[], many=70, long=Math.abs(high), near=new THREE.Vector3(), across=new THREE.Vector3(), along=new THREE.Vector3();
  for (let i=0;i<many;i++) {
    const x=.5*(speck(i,3)+speck(i,4)+speck(i,5)-1.5), y=top-long*(.04+.9*(i+speck(i,6))/many);
    const on=hit(up ? v(x,y,wide+3) : v(x,y,0),up ? v(x,y,0) : v(x,y,wide+3));
    if (!on) continue;
    const {at,way}=on, lean=.8*(speck(i,7)-.5), size=.05+.2*speck(i,8)**2, thin=.004+.009*speck(i,9);
    across.crossVectors(near.set(0,1,0),way).normalize();
    along.crossVectors(way,across).normalize().multiplyScalar(Math.cos(lean)).addScaledVector(across,Math.sin(lean));
    across.crossVectors(along,way);
    at.addScaledVector(way,.007);
    const corners=[at.clone().addScaledVector(along,size),at.clone().addScaledVector(across,thin),at.clone().addScaledVector(along,-size*(.6+.4*noise(i,2))),at.clone().addScaledVector(across,-thin)];
    for (const k of [0,2,1,0,3,2]) { spots.push(...corners[k]!.toArray()); ways.push(...way.toArray()); }
  }
  const scratches=new THREE.BufferGeometry();
  scratches.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  scratches.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  put(whole,scratches,matte(pale,{roughness:1})).castShadow=false;
  // All that keeps still is drawn at once, and only the rag by itself.
  const joined=weld(whole), pole=new THREE.Group();
  pole.applyMatrix4(stake.matrixWorld);
  cloth.position.set(0,TALL-.17,0);
  pole.add(cloth);
  joined.add(pole);
  return {whole:joined,fly:(time: number,wind: readonly [number, number])=>fly(time,wind,side)};
}
