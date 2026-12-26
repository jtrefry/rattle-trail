// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The worker that paints the planets of the star map, so that no page has to
// wait for one. It answers in the order in which it was asked.
import type { Body } from "../api.ts";
import { createPainter } from "./brush.ts";
import type { Seen } from "./planets.ts";

export interface Sitting { body: Body; seen: Seen }

// This file runs in a worker, and TypeScript thinks that every file is a page.
const page=globalThis as unknown as { onmessage: (event: MessageEvent<Sitting>) => void; postMessage(picture: ImageBitmap | null, moved?: Transferable[]): void };
const paint=createPainter(()=>new OffscreenCanvas(8,8));

page.onmessage=({data})=>{
  const sheet=paint(data.body,data.seen);
  // Some browsers have this canvas, and nothing to paint on it with.
  if (!sheet) return page.postMessage(null);
  const picture=sheet.transferToImageBitmap();
  page.postMessage(picture,[picture]);
};
