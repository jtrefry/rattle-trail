// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The worker that paints the planets of the star map, so that no page has to
// wait for one. It answers in the order in which it was asked.
import type { Body } from "../api.ts";
import { createBrush } from "./brush.ts";
import type { Seen } from "./planets.ts";

export interface Sitting { body: Body; seen: Seen }

// This file runs in a worker, and TypeScript thinks that every file is a page.
const page=globalThis as unknown as { onmessage: (event: MessageEvent<Sitting>) => void; postMessage(picture: ImageBitmap | null, moved?: Transferable[]): void };
const sheet=new OffscreenCanvas(8,8), brush=createBrush(sheet);

page.onmessage=({data})=>{
  // Some browsers have this canvas, and nothing to paint on it with.
  if (!brush) return page.postMessage(null);
  brush(data.body,data.seen);
  const picture=sheet.transferToImageBitmap();
  page.postMessage(picture,[picture]);
};
