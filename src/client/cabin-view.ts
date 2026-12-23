// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import type { Point } from "../layout.ts";

/** A place in the drawn world, where `y` is up. */
interface Place {
  x: number;
  y: number;
  z: number;
}

export function insideCabin(cabin: Point,x: number,z: number) {
  const across=Math.abs(x-cabin.x), along=z-cabin.z;
  // Start revealing the interior as the player crosses the threshold.
  return (across<=2.1 && Math.abs(along)<=1.7) ||
    (across<.56 && along>1.7 && along<2.4);
}

// Aim toward the middle of the room. Keep the orbit inside the wall
// line even when the hiker stands with their back against a corner.
export function cabinCamera(home: Place, focus: Place, eye: Place, yaw: number, high: boolean, zoom: number) {
  const weight=high ? .18 : .48;
  const size=high ? 5.2 : 3.45;
  const distance=size/Math.min(1.18,Math.max(.9,zoom));
  const radius=Math.min(high ? 1.1 : 1.7,distance*.55);
  const clamp=(n: number,max: number)=>Math.min(max,Math.max(-max,n));
  focus.x=home.x+clamp((focus.x-home.x)*weight,.76);
  focus.z=home.z+clamp((focus.z-home.z)*weight,.84);
  focus.y=home.y+.85;
  eye.x=home.x+clamp(focus.x-home.x+Math.sin(yaw)*radius,1.81);
  eye.z=home.z+clamp(focus.z-home.z+Math.cos(yaw)*radius,1.42);
  eye.y=focus.y+distance;
}
