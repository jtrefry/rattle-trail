// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";
import type { Ground } from "./actor.ts";
import type { Track } from "./api.ts";
import { drawOn } from "./draw-on.ts";

type Mark = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

// Reuse the ground textures as marks pass in and out of sight.
const textures=new Map<string, THREE.Texture>();
function texture(kind: string): THREE.Texture {
  if (textures.has(kind)) return textures.get(kind)!;
  const canvas=document.createElement("canvas");
  canvas.width=256;
  canvas.height=128;
  const pen=drawOn(canvas);
  pen.lineCap="round";
  if (kind==="Disturbed leaves") {
    for (let i=0;i<29;i++) {
      pen.save();
      pen.translate(21+i*7.6,64+Math.sin(i*.34)*21+(i%2 ? -17 : 17));
      pen.rotate(Math.sin(i*2.4)*1.2);
      pen.fillStyle=["#865423","#dfa34c","#bd7132","#ede193"][i%4]!;
      pen.beginPath();
      pen.moveTo(-13,0);
      pen.quadraticCurveTo(-2,-12,14,0);
      pen.quadraticCurveTo(1,10,-13,0);
      pen.fill();
      pen.strokeStyle="#57371c";
      pen.beginPath();
      pen.moveTo(-15,0);
      pen.lineTo(9,0);
      pen.stroke();
      pen.restore();
    }
  } else {
    const shed=kind==="Shed skin";
    for (let i=12;i<246;i++) {
      const y=64+27*Math.sin(i/31);
      const width=(shed ? 11 : 6)*Math.sin(i*Math.PI/256)**.52;
      pen.fillStyle=shed ? "#e9d7adba" : "#37210ecc";
      pen.fillRect(i,y-width,1,width*2);
      pen.fillStyle=shed ? "#fff8dd" : "#e8c58699";
      pen.fillRect(i,y+width,1,2);
      if (shed && i%5===0) pen.fillRect(i,y-width,1,width*1.8);
    }
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  textures.set(kind,map);
  return map;
}

export function placeTracks(scene: THREE.Scene,actors: Map<string, {group: THREE.Object3D}>,tracks: Track[],height: Ground) {
  const seen=new Set<string>();
  for (const mark of tracks) {
    const id="prop-track-"+mark.id;
    seen.add(id);
    let actor=actors.get(id);
    if (!actor) {
      const geometry=new THREE.PlaneGeometry(1.6,.8,12,6);
      geometry.rotateX(-Math.PI/2);
      geometry.rotateY(["east","south","west","north"].indexOf(mark.direction!)*-Math.PI/2);
      const pos=geometry.attributes.position!;
      for (let i=0;i<pos.count;i++) pos.setY(i,height(mark.x+pos.getX(i),mark.z+pos.getZ(i))+.036);
      const material=new THREE.MeshBasicMaterial({map:texture(mark.kind),transparent:true,depthWrite:false});
      const group=new THREE.Mesh(geometry,material);
      group.position.set(mark.x,0,mark.z);
      scene.add(group);
      actor={group};
      actors.set(id,actor);
    }
    (actor.group as Mark).material.opacity=mark.fresh ? .96 : .48;
  }
  for (const [id,actor] of actors) {
    if (!id.startsWith("prop-track-") || seen.has(id)) continue;
    scene.remove(actor.group);
    (actor.group as Mark).geometry.dispose();
    (actor.group as Mark).material.dispose();
    actors.delete(id);
  }
}
