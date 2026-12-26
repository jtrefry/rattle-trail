// SPDX-License-Identifier: MIT

// How the rattlesnakes of other worlds look, by the server's name for each.
// They are not in the worlds' own folders, so that a snake can be drawn where
// there are no worlds, such as in the journal's drawing worker.
import { isGiant } from "../giant.ts";
import type { Finish } from "./painter.ts";
import { flatten } from "./plume/flatten.ts";
import { gardened } from "./plume/giant.ts";
import { lightRattle } from "./umbra/rattle.ts";
import { overtake } from "./vesper/overtake.ts";
import { sidewind } from "./vesper/sidewind.ts";

export const FINISHES: Partial<Record<string, Finish>>={
  // Pale scales throw the heat back. Dark ones keep what little there is.
  "vesper-sun":{dark:0xa8764a,light:0xfff1d6,share:.62,girth:.8,dress:animal=>isGiant(animal) ? overtake(animal) : sidewind(animal)},
  "vesper-dark":{dark:0x0c1022,light:0x6d7fae,share:.6,girth:1.22},
  // No picture on the website yet: plume-glider. See NOT_YET in tools/pictures/shots.mjs.
  // Green as leaves from above, and pale as the sky from below.
  "plume-glider":{dark:0x2a5a2a,light:0xc6f07e,share:.6,dress:flatten},
  // No picture on the website yet: plume-old-garden. See NOT_YET in tools/pictures/shots.mjs.
  // It has not moved for so long that it is mostly garden.
  "plume-old":{dark:0x26331c,light:0x86a052,share:.66,dress:gardened},
  // No picture on the website yet: thaw-night-shift. See NOT_YET in tools/pictures/shots.mjs.
  thaw:{dark:0x4b6480,light:0xf4faff,share:.6},
  umbra:{dark:0x1c1830,light:0xb9b2dc,share:.6,dress:lightRattle},
  hither:{dark:0x123a66,light:0x8fd4ea,share:.65},
  yon:{dark:0x8a4a0c,light:0xffd56a,share:.65},
};
