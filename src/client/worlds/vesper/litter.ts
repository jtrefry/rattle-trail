// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Small sails that have fallen. One that lies on the ground for long enough
// goes brown, and then gray. It has nothing left to be black for.
import * as THREE from "three";
import { phone, speck } from "../painter.ts";
import { clad } from "../surfaces.ts";
import { cutOut, EDGES, letThrough, starlit } from "../thin.ts";
import type { Through } from "../thin.ts";

export const FADED=new THREE.Color(3.4,2.7,2.5);
/** Older still, and trodden on: more gray than red. */
const OLD=new THREE.Color(4.4,4,3.4);
export const FAINT: Through={color:0xff5a28,much:.25,share:"vesper-sail-share"};

/** One of them, this many meters long, curled up as it dried. */
export function fallen(seed: number,long: number,parts=phone ? 2 : 3): THREE.BufferGeometry {
  const shape=new THREE.PlaneGeometry(1,1,parts,parts), at=shape.attributes.position!, uv=shape.attributes.uv!, turn=6.28*speck(seed,3), curl=.45+.6*speck(seed,7);
  for (let i=0;i<at.count;i++) {
    const s=at.getX(i), t=at.getY(i), a=long*s*.62, b=long*t;
    at.setXYZ(i,a*Math.cos(turn)+b*Math.sin(turn),.012+long*curl*(.9*s*s+.6*t*t*(1+1.4*t)+.12*Math.sin(9*t+seed)*s),b*Math.cos(turn)-a*Math.sin(turn));
    uv.setXY(i,(seed%3+uv.getX(i))/3,uv.getY(i));
  }
  // Its upper side faces up.
  const faces=shape.index!;
  for (let i=0;i<faces.count;i+=3) { const first=faces.getX(i); faces.setX(i,faces.getX(i+1)); faces.setX(i+1,first); }
  shape.computeVertexNormals();
  return shape;
}
/** What they are made of, for any that are not part of the cover. */
export const faded=()=>clad("vesper-sail-cut","faded",map=>starlit(letThrough(cutOut(new THREE.MeshLambertMaterial({map,color:OLD,...EDGES})),{...FAINT,much:.08}),.75,FAINT.share));
