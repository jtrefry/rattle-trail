// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The ends of a far world. Nobody can walk out of one: the server turns them
// round (`server/src/game/brink.rt`), and the page turns their view
// (`../brink.ts`). Here is why they would want to turn round by themselves. On
// each side the ground goes on as something that nobody walks into: a scarp, a
// glacier, a hedge, or a long way down. It can be seen from forty meters.
//
// All of it lies beyond the edge. Inside, nothing changes, because there the
// server and the page have to agree on where the ground is.
import type { Realm } from "../api.ts";
import type { Face } from "./front.ts";
import { noise, rise, speck } from "./painter.ts";
import type { Painter } from "./painter.ts";

export type Side="west" | "east" | "north" | "south";
export const SIDES=["west","east","north","south"] as const;

/** Things that stand side by side along an end. */
export interface Row {
  /** Its model, by its name among those of the world. */
  kind: string;
  sides: readonly Side[];
  /** How far beyond the edge its middle is, in meters, and how far that wanders. */
  out: number;
  wander: number;
  /** How far one is from the next. */
  apart: number;
  sizes: [least: number, most: number];
  /** How much room one of size 1 takes, from its middle. Nobody walks through it. */
  wide?: number;
  /** Turn its front, which is +z, to the world. Otherwise each stands as it likes. */
  faces?: boolean;
  /** How many of them there are here, from 0 to 1. `along` is x on the north and south sides, and z on the others. */
  where?(along: number,side: Side): number;
}
export interface Ends {
  /** How much higher the ground is, `out` meters beyond a side. It is 0 at the edge, or where it begins. */
  rise(side: Side,out: number,along: number): number;
  /** How far inside a side the ground begins to change, where that is not at the edge. `out` is below 0 there. Not on Plume, whose server knows how high the ground is. */
  begins?: Partial<Record<Side, number>>;
  rows?: readonly Row[];
  /** Walls of rock or ice, each in one piece. See `front.ts`. */
  faces?: readonly Face[];
  /** How much of what covers the ground still grows out there. 1 is all of it. */
  grows?: number;
}

/** How far beyond each side a point is, in meters. Below 0 it is inside. */
export function beyond([west,east,north,south]: readonly number[],x: number,z: number): Record<Side, number> {
  return {west:west!-x,east:x-east!,north:north!-z,south:z-south!};
}
/** How far beyond the nearest edge a point is. Below 0 it is inside. */
export const outside=(ground: readonly number[],x: number,z: number)=>Math.max(ground[0]!-x,x-ground[1]!,ground[2]!-z,z-ground[3]!);

/** The ground of a world with its ends, and what stands on them. A world that comes round to itself has none. */
export function withEnds({height,ends}: Pick<Painter, "height" | "ends">,{ground,loops}: Pick<Realm, "ground" | "loops">) {
  if (!ends || loops) return {height,things:[],grows:()=>1};
  const [west,east,north,south]=ground as [number, number, number, number], all=ends.rows ?? [];
  const things=all.map(({kind,sides,out,wander,apart,sizes:[least,most],wide=1,faces,where=()=>1},n)=>({kind,at:sides.flatMap(side=>{
    const flat=side==="north" || side==="south", from=(flat ? west : north)-out-wander, to=(flat ? east : south)+out+wander, s=n*17+SIDES.indexOf(side)*5, at: Realm["things"][number]["at"]=[];
    for (let i=0,along=from;along<=to;i++,along+=apart*(.75+.5*speck(i,s+2))) {
      if (speck(i,s+3)>=where(along,side)) continue;
      const size=least+(most-least)*speck(i,s), away=Math.max(wide*size+.3,out+wander*(2*speck(i,s+1)-1)), inward=side==="west" ? Math.PI/2 : side==="east" ? -Math.PI/2 : side==="south" ? Math.PI : 0;
      at.push([side==="west" ? west-away : side==="east" ? east+away : along,side==="north" ? north-away : side==="south" ? south+away : along,wide*size,size,faces ? inward+.5*(speck(i,s+4)-.5) : 6.283*speck(i,s+4)]);
    }
    return at;
  })}));
  return {
    things,
    height(x: number,z: number) {
      let inside=0, sum=0, shares=0;
      const over=beyond(ground,x,z);
      // In a corner two ends meet, and each has its share.
      for (const side of SIDES) {
        const out=over[side], begins=ends.begins?.[side] ?? 0, along=side==="north" || side==="south" ? x : z;
        if (out<=-begins) continue;
        const edge=begins && ends.rise(side,Math.min(0,out),along);
        inside+=edge;
        if (out>0) { sum+=out*(ends.rise(side,out,along)-edge); shares+=out; }
      }
      return height(x,z)+inside+(shares && sum/shares);
    },
    /** How much grows at a point, as a share of what would. */
    grows:(x: number,z: number)=>1-(1-(ends.grows ?? .5))*rise(0,5,outside(ground,x,z)),
  };
}

/** From one hard step to the next, as rock stands: `steps` of them on the way from 0 to 1. */
export const stepped=(share: number,steps: number,hard=.7)=>{ const all=share*steps, part=all-Math.floor(all); return (Math.floor(all)+(1-hard)*part+hard*rise(.55,.95,part))/steps; };
/** How high a ridge is along an end, never the same for long: about 1. */
export const ragged=(along: number,seed: number)=>1+.32*noise(along/31+seed,seed)+.2*noise(along/9.7,seed+4);
