// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";

export function makePick() {
  const pick = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color:0x542a10,roughness:0.78 });
  const steel = new THREE.MeshStandardMaterial({ color:0x585654,roughness:0.47,metalness:0.79 });
  const leather = new THREE.MeshStandardMaterial({ color:0x462e21,roughness:0.93 });
  function part(shape: THREE.BufferGeometry,material: THREE.Material,y: number) {
    const mesh = new THREE.Mesh(shape,material);
    mesh.position.y = y;
    mesh.castShadow = true;
    pick.add(mesh);
    return mesh;
  }
  part(new THREE.CylinderGeometry(0.027,0.022,0.97,14),wood,0.1);
  part(new THREE.CylinderGeometry(0.049,0.046,0.13,10),steel,0.515);
  for (let i=0; i<16; i++) {
    part(new THREE.CylinderGeometry(0.027,0.028,0.024,12),leather,-0.365+i*0.024).rotation.z = 0.075;
  }
  for (const side of [-1,1]) {
    const arm = new THREE.CylinderGeometry(side > 0 ? 0.003 : 0.034,0.048,0.33,8,12);
    const pos = arm.attributes.position;
    for (let i=0; i<pos.count; i++) {
      const t = pos.getY(i)/0.33+0.5;
      const edge = side < 0 ? 1 - 0.92*t*t : 1;
      pos.setXYZ(i,side*t*0.33,-side*pos.getX(i)*edge - 0.11*t*t,pos.getZ(i));
    }
    arm.computeVertexNormals();
    part(arm,steel,0.52);
  }
  return pick;
}
