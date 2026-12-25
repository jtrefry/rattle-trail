// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// One small drawing room for every picture that is made once and kept, such as
// a find or a page of the journal. A browser allows only a few of them.
import * as THREE from "three";

let room: THREE.WebGLRenderer | null=null, closing=0;

/** Draw with it at once, and copy the picture out. It closes when nobody has asked for a while. */
export function studio(wide: number,high: number): THREE.WebGLRenderer {
  if (!room) {
    room=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    room.setPixelRatio(1);
  }
  room.setSize(wide,high,false);
  clearTimeout(closing);
  closing=window.setTimeout(()=>{
    room?.dispose();
    room?.forceContextLoss();
    room=null;
  },3000);
  return room;
}
