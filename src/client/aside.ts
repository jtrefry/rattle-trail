// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The camera behind a player swings a little to one side when somebody stands
// where it would be, or between it and the player. Otherwise the whole picture
// is the inside of their shirt.
interface Spot { x: number; z: number }

/** How much room a body needs beside the line of sight, in meters. */
const ROOM=.7;
/** Whoever stands this close to the player is beside them, and hides nothing. */
const CLOSE=.6;
/** Farther round than this, nobody would know what is in front of them. */
const MOST=1.1;

const turned=(angle: number)=>Math.atan2(Math.sin(angle),Math.cos(angle));

/**
 * How far to swing, as an angle, from a camera that is `far` meters from the
 * player, in the direction `orbit`. It is the least that shows past everybody,
 * and 0 where nothing does.
 */
export function swingPast(player: Spot,orbit: number,far: number,others: readonly Spot[],size=1): number {
  const room=ROOM*size, close=CLOSE*size;
  const inTheWay=others.flatMap(one=>{
    const x=one.x-player.x, z=one.z-player.z, away=Math.hypot(x,z);
    if (away<=close || away>=far+room) return [];
    // Little by little, so that nothing jumps when somebody walks up from behind.
    const part=Math.min(1,(away-close)/(.5*size),(far+room-away)/room);
    return [{at:turned(Math.atan2(x,z)-orbit),needs:part*Math.asin(Math.min(1,room/away))}];
  });
  const clear=(swing: number)=>inTheWay.every(({at,needs})=>Math.abs(turned(at-swing))>=needs-1e-6);
  const ways=[0,...inTheWay.flatMap(({at,needs})=>[at-needs,at+needs])].filter(way=>Math.abs(way)<=MOST && clear(way));
  return ways.sort((a,b)=>Math.abs(a)-Math.abs(b))[0] ?? 0;
}
