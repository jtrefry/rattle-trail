// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Models that more than one world uses.
import * as THREE from "three";
import { hills, speck } from "./painter.ts";
import type { Source } from "./painter.ts";

const materials=new Map<string, THREE.MeshStandardMaterial>();
/** A plain material. The same request gives the same one, so things draw together. */
export function matte(color: number, extras: THREE.MeshStandardMaterialParameters={}): THREE.MeshStandardMaterial {
  const key=color+JSON.stringify(extras);
  let material=materials.get(key);
  if (!material) materials.set(key,material=new THREE.MeshStandardMaterial({color,roughness:.9,...extras}));
  return material;
}

/** Add a mesh to `parent` and return it. */
export function put(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x=0, y=0, z=0): THREE.Mesh {
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}

/** A rough stone of about this radius. Every `seed` is another stone. */
export function lump(radius: number, seed=1, rough=.32, detail=2): THREE.BufferGeometry {
  const shape=new THREE.IcosahedronGeometry(radius,detail), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), k=1.7/radius;
    const swell=1+rough*(hills(x*k+seed*7.3+y*k*.6,z*k-seed*3.1+y*k*.8,3));
    at.setXYZ(i,x*swell,y*swell,z*swell);
  }
  shape.computeVertexNormals();
  return shape;
}

const RING_STONES=11;
/** A ring of standing stones, the same on every world. `glow` is what lights up when it hears a rattle. */
export function stoneRing() {
  const object=new THREE.Group(), glow=new THREE.MeshStandardMaterial({color:0x2b2620,emissive:0xffb656,emissiveIntensity:0,roughness:.6});
  const stone=matte(0x655f54), flat=matte(0x5c564a);
  for (let i=0;i<RING_STONES;i++) {
    const turn=2*Math.PI*i/RING_STONES, tall=1.3+.5*speck(i,3);
    const rock=put(object,lump(.5,i+1,.3),stone,3*Math.sin(turn),tall*.42,3*Math.cos(turn));
    rock.scale.set(.75,tall,.5);
    rock.rotation.y=turn;
    // A line carved in each, like a row of scales.
    for (let k=0;k<3;k++) put(object,new THREE.OctahedronGeometry(.075),glow,2.71*Math.sin(turn),tall*(.35+.17*k),2.71*Math.cos(turn)).scale.set(1,1.4,1);
  }
  const floor=put(object,new THREE.CylinderGeometry(2.45,2.6,.08,40),flat,0,.03,0);
  floor.castShadow=false;
  // The rattle in the middle: a button and seven rings, cut in the floor.
  for (let i=0;i<8;i++) {
    const cut=put(object,new THREE.TorusGeometry(.34-.028*i,.045,6,24),glow,0,.085,-1.3+.37*i);
    cut.rotation.x=-Math.PI/2;
    cut.castShadow=false;
  }
  return {object,glow};
}

/** A tent, a lamp on a pole, and a crate to sit on. */
export function campTent(): THREE.Object3D {
  const camp=new THREE.Group(), canvas=matte(0xc9a468,{side:THREE.DoubleSide}), wood=matte(0x6e5036);
  const tent=new THREE.Group();
  const side=new THREE.PlaneGeometry(3.2,2.3);
  for (const turn of [-1,1]) {
    const sheet=put(tent,side,canvas,.72*turn,.88,0);
    sheet.rotation.set(0,Math.PI/2,0);
    sheet.rotateX(-.67*turn);
  }
  put(tent,new THREE.CylinderGeometry(.04,.04,3.5,6),wood,0,1.78,0).rotation.x=Math.PI/2;
  tent.position.set(-4.4,0,-2.4);
  tent.rotation.y=.7;
  camp.add(tent);
  put(camp,new THREE.CylinderGeometry(.05,.07,2.6,7),wood,3.4,1.3,-3.2);
  const lamp=put(camp,new THREE.SphereGeometry(.17,12,9),new THREE.MeshStandardMaterial({color:0xffdda0,emissive:0xffb656,emissiveIntensity:2.6}),3.4,2.62,-3.2);
  lamp.castShadow=false;
  put(camp,new THREE.BoxGeometry(.9,.55,.6),wood,4.2,.28,-2.3).rotation.y=.4;
  return camp;
}

/** A low ring of stones with air shimmering out of it. */
export function airWell(color=0x9fe8da): Source {
  const object=new THREE.Group(), stone=matte(0x6f7672);
  for (let i=0;i<9;i++) {
    const turn=2*Math.PI*i/9;
    put(object,lump(.24+.08*speck(i,9),i+20,.3,1),stone,.9*Math.sin(turn),.1,.9*Math.cos(turn));
  }
  const shimmer=new THREE.Mesh(new THREE.CylinderGeometry(.45,.8,2.8,18,1,true),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.2,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  shimmer.position.y=1.4;
  object.add(shimmer);
  return {object,show(full,{time}) {
    shimmer.visible=full;
    shimmer.material.opacity=.07+.025*Math.sin(time*1.7);
    shimmer.scale.y=1+.08*Math.sin(time*1.1);
  }};
}

/** Hills on the horizon, for the sky. Set its color for each frame, a little darker than the haze. */
export function skyline(high: number, seed: number, rough=1): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const around=180, points: number[]=[], faces: number[]=[];
  for (let i=0;i<=around;i++) {
    const turn=2*Math.PI*i/around, x=140*Math.sin(turn), z=140*Math.cos(turn);
    // Taken from a circle in the noise, so that the two ends meet.
    const top=high*Math.max(.08,.45+.75*hills(seed+rough*3*Math.sin(turn),seed-rough*3*Math.cos(turn),4));
    points.push(x,-8,z, x,top,z);
    if (i<around) faces.push(2*i,2*i+1,2*i+2, 2*i+1,2*i+3,2*i+2);
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
  shape.setIndex(faces);
  const mesh=new THREE.Mesh(shape,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,fog:false,depthWrite:false,depthTest:false}));
  mesh.renderOrder=-17;
  mesh.frustumCulled=false;
  return mesh;
}
