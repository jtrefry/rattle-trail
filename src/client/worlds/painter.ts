// SPDX-License-Identifier: MIT

// What a far world's own folder tells the page: the shape and color of its
// ground, its light, and a model for each thing that stands in it. The server
// says where everything is. `docs/architecture/worlds.md` says how to add one.
import * as THREE from "three";
import type { Ends } from "./ends.ts";
import type { Ledge, Look, Realm, Spot, There, View, You } from "../api.ts";
import type { TrailAnimal } from "../animal.ts";
import type { Noise } from "../body-audio.ts";
import type { Keeper } from "../lasting.ts";
import type { Place } from "../music.ts";
import type { Ground } from "./ground.ts";
import type { Mark } from "./prints.ts";
import type { Through } from "./thin.ts";
import type { LedgeLook } from "./ledge.ts";

/** Something to look at: what it is, where it stands, and how tall and wide it is. */
export type Stand = readonly [what: string, x: number, z: number, tall: number, wide: number];

export interface Painter {
  /** How high the ground is. It is only for show: the server's world is flat. */
  height(x: number, z: number): number;
  /** How high the fog stands there, for somebody who looks down on it. */
  fog?(x: number, z: number, there: There): number;
  /** How high something lies over it that carries whoever walks there now, such as ice. */
  over?(x: number, z: number): number;
  /** How far under that the loose ground lies, where `build` has laid something else to walk on. */
  under?(x: number, z: number): number;
  /** Set `color` to the color of the ground, or with `ground`, to how it tints the pictures. A world without either lays a floor of its own. */
  soil?(x: number, z: number, color: THREE.Color): void;
  /** The pictures that lie on the ground, and where. See `ground.ts`. */
  ground?: Ground;
  /** The pictures it is covered in, by the names of the files in `public/surfaces/`. See `surfaces.ts`. */
  pictures?: string[];
  /** The color of a trail. */
  trail: number;
  /** How the light is now. */
  light(now: Now): Light;
  /** How far somebody can make out what a thing is, in meters, where that is not as far as it is drawn. */
  sees?(there: There): number;
  /** How cold the air looks somewhere, from 0 to 1: whoever stands in it can see their breath. */
  chill?(x: number, z: number, there: There, things: Realm["things"]): number;
  /** Round which kinds of things nothing grows, and for how many meters. */
  bares?: Record<string, number>;
  /** Which way the wind blows, east and south, and how hard: 1 is a fresh wind. See `wind.ts`. */
  wind?: readonly [east: number, south: number];
  /** A model for each kind of thing, or a few of them to choose from. They stand on the ground at y = 0. */
  models: Record<string, Model | Model[] | null>;
  /** What each of its ledges is made of, by the server's name for it. See `ledge.ts`. */
  ledges?: Record<string, LedgeLook>;
  /** What grows on the ground between them. */
  cover?: Cover[];
  /** What lies beyond its four sides, where nobody can go. See `ends.ts`. */
  ends?: Ends;
  /** A model for each creature, facing +z. */
  creatures?: Record<string, () => Creature>;
  /** A world with walls along it, and a ceiling: how far from its middle line, and how high, the view may go. */
  room?: { wide: number; high: number };
  /** What the creatures think is going on, if that is not what is: some stop to look at something, and are late for a while. Asked once for each frame. */
  beasts?(now: Now): Now;
  /** What the foot of a creature leaves in this place now. Without it, nothing. See `prints.ts`. */
  marks?(x: number, z: number, mark: Mark): void;
  /** Where a hiker finds air. Without one, a plain well. */
  source?: () => Source;
  /** What is in the middle of the camp. Without one, a tent and a lamp. A part of it with a `name` has words of its own in `looks.rt`. */
  camp?: () => THREE.Object3D;
  /** Where the fire of the camp burns, from its middle, if it is not where all others have it. */
  fire?: { x: number; z: number };
  /** A model for each find of the world's own collection, about as wide as a hand is long. */
  finds?: Record<string, () => THREE.Object3D>;
  /** The companions that a full collection brings, by the server's name for them. */
  companions?: Record<string, () => Companion>;
  /** What players can plant, build, or leave here, by the server's name for it. See `lasting.ts`. */
  lasting?: Record<string, Keeper>;
  /** The music here. */
  music?: Place;
  /** What `build` sets out that somebody may look at, and that is not at a place with a name of its own. See `sights.ts`. */
  sights?: Stand[];
  /** The same where there are far too many to list: only those that are near. */
  around?(at: Spot): Stand[];
  /** For a world whose things change with its year: what one of them is called now, by its name in `looks.rt`, and how much of it there is, from 0 to 1. What nobody can see has no name. A source that has no air for this player comes as `empty-source`. */
  called?(kind: string, x: number, z: number, there: There): readonly [what: string, grown: number] | null;
  /** Which way somebody faces when they arrive, and how far they look up, in radians. For a world with something to see at once. */
  gaze?: [turn: number, up: number];
  /** Anything else. It runs once, and what it returns runs for each frame. */
  build?(stage: Stage): (now: Now) => void;
}

/**
 * What a model may say about itself, in `userData`: `fixed` if all of them face
 * the same way, or how far they may turn from it, in radians, and `far`, a
 * simpler one to draw from far away. A material with `userData.airy` is leaves,
 * which the camera goes through, and `userData.shadow` is what its shadow is
 * drawn with, if it moves.
 */
export type Model=() => THREE.Object3D;

/** Small growth that fills the ground near the player. It is only for show, so the page makes it up. */
export interface Cover {
  /** What it is, for whoever looks at it. Its name is in `looks.rt`. */
  is: string;
  /** Its shapes. Each is drawn in one piece, so only its colors may differ. */
  models: Model[];
  /** The picture that it is cut out of, such as `vesper-plants-cut`. Its models come from `cut` in `cover.ts`. */
  picture?: string;
  /** A color over that picture. */
  tint?: number | THREE.Color;
  /** The light that comes through its leaves. */
  through?: Through;
  /** For what is so dark by day that nobody would see it at night: how far it comes up then. See `starlit` in `thin.ts`. */
  black?: number;
  /** How far the dark spot under each reaches, in meters. */
  shade?: number;
  /** Meters between one and the next, where it is thickest. */
  apart: number;
  /** How likely it is to grow at a point, from 0 to 1. `trail` is how far away the nearest trail is. */
  where(x: number, z: number, trail: number): number;
  sizes: [least: number, most: number];
  /** How far from the player it is drawn, in meters. */
  reach?: number;
  /** How far the wind bends it. */
  sway?: number;
  /** How much it shines by itself. */
  glow?: number;
  /** All of it faces the same way. */
  fixed?: boolean;
  /** From 0 to 1, how much of its full size it has now. */
  grown?: { value: number };
  /** Anything more for its shader. */
  also?(shader: Parameters<THREE.Material["onBeforeCompile"]>[0]): void;
}

/** One moment in a far world. */
export interface Now {
  /** What never changes about this world. */
  realm: Realm;
  /** The newest view, with its clock and its dials made smooth. */
  there: There;
  you: You;
  view: View;
  /** Where the camera looks: beside the player. */
  focus: THREE.Vector3;
  camera: THREE.Camera;
  /** Seconds since the page opened, for things that sway. It stands still for anyone who asked for less motion. */
  time: number;
  /** Seconds since the last frame. */
  dt: number;
  /** This player asked for less motion. */
  still: boolean;
}

export interface Light {
  /** The color of the sun or moon, how strong it is, and where it stands. */
  sun: number | THREE.Color;
  strength: number;
  from: [x: number, y: number, z: number];
  /** How dark its shadows are, from 0 to 1. At 0 none is drawn, which saves a third of the work: for when all the light there is comes from the stars. */
  shadows?: number;
  /** Overhead, and where it meets the ground: toward the sun, and away from it if that is another color. */
  sky: number | THREE.Color;
  horizon: number | THREE.Color;
  lee?: number | THREE.Color;
  /** How bright the air is round the sun, its color, and the way to it, if the light does not come from quite there. */
  glow?: number | THREE.Color;
  disc?: [x: number, y: number, z: number];
  /** Light from everywhere: how strong, and its color from below. */
  fill: number;
  bounce: number | THREE.Color;
  /** Where the light from everywhere is strongest, and its color there. Without them, straight above, and nearly the color of the sky. */
  fillFrom?: [x: number, y: number, z: number];
  fillColor?: number | THREE.Color;
  /** Where the haze begins and where it hides everything, in meters, and how low it lies, from 0 to 1. */
  haze: [near: number, far: number];
  mist?: number;
  /** How far away things are built, in meters, where that is not as far as the haze. */
  reach?: number;
  /** How dark it is for whoever walks here, from 0 to 1. */
  gloom?: number;
  /** A lamp that is lit here, at so many meters from 0: how bright it is, its color, and how much it counts for whoever is this far from it, from 0 to 1. */
  lantern?: { at: readonly [x: number, y: number, z: number]; strength: number; color: number; share: number };
  /** Where the light ends, if it does. */
  edge?: Edge;
  /** From 0 to 1, how much of the color has gone out of everything. */
  drain?: number;
}

/** The edge of the day, for a world where it lies on the ground: see `daylight.ts`. West of it is light. */
export interface Edge {
  /** Where it is, how high the ground is there, and how much it counts, from 0 to 1. */
  x: number; high: number; share: number;
  /** What the sun gives to ground this many meters on the sunny side, and how much the sky does, from dark to light. At most six of each. */
  sun: readonly (readonly [meters: number, light: THREE.Color])[];
  sky: readonly (readonly [meters: number, much: number])[];
  /** What `sun` and `strength` come to for whoever looks, and `fill`. */
  given: readonly [r: number, g: number, b: number];
  fills: number;
}

export interface Creature {
  object: THREE.Object3D;
  /** Where its tail ends. Whoever rides in its wake holds on to what streams from there. */
  tail?: THREE.Object3D;
  /** `pace` is in meters each second. */
  move?(now: Now, pace: number): void;
}

/** An animal that goes everywhere with somebody. */
export interface Companion {
  group: THREE.Group;
  /** How high it flies, and how far to the side it keeps. */
  fly: number;
  side: number;
  tick(t: number, moving: boolean): void;
  /** One that does not trot behind anybody says itself where it is. Then `fly`, `side` and `tick` are not asked. */
  lives?(now: Company): void;
  /** Its owner went away, or has another one now. */
  leave?(): void;
}
/** Where a companion may go, and who draws it and hears it. */
export interface Grounds {
  /** A soft dot of light. */
  dot: THREE.Texture;
  /** The height of the ground, also under water, and that of the water, or null where it is dry. */
  ground(x: number,z: number): number;
  water(x: number,z: number): number | null;
  /** Whether somebody could stand there, as far as the page knows. */
  free(x: number,z: number): boolean;
  /** Waits until the graphics card can draw something. */
  ready(object: THREE.Object3D): Promise<unknown>;
  /** It makes a small noise there. */
  hear(what: Noise,at: THREE.Vector3): void;
}
/** What a companion with a mind of its own may know. */
export interface Company {
  /** Whoever it belongs to. A snake is `low`. */
  owner: { x: number; z: number; heading: number; low: boolean };
  /** Everybody else who is near enough to be seen. */
  others: readonly { id: string; x: number; z: number }[];
  /** Whoever it belongs to has found something this moment. */
  found: boolean;
  /** The way to the sun, and how strong it is just now: 1 at noon in the valley. */
  sun: THREE.Vector3;
  bright: number;
  time: number;
  dt: number;
  /** Somebody asked for less motion. */
  still: boolean;
  ground(x: number,z: number): number;
}

export interface Source {
  object: THREE.Object3D;
  /** Whether it has air for this player. */
  show(full: boolean, now: Now): void;
}

/** A native snake wears its world over its own colors, which still show. */
export interface Finish {
  /** Its darkest and lightest scales. */
  dark: number;
  light: number;
  /** How much of the native look covers the snake's own, from 0 to 1. */
  share: number;
  /** How stout it is, beside a rattlesnake of the valley. */
  girth?: number;
  /** Anything more, once the snake is painted. */
  dress?(animal: TrailAnimal): void;
}

/** Overhead, along the horizon, and where the haze begins and ends. Any shader may share these. */
export interface Air { top: { value: THREE.Color }; low: { value: THREE.Color }; haze: { value: THREE.Vector2 } }

/** What a world may use to build itself. */
export interface Stage {
  realm: Realm;
  /** Put anything that stays in place here. */
  group: THREE.Group;
  /** Put anything here that is as far away as the sky. It follows the camera. */
  sky: THREE.Group;
  height: Painter["height"];
  sound: Sound;
  /** The sky as it is now, for anything that has the sky in it. */
  air: Air;
  /** This is a phone, or something as small. Draw less. */
  phone: boolean;
  /** Who plays a part in a scene. A world writes this again for each frame. */
  cast: Cue[];
  /** Turn the player toward something, and up at it, once. They can look away at any time. In radians, as `gaze`. `aside` looks past it, and less so on a narrow screen. */
  glance(turn: number, up: number, aside?: number): void;
  /** Set the player walking to this place, as if they had pressed there. Any step of their own ends it. `fast` is at a run. */
  stroll(x: number, z: number, fast?: boolean): void;
  /** Say the name of something that stands here, and its one line, as if the player had looked at it. */
  name(what: string): void;
  /** Look at something small from close by, `from` here, and be this share of the way there. A world says so again for each frame. */
  close(at: THREE.Vector3, from: THREE.Vector3, share: number): void;
  /** Where the player really looks from in this frame, which `close` may have moved. Whatever is drawn for one pair of eyes only needs to know. Ask after everybody who might call `close`. */
  eyes(camera: THREE.Camera): THREE.Vector3;
  /** Turn the whole view over, by this much, in radians. A world says so again for each frame. */
  roll(turn: number): void;
  /** Rooms under the ground that are on no map. Whoever the server says is in one stands down there. */
  rooms: Room[];
  /** Whatever the camera must not go through. Everything that the server stands there is in it already. */
  solid: THREE.Object3D[];
}

/** The same as a ledge that goes down, but the ground over it stays whole. While it is `open`, the camera goes down there too. */
export interface Room extends Ledge { open: boolean }

/** Small sounds. A frequency of 0 is a soft rush of air. */
export interface Sound {
  tone(hz: number, seconds: number, loud: number, type?: OscillatorType, end?: number, delay?: number): void;
  rustle(seconds: number, loud: number, pitch: number, delay?: number): void;
  /** One shake of a rattle. `side` is from -1 on the left to 1 on the right, and `speed` is 1 for a grown snake. */
  shake(loud: number, side?: number, speed?: number): void;
  /** Play samples that were worked out before, `WORKED_RATE` to the second and no larger than 1. `pan` is from -1 on the left to 1. */
  play(samples: Float32Array<ArrayBuffer>, loud: number, pan?: number, delay?: number, rate?: number): void;
  /** A rush of air or water that goes on. Say so again in each frame: it fades when nobody does. `pitch` is in hertz, and `sharp` is from .5 for a wide rush to 12 for a whistle. */
  keep(name: string, loud: number, pitch: number, sharp?: number, pan?: number): void;
  /** The music steps back for this long. */
  hush(seconds: number): void;
}
export const WORKED_RATE=24000;

/** What a scene asks of somebody who is drawn: a player by their id, or `extra`, who is there and is not on the list of players. */
export interface Cue {
  id: string;
  extra?: { look: Look; x: number; z: number; crouch?: boolean };
  /** Whoever is extra may stand where no player can: this high, and turned like this. */
  height?: number;
  turn?: THREE.Quaternion;
  /** They turn to face this. */
  faces?: { x: number; z: number };
  /** They hold a staff out with both hands, and where it is gets written here. Its fork is at the top. */
  staff?: THREE.Matrix4;
  /** Their free hand is here, from their feet up, and they face z. */
  hand?: { x: number; y: number; z: number };
  /** Where that is in the world gets written here, for what they hold in it. */
  held?: THREE.Vector3;
  /** They go down on their knees, this far, from 0 to 1. */
  low?: number;
  /** Where their head is gets written here, for a hat. */
  head?: THREE.Matrix4;
  /** How far they have got with the staff or the hand, from 0 to 1. Without this, all the way. */
  steady?: number;
  /** A snake on a staff hangs toward this place, and not straight down. */
  leans?: { x: number; z: number };
  /** The scene draws them itself, as a part of it. They are not drawn a second time. */
  gone?: boolean;
  /** Once, when they are first drawn: what else they wear and carry. */
  dress?(object: THREE.Object3D): void;
}

/** What everybody on the page stands on, or hangs above, in the world that is on it. */
export const underfoot: {
  /** The ground of a far world, or null in the valley. */
  height: Painter["height"] | null;
  /** How far its holes go down below that. */
  dip: Painter["height"];
  ledges: readonly Ledge[];
  /** Where the hands are that pull a rope up, by its ledge: the front one first. */
  hauled: Map<string, THREE.Vector3[]>;
  /** How far it is round, if it has no end. */
  loops: number;
  /** How cold the air looks, from 0 to 1. */
  chill(x: number, z: number): number;
  /** How hard it pulls. */
  gravity: number;
  /** The ground, or the top of a fog that hides it. */
  top: Painter["height"] | null;
  loft: Realm["loft"];
} = { height: null, dip: () => 0, ledges: [], hauled: new Map(), loops: 0, chill: () => 0, gravity: 1, top: null, loft: null };

// ---- Tools for writing one ----

/** Each thing is turned about at random. This one faces the same way every time, as if by the sun or the wind. */
export function faceWest<T extends THREE.Object3D>(object: T): T {
  object.userData.fixed=true;
  return object;
}

/** Smooth noise from -1 to 1, the same every time. */
export function noise(x: number, z: number): number {
  const i=Math.floor(x), j=Math.floor(z), u=ease(x-i), v=ease(z-j);
  const near=mix(speck(i,j),speck(i+1,j),u), far=mix(speck(i,j+1),speck(i+1,j+1),u);
  return mix(near,far,v)*2-1;
}

/** Noise of several sizes at once, also about -1 to 1. */
export function hills(x: number, z: number, octaves=4): number {
  let sum=0, size=.5;
  for (let i=0;i<octaves;i++) { sum+=noise(x,z)*size; x=x*2.03+17; z=z*2.03-9; size*=.5; }
  return sum;
}

/** Phones draw less. */
export const phone=typeof matchMedia==="function" && matchMedia("(pointer:coarse)").matches;

/** One number from 0 to 1 for a square of the ground. */
export function speck(i: number, j: number): number {
  let n=Math.imul(i,374761393)+Math.imul(j,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}

/** Which of so many looks something has that stands here. The server asks the same of a sail tree, to know how wide its shadow is: `look_at` in `shadow.rt`. */
export const lookAt=(many: number,x: number,z: number)=>Math.floor(many*speck(Math.round(x*9),Math.round(z*9)));

const ease=(t: number)=>t*t*(3-2*t);
const mix=(a: number,b: number,t: number)=>a+(b-a)*t;

/** 0 at `from`, 1 at `to`, no less and no more beyond them, and smooth between. `to` may be the smaller one: then it falls as `x` grows. */
export const rise=(from: number,to: number,x: number)=>from<=to ? THREE.MathUtils.smoothstep(x,from,to) : 1-THREE.MathUtils.smoothstep(x,to,from);

/** How far a point is from a line, in meters. */
export function toLine(x: number, z: number, [a,b,c,d]: readonly [number, number, number, number]): number {
  const dx=c-a, dz=d-b, t=THREE.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz || 1),0,1);
  return Math.hypot(x-a-dx*t,z-b-dz*t);
}
