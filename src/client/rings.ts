// SPDX-License-Identifier: MIT

// The stone rings of a far world: which one goes home, and which are cold.
import type { Realm } from "./api.ts";

type Place=readonly [x: number, z: number];

/** Whether there is nowhere to go behind this ring yet. Then it is only a circle of stones: nothing glows, nothing hums, and no map speaks of it. */
export const isCold=({cold}: Realm,[x,z]: Place)=>cold.some(ring=>ring[0]===x && ring[1]===z);

/** The rings that somebody can go through. */
export const awake=(world: Realm)=>world.rings.filter(ring=>!isCold(world,ring));

/** The ring at the camp, which goes home. */
export const homeRing=({rings,camp}: Realm)=>[...rings].sort((a,b)=>Math.hypot(a[0]-camp.x,a[1]-camp.z)-Math.hypot(b[0]-camp.x,b[1]-camp.z))[0];
