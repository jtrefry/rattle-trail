// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Asks for a planet to be painted: by a worker, or on an old browser by the page.
import { journalWorker } from "../workers.ts";
import { createPainter } from "./brush.ts";
import type { Sitting } from "./brush-worker.ts";

type Painter=(sitting: Sitting) => Promise<ImageBitmap | null>;

/** The page itself, which takes longer. */
function ourselves(): Painter {
  const paint=createPainter(()=>document.createElement("canvas"));
  return async ({body,seen})=>{
    const sheet=paint(body,seen);
    return sheet && createImageBitmap(sheet);
  };
}

function hire(): Painter {
  if (!("OffscreenCanvas" in globalThis)) return ourselves();
  const worker=journalWorker("planets"), asked: { sitting: Sitting; done(picture: ImageBitmap | null | Promise<ImageBitmap | null>): void }[]=[];
  let instead: Painter | undefined;
  const giveUp=()=>{
    instead??=ourselves();
    for (const {sitting,done} of asked.splice(0)) done(instead(sitting));
  };
  worker.onmessage=({data}: MessageEvent<ImageBitmap | null>)=>data ? asked.shift()?.done(data) : giveUp();
  worker.onerror=giveUp;
  return sitting=>instead ? instead(sitting) : new Promise(done=>{ asked.push({sitting,done}); worker.postMessage(sitting); });
}

let painter: Painter | undefined;
/** Have the painter come, who takes a few seconds, before anybody has turned to a planet. */
export const callPainter=()=>{ painter??=hire(); };
/** A picture, which is the caller's to close, or null where nobody can paint one. Then a plain ball has to do. */
export const paint: Painter=sitting=>(painter??=hire())(sitting);
