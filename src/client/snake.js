// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// Snakes use three.js Procedural Animals.
// Copyright (c) 2026 Majid Manzarpour and procedural-animals contributors.
// SPDX-License-Identifier: MIT
// https://github.com/majidmanzarpour/threejs-procedural-animals

import * as THREE from "three";
import { followCrawl, advanceSnakeRig } from "./motion.js";
import { createAnimal, setWorkerFactory } from "procedural-animals";

const animalWorkerPolicy = window.trustedTypes && window.trustedTypes.createPolicy
  ? window.trustedTypes.createPolicy("rattle-animal", {
    createScriptURL(url) {
      if (url === "/animal-worker.js") return url;
      throw new Error("blocked worker url");
    },
  })
  : null;

setWorkerFactory(() => new Worker(animalWorkerPolicy ? animalWorkerPolicy.createScriptURL("/animal-worker.js") : "/animal-worker.js"));

const PALETTES = {
  sand: 0xc4a574, rust: 0xa4512a, olive: 0x788c5d, slate: 0x64748b,
  cream: 0xefe6d2, charcoal: 0x3a3a3a, copper: 0xb87333, moss: 0x6b7d4a,
  clay: 0xb56a4a, ash: 0x8a8f86, gold: 0xc6a15b, pine: 0x3f5d45,
  dusk: 0x6a5a78, bone: 0xd9d0c1, brick: 0x8d3d32, kelp: 0x4d6b58,
  smoke: 0x7a756c, honey: 0xd4a24a, iron: 0x6a6e73, sage: 0x8aa07a,
};
const BELLY = { cream: 0xe7d7bf, yellow: 0xe2c56a, gray: 0x9aa0a6, rose: 0xc9898a };
const EYE = {
  gold: [0.72, 0.58, 0.18],
  copper: [0.62, 0.36, 0.16],
  green: [0.22, 0.42, 0.24],
  red: [0.52, 0.16, 0.14],
  silver: [0.7, 0.72, 0.74],
};
const GIRTH = { slender: 0.86, medium: 1, heavy: 1.16, stout: 1.28 };
const followPos = new THREE.Vector3();
const followVel = new THREE.Vector3();


export function snakeLookKey(person) {
  const look = person || {};
  return [
    look.palette, look.hue, look.pattern, look.contrast, look.build, look.headMark,
    look.belly, look.eye, look.tailBand, look.markSeed, look.rare, look.homage,
    look.rattleCount, look.stage,
  ].join(":");
}

export function snakeQuality(person, self) {
  if (person.stage === "newborn") return "medium";
  if (self) return "high";
  return "medium";
}

export async function createTrailSnake(look, options) {
  const traits = look || {};
  const seed = Math.max(1, Number(traits.markSeed) || 1);
  const stage = traits.stage || "adult";
  const contrast = traits.contrast === "sharp" ? 1.22 : traits.contrast === "high" ? 1.12 : traits.contrast === "low" ? 0.88 : 1;
  const animal = await createAnimal("snake", {
    variant: "rattlesnake",
    seed,
    age: stage === "adult" ? "adult" : "juvenile",
    quality: options.quality || "medium",
    ground: options.ground,
    water: options.water,
    position: options.position,
    heading: options.heading || 0,
    castShadow: true,
    receiveShadow: true,
    overrides: {
      // Both young ages use the juvenile rig. Match the game's growth stages
      // and keep the original seeded size variation on the adult diamondback.
      ...(stage === "adult" ? {} : {size:stage === "newborn" ? 0.45 : 0.7}),
      rattleSegs: stage === "newborn" ? 1 : Math.max(3, Math.min(8, Number(traits.rattleCount) || 5)),
      shape: { girth: GIRTH[traits.build] || 1 },
      coat: {
        seed,
        count: traits.pattern === "speckled" ? 1.18 : traits.pattern === "banded" ? 0.92 : 1,
        blotch: contrast,
        tone: ((Number(traits.hue) || 0) / 40) - 0.2,
        light: traits.contrast === "low" ? 0.08 : 0,
      },
    },
  });
  paintSnakeLook(animal, traits);
  if ((traits.stance || "coil") === "coil") animal.play("coil");
  return animal;
}

export function poseTrailSnake(actor, person, dt) {
  const animal = actor.animal;
  if (!animal) return;
  const striking=person.jumping && person.jumpUntil>Date.now();
  followCrawl(actor,dt,false);
  const x = actor.crawlX;
  const z = actor.crawlZ;
  followPos.set(x, 0, z);
  const dx = x - (actor.lastX ?? x);
  const dz = z - (actor.lastZ ?? z);
  actor.lastX = x;
  actor.lastZ = z;
  followVel.set(dt > 0 ? dx / dt : 0, 0, dt > 0 ? dz / dt : 0);
  const heading = Math.atan2(person.facingX || 0, person.facingZ ?? 1);
  const moving = followVel.lengthSq() > .0025;
  const coiled = (person.stance || "coil") === "coil" && !striking;
  // Only a real relocation warrants rebuilding the spine. The rig's head
  // can lag the server while coiling and must never trigger a reset.
  if (Math.hypot(dx,dz)>8) {
    animal.motion.reset(followPos, heading);
    actor.motion = null;
  }
  if (!striking && actor.motion==="strike") animal.stopAction("strike");
  if (striking) {
    if (actor.strikeId!==person.jumpUntil) {
      actor.strikeId=person.jumpUntil;
      actor.motion="strike";
      animal.stop();
      animal.play("stand");
      const target=new THREE.Vector3(x+Math.sin(heading)*2,animal.position.y+.24,z+Math.cos(heading)*2);
      animal.play("strike",{target});
    }
  } else if (person.rattled && coiled) {
    if (actor.motion !== "rattle") {
      actor.motion = "rattle";
      animal.stop();
      if (animal.motion && animal.motion.layer) animal.motion.layer.coiled = false;
      animal.play("sit");
    }
  } else if (coiled) {
    if (actor.motion !== "coil") {
      actor.motion = "coil";
      animal.stop();
      if (animal.motion && animal.motion.layer) animal.motion.layer.coiled = false;
      animal.play("coil");
    }
  } else if (moving) {
    if (actor.motion === "coil" || actor.motion === "rattle") {
      if (animal.motion && animal.motion.layer) animal.motion.layer.coiled = false;
      animal.play("stand");
    }
    actor.motion = "slither";
    animal.move({ speed: animal.gears.slither, heading, gait: "slither" });
  } else {
    if (actor.motion === "coil" || actor.motion === "rattle") {
      if (animal.motion && animal.motion.layer) animal.motion.layer.coiled = false;
      animal.play("stand");
    }
    actor.motion = "rest";
    animal.stop();
  }
  if (coiled || striking) animal.stop();
  else animal.follow(followPos,followVel,{heading});
  advanceSnakeRig(animal,dt,striking,coiled);
  animal.object.visible = actor.visible !== false;
  setSnakeHidden(animal, Boolean(person.hidden));
}

export function snakeHeadFocus(animal, target) {
  const head = animal && animal.attachments && animal.attachments.head;
  if (!head || !target) return null;
  head.getWorldPosition(target);
  return target;
}

export function disposeTrailSnake(actor, scene) {
  if (!actor) return;
  actor.alive = false;
  if (actor.animal) {
    if (actor.animal.object) scene.remove(actor.animal.object);
    actor.animal.dispose();
    actor.animal = null;
  }
  if (actor.group) scene.remove(actor.group);
}

function isolateCoat(root) {
  const copies = new Map();
  root.traverse((child) => {
    if (!child.isMesh || !child.geometry) return;
    for (const name of ["aTint", "aPat", "aCoat", "iTint", "iPat", "iCoat"]) {
      const attr = child.geometry.getAttribute(name);
      if (!attr) continue;
      if (!copies.has(attr)) copies.set(attr, attr.clone());
      child.geometry.setAttribute(name, copies.get(attr));
    }
  });
}

function paintSnakeLook(animal, look) {
  isolateCoat(animal.object);
  const ground = bodyColor(look);
  const mark = ground.clone().offsetHSL(0.01, 0.12, contrastShift(look));
  const belly = new THREE.Color(BELLY[look.belly] || 0xe7d7bf);
  const rattle = look.rare === "goldenRattle" ? new THREE.Color(0xd4af37) : new THREE.Color(0xcbb892);
  const seed = Math.max(1, Number(look.markSeed) || 1);
  const painted = new Set();
  animal.object.traverse((child) => {
    if (!child.isMesh || !child.geometry) return;
    paintGeometry(child.geometry, look, ground, mark, belly, rattle, seed, painted);
  });
  paintEyes(animal, look);
  addLookMarks(animal, look, mark);
}

function paintGeometry(geometry, look, ground, mark, belly, rattle, seed, painted) {
  const tint = geometry.getAttribute("aTint") || geometry.getAttribute("iTint");
  const pat = geometry.getAttribute("aPat") || geometry.getAttribute("iPat");
  const coat = geometry.getAttribute("aCoat") || geometry.getAttribute("iCoat");
  const pos = geometry.getAttribute("position") || geometry.getAttribute("iPos");
  const nrm = geometry.getAttribute("normal") || geometry.getAttribute("iNrm");
  if (!tint || !pat || !coat || !pos || painted.has(tint)) return;
  painted.add(tint);
  let zMin = Infinity;
  let zMax = -Infinity;
  for (let i = 0; i < pos.count; i += 1) {
    const z = pos.getZ(i);
    if (z < zMin) zMin = z;
    if (z > zMax) zMax = z;
  }
  const span = Math.max(0.001, zMax - zMin);
  for (let i = 0; i < tint.count; i += 1) {
    const mat = Math.round(tint.getW(i));
    if (mat === 5) {
      tint.setXYZ(i, rattle.r, rattle.g, rattle.b);
      continue;
    }
    if (mat !== 6) continue;
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = (zMax - z) / span;
    const u = Math.atan2(x, y + 0.01);
    const bellyVert = nrm && nrm.getY(i) < -0.55;
    if (bellyVert) {
      tint.setXYZ(i, belly.r, belly.g, belly.b);
      pat.setW(i, 0);
      coat.setX(i, 0.02);
      continue;
    }
    tint.setXYZ(i, ground.r, ground.g, ground.b);
    if (look.pattern && look.pattern !== "diamond") {
      const inside = patternInside(look.pattern, t, u, seed);
      coat.setX(i, inside ? -0.012 : 0.012);
      pat.setXYZ(i, mark.r, mark.g, mark.b);
      pat.setW(i, inside ? 1 : 0);
    } else if (pat.getW(i) > 0.2) {
      pat.setXYZ(i, mark.r, mark.g, mark.b);
    }
    if (look.tailBand === "single" && t > 0.78 && t < 0.82) paintMark(tint, pat, coat, i, mark);
    if (look.tailBand === "double" && ((t > 0.76 && t < 0.79) || (t > 0.82 && t < 0.85))) paintMark(tint, pat, coat, i, mark);
    if (t < 0.16) paintHeadMark(look, t, u, tint, pat, coat, i, mark);
    paintHomageCoat(look, t, u, x, tint, pat, coat, i, mark, seed);
    paintRareCoat(look, t, u, tint, pat, coat, i, mark);
  }
  tint.needsUpdate = true;
  pat.needsUpdate = true;
  coat.needsUpdate = true;
}

function paintMark(tint, pat, coat, i, mark) {
  coat.setX(i, -0.012);
  pat.setXYZ(i, mark.r, mark.g, mark.b);
  pat.setW(i, 1);
}

function paintHeadMark(look, t, u, tint, pat, coat, i, mark) {
  const head = look.headMark || "plain";
  if (head === "plain") return;
  if (head === "mask" && Math.abs(u) > 0.7 && Math.abs(u) < 1.8) paintMark(tint, pat, coat, i, mark);
  if (head === "stripe" && Math.abs(u) < 0.28) paintMark(tint, pat, coat, i, mark);
  if (head === "blotch" && t < 0.1 && Math.abs(u) < 0.7) paintMark(tint, pat, coat, i, mark);
  if (head === "band" && t > 0.1 && t < 0.14) paintMark(tint, pat, coat, i, mark);
}

function paintHomageCoat(look, t, u, x, tint, pat, coat, i, mark, seed) {
  if (look.homage === "antSpeck" && ((Math.floor(t * 80) + Math.floor(u * 9) + seed) % 7 === 0)) {
    paintMark(tint, pat, coat, i, mark);
  }
  if (look.homage === "hhhBands" && (Math.abs(t - 0.28) < 0.012 || Math.abs(t - 0.34) < 0.012 || Math.abs(t - 0.4) < 0.012)) {
    const pale = new THREE.Color(0xf4ead7);
    paintMark(tint, pat, coat, i, pale);
  }
  if (look.homage === "proofLine" && Math.abs(u) < 0.16 && t > 0.18 && t < 0.7) {
    paintMark(tint, pat, coat, i, new THREE.Color(0xf4ead7));
  }
  if (look.homage === "backslash" && t > 0.12 && t < 0.22 && Math.abs(u - (t - 0.17) * 8) < 0.18) {
    paintMark(tint, pat, coat, i, mark);
  }
  if (look.homage === "x86Angle" && look.pattern === "diamond" && pat.getW(i) > 0.2) {
    pat.setXYZ(i, mark.r * 0.7, mark.g * 0.7, mark.b * 0.7);
  }
  if (look.homage === "oliveScale" && ((Math.floor(t * 40) + seed) % 11 === 0) && Math.abs(u) < 1.2) {
    tint.setXYZ(i, 0.47, 0.55, 0.36);
  }
  if (look.homage === "claySpark" && t < 0.1 && Math.abs(u) < 0.5) {
    const clay = new THREE.Color(0xd97757);
    tint.setXYZ(i, clay.r, clay.g, clay.b);
    paintMark(tint, pat, coat, i, clay);
  }
  void x;
}

function paintRareCoat(look, t, u, tint, pat, coat, i, mark) {
  if (look.rare === "crown" && t < 0.08 && Math.abs(u) < 0.55) paintMark(tint, pat, coat, i, new THREE.Color(0xd4a24a));
  if (look.rare === "clayCrown" && t < 0.08 && Math.abs(u) < 0.55) paintMark(tint, pat, coat, i, new THREE.Color(0xd97757));
  if (look.rare === "proofSeal" && t < 0.09 && Math.abs(u) < 0.4) paintMark(tint, pat, coat, i, mark);
  if (look.rare === "slashMark" && t > 0.2 && t < 0.55 && Math.abs(u - (t - 0.35) * 3) < 0.16) paintMark(tint, pat, coat, i, mark);
  if (look.rare === "oliveCrest" && Math.abs(u) < 0.18 && t > 0.16 && t < 0.62) {
    tint.setXYZ(i, 0.47, 0.55, 0.36);
  }
}

function patternInside(pattern, t, u, seed) {
  const along = t * 26 + (seed % 17) * 0.07;
  const around = u;
  if (pattern === "banded") return Math.abs((along % 1) - 0.5) < 0.22;
  if (pattern === "striped") return Math.abs(around) < 0.28 || Math.abs(Math.abs(around) - 1.15) < 0.12;
  if (pattern === "speckled") return ((Math.floor(along * 7) * 13 + Math.floor(around * 8) + seed) % 5) === 0 && Math.abs(around) < 1.8;
  if (pattern === "blotched") {
    const cx = (Math.floor(along) + 0.5) / 1;
    return Math.hypot((along - cx) * 1.4, around * 0.55) < 0.38;
  }
  if (pattern === "hex") {
    const hx = along * 1.15;
    const hy = around * 0.9;
    return Math.max(Math.abs(hy), Math.abs(hx * 0.5 + hy * 0.86), Math.abs(hx * 0.5 - hy * 0.86)) % 1 < 0.42;
  }
  if (pattern === "chevron") return Math.abs(Math.abs(around) - ((along % 1) * 1.1)) < 0.16 && Math.abs(around) < 1.6;
  if (pattern === "chain") {
    const cell = along % 1;
    return Math.hypot(cell - 0.5, around * 0.45) < 0.28 || Math.hypot(cell - 0.5, Math.abs(around) - 0.9) < 0.16;
  }
  return false;
}

function paintEyes(animal, look) {
  const setEyeLook = animal.object.setEyeLook;
  if (typeof setEyeLook !== "function") return;
  const left = eyeRgb(look, -1);
  const right = eyeRgb(look, 1);
  setEyeLook.call(animal.object, {
    pupil: "slit",
    lids: "none",
    iris: irisFrom(left),
  });
  const eyes = [];
  animal.object.traverse((child) => {
    if (child.isMesh && /^eye/.test(child.name)) eyes.push(child);
  });
  if (eyes[1] && look.rare === "heterochromia") {
    eyes[1].material = eyes[1].material;
  }
  void right;
}

function eyeRgb(look, side) {
  if (look.rare === "albino") return [0.86, 0.55, 0.62];
  if (look.rare === "skyEyes") return [0.42, 0.61, 0.8];
  if (look.rare === "heterochromia" && side > 0) return [0.42, 0.61, 0.8];
  return EYE[look.eye] || EYE.gold;
}

function irisFrom(rgb) {
  return {
    inner: rgb.map((c) => c * 0.35),
    mid: rgb,
    hi: rgb.map((c) => Math.min(1, c * 1.25 + 0.08)),
    outer: rgb.map((c) => c * 0.45),
  };
}

function addLookMarks(animal, look, mark) {
  const head = animal.attachments && animal.attachments.head;
  const back = animal.attachments && animal.attachments.back;
  if (look.homage === "skillStar" && head) {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.01, 0), new THREE.MeshStandardMaterial({ color: 0xf4ead7 }));
    star.position.set(0.012, 0.01, 0.008);
    head.add(star);
  }
  if (look.homage === "skyPit" && head) {
    const pit = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshStandardMaterial({ color: 0x6a9bcc }));
    pit.position.set(0.014, 0.006, 0.012);
    head.add(pit);
  }
  if (look.homage === "contractPair" && head) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.002, 6, 10), new THREE.MeshStandardMaterial({ color: 0xd9d0c1 }));
    ring.position.set(0, 0.01, 0.01);
    head.add(ring);
  }
  if (look.rare === "splitRattle" && back) {
    const extra = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0xcbb892 }));
    extra.rotation.x = Math.PI / 2;
    extra.position.set(0.02, 0.01, -0.04);
    back.add(extra);
  }
  if (look.homage === "openGoal" && back) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0025, 6, 10), new THREE.MeshStandardMaterial({ color: 0xf4ead7 }));
    ring.position.set(0, 0.01, -0.02);
    back.add(ring);
  }
  void mark;
}

function setSnakeHidden(animal, hidden) {
  animal.object.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    child.material.transparent = hidden;
    child.material.opacity = hidden ? 0.28 : 1;
    child.material.depthWrite = !hidden;
  });
}

function bodyColor(look) {
  const color = new THREE.Color(PALETTES[look.palette] || 0xc4a574);
  color.offsetHSL((Number(look.hue) || 0) / 360, 0.08, -0.02);
  if (look.rare === "albino" || look.rare === "ivoryGhost") color.set("#f4f0ea");
  if (look.rare === "melanistic") color.set("#1a1a1a");
  if (look.homage === "ivoryInk") color.set("#f3efe4");
  return color;
}

function contrastShift(look) {
  if (look.contrast === "sharp") return -0.46;
  if (look.contrast === "high") return -0.38;
  if (look.contrast === "low") return -0.2;
  return -0.3;
}
