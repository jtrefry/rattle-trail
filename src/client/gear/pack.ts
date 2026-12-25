// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The pack that every hiker has, with a bedroll on top. It is placed as on a
// body that stands still, in meters from its feet.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { LOOK_COLORS } from "../../look.ts";
import { weld } from "../worlds/props.ts";
import { made, QUILT, stuff } from "./stuff.ts";
import type { Piece } from "./stuff.ts";

let packMap: THREE.Texture | undefined;
/** The cloth of a pack. One picture does for everybody. */
function cloth() {
  if (packMap) return packMap;
  packMap = new THREE.TextureLoader().load("/pack.webp");
  packMap.colorSpace = THREE.SRGBColorSpace;
  return packMap;
}

/** `thick` is how much lies between it and the body, in meters: a coat. */
export function backpack(color: string,female: boolean,{thick=0,quilted=false}={}) {
  const pack = new THREE.Group(), quilt: Piece[] = [];
  const tone = new THREE.Color(LOOK_COLORS[color]).lerp(new THREE.Color(0xffffff),0.15);
  const fabric = new THREE.MeshStandardMaterial({ color: tone, map:cloth(), roughness:0.85 });
  const strap = new THREE.MeshStandardMaterial({ color: 0x513831 });
  const buckle = new THREE.MeshStandardMaterial({ color: 0xdaad65, metalness:0.45 });
  const canvas = new THREE.MeshStandardMaterial({ color: 0xab7644, roughness:0.92 });
  function add(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x,y,z);
    mesh.castShadow = true;
    pack.add(mesh);
    return mesh;
  }
  function pocket(w: number,h: number,d: number,x: number,y: number,z: number,material: THREE.Material) {
    const shape = new RoundedBoxGeometry(w,h,d,3,Math.min(w,h,d)*0.35);
    if (quilted && material === fabric) quilt.push({ shape:shape.translate(x,y,z), of:QUILT, color:tone, size:.17 });
    else add(shape,material,x,y,z);
  }
  pocket(0.35,0.45,0.21,0,1.20,-0.18-thick,fabric);
  const roll = new THREE.CylinderGeometry(0.068,0.068,0.49,24);
  add(roll,canvas,0,1.46+thick*.3,-0.18-thick).rotation.z = Math.PI/2;
  for (const sign of [-1,1]) {
    const x = 0.108*sign;
    const shoulder = (female ? 1.47 : 1.546)+thick;
    const chest = (female ? .105 : .145)+thick;
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x,1.22,-0.28-thick), new THREE.Vector3(x,1.36,-0.272-thick),
      new THREE.Vector3(x,1.44,-0.255-thick), new THREE.Vector3(x,1.53+thick*.3,-0.18-thick),
      new THREE.Vector3(x,shoulder,-0.074-thick*.4),new THREE.Vector3(x,shoulder-.026,.034+thick*.5),
      new THREE.Vector3(x,1.36,chest-.01),new THREE.Vector3(x,1.245,chest),
      new THREE.Vector3(1.24*x,1.13,.073+thick),new THREE.Vector3((1.36+thick*4)*x,1.08,-.11-thick*.5),
    ]);
    const ribbon = new THREE.TubeGeometry(path,44,.021,10);
    const pos = ribbon.attributes.position!;
    for (let k=0;k<pos.count;k++) {
      const center = path.getPointAt(Math.floor(k/11)/44);
      pos.setY(k,center.y+(pos.getY(k)-center.y)*.38);
      pos.setZ(k,center.z+(pos.getZ(k)-center.z)*.38);
    }
    ribbon.computeVertexNormals();
    add(ribbon,strap,0,0,0);
    pocket(.042,.026,.018,x,1.26,chest+.003,buckle);
    pocket(.029,.012,.02,x,1.26,chest+.004,strap);
    pocket(0.043,0.035,0.024,x,1.28,-0.277-thick,buckle);
    pocket(0.083,0.19,0.125,sign*0.186,1.135,-0.173-thick,fabric);
    for (const r of [0.022,0.042,0.061]) {
      add(new THREE.TorusGeometry(r,0.003,5,18),strap,sign*0.246,1.46+thick*.3,-0.18-thick).rotation.y = Math.PI/2;
    }
  }
  // One thing to draw for each material, and not one for each buckle.
  const whole = weld(pack);
  if (quilt.length) {
    const sewn = new THREE.Mesh(made(quilt),stuff());
    sewn.castShadow = sewn.receiveShadow = true;
    whole.add(sewn);
  }
  return whole;
}
