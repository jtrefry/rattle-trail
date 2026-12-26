// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A scene that shows something small brings the view close to it. Whoever began
// it stands right beside that, and so may their friends, and nobody wants to
// see the back of a pair of trousers instead.
import type * as THREE from "three";
import type { Now } from "./painter.ts";

interface Spot { x: number; z: number }
/** Half as wide as somebody with a pack on, and a little more, in meters. */
const BROAD=.5;

/** How far somebody stands from the line between two points, on the ground. Whoever is behind the one who looks may be nearer. */
function beside(one: Spot,from: Spot,to: Spot) {
  const x=to.x-from.x, z=to.z-from.z, share=Math.max(0,((one.x-from.x)*x+(one.z-from.z)*z)/Math.max(1e-6,x*x+z*z)), most=Math.min(1,share);
  return Math.hypot(one.x-from.x-most*x,one.z-from.z-most*z)+(share>1 ? BROAD/2 : 0);
}

/** The first of these places to look at something from where nobody is in the way, or else the one where they are least so. */
export function clearest({you,view}: Pick<Now,"you" | "view">,at: Spot,from: readonly THREE.Vector3[]): THREE.Vector3 {
  const room=from.map(one=>Math.min(...[you,...view.hikers].map(who=>beside(who,at,one)),BROAD));
  return from[room.indexOf(Math.max(...room))]!;
}
