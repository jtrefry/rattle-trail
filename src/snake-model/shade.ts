// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The shade of a snake that visits another world: paler in heat, darker in
// cold, as real rattlesnakes turn within an hour or so.
//
// It is one number from -1 to 1, and it bends how light each color is without
// changing which color it is. Light stays lighter than dark, so every marking
// is still there. Rattle, eyes, fangs and mouth do not turn at all.

import type { ShaderMaterial } from "three";

// Heat lifts dark colors most, and cold takes most from light ones. So a black
// snake still shows its markings in the dark, and a white one in the sun.
const HEAT = .5, COLD = .62;
// Colors much darker than this have hardly any further to go in the cold.
const DARK = .07;
// Nothing gets lighter than this.
const LIGHTEST = .92;

/** The same curve for the skin shader. */
export const SHADE = `
uniform float uShade;
vec3 shaded(vec3 color) {
  float light = max(dot(color, vec3(0.2126, 0.7152, 0.0722)), 0.004);
  if (uShade <= 0.0) return color * (1.0 + uShade * ${COLD.toFixed(2)} * light / (light + ${DARK.toFixed(2)}));
  float most = max(1.0, ${LIGHTEST.toFixed(2)} / max(max(color.r, color.g), max(color.b, 0.004)));
  return color * min(pow(light, -${HEAT.toFixed(2)} * uShade), most);
}
`;

/** How much lighter or darker one linear color gets, as a factor for all three
 * parts of it. For snakes that are drawn with no scales. */
export function shadeOf({ r, g, b }: { r: number; g: number; b: number }, shade: number) {
  const light = Math.max(r * .2126 + g * .7152 + b * .0722, .004);
  if (shade <= 0) return 1 + shade * COLD * light / (light + DARK);
  return Math.min(light ** (-HEAT * shade), Math.max(1, LIGHTEST / Math.max(r, g, b, .004)));
}

/** Turns a snake's skin to this shade. */
export function setShade(skin: ShaderMaterial, shade: number) {
  skin.uniforms.uShade!.value = shade;
}
