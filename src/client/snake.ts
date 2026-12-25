// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// Snakes use three.js Procedural Animals.
// Copyright (c) 2026 Majid Manzarpour and procedural-animals contributors.
// SPDX-License-Identifier: MIT
// https://github.com/majidmanzarpour/threejs-procedural-animals

import * as THREE from "three";
import { followCrawl, advanceSnakeRig, catchUp, rested, settle, windingOf } from "./motion.ts";
import { paintSnakeSkin, raiseTongue, youthOf } from "./snake-skin.ts";
import { createAnimal, setWorkerFactory } from "procedural-animals";
import type { CreateAnimalOptions } from "procedural-animals";
import type { SkinnedPart, TrailAnimal } from "./animal.ts";
import type { SnakeSeen } from "./api.ts";
import type { Crawler, Winding } from "./motion.ts";
import type { Traits } from "./snake-skin.ts";
import { trailTime } from "./clock.ts";
import { ringCount } from "../snake-model/rattle.ts";
import { setShade } from "../snake-model/shade.ts";

const animalWorkerPolicy = window.trustedTypes && window.trustedTypes.createPolicy
  ? window.trustedTypes.createPolicy("rattle-animal", {
    createScriptURL(url: string) {
      if (url === "/animal-worker.js") return url;
      throw new Error("blocked worker url");
    },
  })
  : null;

setWorkerFactory(() => new Worker(animalWorkerPolicy ? animalWorkerPolicy.createScriptURL("/animal-worker.js") : "/animal-worker.js"));

const GIRTH: Record<string, number> = { slender: 0.86, medium: 1, heavy: 1.16, stout: 1.28 };
const followPos = new THREE.Vector3();
const followVel = new THREE.Vector3();


export function snakeLookKey(person: Traits | null | undefined) {
  const look = person || {};
  return [
    look.palette, look.hue, look.pattern, look.contrast, look.build, look.headMark,
    look.belly, look.eye, look.tailBand, look.markSeed, look.rare, look.homage,
    look.rattleCount, look.stage, look.pupil, look.fangs, look.finish,
  ].join(":");
}

export function snakeQuality(person: Traits, self: boolean) {
  if (person.stage === "newborn") return "medium";
  if (self) return "high";
  return "medium";
}

// How a young snake differs from an adult, from studies of western
// diamondbacks: at birth the head is 1.4 times as large for the body
// (Klauber). `youth` shapes the head and the eyes, 1 at birth and 0 when grown.
const AGES: Partial<Record<string, { size: number; head: number; girth: number }>> = {
  newborn: { size: .45, head: 1.4, girth: .92 },
  juvenile: { size: .7, head: 1.16, girth: .96 },
};

/** How large a snake is drawn on the trail. A life-size one is lost in the
 * grass, so the trail draws it large enough to see and to fit its bite. The
 * collection and the pictures keep the true size. */
export const TRAIL_SIZE = { newborn: 1.7, juvenile: 2, adult: 2.4 };
/** How many times larger than life that is. */
export const TRAIL_GROWTH = { newborn: 1.7/.45, juvenile: 2/.7, adult: 2.4 };
const TRAIL_GIRTH = 1.35;

export function stageOf(stage: string | null | undefined): keyof typeof TRAIL_SIZE {
  return stage === "newborn" || stage === "juvenile" ? stage : "adult";
}

export async function createTrailSnake(look: Traits & { stance?: string; size?: number | null } | null, options: Pick<CreateAnimalOptions, "quality" | "ground" | "water" | "position" | "heading"> & { onTrail?: boolean }): Promise<TrailAnimal> {
  const traits = look || {};
  const seed = Math.max(1, Number(traits.markSeed) || 1);
  const stage = traits.stage || "adult";
  const young = AGES[stage];
  const animal = await createAnimal("snake", ({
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
      ...(young ? { size: young.size, youth: youthOf(traits) } : {}),
      ...(options.onTrail ? { size: TRAIL_SIZE[stageOf(stage)] * (traits.size ?? 1) * (young ? 1 : .95 + seed * 7919 % 101 / 1000) } : {}),
      rattleSegs: ringCount({ ...traits, stage }),
      fangs: traits.fangs,
      rattleSplit: traits.rare === "splitRattle",
      shape: { girth: (GIRTH[traits.build!] || 1) * (young?.girth ?? 1) * (options.onTrail ? TRAIL_GIRTH : 1), head: young?.head ?? 1 },
      coat: {
        seed,
      },
    },
  }) as CreateAnimalOptions) as TrailAnimal;
  paintSnakeSkin(animal, traits);
  raiseTongue(animal);
  if ((traits.stance || "coil") === "coil") {
    animal.play("coil");
    keepWatch(animal, options.position?.x ?? 0, options.position?.z ?? 0, options.heading || 0);
    // A snake first seen must already be coiled, not stretched out and winding.
    if (options.onTrail) rested(animal);
  }
  return animal;
}

/**
 * Whoever is longer than this, in meters, keeps watch even at rest. A hiker looks
 * down on a usual snake. A giant's body is as high as a hiker's hip, and its head
 * would be lost behind it, so it holds that a little over its own coil.
 */
const GIANT = 6;

function keepWatch(animal: TrailAnimal, x: number, z: number, heading: number) {
  const {TL,input} = animal.motion;
  if (TL < GIANT) return;
  input.look ??= new THREE.Vector3();
  input.look.set(x+Math.sin(heading)*TL/2,animal.position.y,z+Math.cos(heading)*TL/2);
}

/** Shows a snake paler or darker than it is at home, from -1 to 1. */
export function shadeSnake(animal: TrailAnimal, shade: number) {
  animal.object.traverse(part => { if (part.name === "base") setShade((part as SkinnedPart).material, shade); });
}

/** A snake that is drawn. `animal` is missing until it is built. */
export interface SnakeActor extends Partial<Crawler> {
  animal?: TrailAnimal | null;
  group?: THREE.Object3D;
  alive?: boolean;
  visible?: boolean;
  lastX?: number;
  lastZ?: number;
  motion?: string | null;
  strikeId?: number;
  /** What is left of its coil, if it struck before that was done. */
  winding?: Winding | null;
  /** Seconds the drawn snake has been far from its real place. */
  astray?: number;
  /** The shade it is drawn in. The trail says a new one every few seconds. */
  shade?: number;
}

/** What a snake is doing. */
export type SnakePose = Pick<SnakeSeen, "facingX" | "facingZ" | "jumping" | "jumpUntil"> & Partial<Pick<SnakeSeen, "stance" | "rattled" | "shade">>;

export function poseTrailSnake(actor: SnakeActor, person: SnakePose, dt: number) {
  const animal = actor.animal;
  if (!animal) return;
  const shade = person.shade ?? 0;
  if (actor.shade !== shade) {
    const near = actor.shade === undefined || Math.abs(shade-actor.shade) < .002;
    actor.shade = near ? shade : actor.shade!+(shade-actor.shade!)*(1-Math.exp(-dt/2));
    shadeSnake(animal,actor.shade);
  }
  const striking=person.jumping && person.jumpUntil>trailTime();
  followCrawl(actor as Crawler,dt,false);
  const x = actor.crawlX!;
  const z = actor.crawlZ!;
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
      actor.winding=windingOf(animal);
      animal.stop();
      animal.play("stand");
      const target=new THREE.Vector3(x+Math.sin(heading)*2,animal.position.y+.24,z+Math.cos(heading)*2);
      animal.play("strike",{target});
    }
  } else if (person.rattled && coiled) {
    if (actor.motion !== "rattle") {
      actor.motion = "rattle";
      animal.stop();
      settle(animal,"sit",windingOf(animal) ?? actor.winding);
      actor.winding = null;
    }
  } else if (coiled) {
    if (actor.motion !== "coil") {
      actor.motion = "coil";
      animal.stop();
      settle(animal,"coil",windingOf(animal) ?? actor.winding);
      actor.winding = null;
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
  keepWatch(animal,x,z,heading);
  if (coiled || striking) animal.stop();
  else animal.follow(followPos,followVel,{heading});
  advanceSnakeRig(animal,dt,striking,coiled);
  if (coiled || striking || animal.motion.layer.holdsStill()) actor.astray = 0;
  else {
    // A head cannot back up. One that stays behind is put where it belongs.
    actor.astray = catchUp(animal.motion,x,z) > .45 ? (actor.astray || 0)+dt : 0;
    if (actor.astray > .35) {
      animal.motion.reset(followPos,heading);
      actor.astray = 0;
    }
  }
  animal.object.visible = actor.visible !== false;
}

export function snakeHeadFocus(animal: TrailAnimal | null | undefined, target: THREE.Vector3) {
  const head = animal && animal.attachments && animal.attachments.head;
  if (!head || !target) return null;
  head.getWorldPosition(target);
  return target;
}

export function disposeTrailSnake(actor: SnakeActor | null | undefined, scene: THREE.Scene) {
  if (!actor) return;
  actor.alive = false;
  if (actor.animal) {
    if (actor.animal.object) scene.remove(actor.animal.object);
    actor.animal.dispose();
    actor.animal = null;
  }
  if (actor.group) scene.remove(actor.group);
}
