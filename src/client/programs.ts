// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The programs that draw snakes, read by the graphics card before anybody needs them.
//
// A card reads a program before it draws with it. For a snake's that takes from a
// moment to many seconds, and the page stands still if it has to draw one sooner.
// three.js forgets a program with the last thing that is drawn with it, so a snake
// that came round a rock could stop the page again and again. Here is a spare of
// all that a snake is drawn with, which never goes. There is one program for each
// number of lamps, so the spare meets every light before a snake does.

import * as THREE from "three";
import { createCoatMaterials, createShadowMaterials, makeCoatUniforms } from "animal:core/render/coatMaterial.js";
import { createEyes } from "animal:core/render/eyes.js";
import { layScales } from "../snake-model/scales.ts";
import { spareEyes } from "./snake-eyes.ts";

export type Programs = ReturnType<typeof keepPrograms>;

/** Keeps the programs of all snakes in this scene. `home` is what goes out of sight when somebody leaves the valley. */
export function keepPrograms(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, home?: THREE.Object3D) {
  const uniforms = makeCoatUniforms(), { base } = createCoatMaterials(uniforms), { depth } = createShadowMaterials(uniforms), dot = new THREE.PlaneGeometry();
  const { eyes: [eye] } = createEyes([{ spec: { r: .01 }, look: { pupil: "slit", lids: "none" }, c: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], side: 1 }]);
  layScales(base);
  const snake = new THREE.Group().add(new THREE.Mesh(dot, base), spareEyes(eye.material)), shadow = new THREE.Mesh(dot, depth);
  // three.js draws shadows with the far side of things, into a picture of their own, and without fog.
  depth.side = THREE.BackSide;
  const film = new THREE.WebGLRenderTarget(1, 1);
  let many = -1;

  /** Has the card start on what a snake is drawn with, in the light of this moment. The answer waits until it is done. */
  function begin() {
    const { fog } = scene, target = renderer.getRenderTarget();
    const read = [renderer.compileAsync(snake, camera, scene)];
    scene.fog = null;
    renderer.setRenderTarget(film);
    read.push(renderer.compileAsync(shadow, camera, scene));
    renderer.setRenderTarget(target);
    scene.fog = fog;
    return Promise.all(read);
  }

  return {
    /** Wait until the card can draw this without holding up the page. */
    async ready(object: THREE.Object3D) {
      await Promise.all([begin(), renderer.compileAsync(object, camera, scene)]);
    },
    /** The same for a land of this scene that nobody is in yet, and for any snake that will come there. */
    async land(land: THREE.Object3D) {
      // For no longer than it takes to count the lamps, everything is as it will be: the
      // valley is out of sight, and the lamps shine that go along with everybody.
      const lamps = scene.children.filter(one => (one as THREE.Light).isLight), changes = [...lamps, land, ...home ? [home] : []], was = changes.map(one => one.visible);
      for (const one of changes) one.visible = one !== home;
      const snakes = begin();
      // What is drawn brings lamps of its own, and those would count twice.
      scene.remove(land);
      const own = renderer.compileAsync(land, camera, scene);
      scene.add(land);
      changes.forEach((one, i) => { one.visible = was[i]!; });
      await Promise.all([snakes, own]);
    },
    /** Call it before the first picture and after each one. Whenever something new was drawn, the light may be new too. */
    keep() {
      const now = renderer.info.programs!.length;
      if (now === many) return;
      void begin();
      many = renderer.info.programs!.length;
    },
  };
}
