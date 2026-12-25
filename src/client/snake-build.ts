// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// Has snakes built, a few at a time, by workers that stay for the next one.
// Whoever looks like somebody that was just here is not built again.

import { buildAnimalData, clearBuildCache } from "procedural-animals";
import { lighten } from "../snake-model/light.ts";
import type { Drawable } from "../snake-model/light.ts";
import type { Shape } from "../snake-model/skin.ts";
import type { Answer, Order } from "../snake-model/worker.ts";

/** Workers at once, how long one waits for more to do, in milliseconds, and how many snakes are remembered. */
const CREW = 2, WAITS = 20000, KNOWN = 12;

interface Job { order: Order; done(made: Drawable): void; failed(why: Error): void }
interface Hand { worker: Worker; job: Job | null; leaves: ReturnType<typeof setTimeout> | null }

const jobs: Job[] = [], crew: Hand[] = [], known = new Map<string, Promise<Drawable>>();
let hire: () => Worker | null = () => null;
/** Say where workers come from. Without any, a snake is built right here. */
export function setCrew(from: () => Worker | null) { hire = from; }

function next(hand: Hand) {
  const job = hand.job = jobs.shift() ?? null;
  if (hand.leaves) clearTimeout(hand.leaves);
  hand.leaves = null;
  if (job) hand.worker.postMessage(job.order);
  else hand.leaves = setTimeout(() => dismiss(hand), WAITS);
}

function dismiss(hand: Hand) {
  hand.worker.terminate();
  crew.splice(crew.indexOf(hand), 1);
}

/** One more worker, if there may be another. */
function another() {
  let worker: Worker | null = null;
  try { worker = hire(); } catch { /* A page that may not have workers builds without them. */ }
  if (!worker) return false;
  const hand: Hand = { worker, job: null, leaves: null };
  worker.onmessage = ({ data }: MessageEvent<Answer>) => {
    if ("made" in data) hand.job?.done(data.made); else hand.job?.failed(new Error(data.failed));
    next(hand);
  };
  worker.onerror = event => {
    hand.job?.failed(new Error(event.message || "a snake could not be built"));
    dismiss(hand);
    if (jobs.length) another();
  };
  crew.push(hand);
  next(hand);
  return true;
}

function build(order: Order, first: boolean): Promise<Drawable> {
  return new Promise((done, failed) => {
    const job = { order, done, failed };
    if (first) jobs.unshift(job); else jobs.push(job);
    const free = crew.find(hand => !hand.job);
    if (free) return next(free);
    if (crew.length < CREW && another() || crew.length) return;
    jobs.splice(jobs.indexOf(job), 1);
    buildAnimalData("snake", { ...order.options, worker: false }).then(shape => {
      // The package remembers what it built, and this one gets colors of its own.
      clearBuildCache();
      done(lighten(shape as unknown as Shape, order.look, order.finish, order.whole));
    }).catch(failed);
  });
}

/** Everything that is needed to draw this snake. `first` puts it before all others that wait. */
export function builtSnake(order: Order, first = false): Promise<Drawable> {
  const key = JSON.stringify([order.options, order.look, order.finish, order.whole]);
  let made = known.get(key);
  // The one that was asked for longest ago is forgotten first.
  known.delete(key);
  if (!made) {
    made = build(order, first);
    made.catch(() => known.delete(key));
  }
  known.set(key, made);
  for (const old of known.keys()) { if (known.size <= KNOWN) break; known.delete(old); }
  return made;
}
