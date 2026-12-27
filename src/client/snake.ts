// SPDX-License-Identifier: MIT
//
// Snakes use three.js Procedural Animals.
// Copyright (c) 2026 Majid Manzarpour and procedural-animals contributors.
// SPDX-License-Identifier: MIT
// https://github.com/majidmanzarpour/threejs-procedural-animals

import * as THREE from "three";
import { turnCoil, windUp } from "./coil.ts";
import { isGiant, keepWatch } from "./giant.ts";
import { drawBack, strikeOut } from "./lunge.ts";
import { followCrawl, advanceSnakeRig, catchUp, rested, settle, windingOf } from "./motion.ts";
import { builtSnake, setCrew } from "./snake-build.ts";
import { drawByWidth } from "./snake-levels.ts";
import { paintSnakeSkin, raiseTongue, skinOf, washOf, youthOf } from "./snake-skin.ts";
import { Animal, loadSpecies, setWorkerFactory } from "procedural-animals";
import type { CreateAnimalOptions } from "procedural-animals";
import type { TrailAnimal } from "./animal.ts";
import type { SnakeSeen } from "./api.ts";
import type { Crawler, Winding } from "./motion.ts";
import type { Traits } from "./snake-skin.ts";
import { FINISHES } from "./worlds/finishes.ts";
import { raiseRattle } from "./tail.ts";
import type { Tail } from "./tail.ts";
import { trailTime } from "./clock.ts";
import { animalWorker } from "./workers.ts";
import { overSigns } from "./signs.ts";
import { ringCount } from "../snake-model/rattle.ts";
import { setShade } from "../snake-model/shade.ts";

const hire = () => typeof Worker === "undefined" ? null : animalWorker();
setWorkerFactory(hire as () => Worker);
setCrew(hire);

const GIRTH: Record<string, number> = { slender: 0.86, medium: 1, heavy: 1.16, stout: 1.28 };
const followPos = new THREE.Vector3();
const followVel = new THREE.Vector3();


/** Only what decides how a snake looks, and nothing else that is known about it. */
const marksOf = ({ palette, hue, pattern, contrast, build, headMark, belly, eye, tailBand, markSeed, rare, homage, rattleCount, stage, pupil, fangs, finish }: Traits): Traits =>
  ({ palette, hue, pattern, contrast, build, headMark, belly, eye, tailBand, markSeed, rare, homage, rattleCount, stage, pupil, fangs, finish });

export const snakeLookKey = (person: Traits | null | undefined) => Object.values(marksOf(person || {})).join(":");

/** The package's types do not say that somebody else may hand over the shape. */
type Hatched = new (species: object, shape: object, options: Pick<CreateAnimalOptions, "ground" | "water" | "position" | "heading">) => TrailAnimal;

/** How finely a snake is built. A phone gets a light one, which looks the same on it, and is built in a fraction of the time. */
export type SnakeQuality = "light" | "low" | "medium" | "high" | "hero";
const handheld = () => globalThis.matchMedia?.("(pointer: coarse)").matches ?? false;

export function snakeQuality(person: Traits, self: boolean): SnakeQuality {
  if (handheld()) return "light";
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

/** How much larger the head of somebody's own hatchling is than that. */
const PET_HEAD = 1.75;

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

/** What each snake does with its rattle just now. */
const tails = new WeakMap<TrailAnimal, Tail>();

export async function createTrailSnake(look: Traits & { stance?: string; size?: number | null } | null, options: Pick<CreateAnimalOptions, "ground" | "water" | "position" | "heading"> & { quality?: SnakeQuality; onTrail?: boolean; /** Somebody's own hatchling: with the large round head of a baby, and its rattle up even while it crawls. */ pet?: boolean; first?: boolean }): Promise<TrailAnimal> {
  const traits = look || {};
  const seed = Math.max(1, Number(traits.markSeed) || 1);
  const stage = traits.stage || "adult";
  const young = AGES[stage];
  const quality = options.quality || (handheld() ? "light" : "medium"), light = quality === "light";
  const made = await builtSnake({ task: "snake", whole: !light, look: marksOf(traits), finish: washOf(traits), options: {
    variant: "rattlesnake",
    seed,
    age: stage === "adult" ? "adult" : "juvenile",
    quality: light ? "low" : quality,
    overrides: {
      // Both young ages use the juvenile rig. Match the game's growth stages
      // and keep the original seeded size variation on the adult diamondback.
      ...(young ? { size: young.size, youth: youthOf(traits) } : {}),
      ...(options.onTrail ? { size: TRAIL_SIZE[stageOf(stage)] * (traits.size ?? 1) * (young ? 1 : .95 + seed * 7919 % 101 / 1000) } : {}),
      ...(light ? { light } : {}),
      rattleSegs: ringCount({ ...traits, stage }),
      fangs: traits.fangs,
      rattleSplit: traits.rare === "splitRattle",
      shape: { girth: (GIRTH[traits.build!] || 1) * (FINISHES[traits.finish!]?.girth ?? 1) * (young?.girth ?? 1) * (options.onTrail ? TRAIL_GIRTH : 1), head: (young?.head ?? 1) * (options.pet ? PET_HEAD : 1) },
      coat: {
        seed,
      },
    },
  } }, options.first);
  const animal = new (Animal as unknown as Hatched)(await loadSpecies("snake"), made, { ground: options.ground, water: options.water, position: options.position, heading: options.heading || 0 });
  paintSnakeSkin(animal, traits, made);
  drawByWidth(animal, made.versions, light);
  raiseTongue(animal);
  tails.set(animal,raiseRattle(animal,options.pet || traits.finish==="vesper-sun"));
  if (options.onTrail) overSigns(animal.object);
  if ((traits.stance || "coil") === "coil") {
    animal.play("coil");
    const x = options.position?.x ?? 0, z = options.position?.z ?? 0;
    // A snake first seen must already be coiled, not stretched out and winding.
    if (options.onTrail) rested(animal,x,z,() => keepWatch(animal,x,z,options.heading || 0));
  }
  return animal;
}

/** Shows a snake paler or darker than it is at home, from -1 to 1. */
export const shadeSnake = (animal: TrailAnimal, shade: number) => setShade(skinOf(animal).material, shade);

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
  /** How far its neck is too short for whoever it strikes at. */
  short?: THREE.Vector3 | null;
  /** What is left of its coil, if it struck before that was done. */
  winding?: Winding | null;
  /** Seconds the drawn snake has been far from its real place. */
  astray?: number;
  /** The shade it is drawn in. The trail says a new one every few seconds. */
  shade?: number;
  /** The end of a hollow log that it looks out of. */
  through?: number | null;
}

/** What a snake is doing. `prey` is what it strikes at, if anybody knows, and `calm` is for somebody who asked for less motion. One that is `glad` shakes its rattle at nobody, and stays as it lies. A `brisk` one lies down in no time. */
export type SnakePose = Pick<SnakeSeen, "facingX" | "facingZ" | "jumping" | "jumpUntil"> & Partial<Pick<SnakeSeen, "stance" | "rattled" | "shade" | "hidden">> & { prey?: THREE.Vector3 | null; calm?: boolean; glad?: boolean; brisk?: boolean };

/** Whether it already sits up in its coil. */
const sits = ({motion}: TrailAnimal) => motion.layer.postures.some(({name,target}) => name==="sit" && target>0);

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
  const lies = (person.stance || "coil") === "coil", coiled = lies && !striking;
  const giant = isGiant(animal), tail = tails.get(animal);
  if (tail) {
    tail.up = lies;
    tail.shakes = Boolean(person.rattled || person.glad);
    tail.calm = Boolean(person.calm);
    tail.hold = tail.always ? "high" : person.hidden ? "hidden" : person.rattled ? "buzz" : "up";
  }
  // Only a real relocation warrants rebuilding the spine. The rig's head
  // can lag the server while coiling and must never trigger a reset.
  if (Math.hypot(dx,dz)>8) {
    animal.motion.reset(followPos, heading);
    actor.motion = null;
  }
  const struck = !striking && actor.motion==="strike";
  if (struck) animal.stopAction("strike");
  if (striking) {
    if (actor.strikeId!==person.jumpUntil) {
      actor.strikeId=person.jumpUntil;
      actor.motion="strike";
      actor.winding=windingOf(animal);
      animal.stop();
      animal.play("stand");
      const target=person.prey ?? new THREE.Vector3(x+Math.sin(heading)*2,animal.position.y+(giant ? .95 : .24),z+Math.cos(heading)*2);
      animal.play("strike",{target});
      actor.short=strikeOut(animal.motion,target,new THREE.Vector3(x,animal.position.y,z));
    }
  } else if (person.rattled && coiled) {
    if (actor.motion !== "rattle") {
      actor.motion = "rattle";
      if (!sits(animal)) {
        animal.stop();
        settle(animal,"sit",windingOf(animal) ?? actor.winding);
      }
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
  if (struck) drawBack(animal.motion);
  keepWatch(animal,x,z,heading);
  if (coiled || striking) animal.stop();
  else animal.follow(followPos,followVel,{heading});
  // Whoever hides has no seven seconds to lie down in. A giant cannot hurry.
  const hurry = (person.hidden || person.brisk) && animal.motion.script && !giant ? 2.6 : 1;
  windUp(animal.motion,x,z,()=>advanceSnakeRig(animal,dt,striking,coiled,hurry));
  // One that was disturbed goes on with its coil where it left it.
  const whole = !animal.motion.script && (actor.winding?.done ?? true);
  if (lies && whole) turnCoil(animal.motion,x,z,heading,dt,striking);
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
