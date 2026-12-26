// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Shows the drawings that tools/drawings made. They come one by one, as
// somebody turns to them.
import { make } from "../dom.ts";

/** One of these, and another one tomorrow. */
export const ofTheDay=<Thing>(things: Thing[]): Thing | undefined=>things[Math.floor(Date.now()/86400000)%things.length];

/** One drawing, by its name in public/drawings. Until it is here, a pencil line looks for it. */
export function drawing(name: string,wide: number,high: number): HTMLImageElement {
  const picture=make("img","drawing waiting");
  // Its name stands beside it, or under it.
  picture.alt="";
  picture.width=wide;
  picture.height=high;
  picture.loading="lazy";
  picture.decoding="async";
  picture.onload=()=>picture.classList.remove("waiting");
  picture.onerror=()=>{ picture.classList.remove("waiting"); picture.alt="This drawing has come loose, and is somewhere else in the book."; };
  picture.src=`/drawings/${name}.webp`;
  return picture;
}
