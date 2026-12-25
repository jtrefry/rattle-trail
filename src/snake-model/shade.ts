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
const HEAT = .5, COLD = .55;
// Colors much darker than this have no further to go in the cold.
const DARK = .12;
// Nothing gets lighter than this.
const LIGHTEST = .92;
// In less light than this, a black snake takes in several times as much.
const FAINT = .2;

/** The same curve for the skin shader. */
export const SHADE = `
uniform float uShade;
uniform float uBlack; // how near to black the whole snake is
vec3 shaded(vec3 color) {
  float light = max(dot(color, vec3(0.2126, 0.7152, 0.0722)), 0.004);
  if (uShade <= 0.0) return color * (1.0 + uShade * ${COLD.toFixed(2)} * light * light / (light * light + ${(DARK * DARK).toFixed(4)}));
  float most = max(1.0, ${LIGHTEST.toFixed(2)} / max(max(color.r, color.g), max(color.b, 0.004)));
  return color * min(pow(light, -${HEAT.toFixed(2)} * uShade), most);
}
`;

/** Where no lamp reaches there is still a little light on the skin, as eyes that
 * are used to the dark would find, so its pattern shows. It only fills up what is
 * missing: with a lamp nearby, a snake is as light as before or lighter. The
 * rattle never has less light than a reader needs. And in faint light a dark
 * snake takes in more of it, or a black one would lose its markings at dusk. */
export const DUSK = `
  float toward = clamp(dot(N, V), 0.0, 1.0);
  vec3 least = isRattle ? vec3(0.46, 0.41, 0.34) : vec3(0.186, 0.192, 0.216) * (0.3 + 0.7 * toward * toward);
  vec3 got = irr + gDirect / max(lum(alb), 0.01);
  irr += least * clamp(1.0 - lum(got) / lum(least), 0.0, 1.0);
  float lit = max(lum(got), lum(least)) / ${FAINT.toFixed(2)}, more = 1.0 + 7.0 * uBlack / (1.0 + lit * lit);
  irr *= more; fill *= more; gDirect *= more;
`;

/** How much lighter or darker one linear color gets, as a factor for all three
 * parts of it. For snakes that are drawn with no scales. */
export function shadeOf({ r, g, b }: { r: number; g: number; b: number }, shade: number) {
  const light = Math.max(r * .2126 + g * .7152 + b * .0722, .004);
  if (shade <= 0) return 1 + shade * COLD * light * light / (light * light + DARK * DARK);
  return Math.min(light ** (-HEAT * shade), Math.max(1, LIGHTEST / Math.max(r, g, b, .004)));
}

/** How near to black a snake is, from 0 to 1, by how light it is at home. */
export const blackness = (light: number) => .01 / (.01 + light * light);

/** Turns a snake's skin to this shade. */
export function setShade(skin: ShaderMaterial, shade: number) {
  skin.uniforms.uShade!.value = shade;
}
