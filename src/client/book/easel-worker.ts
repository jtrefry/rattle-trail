// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The worker that draws a player's own snakes. The page sends it a canvas, then
// a snake, and then how to look at it, one drawing at a time.
import type { Traits } from "../snake-skin.ts";
import { createEasel } from "./easel.ts";
import type { Seen } from "./easel.ts";

export type Ask={ paper: OffscreenCanvas } | { look: Traits; light: boolean; ticket: number } | { seen: Seen };
/** A snake is ready, or would not sit, or one more drawing is done. */
export type Answer={ ready: number } | { trouble: number } | { drawn: true };

// This file runs in a worker, and TypeScript thinks that every file is a page.
const page=globalThis as unknown as { onmessage: (event: MessageEvent<Ask>) => void; postMessage(answer: Answer): void };
let easel: ReturnType<typeof createEasel> | undefined;

page.onmessage=({data})=>{
  if ("paper" in data) easel=createEasel(data.paper);
  else if ("look" in data) {
    const {look,light,ticket}=data;
    easel!.seat(look,light).then(sits=>{ if (sits) page.postMessage({ready:ticket}); },error=>{ console.error(error); page.postMessage({trouble:ticket}); });
  } else {
    easel!.draw(data.seen);
    page.postMessage({drawn:true});
  }
};
