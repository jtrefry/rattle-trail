// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A small drawing of each thing that goes in a pack, in lines, for a page.

/** Paths in a box of 24 by 24. A name with nothing here gets a plain bundle. */
const DRAWN: Record<string, string>={
  mask:"M5 9c0-3 3-5 7-5s7 2 7 5v3c0 3-3 4-4 6-.6 1.4-1.6 2-3 2s-2.4-.6-3-2c-1-2-4-3-4-6zM5 9 2 8M19 9l3-1M9.5 15h5M10 17.5h4M7.5 9.5h3.5M13 9.5h3.5",
  tank:"M8 8c0-2 1.5-3 4-3s4 1 4 3v11c0 1.5-1 2-2 2h-4c-1 0-2-.5-2-2zM12 5V2.5M9.5 2.5h5M8 11h8M8 16h8",
  canteen:"M12 6c5 0 7 3.5 7 7.5S16.5 21 12 21s-7-3.5-7-7.5S7 6 12 6zM10 6V3h4v3M5.5 11C3 9 4 4 10 4M18.5 11C21 9 20 4 14 4M8.5 14.5c1.5-1.5 2.5 1 3.7 0s2-1 3.3 0",
  coat:"M9 3 4 6l-2 9 3 1 1-4v9h12v-9l1 4 3-1-2-9-5-3c-1 2-5 2-6 0zM12 5v16M14 11h2.5M7.5 11H10",
  sunshade:"M12 4C6.5 4 3 8 2.5 13c1.5-1.5 3.5-1.5 4.7 0 1.3-1.5 3.3-1.5 4.8 0 1.5-1.5 3.5-1.5 4.8 0 1.2-1.5 3.2-1.5 4.7 0C21 8 17.5 4 12 4zM12 2v2M12 13v6.5c0 2-3 2-3 0",
  lamp:"M8 9h8l1 9H7zM9 9c0-2 1.3-3 3-3s3 1 3 3M6 18h12v3H6zM12 6V3M9 3h6M12 11.5c1.5 1.5 1.5 3 0 4-1.5-1-1.5-2.5 0-4z",
  rope:"M12 4c5 0 8 2.2 8 5s-3 5-8 5-8-2.2-8-5 3-5 8-5zM12 7.5c2.2 0 3.5.6 3.5 1.5s-1.3 1.5-3.5 1.5S8.5 9.9 8.5 9s1.3-1.5 3.5-1.5zM4 9v4c0 2.8 3 5 8 5s8-2.2 8-5V9M17 17c.5 2-1 4-3 4",
  case:"M3 8h18v12H3zM9 8V5h6v3M3 12.5h18M12 14.5v4M10 16.5h4",
  jar:"M8 3h8v3H8zM8.5 6C6.5 7 6 8.5 6 10v8c0 2 1 3 3 3h6c2 0 3-1 3-3v-8c0-1.5-.5-3-2.5-4M10 16.5c0-2 2-2.5 2-5 2 1.5 2.5 6 0 6.5-1 0-2-.5-2-1.5z",
  antivenom:"M4 14 14 4c2-2 6 2 4 4L8 18c-2 2-6-2-4-4zM9 9l6 6M10.5 11.5h.1M12.5 9.5h.1M14 11.5h.1M12 13.5h.1M18 16l3 5M15 19l2 2",
  salve:"M4 11c0-1.7 3.5-3 8-3s8 1.3 8 3-3.5 3-8 3-8-1.3-8-3zM4 11v5c0 1.7 3.5 3 8 3s8-1.3 8-3v-5M9 11c1-1 2 .5 3 0s2-1 3 0M12 5V3M7 5.5 6 4M17 5.5 18 4",
  wrap:"M4 6c5 3 11 3 16 0v4c-5 3-11 3-16 0zM8 11.5V21h4v-9M12 17h4v-5.5M9 21v1.5M11 21v1.5M13.5 17v1.5M15 17v1.5",
  breath:"M8 12h8c2 2 3 4 3 6 0 2-2 3-7 3s-7-1-7-3c0-2 1-4 3-6zM8.5 12h7M12 11C11 8 11 5 12 2.5c1.5 2.5 1.5 5.5 0 8.5zM10 11C8 10 6.5 8 6 5.5c2.5 1 4 3 4 5.5zM14 11c2-1 3.5-3 4-5.5-2.5 1-4 3-4 5.5z",
  home:"M3.5 12 12 4l8.5 8M6 10v10h12V10M10 20v-6h4v6",
  lost:"M4 8c3-3 5 3 8 0s5 3 8 0M4 14c3-3 5 3 8 0s5 3 8 0M9 19h6",
  finds:"M12 3l6 6-6 12L6 9zM6 9h12M12 3l-2.5 6L12 21l2.5-12z",
};
const PLAIN="M5 9c4 2 10 2 14 0l1 9c0 2-3 3-8 3s-8-1-8-3zM9 9c-1-3 0-5 3-5s4 2 3 5";

/** The same drawing in chalk, `wide` pixels wide, with its corner at `x` and `y`. */
export function chalk(ink: CanvasRenderingContext2D,id: string,x: number,y: number,wide: number) {
  ink.save();
  ink.translate(x,y);
  ink.scale(wide/24,wide/24);
  ink.lineCap=ink.lineJoin="round";
  ink.stroke(new Path2D(DRAWN[id] ?? PLAIN));
  ink.restore();
}

/** A drawing of a thing. `name` is for whoever cannot see it; without one it says nothing. */
export function icon(id: string,name="") {
  const box=document.createElementNS("http://www.w3.org/2000/svg","svg"), path=document.createElementNS("http://www.w3.org/2000/svg","path");
  box.setAttribute("viewBox","0 0 24 24");
  box.setAttribute("class","icon");
  if (name) { box.setAttribute("role","img"); box.setAttribute("aria-label",name); box.append(Object.assign(document.createElementNS("http://www.w3.org/2000/svg","title"),{textContent:name})); }
  else box.setAttribute("aria-hidden","true");
  path.setAttribute("d",DRAWN[id] ?? PLAIN);
  box.append(path);
  return box;
}
