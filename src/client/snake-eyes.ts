// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// A snake's eyes: their color, and the shape of the pupil. Most snakes have a
// slit, as real rattlesnakes do. The other pupils are rare.

import * as THREE from "three";
import type { TrailAnimal } from "./animal.ts";
import type { Traits } from "./snake-skin.ts";

const EYE: Record<string, number> = { gold: 0xf2b01e, copper: 0xd8661c, green: 0x55b53a, red: 0xd8261c, silver: 0xc4d2dc };

// Which of the package's own pupils each one starts from, and how small and
// how wide it gets as the light changes.
const PUPILS: Record<string, { pupil: string; pupilSize?: [number, number] }> = {
  slit: { pupil: "slit" },
  wide: { pupil: "slit", pupilSize: [.40, .74] },
  round: { pupil: "round", pupilSize: [.36, .56] },
  star: { pupil: "round", pupilSize: [.74, .88] },
  ember: { pupil: "slit", pupilSize: [.20, .46] },
  galaxy: { pupil: "round", pupilSize: [.13, .13] },
};

const NAMES = `
uniform float uEyeTime;
vec3 gEyeGlow = vec3(0.0);
// Two arms of stars around a black hole, tinted by the snake's eye color.
vec3 galaxy(vec2 q) {
  float r = length(q), a = atan(q.y, q.x), turn = a * 2.0 + log(r + 0.05) * 4.2 + uEyeTime * 0.5;
  float cloud = evn3(vec3(q * 5.0, 3.0)) * 0.6 + evn3(vec3(q * 11.0, 8.0)) * 0.4;
  float arm = pow(0.5 + 0.5 * cos(turn + (cloud - 0.5) * 1.6), 2.2) * smoothstep(1.02, 0.45, r) * smoothstep(0.10, 0.26, r);
  vec3 tint = uIrisMid / max(max(uIrisMid.r, max(uIrisMid.g, uIrisMid.b)), 0.05);
  vec3 sky = mix(vec3(0.010, 0.008, 0.040), vec3(0.075, 0.020, 0.150), cloud * smoothstep(1.0, 0.3, r));
  vec3 light = mix(vec3(0.30, 0.16, 0.95), tint, smoothstep(1.00, 0.50, r)) * arm * (0.45 + 0.9 * cloud);
  light += mix(tint, vec3(1.0), 0.32) * exp(-pow((r - 0.21) / 0.075, 2.0)) * 0.95;
  // A few large stars, and many small ones.
  for (int k = 0; k < 2; k++) {
    float size = k == 0 ? 4.2 : 8.5; vec2 cell = floor(q * size), at = fract(q * size) - 0.5;
    float pick = eh3(vec3(cell, 5.0 + float(k))), x = eh3(vec3(cell, 21.0)) - 0.5, y = eh3(vec3(cell, 33.0)) - 0.5;
    float star = smoothstep(k == 0 ? 0.17 : 0.24, 0.0, length(at - vec2(x, y) * 0.6)) * step(k == 0 ? 0.60 : 0.62, pick);
    light += vec3(0.85, 0.90, 1.0) * star * smoothstep(0.26, 0.36, r) * smoothstep(0.98, 0.86, r) * (0.75 + 0.25 * sin(uEyeTime * 3.0 + pick * 40.0));
  }
  float hole = smoothstep(0.155, 0.115, r);
  gEyeGlow = light * (1.0 - hole) * 0.85;
  return sky * (1.0 - hole);
}
`;
const PUPIL = "col = mix(col, vec3(0.0025), smoothstep(pw, -pw, pd));";
const SHAPES: Record<string, [at: string, text: string][]> = {
  star: [["return length(qn) - uPupil;", "vec2 s = abs(qn) * vec2(1.22, 1.0) + 1e-4; return pow(pow(s.x, 0.62) + pow(s.y, 0.62), 1.0 / 0.62) - uPupil;"]],
  // Hot in the middle, and it lights the iris around it.
  ember: [[PUPIL, `float heat = smoothstep(0.02, -uPupil * 0.9, pd), beat = 0.88 + 0.12 * sin(uEyeTime * 2.0);
  col = mix(col, vec3(0.02, 0.002, 0.0), smoothstep(pw, -pw, pd));
  gEyeGlow = mix(vec3(0.90, 0.06, 0.002), vec3(1.0, 0.40, 0.05), heat) * smoothstep(pw, -pw, pd) * beat + vec3(0.75, 0.10, 0.01) * exp(-max(pd, 0.0) * 6.5) * 0.45 * beat;`]],
  galaxy: [[PUPIL, "col = galaxy(qn);"]],
};

/** Rebuilds the eye's shader with one of our own pupils. */
function reshape(material: THREE.Material, name: string, time: { value: number }) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey;
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.uniforms.uEyeTime = time;
    const put = (at: string, text: string) => {
      if (shader.fragmentShader.split(at).length !== 2) throw new Error("the eye shader has changed: " + at);
      shader.fragmentShader = shader.fragmentShader.replace(at, () => text);
    };
    for (const [at, text] of SHAPES[name]!) put(at, text);
    put("vec3 irisColor(vec2 q) {", NAMES + "vec3 irisColor(vec2 q) {");
    put("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += gEyeGlow * onCornea;");
  };
  material.customProgramCacheKey = () => key() + "-" + name;
  material.needsUpdate = true;
}

const parts = (hex: number): [number, number, number] => { const { r, g, b } = new THREE.Color(hex); return [r, g, b]; };
type Rgb = [number, number, number];
const irisOf = (hex: number) => {
  const rgb = parts(hex);
  return { inner: rgb.map(c => c * .45) as Rgb, mid: rgb, hi: rgb.map(c => Math.min(1, c * 1.3 + .05)) as Rgb, outer: rgb.map(c => c * .3) as Rgb };
};

export function paintEyes(animal: TrailAnimal, look: Traits) {
  const eyes: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = [], name = PUPILS[look.pupil!] ? look.pupil! : "slit";
  animal.object.traverse(child => { if ((child as THREE.Mesh).isMesh && /^eye/.test(child.name)) eyes.push(child as typeof eyes[number]); });
  const color = look.rare === "albino" ? 0xf0607c : look.rare === "skyEyes" ? 0x46b4ff : EYE[look.eye!] || EYE.gold!;
  animal.render.setEyeLook({ ...PUPILS[name], lids: "none", iris: irisOf(color), cornea: .5, envSpecular: .3 });
  if (SHAPES[name]) {
    const time = { value: 0 }, update = animal.render.update;
    // The snake's own clock, so a picture comes out the same each time.
    animal.render.update = step => { time.value += step?.dt || 0; return update(step); };
    for (const eye of eyes) reshape(eye.material, name, time);
  }
  if (look.rare !== "heterochromia") return;
  const shared = animal.render.eyeUniforms;
  // Both eyes share one set of colors, so each sets its own just before it is drawn.
  const pair = [irisOf(color), irisOf(0x46b4ff)];
  eyes.forEach((eye, i) => {
    eye.onBeforeRender = () => {
      const iris = pair[i % 2]!;
      shared.uIrisIn.value.setRGB(...iris.inner); shared.uIrisMid.value.setRGB(...iris.mid);
      shared.uIrisHi.value.setRGB(...iris.hi); shared.uIrisOut.value.setRGB(...iris.outer);
    };
  });
}
