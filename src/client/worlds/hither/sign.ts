// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// One shape, in dots: the bright salt on Yon's Mirror, the stones of one bed
// on Hither's Slate, and once in a while, a field of lights on another planet.

/** A dot, from -1 to 1 across. */
type Dot=readonly [x: number, y: number];

/** From the rattle to the head, so that it can be drawn a dot at a time. */
export const SERPENT: readonly Dot[]=[
  [-1,-.02],[-.92,0],[-.84,.02],
  ...Array.from({length:40},(_,i): Dot=>{ const along=i/39; return [-.72+1.42*along,.27*Math.sin(along*3*Math.PI)]; }),
  // The head, a little wider than the neck.
  [.78,.1],[.78,-.1],[.87,.09],[.87,-.09],[.95,0],
];

/** The other two beds, for anybody who has not looked. */
export const HOOP: readonly Dot[]=Array.from({length:34},(_,i): Dot=>[.6*Math.sin(i*Math.PI/17),.6*Math.cos(i*Math.PI/17)]);
export const ZIGZAG: readonly Dot[]=Array.from({length:41},(_,i): Dot=>[-.9+i*.045,.3*(1-Math.abs((i/5)%4-2))]);
