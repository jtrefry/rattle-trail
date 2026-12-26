// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What to ask of a graphics card that has too little room. A weak phone has, and
// so has a strong card with thirty other pages open. The card does not say so by
// itself: it hands out a smaller picture than it was asked for, it leaves a
// photograph out, or it gives up. So the trail looks, and asks for less.
import type * as THREE from "three";

/** What to ask for, from everything to the least: the share of the picture's width, the longest side of a photograph in pixels, and shadows. */
const LEVELS=[
  {share:1,side:Infinity,shadows:true},
  {share:.75,side:1024,shadows:true},
  {share:.6,side:512,shadows:false},
] as const;
/** The card gave up twice within this time, in milliseconds: it was too much for it. */
const AGAIN=300_000;
/** How long to make do with a smaller picture before asking for the whole one, in milliseconds. It doubles each time. */
const WAIT=60_000;
/** How long nothing new has gone to the card before it is asked whether it had room, in milliseconds. The question holds it up. */
const SETTLED=1500;

/** How much of the width and the height that a canvas asked for its picture has. It is less when the card had no room. */
function granted(renderer: THREE.WebGLRenderer) {
  const {width,height}=renderer.domElement, gl=renderer.getContext();
  // Without a card it has no size at all, and that is another matter.
  return gl.isContextLost() ? 1 : Math.min(1,gl.drawingBufferWidth/width,gl.drawingBufferHeight/height);
}

/** Ask for a picture no larger than the card can give. Otherwise only the lower left corner of it would be seen, as large as the whole. */
export function settle(renderer: THREE.WebGLRenderer) {
  for (let tries=0, share=granted(renderer);share<1 && tries<5;tries++, share=granted(renderer)) renderer.setPixelRatio(renderer.getPixelRatio()*share);
}

/** Watch the card of the trail. Call the answer before each picture, when the canvas has its size. While the card is `busy`, nothing is asked that it would answer only after all the rest. */
export function makeThrift(renderer: THREE.WebGLRenderer,now: () => number=()=>performance.now()) {
  const canvas=renderer.domElement, gl=renderer.getContext(), full=renderer.getPixelRatio();
  let level=0, lost=-Infinity, own=false, things=0, since=Infinity, whole=Infinity, wait=WAIT;
  const best=()=>full*LEVELS[level]!.share;
  const less=()=>{
    if (level===LEVELS.length-1) return false;
    level++;
    console.warn("The graphics card has too little room, so the trail asks for less of it");
    return true;
  };
  canvas.addEventListener("webglcontextlost",()=>{
    // A page that nobody looks at loses its card for no fault of its own.
    if (!own && !document.hidden) {
      if (now()-lost<AGAIN) less();
      lost=now();
    }
    own=false;
  });
  canvas.addEventListener("webglcontextrestored",()=>{
    const {side,shadows}=LEVELS[level]!;
    renderer.capabilities.maxTextureSize=Math.min(renderer.capabilities.maxTextureSize,side);
    renderer.shadowMap.enabled=shadows;
    renderer.setPixelRatio(best());
    things=0;
  });
  /** Whether the card had no room for something since the last time. */
  const hadNoRoom=()=>{
    for (let i=0, error: number=gl.getError();i<9 && error!==gl.NO_ERROR;i++, error=gl.getError()) if (error===gl.OUT_OF_MEMORY) return true;
    return false;
  };
  return (busy=false)=>{
    if (gl.isContextLost()) return;
    const time=now();
    if (time>whole) {
      whole=Infinity;
      renderer.setPixelRatio(best());
    }
    if (granted(renderer)<1) {
      settle(renderer);
      whole=time+wait;
      wait*=2;
    }
    const {textures,geometries}=renderer.info.memory;
    if (things!==textures+geometries) {
      things=textures+geometries;
      since=time;
    } else if (!busy && time-since>SETTLED) {
      since=Infinity;
      if (hadNoRoom() && less()) {
        // Nobody can tell which photograph is missing. Everything goes to the card once more, and smaller.
        own=true;
        renderer.forceContextLoss();
        setTimeout(()=>renderer.forceContextRestore(),200);
      }
    }
  };
}
