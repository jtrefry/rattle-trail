// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// Which version of a snake is drawn. `../snake-model/light.ts` makes them, and
// they all move with the same bones, so changing between them changes nothing else.
//
// What counts is how wide the body is on the screen. So a giant is drawn as
// finely from far away as anybody else from near, and so is somebody seen
// through a spyglass. While one version takes over from another, each is drawn
// on a part of the dots, and nobody sees a step.

import * as THREE from "three";
import type { TrailAnimal } from "./animal.ts";
import { pairOfEyes } from "./snake-eyes.ts";
import { skinOf } from "./snake-skin.ts";
import type { Version, Versions } from "../snake-model/light.ts";

type Shown = Exclude<Version, "shade" | "wisp">;
/** From this many points of the page across the body each version is drawn, the finest first. A phone never has the whole one. */
const FROM: readonly (readonly [Shown, number])[] = [["whole", 24], ["near", 13], ["usual", 5.5], ["far", 0]];
/** On a phone the light one has to do from nearer on, and no more than this many are drawn finely at once. */
const PHONE = 1.8, FINE = { phone: 2, desk: 4 };
/** Whoever is drawn finely stays so until it is this much smaller, or it would go back and forth. */
const STAYS = .85;
/** Seconds that a change takes. */
const TURN = .35;
/** Who has not been drawn for this many seconds is out of sight. When the page is slow, a snake moves two or three times for each picture. */
const UNSEEN = .3;

interface Seen { width: number; fine: boolean }
/** Everybody who may be drawn. The widest on the screen are drawn finely first. */
const all = new Set<Seen>();
/** On a phone only one changes at a time, because until it is done it is drawn twice. */
let turning: Seen | null = null;

const isFine = (version: Shown | null) => version === "whole" || version === "near";

/** How many points of the page something one meter wide takes up at the distance of one meter. */
function points(renderer: THREE.WebGLRenderer, camera: THREE.Camera) {
  const target = renderer.getRenderTarget(), high = target ? target.height / renderer.getPixelRatio() : renderer.getSize(size).y;
  return camera.projectionMatrix.elements[5] * high / 2;
}
const size = new THREE.Vector2(), eye = new THREE.Vector3(), spot = new THREE.Vector3();

/** Draws this new snake as finely as it is seen. */
export function drawByWidth(animal: TrailAnimal, versions: Versions, phone: boolean) {
  const skin = skinOf(animal), { geometry, material } = skin, { render, motion } = animal, fade = material.uniforms.uFade;
  // No hair, and one shape for all versions.
  for (const layer of [render.shells, render.fins]) layer.removeFromParent();
  const ball = geometry.boundingSphere = new THREE.Sphere(), old = new THREE.Mesh(geometry, material), eyes = pairOfEyes(animal, phone);
  // For whoever wants to know what a snake costs.
  geometry.userData.versions = versions;
  old.name = "old";
  old.receiveShadow = true;
  old.visible = false;
  skin.frustumCulled = old.frustumCulled = eyes.mesh.frustumCulled = true;
  eyes.mesh.boundingSphere = ball;
  animal.object.add(old, eyes.mesh);

  const me: Seen = { width: 0, fine: false };
  let shown: Shown | null = null, before: Shown | null = null, share = 1, width = 0, unseen = 0;
  all.add(me);

  const has = FROM.filter(([version]) => versions[version]);
  /** The version for a body this many points wide. */
  const wanted = (wide: number): Shown => {
    const own = me.fine ? me.width : me.width * STAYS, wider = [...all].filter(one => one !== me && (one.fine ? one.width : one.width * STAYS) > own).length, room = wider < (phone ? FINE.phone : FINE.desk);
    for (const [version, from] of has) {
      if (isFine(version) && !room) continue;
      const least = version === "far" ? 0 : from * (phone && version === "near" ? PHONE : 1);
      // The one it has now, or a finer one, is kept a little longer.
      const held = shown !== null && has.findIndex(([one]) => one === shown) <= has.findIndex(([one]) => one === version);
      if (wide >= least * (held ? STAYS : 1)) return version;
    }
    return "far";
  };
  const range = (version: Version) => { const [from, many] = versions[version]!; geometry.setDrawRange(from, many); };

  const done = () => { before = null; share = 1; if (turning === me) turning = null; };

  skin.onBeforeRender = (renderer, _scene, camera) => {
    const away = Math.max(.05, eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(spot.copy(ball.center).applyMatrix4(skin.matrixWorld)) - ball.radius);
    const wide = 2 * motion.hwMax * points(renderer, camera) / ((camera as THREE.OrthographicCamera).isOrthographicCamera ? 1 : away);
    width = Math.max(width, wide);
    // Nobody saw it a moment ago, so nobody sees a change.
    if (!me.width || !shown) { me.width = wide; shown = wanted(wide); done(); }
    range(shown);
    fade.value = before ? share : 0;
    material.uniformsNeedUpdate = true;
    eyes.fade.value = before && isFine(before) !== isFine(shown) ? isFine(shown) ? share : -share : 0;
  };
  old.onBeforeRender = () => {
    if (before) range(before);
    fade.value = -share;
    material.uniformsNeedUpdate = true;
  };
  skin.onBeforeShadow = () => range(shown === "far" && !before ? "wisp" : "shade");

  const update = render.update;
  render.update = step => {
    const told = update(step), dt = step?.dt || 0;
    around(ball, render.skeleton.bones, motion.hwMax);
    eyes.follow();
    unseen = width ? 0 : unseen + dt;
    if (width) me.width = width;
    else if (unseen > UNSEEN) { me.width = 0; done(); }
    width = 0;
    if (before) {
      share += dt / TURN;
      if (share >= 1) done();
    } else if (me.width && !(phone && turning)) {
      const next = wanted(me.width);
      if (shown && next !== shown) { before = shown; shown = next; share = 0; turning = me; }
    }
    me.fine = me.width > 0 && isFine(shown);
    old.visible = before !== null;
    eyes.mesh.visible = isFine(shown) || isFine(before) || shown === null;
    return told;
  };
  const dispose = animal.dispose;
  animal.dispose = function () { all.delete(me); done(); eyes.mesh.dispose(); eyes.mesh.geometry.dispose(); dispose.call(this); };
}

/** A ball around all bones of a snake. */
function around(ball: THREE.Sphere, bones: THREE.Bone[], thick: number) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const { matrixWorld: { elements } } of bones) for (let k = 0; k < 3; k++) { const at = elements[12 + k]; if (at < low[k]) low[k] = at; if (at > high[k]) high[k] = at; }
  ball.center.set((low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2);
  // The head and the rattle reach out over the first and the last bone.
  ball.radius = Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]) / 2 + 3 * thick;
}
