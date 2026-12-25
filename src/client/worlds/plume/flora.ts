// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Trees as tall as towers, and everything that holds on to them.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { hills, speck } from "../painter.ts";
import { lump, matte, put } from "../props.ts";

const TWO=THREE.DoubleSide;
const bark=matte(0x6d5238), oldBark=matte(0x57412e), stem=matte(0x7d7a4a);
/** Leaves with the sun behind them, seen from below. */
const canopy=matte(0x3f6b2c,{side:TWO,emissive:0x5f8a24,emissiveIntensity:.3});
const dimmer=matte(0x2f5226,{side:TWO,emissive:0x3c611c,emissiveIntensity:.25});

/** And with the sun on them. */
const sunny=matte(0x4f8f38,{side:TWO,emissive:0x23480f,emissiveIntensity:.35}), young=matte(0x6fa140,{side:TWO,emissive:0x2c480c,emissiveIntensity:.35});

/** The same model in as few pieces as it has materials, so that many of them draw quickly. */
export function weld(model: THREE.Object3D): THREE.Group {
  const kinds=new Map<string, { material: THREE.Material; shade: boolean; parts: THREE.BufferGeometry[] }>(), whole=new THREE.Group();
  model.updateMatrixWorld(true);
  model.traverse(node=>{
    const mesh=node as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
    if (!mesh.isMesh) return;
    const part=mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone(), key=mesh.material.uuid+mesh.castShadow;
    part.applyMatrix4(mesh.matrixWorld);
    const kind=kinds.get(key) ?? {material:mesh.material,shade:mesh.castShadow,parts:[]};
    kind.parts.push(part);
    kinds.set(key,kind);
  });
  for (const {material,shade,parts} of kinds.values()) put(whole,mergeGeometries(parts),material).castShadow=shade;
  return whole;
}
const welded=(fill: (group: THREE.Group) => void)=>()=>{ const group=new THREE.Group(); fill(group); return weld(group); };

/** A trunk from under the ground up, with a foot that spreads out and furrows in its bark. */
export function column(high: number,foot: number,top: number,seed: number,around=14): THREE.BufferGeometry {
  const shape=new THREE.CylinderGeometry(1,1,high+3,around,9,true), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const up=at.getY(i)+high/2-1.5, turn=Math.atan2(at.getX(i),at.getZ(i)), share=Math.max(0,up/high);
    const flare=Math.exp(-Math.max(0,up)/2.2), wide=(foot*(1-share)+top*share)*(.82+.18*flare);
    const furrow=1+.09*Math.cos(turn*7+seed)+.16*flare*Math.cos(turn*5+seed);
    at.setXYZ(i,wide*furrow*Math.sin(turn),up,wide*furrow*Math.cos(turn));
  }
  shape.computeVertexNormals();
  return shape;
}

/** A ragged pad of leaves, a little domed. */
function pad(radius: number,seed: number): THREE.BufferGeometry {
  const shape=new THREE.CircleGeometry(radius,13), at=shape.attributes.position!;
  for (let i=1;i<at.count;i++) {
    const k=.72+.4*speck(i%13,seed);
    at.setXYZ(i,at.getX(i)*k,at.getY(i)*k,-radius*.16);
  }
  shape.rotateX(-Math.PI/2);
  shape.computeVertexNormals();
  return shape;
}

/** Boughs in tiers, each with a floor of leaves: a forest on top of a forest. */
function tiers(tree: THREE.Group,from: number,count: number,gap: number,long: number,wood: THREE.Material) {
  for (let tier=0;tier<count;tier++) for (let k=0;k<4;k++) {
    const turn=k*1.57+tier*.8, up=from+gap*tier+3*speck(k,tier), reach=long*(.7+.5*speck(tier,k+9));
    const bough=put(tree,new THREE.CylinderGeometry(.14,.55,reach,5),wood,Math.sin(turn)*reach/2,up,Math.cos(turn)*reach/2);
    bough.rotation.set(Math.PI/2-.16,0,0);
    bough.rotation.order="YXZ";
    bough.rotation.y=turn;
    bough.castShadow=false;
    for (let j=0;j<3;j++) {
      const out=reach*(.5+.3*j), side=(j-1)*2.4, leaf=put(tree,pad(3.6+1.8*speck(k+j,tier+3),tier*17+k*5+j),(j+k)%2 ? canopy : dimmer,
        Math.sin(turn)*out+Math.cos(turn)*side,up+1.1+.7*j-.6*(j%2),Math.cos(turn)*out-Math.sin(turn)*side);
      leaf.rotation.set(.2*(speck(j,k)-.5),turn,.2*(speck(k,j)-.5));
      leaf.castShadow=leaf.receiveShadow=false;
    }
    // Moss hangs from them, straight down.
    put(tree,new THREE.ConeGeometry(.24,3+3*speck(k,tier+20),4),dimmer,Math.sin(turn)*reach*.6,up-1.6,Math.cos(turn)*reach*.6).rotation.x=Math.PI;
  }
}

/** One slab of the Hollow Trunk's wall, its hollow side toward -z. */
function slab(): THREE.Group {
  const wall=new THREE.Group(), high=30;
  const shape=new THREE.CylinderGeometry(7.4,8.4,high,7,8,true,-Math.PI/10-.03,Math.PI/5+.06), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const k=1+.05*hills(at.getX(i)*1.3,at.getY(i)/5,2);
    at.setXYZ(i,at.getX(i)*k,at.getY(i)+high/2-1,at.getZ(i)*k-7);
  }
  shape.computeVertexNormals();
  put(wall,shape,matte(0x5d4530,{side:TWO}));
  for (let i=0;i<3;i++) put(wall,new THREE.CylinderGeometry(.9+.3*i,1.1+.2*i,.18,9),matte(0xd8a35c,{emissive:0xff9c3c,emissiveIntensity:.4}),(i-1)*1.3,4+4.6*i,1).castShadow=false;
  return weld(wall);
}

/** The flat fungus that gives Lantern Shelf its name. */
const glowing=matte(0xf0b565,{side:TWO,emissive:0xff9a34,emissiveIntensity:.85}), gills=matte(0xffdc9c,{side:TWO,emissive:0xffb84e,emissiveIntensity:1.2});

export const flora: Record<string, () => THREE.Object3D>={
  trunk:welded(tree=>{
    put(tree,column(54,2.9,1.3,3),bark);
    tiers(tree,19,3,11,9,bark);
    for (let i=0;i<4;i++) {
      const turn=i*2.1, shelf=put(tree,new THREE.CylinderGeometry(1,.5,.16,9),matte(0xb99a63),2.7*Math.sin(turn),2.6+1.7*i,2.7*Math.cos(turn));
      shelf.castShadow=false;
    }
  }),
  tower:welded(tree=>{
    put(tree,column(74,5.4,3.2,5,22),oldBark);
    tiers(tree,24,4,13,15,oldBark);
    // The groove goes round and round, and up.
    const path=Array.from({length:90},(_,i)=>new THREE.Vector3((5.3-.022*i)*Math.sin(i*.42),.5+.42*i,(5.3-.022*i)*Math.cos(i*.42)));
    put(tree,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),180,.16,4),matte(0xb08a5c)).castShadow=false;
  }),
  bark:slab,
  crown:welded(tree=>{
    // The last of a tree, where it comes out into the sun.
    put(tree,new THREE.CylinderGeometry(.12,.55,7,7),bark,0,3,0);
    for (let i=0;i<9;i++) {
      const out=i ? 1.5*(1-i/11) : 0, turn=i*2.4;
      put(tree,pad(1.9-.14*i,i+200),i%2 ? sunny : young,out*Math.sin(turn),2.7+.5*i,out*Math.cos(turn)).rotation.set(.25*Math.cos(turn),turn,-.25*Math.sin(turn));
    }
  }),
  sprig:welded(one=>{
    // A twig that got through the roof, with leaves in pairs.
    put(one,new THREE.CylinderGeometry(.012,.03,.9,4),bark,0,.42,0);
    for (let i=0;i<9;i++) {
      const turn=i*2.4, blade=put(one,new THREE.CircleGeometry(.17-.008*i,6),i%2 ? sunny : young,.15*Math.sin(turn),.2+.09*i,.15*Math.cos(turn));
      blade.scale.set(.6,1.4,1);
      blade.rotation.set(-1.05,turn,0,"YXZ");
      blade.castShadow=false;
    }
  }),
  fern:welded(one=>{
    const leaf=matte(0x6f8a44,{side:TWO});
    for (let i=0;i<7;i++) for (let k=0;k<3;k++) {
      const turn=i*.9, out=.16+.26*k, blade=put(one,new THREE.CircleGeometry(.2,5),leaf,out*Math.sin(turn),.32+.26*k-.13*k*k,out*Math.cos(turn));
      blade.scale.set(.55-.12*k,1.1,1);
      blade.rotation.set(-.55-.4*k,turn,0,"YXZ");
      blade.castShadow=false;
    }
  }),
  leaf:welded(one=>{
    // Five square meters of leaf, dropped, and curled at the edges.
    const shape=new THREE.PlaneGeometry(2.1,3.4,8,12), at=shape.attributes.position!;
    for (let i=0;i<at.count;i++) {
      const v=at.getY(i)/1.7, u=at.getX(i)/1.05, wide=Math.sqrt(Math.max(0,1-v*v))*(1-.18*v);
      at.setXYZ(i,u*wide*1.05,at.getY(i),.42*u*u*wide+.24*v*v);
    }
    shape.rotateX(-Math.PI/2);
    shape.computeVertexNormals();
    put(one,shape,matte(0xb3823f,{side:TWO,roughness:.6}),0,.14,0);
    put(one,new THREE.CylinderGeometry(.025,.05,4.4,5),stem,0,.17,.5).rotation.x=Math.PI/2;
  }),
  lantern:welded(one=>{
    put(one,new THREE.CylinderGeometry(.13,.24,2,9),matte(0xe6d3a8,{emissive:0x8a5a20,emissiveIntensity:.3}),0,1,0);
    for (const [up,wide] of [[1.9,1.15],[1.25,.62]] as [number,number][]) {
      put(one,new THREE.SphereGeometry(wide,16,6,0,2*Math.PI,0,1.25),glowing,.12*(wide<1 ? 3 : 0),up-.36*wide,0).scale.y=.55;
      put(one,new THREE.CircleGeometry(wide*.93,16),gills,.12*(wide<1 ? 3 : 0),up-.18*wide,0).rotation.x=Math.PI/2;
    }
  }),
  vine:welded(one=>{
    // Hollow stems of different lengths, as in an organ.
    for (let i=0;i<5;i++) {
      const turn=i*1.26, tall=1.5+.62*i, x=.34*Math.sin(turn), z=.34*Math.cos(turn), pipe=matte(i%2 ? 0x9db562 : 0x7f9a4e,{side:TWO,roughness:.45});
      put(one,new THREE.CylinderGeometry(.1,.07,tall,9,1,true),pipe,x,tall/2,z);
      put(one,new THREE.TorusGeometry(.115,.03,6,12),matte(0xe9dc9a),x,tall,z).rotation.x=Math.PI/2;
      put(one,new THREE.BoxGeometry(.06,.05,.1),matte(0x1f1c12),x*1.28,tall*.62,z*1.28).rotation.y=turn;
    }
    const seed=matte(0xfff3cf,{emissive:0xffd676,emissiveIntensity:.5});
    put(one,new THREE.SphereGeometry(.09,9,7),seed,.34*Math.sin(5.04),4.25,.34*Math.cos(5.04));
  }),
  comb:welded(one=>{
    // A fan that sifts the wind, as a barnacle does the sea.
    const rib=matte(0xc56a4e), web=matte(0xe39a72,{side:TWO,transparent:true,opacity:.55});
    put(one,lump(.24,33,.2,1),matte(0x8c7a62),0,.08,0);
    for (let i=0;i<9;i++) {
      const lean=(i-4)*.24, long=1.25-.035*(i-4)**2;
      put(one,new THREE.CylinderGeometry(.012,.026,long,4),rib,Math.sin(lean)*long/2,.15+Math.cos(lean)*long/2,0).rotation.z=-lean;
    }
    put(one,new THREE.CircleGeometry(.98,18,Math.PI/2-1,2),web,0,.15,0).castShadow=false;
  }),
  heap:welded(one=>{
    put(one,lump(.72,44,.16),matte(0xe4dcc6),0,.1,0).scale.y=.62;
    // The crop: pale things, all the same height, because somebody checks.
    for (let i=0;i<7;i++) {
      const x=.34*Math.sin(i*2.4)*Math.sqrt(i/6), z=.34*Math.cos(i*2.4)*Math.sqrt(i/6);
      put(one,new THREE.CylinderGeometry(.02,.03,.34,5),matte(0xf2e9ee),x,.6,z);
      put(one,new THREE.SphereGeometry(.065,8,5,0,2*Math.PI,0,1.6),matte(0xd8b4cc,{side:TWO,emissive:0x8a5a80,emissiveIntensity:.3}),x,.75,z);
    }
  }),
};
