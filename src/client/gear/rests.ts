// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where each thing hangs on a pack, and how it is turned: left, up, and ahead
// of the middle of the feet, in meters. They are all here together, because
// each has to leave room for the others. `test/gear.test.mjs` tries them on.

export type Rest=readonly [at: readonly [x: number, y: number, z: number], turn: readonly [x: number, y: number, z: number]];

/** The jars stand in a row, in the middle and low. */
export const jarRest=(i: number,many: number): Rest=>[[(i-(many-1)/2)*.075,1.018,-.312],[0,i,0]];
/** Up to five tanks. Two are side by side, and the others behind them. */
const TANKS=[[-.052,0],[.052,0],[0,-.088],[-.104,-.088],[.104,-.088]] as const;
export const TANK_LOW=1.205;
export function tankRest(i: number,many: number): Rest {
  const [x,z]=many===1 ? [0,0] : TANKS[i]!;
  return [[x,TANK_LOW,-.336+z],[0,i*1.7,0]];
}
export const RESTS={
  // Rolled up, under the pack.
  coat:[[0,.925,-.19],[0,0,0]],
  // Upright along the right side, ahead of the lamp.
  sunshade:[[-.27,1.235,-.235],[.03,.4,0]],
  lamp:[[-.166,1.14,-.318],[0,.5,0]],
  rope:[[.262,1.36,-.185],[0,.06,.06]],
  case:[[.188,1.09,-.322],[0,Math.PI+.12,0]],
} as const satisfies Record<string, Rest>;
