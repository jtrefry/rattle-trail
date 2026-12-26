// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The drawing table of draw.mjs. Everybody in the journal sits here once, for
// each hand that draws them.
import * as THREE from "three";
import { draw } from "../../src/client/book/ink.ts";
import type { Hand } from "../../src/client/book/ink.ts";
import { changed, measure } from "./measure.ts";
import type { Measure } from "./measure.ts";
import { sitter, SMALL } from "./sitters.ts";
import { plainly } from "./snakes.ts";
import type { Sitter } from "./sitters.ts";

const room=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
room.setPixelRatio(1);

// The surfaces of a model come in their own time, and nobody is drawn without a skin.
let coming=0;
THREE.DefaultLoadingManager.onStart=()=>{ coming=1; };
THREE.DefaultLoadingManager.onLoad=()=>{ coming=0; };
const dressed=async()=>{ do await new Promise(done=>setTimeout(done,60)); while (coming); };

/** Nothing on it shines, whatever it says itself. */
function dull(material: THREE.MeshStandardMaterial) {
  if (material.userData.dull) return;
  const {onBeforeCompile}=material, key=material.customProgramCacheKey();
  material.userData.dull=true;
  material.onBeforeCompile=(shader,room)=>{
    onBeforeCompile.call(material,shader,room);
    shader.fragmentShader=shader.fragmentShader.replace("#include <lights_physical_fragment>","roughnessFactor=max(roughnessFactor,.8);\n#include <lights_physical_fragment>");
  };
  material.customProgramCacheKey=()=>key+"dull";
  material.needsUpdate=true;
}

/**
 * Leaves are cut out of pictures, and let what is behind them say how solid
 * they are. Paper needs a plain answer. Paper does not shine either: a glint
 * would be drawn as a mark on somebody's nose.
 */
function solid(object: THREE.Object3D) {
  object.traverse(part=>{
    if (part instanceof THREE.Mesh) for (const material of [part.material].flat() as THREE.Material[]) {
      if (material instanceof THREE.MeshStandardMaterial) dull(material);
      if (!material.alphaToCoverage) continue;
      material.alphaToCoverage=false;
      material.blending=THREE.NormalBlending;
      material.needsUpdate=true;
    }
  });
}

let who: Sitter | null=null, called="";
/** Somebody is called in, and is measured. They only dress up if they are drawn. */
async function invite(name: string): Promise<Measure | null> {
  who?.done?.();
  who=null;
  called=name;
  plainly(true);
  const plain=await sitter(name), size=plain && measure(plain);
  plain?.done?.();
  return size;
}

/** Whether there is no ink on the paper, or not even paper. */
function empty(sheet: OffscreenCanvas): boolean {
  const {data}=sheet.getContext("2d")!.getImageData(0,0,sheet.width,sheet.height);
  return !data.some((value,i)=>i%4===0 && value<200 && data[i+3]!>0);
}

/** One drawing of whoever is here, as a WebP file in base64. */
async function make(hand: Hand,wide: number,high: number,quality: number): Promise<string> {
  plainly(false);
  who??=(await sitter(called))!;
  await dressed();
  solid(who.object);
  const sheet=new OffscreenCanvas(wide,high), now=()=>draw(room,who!,hand,sheet);
  // The first drawing of the day may come before its skin does.
  for (let i=0;i<5 && (!i || empty(sheet));i++) {
    if (i) await new Promise(done=>setTimeout(done,300));
    if (who!.during) who!.during(now); else now();
  }
  if (empty(sheet)) throw new Error("nothing was drawn");
  const bytes=new Uint8Array(await (await sheet.convertToBlob({type:"image/webp",quality})).arrayBuffer());
  let text="";
  for (let i=0;i<bytes.length;i+=8192) text+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(text);
}

Object.assign(globalThis,{studio:{invite,make,changed,SMALL}});
