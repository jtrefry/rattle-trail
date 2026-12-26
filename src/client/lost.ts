// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The graphics card can stop at any moment and start again: a laptop wakes up,
// a driver is renewed, a phone needs its memory for something else. The trail
// goes on meanwhile, so whoever is on it is told why they see nothing.
import type * as THREE from "three";

/** How long it may take before somebody is told how to help it along, in milliseconds. Most are back within one second. */
const PATIENCE=8000;

/** Say so in `words` while the picture is away: at first that it is `soon` back, and then, if it is `slow`, what they can do. */
export function sayWhileLost(canvas: HTMLCanvasElement,words: HTMLElement,soon: HTMLElement,slow: HTMLElement) {
  const tell=(late: boolean)=>{ soon.hidden=late; slow.hidden=!late; };
  let waiting=0;
  canvas.addEventListener("webglcontextlost",()=>{
    clearTimeout(waiting);
    tell(false);
    words.hidden=false;
    waiting=window.setTimeout(()=>tell(true),PATIENCE);
  });
  canvas.addEventListener("webglcontextrestored",()=>{
    clearTimeout(waiting);
    // Everything goes to the card once more in the next picture, and the words stay until it is there.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{ words.hidden=true; }));
  });
}

/**
 * Three sends the card all that it has in memory. What was drawn on the card
 * itself is nowhere else, so `again` makes that once more, and every shadow is
 * drawn anew, even one that rests because its sun is down.
 */
export function mendWhenBack(canvas: HTMLCanvasElement,scene: THREE.Scene,again: ()=>void) {
  canvas.addEventListener("webglcontextrestored",()=>{
    scene.traverse(one=>{
      const {shadow}=one as THREE.DirectionalLight;
      if (shadow) shadow.map=null;
    });
    again();
  });
}
