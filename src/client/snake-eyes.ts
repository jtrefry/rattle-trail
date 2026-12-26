// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// A snake's eyes: their color, and the shape of the pupil. Most snakes have a
// slit, as real rattlesnakes do. The other pupils are rare.

import * as THREE from "three";
import type { TrailAnimal } from "./animal.ts";
import { skinOf } from "./snake-skin.ts";
import type { Traits } from "./snake-skin.ts";
import "./lamps.ts";
import { sameNoise } from "../snake-model/only-snakes.ts";
import { irisesOf } from "../snake-model/paint.ts";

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
// Every pupil is in the one shader, and a number says which it is. So all snakes
// share a program, and the card reads it once.
const KINDS = ["slit", "round", "star", "ember", "galaxy"], is = (name: string) => `uPupilKind == ${KINDS.indexOf(name)}`;
/** How far a spot is from the edge of the pupil, below 0 inside it. */
const EDGE = `
  if (${is("slit")} || ${is("ember")}) {
    float hh = 0.93, R = (hh * hh + uPupil * uPupil) / (2.0 * uPupil);
    return length(vec2(abs(qn.x) + R - uPupil, qn.y)) - R;
  }
  if (${is("star")}) { vec2 s = abs(qn) * vec2(1.22, 1.0) + 1e-4; return pow(pow(s.x, 0.62) + pow(s.y, 0.62), 1.0 / 0.62) - uPupil; }
  return length(qn) - uPupil;`;
const INSIDE = `
  if (${is("galaxy")}) col = galaxy(qn);
  else if (${is("ember")}) {
    // Hot in the middle, and it lights the iris around it.
    float heat = smoothstep(0.02, -uPupil * 0.9, pd), beat = 0.88 + 0.12 * sin(uEyeTime * 2.0);
    col = mix(col, vec3(0.02, 0.002, 0.0), smoothstep(pw, -pw, pd));
    gEyeGlow = mix(vec3(0.90, 0.06, 0.002), vec3(1.0, 0.40, 0.05), heat) * smoothstep(pw, -pw, pd) * beat + vec3(0.75, 0.10, 0.01) * exp(-max(pd, 0.0) * 6.5) * 0.45 * beat;
  } else col = mix(col, vec3(0.0025), smoothstep(pw, -pw, pd));`;

/** Puts our own pupils into the shader of an eye. `kind` is one of KINDS. */
function reshape(material: THREE.Material, kind: string, time: { value: number }) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey;
  // The package has a program for each shape. Ours has them all, so it is always the same one.
  material.defines!.PUPIL_TYPE = 0;
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    Object.assign(shader.uniforms, { uEyeTime: time, uPupilKind: { value: KINDS.indexOf(kind) } });
    const put = (at: string, text: string) => {
      if (shader.fragmentShader.split(at).length !== 2) throw new Error("the eye shader has changed: " + at);
      shader.fragmentShader = shader.fragmentShader.replace(at, () => text);
    };
    put("  return length(qn) - uPupil;", EDGE);
    put("  col = mix(col, vec3(0.0025), smoothstep(pw, -pw, pd));", INSIDE);
    put("float pupilSD(vec2 qn) {", "uniform int uPupilKind;\nfloat pupilSD(vec2 qn) {");
    put("vec3 irisColor(vec2 q) {", NAMES + "vec3 irisColor(vec2 q) {");
    put("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += gEyeGlow * onCornea;");
    shader.fragmentShader = sameNoise(shader.fragmentShader, "evn3", "\n}\n");
  };
  material.customProgramCacheKey = () => key() + "-pupils";
  material.needsUpdate = true;
}

const parts = (hex: number): [number, number, number] => { const { r, g, b } = new THREE.Color(hex); return [r, g, b]; };
type Rgb = [number, number, number];
const irisOf = (hex: number) => {
  const rgb = parts(hex);
  return { inner: rgb.map(c => c * .45) as Rgb, mid: rgb, hi: rgb.map(c => Math.min(1, c * 1.3 + .05)) as Rgb, outer: rgb.map(c => c * .3) as Rgb };
};

/** Gives a snake its own eyes. */
export function paintEyes(animal: TrailAnimal, look: Traits) {
  const { eyes } = animal.render, name = PUPILS[look.pupil!] ? look.pupil! : "slit";
  animal.render.setEyeLook({ ...PUPILS[name], lids: "none", cornea: .5, envSpecular: .3 });
  // Both eyes are drawn at once, so the first one's material serves for both.
  const [{ material }] = eyes;
  const time = { value: 0 }, update = animal.render.update;
  // The snake's own clock, so a picture comes out the same each time.
  animal.render.update = step => { time.value += step?.dt || 0; return update(step); };
  reshape(material, KINDS.includes(name) ? name : PUPILS[name].pupil, time);
  pairUp(material, irisesOf(look).map(irisOf));
  // From afar the same eyes are painted on the skin, with the same pupils.
  const small = skinOf(animal).material.uniforms, now = animal.render.eyeUniforms.uPupil, slit = PUPILS[name].pupil === "slit";
  Object.defineProperty(small.uPupilAt, "value", { get: () => [Math.max(slit ? .2 : .1, now.value), slit ? 1 : 0] });
}

/** Eyes that nobody has, drawn as every snake's are (programs.ts). It takes one with a slit from the package. */
export function spareEyes(material: THREE.Material) {
  reshape(material, "slit", { value: 0 });
  pairUp(material, [irisOf(0), irisOf(0)]);
  return new THREE.InstancedMesh(new THREE.SphereGeometry(.01, 3, 2), material, 2);
}

const FADE = "uEyeFade";
/** Lets one material draw both eyes, each in its own place and its own color. */
function pairUp(material: THREE.Material, irises: ReturnType<typeof irisOf>[]) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey, colors = irises.flatMap(({ inner, mid, hi, outer }) => [inner, mid, hi, outer].map(rgb => new THREE.Color(...rgb)));
  const fade = material.userData[FADE] = { value: 0 };
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    Object.assign(shader.uniforms, { uIrises: { value: colors }, [FADE]: fade });
    shader.vertexShader = shader.vertexShader.replaceAll("modelMatrix", "eyeMatrix").replace("#include <begin_vertex>", "mat4 eyeMatrix = modelMatrix * instanceMatrix; vEye = gl_InstanceID;\n#include <begin_vertex>").replace("void main() {", "flat varying int vEye;\nvoid main() {");
    const names = "uniform vec3 uLidColor, uIrisIn, uIrisMid, uIrisHi, uIrisOut, uSclera;";
    if (!shader.fragmentShader.includes(names)) throw new Error("the eye shader has changed: " + names);
    shader.fragmentShader = shader.fragmentShader.replace(names, `uniform vec3 uLidColor, uIrises[8], uSclera; uniform float ${FADE}; flat varying int vEye;
      #define uIrisIn uIrises[vEye * 4]
      #define uIrisMid uIrises[vEye * 4 + 1]
      #define uIrisHi uIrises[vEye * 4 + 2]
      #define uIrisOut uIrises[vEye * 4 + 3]`)
      // On the same dots as the skin around it, while a lighter snake takes over (scales.ts).
      .replace("void main() {", `void main() {
        if (${FADE} != 0.0) { float grain = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); if (${FADE} > 0.0 ? grain >= ${FADE} : grain < -${FADE}) discard; }`);
  };
  material.customProgramCacheKey = () => key() + "-pair";
  material.needsUpdate = true;
}

/** Both eyes of a snake in one piece. Most of a ball is inside the head, so only what looks out of it is made. */
export function pairOfEyes({ render: { eyes } }: TrailAnimal, phone: boolean) {
  const shape = new THREE.SphereGeometry(eyes[0].userData.r, phone ? 14 : 28, phone ? 5 : 11, 0, 2 * Math.PI, 0, 1.9).rotateX(Math.PI / 2);
  const mesh = new THREE.InstancedMesh(shape, eyes[0].material, eyes.length);
  mesh.name = "eyes";
  mesh.receiveShadow = true;
  // They are still what turns and looks. Only the drawing is done here.
  for (const one of eyes) one.removeFromParent();
  const follow = () => { eyes.forEach((one, i) => mesh.setMatrixAt(i, one.matrix)); mesh.instanceMatrix.needsUpdate = true; };
  follow();
  return { mesh, follow, fade: eyes[0].material.userData[FADE] as { value: number } };
}
