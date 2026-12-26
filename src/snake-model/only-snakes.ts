// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The skin shader of Procedural Animals draws every animal that there is: fur in
// four ways, feathers, fins, the shell of a beetle. A graphics card reads all of
// that before it draws anything, and nobody sees a snake until it has. So here
// goes whatever no snake has. What stays is drawn as it was.

/** Something to leave out: all from one line up to another, and what stands there instead. */
type Cut = readonly [from: string, to: string, instead?: string];

const CUTS: readonly Cut[] = [
  // Strands of fur, and scales and feathers that lie as they like. A snake's lie in rows (scales.ts).
  ["#ifdef FUR_SHELL\n// strands and clumps", "float lum(vec3 c)"],
  ["// Overlapping shingles", "// ---------------------------------------------------------------- light accumulation"],
  // How light goes through hair.
  ["  if (gHair > 0.5) {\n    float TdL", "    float ndl = max(NdL, 0.0);", "  {\n"],
  ["  // ---------- strand pattern", "  // ---------- frames: rest space",
    "  float alpha = 1.0, sv = 0.5;\n  if (vCoat.w < uSeam.y) discard;\n"],
  ["  bool furBase = false;", "  float pw = max(fwidth(vCoat.x), 0.0011);", "  float jitS = 0.0;\n"],
  ["  // ---------- hair: strand / tuft shade", "  // ---------- per material surface"],
  // The materials from 0 to 11. A snake has a tongue, 4, horn, 5, and scales, 6. Its eyes from afar are 2.
  ["  if (mat < 0.5) {\n    // fur seen from the base", "    // bare dark skin (lids, lips)", "  if (mat < 2.5) {\n"],
  ["  if (uPaintEyes > 0.5) {", "  if (mat < 2.5) {", "  // eyes\n"],
  ["  } else if (mat < 3.5) {", "  } else if (mat < 4.5) {"],
  ["    // keratin (hoof, horn, beak, claw)", "  } else if (mat < 6.5) {", "    // horn\n"],
  // Its belly plates too: they are as small on a giant as on a newborn. Ours grow with the snake (scales.ts).
  ["    if (surf.z < -0.5) {", "  } else if (mat < 7.5) {", "    {\n    // scales\n    }\n"],
  ["  } else if (mat < 7.5) {", "  if (gHair < 0.5) N = normalize(", "  }\n"],
  ["  else if (uShellsOn < 0.5) N = normalize(", "#endif"],
  ["  // ---------- hair lighting frame", "  gN = N; gNc ="],
  ["  if (gHair > 0.5) {\n    col = alb", "    float nv = max(dot(N, V), 0.0);", "  {\n"],
  ["#ifdef PA_DEBUG\n#if !defined(FUR_SHELL)", "  col = max(col, vec3(0.0));"],
];

/** Leaves something out. Both lines have to be there, or the package has changed. */
export function without(text: string, [from, to, instead = ""]: Cut): string {
  const start = text.indexOf(from), end = text.indexOf(to, start + from.length);
  if (start < 0 || end < 0 || text.indexOf(from, start + 1) >= 0) throw new Error("the skin shader has changed: " + from);
  return text.slice(0, start) + instead + text.slice(end);
}

/** The skin shader, with nothing in it that no snake has. */
export const onlySnakes = (shader: string) => sameNoise(CUTS.reduce(without, shader), "vnoise", "\n}\n");

/**
 * Soft noise asks for a number at each of the eight corners of a cell. The shaders
 * of the package ask eight times, and the card copies all of that to wherever noise is
 * used. Four corners at once give the same numbers, and it reads them in half the time.
 */
export function sameNoise(shader: string, name: string, end: string): string {
  const start = shader.indexOf(`float ${name}(vec3 p) {`), stop = shader.indexOf(end, start);
  if (start < 0 || stop < 0) throw new Error("the noise has changed: " + name);
  return shader.slice(0, start) + `
vec4 corners(vec4 x, vec4 y, float z) { vec4 d = x * (z + 31.32) + y * (y + 31.32) + z * (x + 31.32); return fract((x + y + 2.0 * d) * (z + d)); }
float ${name}(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  vec4 x = fract((i.x + vec4(0.0, 1.0, 0.0, 1.0)) * 0.1031), y = fract((i.y + vec4(0.0, 0.0, 1.0, 1.0)) * 0.1031);
  vec2 z = fract((i.z + vec2(0.0, 1.0)) * 0.1031);
  vec4 n = mix(corners(x, y, z.x), corners(x, y, z.y), f.z);
  return mix(mix(n.x, n.y, f.x), mix(n.z, n.w, f.x), f.y);
}
` + shader.slice(stop + end.length);
}

const LIGHTS = "for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {", START = "#pragma unroll_loop_start", END = "#pragma unroll_loop_end";
/** The last lamps are only there for their number, and nobody has lit some of the others. */
const DARK = "\n\t\tif ( pointLight.decay < 0.0 ) break;\n\t\tif ( pointLight.color == vec3( 0.0 ) ) continue;";
/**
 * Let the card go through the lamps in a loop. three.js writes the whole
 * lighting out once for each, and the valley has ten. It has to do that only for
 * lamps with shadows, and none of ours has any.
 */
export function oneLampAfterAnother(shader: string): string {
  const at = shader.indexOf(LIGHTS), start = shader.lastIndexOf(START, at), end = shader.indexOf(END, at);
  if (at < 0 || start < 0 || end < 0) throw new Error("the lamps of three.js have changed");
  const TAKEN = "pointLight = pointLights[ i ];", loop = shader.slice(start + START.length, end).replace(/#if[^\n]*UNROLLED_LOOP_INDEX[\s\S]*?#endif/, "");
  if (!loop.includes(TAKEN)) throw new Error("the lamps of three.js have changed");
  return shader.slice(0, start) + loop.replace(TAKEN, TAKEN + DARK) + shader.slice(end + END.length);
}

/** Notes and spaces are for people. */
export const plain = (shader: string) => shader.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n");
