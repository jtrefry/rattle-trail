// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The skin of a snake that was just built, on the graphics card: its map of
// colors and markings, its rows of scales, its eyes, and what its world does to it.
// How the map is painted is in `../snake-model/paint.ts`.

import * as THREE from "three";
import type { SkinnedPart, TrailAnimal } from "./animal.ts";
import type { Snake } from "./api.ts";
import { HEAD, HIGH, REACH, WIDE } from "../snake-model/map.ts";
import type { Drawable } from "../snake-model/light.ts";
import { BODY, colorsOf as colors, smooth } from "../snake-model/paint.ts";
import type { Wash } from "../snake-model/paint.ts";
import { setMap, setScales } from "../snake-model/scales.ts";
import { paintEyes } from "./snake-eyes.ts";
import { FINISHES } from "./worlds/finishes.ts";
import { TONGUE } from "../snake-model/mouth.ts";
export { PALETTES, youthOf } from "../snake-model/paint.ts";

/** What a snake looks like. Every trait may be missing. */
export type Traits = Partial<Omit<Snake, "id">> & {
  /** How its world colors it, over its own markings. */
  finish?: string | null;
};

/** How this snake's world colors it, in numbers that a worker can be sent. */
export function washOf(look: Traits): Wash | undefined {
  const finish = FINISHES[look.finish!];
  return finish && { dark: finish.dark, light: finish.light, share: finish.share };
}

/** The colors one snake is painted with. */
export const colorsOf = (look: Traits) => colors(look, washOf(look));

/** The part of a snake that is its skin. */
export const skinOf = (animal: TrailAnimal) => animal.object.getObjectByName("base") as SkinnedPart;

/** Gives a new snake its colors, its scales and its eyes. */
export function paintSnakeSkin(animal: TrailAnimal, look: Traits, { map, measures }: Pick<Drawable, "map" | "measures">) {
  const skin = skinOf(animal), sheets = [map.under, map.over].map(sizes => {
    const sheet = new THREE.DataTexture(sizes[0], WIDE, HIGH, THREE.RGBAFormat);
    sheet.mipmaps = sizes.map((data, i) => ({ data, width: Math.max(1, WIDE >> i), height: Math.max(1, HIGH >> i) }));
    sheet.colorSpace = THREE.SRGBColorSpace;
    sheet.wrapT = THREE.RepeatWrapping;
    sheet.magFilter = THREE.LinearFilter;
    sheet.minFilter = THREE.LinearMipmapLinearFilter;
    sheet.generateMipmaps = false;
    sheet.anisotropy = 4;
    sheet.needsUpdate = true;
    return sheet;
  });
  setScales(skin.material, measures);
  setMap(skin.material, measures, sheets[0], sheets[1], { head: HEAD / WIDE, reach: REACH, unit: BODY });
  const dispose = animal.dispose;
  animal.dispose = function () { for (const sheet of sheets) sheet.dispose(); dispose.call(this); };
  paintEyes(animal, look);
  FINISHES[look.finish!]?.dress?.(animal);
}

/** Rests the tongue low in its sheath. As it slides out it rises, to pass
 * between the lips, and it dips only from there on. */
export function raiseTongue(animal: TrailAnimal) {
  const rig = animal.motion, high = rig.noseB.y / .56, long = rig.noseB.z - rig.v0b.z;
  rig.cfg.tongue.length = .74;
  // The part of the tongue that is between the lips once it is out.
  rig.tongueBaseB.z = rig.v0b.z + .97 * long - rig.cfg.tongue.length * rig.headLen;
  const root = rig.tongueForkB.y, rest = TONGUE.high * long - root, out = .15 * high;
  const { bindTongue, bindTip } = rig, solve = rig.solveTongue;
  rig.solveTongue = function (...now) {
    solve.apply(this, now);
    const lift = rest + (out - rest) * smooth(0, .10 * long, this.tongue.extD), raise = new THREE.Matrix4().makeTranslation(0, lift, 0);
    this.bindTongue = raise.clone().multiply(bindTongue);
    this.bindTip = raise.multiply(bindTip);
    this.tongueBaseB.y = this.tongueForkB.y = root + lift;
  };
}
