// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Where every sun, planet and moon is, and what hour that makes it. All of it
// follows from the server's clock, so the star map can never be wrong.
import type { Body, Planet } from "../api.ts";

const TAU=2*Math.PI;
/** The part of a number after the point, also for one below zero. */
export const part=(n: number)=>n-Math.floor(n);

/** A point on the map. The system lies flat, and y is up out of it. */
export interface Point { x: number; z: number }

/**
 * Where a body is, seen from what it goes round: how far round, from 0 to 1,
 * and how far out. `clock` is how many of its world's years have passed. The
 * server works it out the same way: see `where_is` in `book.rt`.
 */
export function whereIs(body: Body,clock: number): [round: number, away: number] {
  const {turns,starts,stretch,nearest,away}=body;
  if (!stretch) return [part(turns*clock+starts),away];
  // Kepler's sum: it moves fastest when it is nearest.
  const from=TAU*turns*(clock-nearest);
  let around=from;
  for (let i=0;i<8;i++) around-=(around-stretch*Math.sin(around)-from)/Math.max(.1,1-stretch*Math.cos(around));
  const turned=2*Math.atan2(Math.sqrt(1+stretch)*Math.sin(around/2),Math.sqrt(1-stretch)*Math.cos(around/2));
  return [part(starts+turns*nearest+turned/TAU),away*(1-stretch*Math.cos(around))];
}

/** A point of a body's path, however fast it goes along it. */
export function along({stretch,nearest,starts,turns,away}: Body,round: number): Point {
  const from=TAU*(round-starts-turns*nearest), out=stretch ? away*(1-stretch*stretch)/(1+stretch*Math.cos(from)) : away;
  return {x:out*Math.cos(TAU*round),z:-out*Math.sin(TAU*round)};
}

/** Where everything is at once. The middle of a system may be an empty place that two suns go round. */
export function places(system: Body[],clock: number): Map<string, Point> {
  const found=new Map<string, Point>();
  const find=(id: string): Point=>{
    const had=found.get(id), body=system.find(one=>one.id===id);
    if (had) return had;
    let at={x:0,z:0};
    if (body?.around) {
      const middle=find(body.around), [round,away]=whereIs(body,clock);
      at={x:middle.x+away*Math.cos(TAU*round),z:middle.z-away*Math.sin(TAU*round)};
    }
    found.set(id,at);
    return at;
  };
  for (const {id} of system) find(id);
  return found;
}

/** Which way the ring of a world looks out, as a share of a turn, or null if its ground has no fixed place. */
export function ringAt(body: Body,at: Map<string, Point>,clock: number): number | null {
  const me=at.get(body.id)!, toward=(to: Point)=>part(Math.atan2(-(to.z-me.z),to.x-me.x)/TAU);
  const middle=at.get(body.around ?? "") ?? {x:0,z:0};
  if (body.locked!=null) return part(toward(middle)+body.locked);
  if (!body.day) return null;
  // Halfway between sunrise and sunset, it looks straight at its sun.
  const [up,down]=body.day, light=part(down-up), hour=part(clock-up);
  return part(toward(middle)-.25+(hour<light ? .5*hour/light : .5+.5*(hour-light)/(1-light)));
}

/**
 * On a stretched path, a year has one summer, for the whole world at once: how
 * much of it there is, from 0 to 1. The ice holds for a long time, and then it
 * goes all at once.
 */
export function warmth(body: Body,clock: number): number {
  if (!body.stretch) return 0;
  const [,away]=whereIs(body,clock), near=(1+body.stretch-away/body.away)/(2*body.stretch);
  return Math.max(0,Math.min(1,4*near-1.29));
}

/** Whether a neighbor stands between a body and a sun. The map draws everything far too large, so only close neighbors count, and only for a world that lives by them. */
export function shaded(body: Body,sun: Body,system: Body[],at: Map<string, Point>): boolean {
  const me=at.get(body.id)!, light=at.get(sun.id)!, dx=light.x-me.x, dz=light.z-me.z, far=Math.hypot(dx,dz);
  const middle=system.find(one=>one.id===body.around);
  if (!middle || middle.shape==="sun" || body.locked==null) return false;
  return system.some(other=>{
    if (other===body || !other.size || (other!==middle && other.around!==body.around)) return false;
    const {x,z}=at.get(other.id)!, ahead=((x-me.x)*dx+(z-me.z)*dz)/far;
    return ahead>0 && Math.abs((x-me.x)*dz-(z-me.z)*dx)/far<other.size;
  });
}

// ---- The hour ----

/** What a world's clock says, and what it says next. */
export function hourOf({hours,year}: Planet,clock: number) {
  const phase=part(clock), index=hours.findLastIndex(hour=>hour.from<=phase);
  const now=hours.at(index), next=hours[(index+1)%hours.length];
  return now && {says:now.says,next:next && next!==now ? {says:next.says,wait:part(next.from-phase)*year} : null};
}

/** How long that is, in words. */
export function wait(ms: number): string {
  const minutes=Math.max(1,Math.round(ms/60000)), hours=Math.round(minutes/60);
  return minutes<90 ? minutes+(minutes===1 ? " minute" : " minutes") : hours<48 ? hours+" hours" : Math.round(hours/24)+" days";
}
