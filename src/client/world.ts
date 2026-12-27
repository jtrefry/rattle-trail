// SPDX-License-Identifier: MIT
//
// Hikers use Microsoft Rocketbox avatars.
// Copyright (c) 2020 Microsoft Corporation.
// SPDX-License-Identifier: MIT
// https://github.com/microsoft/Microsoft-Rocketbox

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { blocked, CABINS, RING, waterMode, waterSurface } from "../layout.ts";
import { LOOK_BODIES, lookKey, normalizeLook } from "../look.ts";
import { mineAt, veinAt } from "../mines.ts";
import { animateFire } from "./flame.ts";
import { outOfTheRock, torchModel } from "./underground.ts";
import { dress } from "./wardrobe.ts";
import { giveHand, holdOut, riverGear, poseGear, restoreGrip } from "./angler.ts";
import { burdenInView, poseBurden } from "./burden.ts";
import { seatSnake, releasePose, carryMotion, carryTool, carryTorch, workTime, workCamera } from "./bushcraft.ts";
import { makePick } from "./pickaxe.ts";
import { placeTracks } from "./tracks.ts";
import { preyIn } from "./prey.ts";
import { addWaymarks } from "./waymarks.ts";
import { insideCabin, cabinCamera } from "./cabin-view.ts";
import { approach, crawlFrom, turnToward, dragPitch } from "./motion.ts";
import { balanceBones, restoreBalance, showStagger } from "./stagger.ts";
import { poseCrouch, restoreCrouch } from "./crouch.ts";
import { isDown, startsOver } from "./down.ts";
import { runClip } from "./run.ts";
import { createEyesight } from "./eyesight.ts";
import { createInView } from "./in-view.ts";
import { tipHat } from "./hat.ts";
import { learn, relax } from "./limbs.ts";
import type { Limbs } from "./limbs.ts";
import type { Point } from "../layout.ts";
import { placeMarks, skinMarks } from "./marks.ts";
import { createGroundWaves } from "./ground-wave.ts";
import { createPuffs } from "./puffs.ts";
import { createCups, kneelsToDrink } from "./cups.ts";
import { createSips } from "./sips.ts";
import { drawBySize, drawPeople } from "./hiker-levels.ts";
import { lighten } from "./hiker-light.ts";
import { makeSpare } from "./spare.ts";
import { makeThrift, settle } from "./thrift.ts";
import { atTheRope, atTheWall, createGear, fit, pulling, strip } from "./gear/wear.ts";
import type { Worn } from "./gear/wear.ts";
import { createTroubles } from "./troubles.ts";
import type { Patient } from "./troubles.ts";
import { heardFrom } from "./body-audio.ts";
import { cry } from "./worlds/umbra/waves.ts";
import type { Noise } from "./body-audio.ts";
import { collapseClip } from "./collapse.ts";
import { createMarvels } from "./marvels.ts";
import { createFar, glowing, ringHears } from "./far.ts";
import { keepPrograms } from "./programs.ts";
import type { Programs } from "./programs.ts";
import { swingPast } from "./aside.ts";
import { clearing, keepInSight } from "./part.ts";
import { stoneRing } from "./worlds/props.ts";
import type { Sound } from "./worlds/painter.ts";
import { poseSettle, settles } from "./settle.ts";
import { underfoot } from "./worlds/painter.ts";
import { valleyStories } from "./worlds/valley/index.ts";
import { createForest, groundHeight, inTheDark, nearestTrunk } from "./forest.ts";
import type { Marked } from "./worlds/valley/sights.ts";
import { valleySights } from "./worlds/valley/sights.ts";
import { makeUnder, shadowGap } from "./shadow.ts";
import { AIR, VEILED } from "./worlds/haze.ts";
import { sightAt } from "./sights.ts";
import type { Sight } from "./sights.ts";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { RiverGear } from "./angler.ts";
import type { Cue, Painter } from "./worlds/painter.ts";
import type { Hiker, Home, Look, NewbornSeen, SnakeSeen, View, You } from "./api.ts";
import type { Traits } from "./snake-skin.ts";
import { createTrailSnake, disposeTrailSnake, poseTrailSnake, snakeHeadFocus, snakeLookKey, snakeQuality, stageOf, TRAIL_GROWTH, TRAIL_SIZE } from "./snake.ts";
import { CLAIM, dangerSign, floatHeart, friendSign, overSigns, placeSign, removeSign, showWindup } from "./signs.ts";
import type { Sign } from "./signs.ts";
import { isGiant } from "./giant.ts";
import { letShow, lieThrough, logFloor, logOf } from "./hiding.ts";
import { MISSES, carryHead, closeUp, jolt, latched, leapHeight, openMouth } from "./lunge.ts";
import type { Leap } from "./lunge.ts";
import { trailTime } from "./clock.ts";
import { drawLasting, justLeft } from "./lasting.ts";
import { PAINTERS } from "./worlds/index.ts";
import { VALLEY_KEEPERS } from "./worlds/valley/grove.ts";
import { buildStall } from "./worlds/valley/stall.ts";
import { climber, leapt } from "./height.ts";
import { makeLook, poseHang, stepIn, stepOff } from "./company.ts";
import { mendWhenBack } from "./lost.ts";
import type { Going, Seat } from "./company.ts";
import { branchAt, carrySail, follower, letFall, lightness, openAir, poseCarrier, poseClimber, poseFloat, poseFlyer, poseGlider, poseLeap, poseRoll, settleGlider, slingSail } from "./glide.ts";
import type { Glider, Sail, Sky } from "./glide.ts";
import { drawRopes } from "./rope.ts";
import { makeHoses } from "./hose.ts";
import type { Actor } from "./actor.ts";
import { drawLeft } from "./left.ts";
import type { SnakePose } from "./snake.ts";
import { drawOn } from "./draw-on.ts";
import { poseSprout } from "./sprout.ts";

/** What is drawn: the player, and what they see. */
export interface State {
  you: You;
  view: View;
}

/** Anyone who is drawn. The player, the other hikers, and the snakes differ in what is known of them. */
type Person = Partial<Omit<Hiker, "id" | "x" | "z" | "bites"> & Omit<SnakeSeen, "id" | "name" | "x" | "z" | "flungAt"> & Pick<You, "cellar" | "torch" | "stamina">> & {
  id: string;
  x: number;
  z: number;
  role?: string;
  self?: boolean;
  snake?: You["snake"];
  bites: number;
  flungAt: number;
  /** What a scene asks of them. */
  cue?: Cue;
};

type SnakeLook = Traits & { stance?: string };

/** Someone on the stage, with the animations of a hiker or the shape of a snake. */
interface Drawn extends Glider {
  lookKey?: string;
  avatar?: string;
  /** Still without its avatar. Nothing is drawn, unless the avatar cannot load. */
  fallback?: boolean;
  idle?: THREE.AnimationAction | null;
  walk?: THREE.AnimationAction | null;
  run?: THREE.AnimationAction;
  fall?: THREE.AnimationAction;
  contact?: THREE.Object3D;
  /** How far they are drawn from where they stand, to reach whom they help. */
  near?: number;
  heading?: number;
  aimX?: number;
  aimZ?: number;
  lastMove?: number;
  seated?: boolean;
  /** On a staff, how much it hangs toward what it wants, from 0 to 1. */
  drawnTo?: number;
  /** A scene draws them itself. */
  gone?: boolean;
  snakePending?: boolean;
  /** Since when, in seconds. */
  snakeFrom?: number;
  /** When it could not be built. A plain one stands in for it until it is. */
  snakeFailed?: number;
  sign?: Sign;
  leap?: Leap | null;
  /** The strike already shown, by when it ends. */
  shownStrike?: number;
  /** What follows them up and down. */
  climb?: ReturnType<typeof climber>;
  /** The creature they go along with, or have just left. */
  going?: Going | null;
  /** In the air, what follows them there, and the leaf they hold. */
  sky?: Sky | null;
  follow?: ReturnType<typeof follower>;
  sail?: Sail | null;
  /** Off the ground, and nothing under them. */
  floats?: boolean;
  /** When they last came down, by the page's own clock. */
  touched?: number;
  /** Its last pose was laid over all others, so it is the first to go. */
  late?: boolean;
  /** What a snake lies on, if that is not the ground. */
  deck?: number | null;
  seed?: number;
  width?: number;
  stance?: string;
  moving?: boolean;
}

type Actors = Map<string, Drawn>;
type Avatars = Map<string, GLTF>;

interface ClipSet {
  idle: THREE.AnimationClip;
  walk: THREE.AnimationClip;
  run?: THREE.AnimationClip;
  collapse?: THREE.AnimationClip;
}

/** The animations of the two rigs. */
interface Clips {
  f?: ClipSet | null;
  m?: ClipSet | null;
}

/** Chips of rock in the air, and the strike they came from. */
type Chips = THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] & { stamp: number };

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How far each noise of a body carries, in meters. A cough goes farther than anybody would like. */
const NOISES: Record<Noise, number> = {cough:26,teeth:9,rattle:22,knee:16,wrap:7,better:7,gulp:6,button:11};

/** What is laid over the animation of a hiker: their troubles, and whatever they drank. */
interface Bodies {
  puffs: ReturnType<typeof createPuffs>;
  troubles: ReturnType<typeof createTroubles>;
  sips: ReturnType<typeof createSips>;
  cups: ReturnType<typeof createCups>;
  /** What they carry. */
  packs: ReturnType<typeof createGear>;
  /** Who cannot be drawn as they should be. */
  odd: ReturnType<typeof makeSpare>;
  /** What the graphics card draws snakes with. */
  programs: Programs;
  /** Where the sun is, from whoever plays. */
  light: THREE.Vector3;
  /** The camera, while it is in the player's own head. */
  eyes: THREE.Camera | null;
}

/** How far the view from behind can tilt up, in radians. */
const LOOK_UP = -0.9;
/** Scenes that a hiker sits down for, or that are all round them. */
const SITTING = ["concert","ring-hum","frog-3","midnight","bell"];

/** Draw on a canvas, or say in simple words that this browser cannot. */
function drawer(options: THREE.WebGLRendererParameters) {
  try { return new THREE.WebGLRenderer(options); }
  catch { throw new Error("This browser cannot draw the trail right now. Close a few other pages, and try again."); }
}

/** `sound` is for what the worlds do by themselves, and `home` is what stands here for a story, if there is a way to the others. */
export function createWorld(canvas: HTMLCanvasElement, sound: Sound & { body(what: Noise, gain: number, pan: number, female: boolean): void }, home: Home | null) {
  const renderer = drawer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
  const thrift = makeThrift(renderer);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xb7c9b4, 28, 92);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 180);
  camera.position.set(6, 4, 12);

  const sun = new THREE.DirectionalLight(0xffd791, 3.05);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 70;
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 22;
  sun.shadow.camera.bottom = -22;
  scene.add(sun);
  scene.add(sun.target);
  const ambient=new THREE.HemisphereLight(0xdaebff, 0x957150, 1.25);
  scene.add(ambient);

  const ready = (object: THREE.Object3D) => programs.ready(object), forest = createForest(scene, renderer, ready);
  mendWhenBack(canvas,scene,forest.shine);
  const gear=riverGear(forest.surface,groundHeight,forest.maps) as RiverGear;
  const prey=preyIn(scene,groundHeight,ready);
  gear.floor=floorHeight;
  const signsMakeWay = addWaymarks(scene, groundHeight);

  const actors: Actors = new Map();
  const chips = [] as unknown as Chips;
  chips.stamp = 0;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.15,1.15),
    new THREE.ShaderMaterial({
      transparent:true, depthWrite:false, uniforms:{dark:{value:.54},airVeil:AIR.airVeil!},
      vertexShader:"varying vec2 v;varying vec3 way; void main(){v=uv;way=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:`uniform float dark;varying vec2 v;varying vec3 way;${VEILED} void main(){gl_FragColor=vec4(.03,.015,.01,dark*(1.-smoothstep(.0,.48,length(v-.5)))*(1.-veiled(way)));}`,
    }));
  const lies = new THREE.Vector3(0,0,1), slope = new THREE.Vector3();
  /** How much the ground climbs over a meter. The edge of a porch or of a shelf is no slope. */
  const climbs = (low: number, high: number) => Math.abs(high-low) > .5 ? 0 : high-low;
  scene.add(shadow);
  const under = makeUnder(scene);
  const torch = torchModel();
  torch.scale.setScalar(.57);
  const flame = new THREE.Color(0xffb454), fire = new THREE.PointLight(flame,0,14,1.6);
  scene.add(torch,fire);
  const marvels = createMarvels(scene,{sun,ambient,renderer,lamp:fire,still:reduceMotion,grounds:{ground:floorHeight,water:waterSurface,ready,
    // Only the valley's own trees are known here. A far world says nothing of its rocks.
    free:(x,z)=>underfoot.height!==null || !blocked(x,z,"hiker"),hear:(what,at)=>hear(what,at,{} as Patient)}});
  const programs = keepPrograms(renderer,scene,camera);
  const far = createFar({scene,sun,ambient,lamp:fire,renderer,programs},sound,reduceMotion);
  // Cold, until a snake rattles beside it.
  const ring = home && stoneRing();
  if (ring) {
    ring.object.position.set(RING.x,groundHeight(RING.x,RING.z)-.05,RING.z);
    forest.surface.add(ring.object);
  }
  const growLasting = drawLasting(scene,world=>world==="valley" ? VALLEY_KEEPERS : PAINTERS[world]?.lasting ?? {},
    (x,z)=>(underfoot.height ?? groundHeight)(x,z),reduceMotion);
  const lieAbout = drawLeft(scene,(x,z)=>(underfoot.height ?? groundHeight)(x,z));
  const joinTanks = makeHoses(scene);
  const heldPick = makePick();
  heldPick.visible = false;
  scene.add(heldPick);
  const { avatars, clips } = models();
  const stall = buildStall({parent:forest.surface,ground:groundHeight,open:home!==null,still:reduceMotion,light:at=>forest.lantern(at),
    person:look=>avatars.size===2 && clips.m ? makeActor({look:look as Look},avatars,clips,false) : null});
  const person = (look: Partial<Look>) => avatars.has(normalizeLook(look).body) && clips.f ? makeActor({look:look as Look},avatars,clips,false) : null;
  const valley = valleySights(groundHeight,forest,home?.things ?? []);
  const stories = home && valleyStories(home,{forest,scene,ground:floorHeight,sound,still:reduceMotion,person,warm:ready});
  const puffs = createPuffs(scene,reduceMotion);
  const waves = createGroundWaves(scene,(x,z) => floorHeight(x,z),reduceMotion);
  const bodies: Bodies = {
    puffs,
    troubles: createTroubles(puffs,reduceMotion,(what,at,person)=>hear(what,at,person)),
    sips: createSips({scene,puffs,still:reduceMotion,ground:floorHeight,noise:(what,at,person)=>hear(what,at,person)}),
    cups: createCups(scene),
    packs: createGear(scene,reduceMotion),
    odd: makeSpare(),
    programs,
    light: new THREE.Vector3(1,1,0),
    eyes: null,
  };
  const eyesight = createEyesight(scene,reduceMotion), inView = createInView(scene,reduceMotion);
  /** A small noise of somebody's own, for whoever is near enough. */
  function hear(what: Noise, at: THREE.Vector3, person: Patient) {
    // A snake hears a cough from much farther, and with its whole body.
    if (what==="cough" && snakePlayer) return;
    const {gain,pan} = heardFrom({x:camera.position.x,z:camera.position.z},at,yaw,NOISES[what]);
    sound.body(what,person.self ? .85 : .8*gain,person.self ? 0 : pan,Boolean(person.look?.body.startsWith("Female")));
    // On Umbra a sound can be seen, whoever made it.
    if (far.realm()?.id==="umbra") cry(at.x,at.z,NOISES[what],what==="cough" ? 1 : .6);
  }

  let gloom = 0;
  let slowed = 0;
  let yaw = -Math.PI / 2;
  let pitch = 0.28;
  let targetYaw = yaw;
  /** The view turned to the rope when they took hold of it. */
  let onRope = "";
  let targetPitch = pitch;
  let viewMode = "eyes";
  let zoom = 1;
  /** The finger or mouse that looks around. A second finger is for the buttons. */
  let dragging: number | null = null;
  /** Where a scene has asked this player to look. */
  let asked: Painter["gaze"];
  let lastX = 0;
  let lastY = 0;
  const zoomMin = 0.28;
  const zoomMax = 16;
  const zoomStep = 1.25;
  const baseFov = 55;
  const eyesFovMin = 12;
  const eyesFovMax = 90;
  let blockers: THREE.Object3D[] = [];
  let blockersInsideCabin: boolean | null = null;
  let snakePlayer = false;

  function eyesFov(value: number) {
    return Math.min(eyesFovMax, Math.max(eyesFovMin, baseFov / value));
  }

  function snakeClose() {
    return snakePlayer && viewMode !== "eyes" ? Math.min(1, Math.max(0, (zoom - 1) / (zoomMax - 1))) : 0;
  }

  function followClose() {
    return viewMode !== "eyes" ? Math.min(1, Math.max(0, (zoom - 1) / 5)) : 0;
  }

  function clampPitch(value: number) {
    const close = snakeClose();
    const minPitch = viewMode === "eyes" ? -Math.PI / 2 : viewMode === "trail" ? 0.55 : close > 0.35 || followClose() > 0.35 ? -0.2 : LOOK_UP;
    const maxPitch = Math.PI / 2;
    return Math.min(maxPitch, Math.max(minPitch, value));
  }

  function applyZoom() {
    const nextFov = viewMode === "eyes" ? eyesFov(zoom) : baseFov;
    if (camera.fov !== nextFov) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
  }

  function setZoom(next: number, clientX?: number, clientY = 0) {
    const prevZoom = zoom;
    const prevFov = viewMode === "eyes" ? eyesFov(zoom) : baseFov;
    zoom = Math.min(zoomMax, Math.max(zoomMin, next));
    if (viewMode === "eyes" && clientX != null && zoom !== prevZoom) {
      const rect = canvas.getBoundingClientRect();
      const ndcX = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ndcY = -(((clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
      const aspect = camera.aspect || 1;
      const nextFov = eyesFov(zoom);
      const prevHalf = Math.tan((prevFov * Math.PI) / 360);
      const nextHalf = Math.tan((nextFov * Math.PI) / 360);
      targetYaw -= Math.atan(ndcX * prevHalf * aspect) - Math.atan(ndcX * nextHalf * aspect);
      targetPitch = clampPitch(targetPitch + Math.atan(ndcY * prevHalf) - Math.atan(ndcY * nextHalf));
    }
    applyZoom();
  }

  /** The way of looking that is nearest to this one and has room for the camera
      behind whoever has just arrived. Without it somebody who was carried home
      woke up looking at the inside of a pine, or of their own pack. */
  function roomy(from: THREE.Vector3, look: number, reach: number, solid: THREE.Object3D[], trees: boolean) {
    let best = look, most = -1;
    for (const off of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.5, -1.5, 1.9, -1.9, 2.3, -2.3, 2.7, -2.7, Math.PI]) {
      const x = Math.sin(look + off), z = Math.cos(look + off);
      // Past both shoulders as well: what misses the middle can still hide half of them.
      const clear = Math.min(...[-.11, 0, .11].map((aside) => {
        raycaster.set(from, lookDir.set(Math.sin(look + off + aside), .12, Math.cos(look + off + aside)).normalize());
        raycaster.far = reach;
        return raycaster.intersectObjects(solid, true)[0]?.distance ?? reach;
      })) / reach;
      const atX = from.x + x * reach * clear, atZ = from.z + z * reach * clear;
      const room = clear + (trees ? Math.min(1, nearestTrunk(atX, atZ, atX, atZ) / 2.4) + Math.min(1, nearestTrunk(from.x, from.z, atX, atZ) / 1.3) : 2);
      if (room > most + .05) { most = room; best = look + off; }
      if (room > 2.5) break;
    }
    return best;
  }

  function aimCamera(target: THREE.Vector3) {
    const dx = target.x - camera.position.x;
    const dy = target.y - camera.position.y;
    const dz = target.z - camera.position.z;
    const horiz = Math.hypot(dx, dz);
    const reach = Math.hypot(horiz, dy) || 1;
    if (horiz < reach * 0.14) camera.up.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    else camera.up.set(0, 1, 0);
    camera.lookAt(target);
  }

  function solidBlockers(insideCabin: boolean) {
    if (blockers.length && blockersInsideCabin === insideCabin) return blockers;
    blockersInsideCabin = insideCabin;
    blockers = forest.surface.children.filter((child) => (child.userData.solid || child.userData.cameraBlock) && !(insideCabin && child.userData.cabin));
    return blockers;
  }
  /** What moves the camera behind a hiker. A trunk in the way does not: it opens for them, as the leaves do, so the view stays calm in the thick of the woods. */
  const walls = (insideCabin: boolean) => solidBlockers(insideCabin).filter((one) => one.name !== "camera-trunks");

  canvas.addEventListener("pointerdown", (event) => {
    // A mouse walks with a click in the high view, and looks with the other
    // button. A finger has one button, so a tap walks and a drag looks.
    if (viewMode === "trail" && event.pointerType === "mouse" && event.button !== 2 && !event.altKey) return;
    if (dragging !== null) return;
    dragging = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointerup", (event) => {
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  });
  for (const end of ["pointerup", "pointercancel"] as const) {
    window.addEventListener(end, (event) => {
      if (event.pointerId === dragging) dragging = null;
    });
  }
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerId !== dragging) return;
    looked = performance.now();
    targetYaw -= (event.clientX - lastX) * 0.005;
    targetPitch = clampPitch(targetPitch + dragPitch(viewMode,event.clientY-lastY));
    lastX = event.clientX;
    lastY = event.clientY;
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1);
    setZoom(zoom * Math.exp(-pixels * 0.0018), event.clientX, event.clientY);
  }, { passive: false });

  const lookAlong = makeLook(reduceMotion);

  const clock = new THREE.Clock();
  let frame = 0;
  /** Who asked for the cellar already: nobody, somebody in the valley, or somebody in a cabin. */
  let cellar = 0;
  /** Which place was in the last picture, whether all of it was there, and whether that was so before. The valley stays as it is while somebody is away, and a far world is built again. */
  let shown = "", complete = false, whole = false;
  const stay = new Set<string>();
  /** Draw a place. Whoever comes to it for the first time sees nothing until all of it can be drawn. A cellar is only one room, and the card is ready for it long before. */
  function show(place: THREE.Scene, name: string, built = false) {
    if (name !== shown) [shown, whole] = [name, name === "cellar" || stay.has(name)];
    complete = programs.draw(place,!whole);
    whole ||= complete;
    if (whole && !built) stay.add(name);
    canvas.style.visibility = whole ? "" : "hidden";
  }
  // A new card has read nothing of any place.
  canvas.addEventListener("webglcontextrestored",() => {
    stay.clear();
    whole = false;
    cellar = 0;
  });
  const air = openAir(scene, reduceMotion);
  /** From 0 on the ground to 1 in the air, which way the flight went last, and how the player looked before it. */
  let soar = 0, lastWay: number | null = null, levelPitch: number | null = null, looked = -Infinity;
  const turned = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
  /** In the air the view goes where the flight goes. A drag still looks about, and after a while it comes back. */
  function followFlight(sky: Sky | null, branch: ReturnType<typeof branchAt>, climbed: number, floats: boolean, dt: number) {
    const up = Boolean(sky || branch);
    soar = approach(soar, up || floats ? 1 : 0, dt, .5);
    if (up && levelPitch === null) {
      levelPitch = targetPitch;
      if (viewMode === "follow") targetPitch = clampPitch(sky ? .3 : .12);
    } else if (sky && lastWay === null && viewMode === "follow") targetPitch = clampPitch(.3);
    else if (!up && levelPitch !== null) {
      if (viewMode === "follow") targetPitch = levelPitch;
      levelPitch = null;
    }
    if (sky && lastWay !== null) targetYaw += turned(sky.way - lastWay);
    lastWay = sky ? sky.way : null;
    // Up a trunk it is watched from outside, and at the end of a branch from behind.
    const goal = sky ? sky.way + Math.PI : branch ? branch.way + (climbed < .72 ? .55 : Math.PI) : null;
    if (goal !== null && performance.now() - looked > 1600) targetYaw += approach(0, turned(goal - targetYaw), dt, sky ? .7 : .5);
  }
  const focus = new THREE.Vector3(6, 1.4, 6);
  const eye = new THREE.Vector3();
  const lookDir = new THREE.Vector3();
  let cameraReach = Infinity;
  /** How far it swings to one side to see past other hikers, as an angle. */
  let swing = 0;
  /** Where the camera looked last, whether that was far away, and whether a world has said which way to look. */
  let wasX = NaN, wasZ = NaN, arrived = false, told = false;
  let cabinBlend = 0;
  /** How far the camera has come round to the side of whoever has both arms full, from 0 to 1. */
  let laden = 0;
  /** From 0 to 1: how far the camera has gone to the side, because something happens right in front of the hiker. */
  let beside = 0, begun = "", faced = "";
  const happens = new THREE.Vector3();
  const roomEye = new THREE.Vector3();
  const roomFocus = new THREE.Vector3();
  const headFocus = new THREE.Vector3();
  const bodyFocus = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();

  function resize() {
    const width = canvas.clientWidth || 960;
    const height = canvas.clientHeight || 600;
    if (canvas.width !== Math.floor(width * renderer.getPixelRatio()) || canvas.height !== Math.floor(height * renderer.getPixelRatio())) {
      renderer.setSize(width, height, false);
    }
    thrift(programs.reading);
    const aspect = width / Math.max(height, 1);
    if (camera.aspect !== aspect) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
  }

  function render(state: State) {
    if (document.hidden) return;
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    resize();
    const dt = Math.min(clock.getDelta(), 0.1);
    yaw = approach(yaw,targetYaw,dt,.045);
    pitch = approach(pitch,targetPitch,dt,.045);
    frame += dt;
    const {you} = state;
    if (you.cellar) {
      const local={...you,x:you.cellar.x,z:you.cellar.z};
      syncActors(scene,actors,avatars,clips,{you:local,view:{} as View},dt,frame,shadow,gear,camera,bodies);
      const hiker=actors.get(you.id)!.group;
      hiker.visible=true;
      forest.cellar.add(hiker);
      const zoom=Math.max(1,1.46/camera.aspect);
      camera.position.set(0,4.35*zoom,4.68*zoom);
      camera.lookAt(0,.62,-.14);
      try { show(forest.cellar,"cellar"); }
      finally { scene.add(hiker); }
      return;
    }
    const gaze = far.enter(you);
    told ||= Boolean(gaze);
    if (gaze && viewMode === "follow") {
      targetYaw = yaw + Math.atan2(Math.sin(gaze[0]-yaw),Math.cos(gaze[0]-yaw));
      targetPitch = clampPitch(-gaze[1]);
    }
    bodies.light.copy(sun.position).sub(sun.target.position);
    bodies.eyes = viewMode === "eyes" ? camera : null;
    // Whoever drank the Frost Tonic sees the whole world take its time.
    const pace=you.role==="hiker" ? bodies.sips.world(you) : 1;
    slowed+=dt*pace;
    if (you) {
      far.move(you,dt,pace);
      const turn=lookAlong(far.seat(you.along),targetYaw,dragging!==null,dt);
      yaw+=turn;
      targetYaw+=turn;
    }
    // A scene may ask for a look. It turns the view slowly, and stops for whoever looks elsewhere.
    asked = dragging!==null || viewMode!=="follow" ? undefined : far.glanced() ?? asked;
    if (asked) {
      const by=Math.atan2(Math.sin(asked[0]-targetYaw),Math.cos(asked[0]-targetYaw)), up=clampPitch(-asked[1])-targetPitch, share=1-Math.exp(-dt/.6);
      targetYaw += by*share;
      targetPitch += up*share;
      if (Math.abs(by)+Math.abs(up)<.01) asked=undefined;
    }
    bodies.packs.begin(you.there);
    if (state) {
      syncActors(scene, actors, avatars, clips, state, dt, frame, shadow, gear,camera,bodies,far.seat,far.cast);
      drawPeople(actors.values(),camera,canvas.clientHeight,dt);
      prey(state.view.food ?? [],state.you,{time:frame,dt,still:reduceMotion});
    }
    if (you) {
      const sharing=[you,...state.view.hikers].flatMap(({id,hose})=>hose?.gives ? [[actors.get(id),actors.get(hose.to)] as const] : []);
      joinTanks(sharing.flatMap(([giver,taker])=>giver && taker ? [[giver,taker] as [Actor, Actor]] : []),
        (x,z)=>(underfoot.height ?? groundHeight)(x,z),reduceMotion ? 0 : frame,dt);
      lieAbout(you.parcels ?? [],[you,...state.view.hikers].map(one=>({id:one.id,name:one.name,self:one===you,actor:actors.get(one.id)})),reduceMotion ? 0 : frame,dt);
    }
    const wall = viewMode === "high" ? null : atTheWall(you,you), hold = wall == null ? "" : JSON.stringify(you.climb);
    if (wall != null && hold !== onRope) {
      // Look at the rope with their own eyes, or over their shoulder, and not through the rock.
      const off = Math.atan2(Math.sin(yaw-wall-Math.PI),Math.cos(yaw-wall-Math.PI)), most = viewMode === "eyes" ? 0 : .95;
      targetYaw = yaw-off+THREE.MathUtils.clamp(off,-most,most);
    }
    onRope = hold;
    const indoor = mineAt(you.x);
    forest.paintInterior(you,state.view);
    const self = you && actors.get(you.id);
    if (self) {
      self.group.visible = viewMode !== "eyes" && isPlain(self,frame);
      if (self.animal) self.animal.object.visible = viewMode !== "eyes" && !you.hollow && !you.passageUntil && !self.gone;
    }
    // Use the interpolated trail position for the camera. A lunge or a
    // scripted coil moves the animated head independently of the player.
    const focusX = self ? self.crawlX ?? actorX(self) : you ? you.x : 6;
    const focusZ = self ? self.crawlZ ?? actorZ(self) : you ? you.z : 6;
    const sky = self?.sky ?? null;
    letFall(dt);
    followFlight(sky, you.climbed != null ? branchAt(underfoot, focusX, focusZ) : null, you.climbed ?? 0, Boolean(self?.floats), dt);
    air.begin();
    for (const [id, one] of actors) if (one.sky && id !== you.id) air.shade(one.sky, 0, Boolean(one.animal), camera.position);
    if (sky) air.own(sky, camera.position, dt);
    air.end();
    air.rush(sky, camera.position, dt);
    const snakeView = you && you.role === "snake";
    const hatchling = snakeView && you.snake?.stage === "newborn";
    // Views of a snake keep their framing as it grows.
    const grown = snakeView ? TRAIL_GROWTH[stageOf(you.snake?.stage)] : 1;
    snakePlayer = Boolean(snakeView);
    shadow.visible = viewMode !== "eyes" && !snakeView && !you?.water && !self?.fallen && !sky;
    // On a ledge it lies on the shelf.
    const shelf=self?.shelf ?? 0, over=Math.max(0,(self?.up ?? 0)-shelf);
    shadow.position.set(focusX,floorHeight(focusX,focusZ)+shelf+0.027,focusZ);
    // Lying flat on a slope, one half of it would be in the ground.
    if (shelf) slope.set(0,1,0);
    else slope.set(-climbs(floorHeight(focusX-.5,focusZ),floorHeight(focusX+.5,focusZ)),1,-climbs(floorHeight(focusX,focusZ-.5),floorHeight(focusX,focusZ+.5)));
    shadow.quaternion.setFromUnitVectors(lies,slope.normalize());
    // It spreads and fades under somebody who leaves the ground.
    shadow.scale.setScalar(1+Math.min(3,over)*.7);
    (shadow.material as THREE.ShaderMaterial).uniforms.dark!.value=.54/(1+over**2);
    const close = snakeClose();
    const cabin = forest.cabins.find(c=>insideCabin(c,focusX,focusZ));
    const reveal = cabin && viewMode !== "eyes";
    cabinBlend = approach(cabinBlend,reveal ? 1 : 0,dt,.16);
    laden = approach(laden,you.load && viewMode==="follow" ? 1 : 0,dt,.5);
    const own = viewMode==="follow" && !snakeView ? you.home?.scenes.find(one=>one.mine && !SITTING.includes(one.id) && one.age<one.lasts-1.5) : undefined;
    const shows = own && stories?.stageOf(own.id), apart = shows ? Math.hypot(shows.x-focusX,shows.z-focusZ) : 0;
    if (shows) happens.set(shows.x,floorHeight(shows.x,shows.z)+.5,shows.z);
    // Whoever begins something with their back to it is turned round to it, once.
    if (shows && begun!==own.id && apart>.4 && apart<5) {
      const toward=Math.atan2(focusX-shows.x,focusZ-shows.z);
      if (Math.cos(toward-yaw)<.6) asked=[toward,-.3];
    }
    begun = shows ? own.id : "";
    // Beside the hiker, and not behind their back. A place to look round in is ahead.
    const spot = stories?.turnTo(), place = spot ? spot.x+","+spot.z : "", toSpot = spot ? Math.atan2(focusX-spot.x,focusZ-spot.z) : yaw, off = Math.atan2(Math.sin(toSpot-yaw),Math.cos(toSpot-yaw));
    if (spot?.ahead ? faced!==place && Math.abs(off)>.2 : spot && faced!==place && Math.abs(Math.abs(off)-.55)>.25) asked=[toSpot-(spot!.ahead ? 0 : off<0 ? -.5 : .5),-.24];
    faced = place;
    beside = approach(beside,apart>.4 && apart<5 ? 1 : 0,dt,.6);
    const crouched = you && you.stance === "crouch";
    const hop = self && !self.fallen ? self.up ?? 0 : 0;
    const swimming = you && you.role !== "snake" && (you.water === "swim" || waterMode(focusX, focusZ) === "swim");
    const eyeHeight = snakeView ? 0.5 : crouched ? 0.92 : 1.62;
    const bodyY = you
      ? (snakeView ? snakeBodyHeight(focusX, focusZ) : hikerBodyHeight(focusX, focusZ, you as Partial<You> as Person))
      : groundHeight(focusX, focusZ);
    if (!cabin && you && swimming) {
      const surface = waterSurface(focusX, focusZ) ?? -0.18;
      focus.set(focusX, surface + (viewMode === "eyes" ? 0.28 : 0.36) + hop, focusZ);
    } else if (you) {
      const followY = you.carriedBy ? 1.2 : hatchling ? 0.045 * grown : snakeView ? 0.16 * grown : 1.24;
      focus.set(focusX, bodyY + (viewMode === "eyes" ? eyeHeight : followY) + hop, focusZ);
    }
    if (self?.fallen) {
      const drop=THREE.MathUtils.smoothstep(self.fall!.time,.12,1.48);
      if (!swimming) focus.y-=.87*drop;
      focus.x+=Math.sin(self.group.rotation.y)*.78*drop;
      focus.z+=Math.cos(self.group.rotation.y)*.78*drop;
    }
    if (snakeView && viewMode !== "eyes" && close > 0 && self && snakeHeadFocus(self.animal, headFocus)) {
      focus.lerp(headFocus, close);
    }
    if (you.hollow) focus.y+=.42;
    if (wall != null && viewMode === "eyes") focus.sub(new THREE.Vector3(.3*Math.sin(wall),0,.3*Math.cos(wall)));
    const nextNear = snakeView && zoom > 2 ? 0.006 : 0.05;
    if (camera.near !== nextNear) {
      camera.near = nextNear;
      camera.updateProjectionMatrix();
    }
    const wide = baseFov + 9 * soar;
    if (viewMode !== "eyes" && Math.abs(camera.fov - wide) > .02) {
      camera.fov = wide;
      camera.updateProjectionMatrix();
    }
    let ahead: THREE.Vector3 | null = null;
    if (viewMode === "eyes") {
      eye.set(focus.x, focus.y, focus.z);
      if (indoor) outOfTheRock(indoor,eye);
      const slope=indoor && focusZ<0 ? (floorHeight(focusX,focusZ-2)-floorHeight(focusX,focusZ+2))/4 : 0;
      const gaze=pitch+Math.atan(slope)*Math.cos(yaw);
      lookDir.set(-Math.sin(yaw)*Math.cos(gaze),Math.sin(gaze),-Math.cos(yaw)*Math.cos(gaze));
      camera.position.copy(eye);
    } else {
      // Whoever leans on the rough wall of a mine is a little way into the rock that is drawn. The view starts from in front of it.
      if (indoor) outOfTheRock(indoor,focus);
      // The first time there is nothing to compare with, and that is an arrival too.
      if (!(Math.hypot(focusX - wasX, focusZ - wasZ) <= 9)) arrived = !told;
      told = false;
      const came = arrived;
      if (arrived && !indoor && !cabin && viewMode === "follow") {
        const solid = you.there ? far.solid : solidBlockers(false);
        if (solid.length) targetYaw = yaw = roomy(focus, yaw, 4.4, solid, !you.there);
      }
      arrived = false;
      wasX = focusX;
      wasZ = focusZ;
      // In the air whatever is in the way is passed in a moment, so the view stays far enough to steer by.
      const minDist = snakeView ? (0.28 - 0.242 * close) * grown : 0.42 + 2.6 * soar;

      const farDist = (viewMode === "trail" ? (snakeView ? 9 : 16) : (hatchling ? 0.59 * grown : snakeView ? 1.45 * grown : 4.25) * (1 + .8 * soar)) / zoom;
      const fallView=self?.fallen && !reduceMotion ? THREE.MathUtils.smoothstep(self.fall!.time,0,1.6) : 0;
      // A slight orbit lets the player see past the pack as the knees give.
      // From a little to one side, everybody sees what is in their own arms.
      // And nobody's own back is in front of what they have just begun.
      const toward=Math.atan2(focus.x-happens.x,focus.z-happens.z)-yaw, turned=Math.atan2(Math.sin(toward),Math.cos(toward));
      const orbit=yaw-1.03*fallView-.5*laden-beside*(turned<0 ? -1 : 1)*Math.max(0,.8-Math.abs(turned));
      const dist = Math.max(minDist, snakeView ? farDist * (1 - close) + 0.045 * grown * close : farDist-.85*fallView-.55*laden-.7*beside);
      const outdoorPitch = viewMode === "trail" ? Math.max(pitch,.55) : you.line ? Math.max(pitch,.4) : self?.fallen ? Math.max(pitch,.12+.18*fallView) : followClose() > .35 ? pitch : Math.max(pitch,.5*beside);
      const cabinPitch = viewMode === "trail" ? 1.04 : .52;
      const trailPitch = THREE.MathUtils.lerp(outdoorPitch,Math.max(cabinPitch,pitch),cabinBlend);
      const others = viewMode === "follow" ? (state.view.hikers || []).filter(one=>one.id!==you.id && Math.abs((one.up ?? 0)-(you.up ?? 0))<2) : [];
      const aside = swingPast(focus,orbit,dist,others,snakeView ? .55*grown : 1);
      swing = came ? aside : approach(swing,aside,dt,.2);
      const near = followClose();
      const lift = snakeView ? ((hatchling ? 0.24 : 0.39) * (1 - close) + 0.012 * close) * grown : 0.55 * (1 - near) + 0.02 * near;
      eye.set(
        focus.x + Math.sin(orbit+swing) * dist * Math.cos(trailPitch),
        focus.y + lift + .22*laden + Math.sin(trailPitch) * dist,
        focus.z + Math.cos(orbit+swing) * dist * Math.cos(trailPitch),
      );
      if (cabin) {
        roomFocus.copy(focus);
        cabinCamera(cabin,roomFocus,roomEye,yaw,viewMode==="trail",zoom);
        focus.lerp(roomFocus,cabinBlend);
        eye.lerp(roomEye,cabinBlend);
      }
      lookDir.copy(eye).sub(focus);
      const reach = lookDir.length() || 1;
      lookDir.multiplyScalar(1 / reach);
      {
        // From right behind them: a wall that they lean on must not be passed over.
        const start = 0.12, clear = Math.min(0.45, Math.max(0.12, reach * 0.35)) - start;
        raycaster.set(focus.clone().addScaledVector(lookDir, start), lookDir);
        raycaster.far = reach;
        const hits = raycaster.intersectObjects(you.there ? far.solid : indoor ? [forest.pickTarget] : (snakeView ? solidBlockers : walls)(Boolean(reveal)), true);
        // Pull in immediately to avoid clipping. Ease out when the
        // obstacle clears instead of popping back at the edge of a trunk.
        let limit = reach;
        if (hits.length) {
          const pad = snakeView && close > 0.35 ? 0.03 : 0.25;
          limit = Math.min(reach,Math.max(minDist, hits[0]!.distance - clear - pad));
        }
        if (you.there) limit = Math.min(limit,Math.max(minDist,far.within(focus,lookDir)));
        cameraReach = cameraReach >= limit ? limit : approach(cameraReach,limit,dt,.14);
        if (cameraReach < reach-.001) {
          const safe = cameraReach;
          eye.copy(focus).addScaledVector(lookDir, safe);
          if (safe < 2.2 && followClose() < 0.45 && !(snakeView && close > 0.35)) eye.y += (2.2 - safe) * 0.35;
        }
      }
      camera.position.copy(eye);
      // With a wall at their back the camera would be in their pack, so then it is in their eyes.
      if (self && !snakeView && !self.fallen && wall == null && cameraReach < 1.1 && followClose() < .1) {
        self.group.visible = false;
        ahead = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
        camera.position.copy(focus).setY(focus.y + .3);
      }
    }
    for (const home of forest.cabins) home.sections.roof.visible = !(reveal && home===cabin);
    const surface = waterSurface(camera.position.x, camera.position.z);
    const clearance = snakeView ? 0.08 - 0.062 * close : 0.45;
    const floor = surface != null ? surface + (snakeView ? 0.04 : 0.12) : groundHeight(camera.position.x, camera.position.z) + underfoot.dip(camera.position.x, camera.position.z) + clearance;
    if (camera.position.y < floor) camera.position.y = floor;
    const look=viewMode==="eyes" ? eye.clone().add(lookDir) : ahead ? camera.position.clone().add(ahead) : focus.clone();
    // They still see where they are going.
    if (viewMode==="follow" && laden>0) { look.x-=.8*laden*Math.sin(yaw); look.z-=.8*laden*Math.cos(yaw); }
    if (viewMode==="follow" && beside>0) { look.x+=.42*beside*(happens.x-look.x); look.z+=.42*beside*(happens.z-look.z); look.y+=.42*beside*(happens.y-look.y); }
    // A snake lies toward the bottom, where the buttons are, so aim under it, but not so far that a hiker loses their head.
    if (snakeView && viewMode === "follow" && !cabin) look.y -= (camera.aspect < 1 ? .14 : .08)*camera.position.distanceTo(focus);
    // Below level the camera stays put behind the player and looks up instead.
    if (viewMode === "follow" && !ahead && pitch < 0 && followClose() <= .35 && !cabin)
      look.y += Math.hypot(look.x-camera.position.x,look.z-camera.position.z)*Math.tan(-pitch);
    if(!reduceMotion) workCamera(self,you.kit!,camera,look,trailTime());
    aimCamera(look);
    if (!you.there) signsMakeWay(camera.position,viewMode==="eyes" ? camera.position : focus);
    if (sky && !reduceMotion) camera.rotateZ(-.13 * sky.bank);
    ambient.intensity=indoor && focusZ<0 ? .84 : 1.25;
    const flicker = reduceMotion ? 1 : 1+0.07*Math.sin(19*frame)+0.045*Math.cos(27*frame);
    animateFire(reduceMotion ? 0 : frame);
    // Their own torch is in their hand, and with their own eyes they see this one.
    const burns=bearsTorch({...you,self:true}) && !self?.fallen && you.water!=="swim";
    torch.visible = burns && viewMode==="eyes";
    fire.color.copy(flame);
    fire.intensity = burns ? (viewMode==="eyes" ? 13 : 7.8)*flicker : 0;
    const drive=reduceMotion ? 0 : self?.armDrive || 0;
    if (torch.visible) {
      torch.position.set(-.37,-.24,-.69).applyQuaternion(camera.quaternion).add(camera.position);
      torch.quaternion.copy(camera.quaternion);
      torch.rotateZ(.17);
      torch.translateY(-drive*.012);
      torch.rotateX(-.032*drive);
      fire.position.set(0,.48,.15).applyQuaternion(torch.quaternion).add(torch.position);
    } else if (burns && self?.torch) self.torch.localToWorld(fire.position.set(0,.48,.15));
    sun.position.set(focus.x + 25, 19, focus.z - 13);
    sun.target.position.copy(focus);
    shadowGap(sun);
    sun.target.updateMatrixWorld();
    // No sun comes into a mine, and nobody draws shadows there. But it stays one of the lights: with one less, the card would have to read everything again.
    sun.shadow.autoUpdate=!indoor;
    if (!sun.shadow.map) sun.shadow.needsUpdate=true;
    const outside=!indoor && !you.there;
    marvels.update({you,view:state.view,dt,frame,focus,outside,at(id) {
      const actor=actors.get(id);
      return actor && {x:actorX(actor),z:actorZ(actor),
        heading:actor.animal ? Math.atan2(...facing(id,state) as [number, number]) : actor.group.rotation.y};
    }});
    if (!far.draw(you,state.view,focus,camera,dt,slowed) && camera.far!==180) {
      camera.far=180;
      camera.updateProjectionMatrix();
    }
    marvels.lit();
    if (outside) stall.follow({x:focusX,z:focusZ},you.role==="hiker" ? [{id:you.id,x:focusX,z:focusZ},...state.view.hikers] : state.view.hikers,frame,dt);
    burdenInView(scene,you.load,viewMode==="eyes",camera,reduceMotion ? 0 : frame,dt);
    stories?.draw({you,view:state.view,focus,camera,dt,frame});
    growLasting(you,state.view,focus,frame,dt);
    if (ring) ring.glow.emissiveIntensity=glowing(Math.hypot(RING.x-focusX,RING.z-focusZ),ringHears(you,state.view),reduceMotion ? 0 : frame);
    // Without a torch a mine is barely visible. The eyes take a moment to lose the light.
    gloom = approach(gloom,inTheDark(you) ? 1 : 0,dt,.2);
    // Under every cabin there is a cellar. The card gets ready for it when it is through with the valley, and in a cabin for whatever the hiker has picked up since.
    const near = !whole || you.there ? 0 : cabin ? 2 : 1;
    if (self && near > cellar) {
      cellar = near;
      programs.ahead(forest.cellar,self.group);
    }
    if (indoor) {
      sun.intensity=0;
      const share = 1-.84*gloom;
      ambient.intensity *= share;
      scene.environmentIntensity *= share;
      forest.dimLamps(share);
    }
    if (!you.there) forest.tick(frame);

    clearing.reach.value=viewMode==="eyes" || far.close>.3 ? 0 : camera.position.distanceTo(focus);
    renderer.getDrawingBufferSize(clearing.screen.value);
    // Their eyes, or what they hold up, are at the middle of the picture, and the rest of a hiker is below.
    keepInSight(camera,snakeView ? focus : bodyFocus.copy(focus).setY(focus.y-.3),snakeView ? [.9*grown,.5*grown] : [.62,1.05]);
    poseEyesPick(you, viewMode, camera, drive, heldPick);
    stepChips(scene, chips, you, dt);
    showLeaps(actors,state,camera);
    camera.updateMatrixWorld();
    // Whoever leaps at my face is off the ground. Any other coil only slides on it.
    const down=(state.view.snakes || []).filter(one=>!one.carriedBy && !one.up && !one.flight && !one.along).flatMap(({id})=>actors.get(id) ?? []).filter(actor=>actor.leap?.hiker!==state!.you.id);
    under(down.flatMap(({animal,slid})=>animal ? [{animal,slid}] : []),camera.position);
    letShow(Array.from(actors.values()).flatMap(({animal}) => animal?.object.visible ? [animal] : []),camera);
    if (viewMode!=="eyes") { far.comeClose(camera); stories?.comeClose(camera); }
    if (far.rolled) camera.rotateZ(far.rolled);
    if (self?.hacking && viewMode==="eyes") camera.rotateX(-.055*self.hacking);
    waves.tick(dt);
    puffs.tick(dt*pace,camera,renderer.domElement.height,Math.min(1,.25+.3*ambient.intensity+.25*sun.intensity));
    inView.show(you.role==="hiker" ? you : null,camera,viewMode==="eyes",frame);
    bodies.packs.finish({you,adrift:you.adrift ?? [],eyes:viewMode==="eyes" && you.role==="hiker",camera,bright:lit(sun)+lit(ambient),pace:self?.armDrive ?? 0,dt,time:frame});
    const plain=renderer.toneMappingExposure;
    // Cold air is on the mask of whoever has nothing on against it. A lamp takes the edge off.
    const gauge=you.role==="hiker" ? you.there?.gauge : null, nips=gauge?.harsh==="cold" ? underfoot.chill(you.x,you.z)*(gauge.relief==="lamp" ? .4 : 1) : 0;
    eyesight.show(self?.feels?.burn ?? 0,self?.feels?.chill ?? 0,nips,camera,renderer,frame,dt);
    show(scene,you.there?.id ?? "valley",Boolean(you.there));
    renderer.toneMappingExposure=plain;
  }

  function pick(clientX: number, clientY: number) {
    const rect = canvas.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(pointer, camera);
    const hits = ray.intersectObject(far.ground ?? forest.pickTarget, true);
    if (!hits.length) return null;
    return { x: hits[0]!.point.x, z: hits[0]!.point.z };
  }

  resize();
  /** Where a point is in the picture, in pixels, or null if it is out of it. */
  function inPicture(point: THREE.Vector3) {
    if (point.distanceTo(camera.position) < 1) return null;
    const at = point.clone().project(camera);
    if (at.z > 1 || Math.abs(at.x) > 1 || Math.abs(at.y) > 1) return null;
    return { x: (at.x + 1) / 2 * canvas.clientWidth, y: (1 - at.y) / 2 * canvas.clientHeight };
  }

  return {
    render,
    pick,
    /** What never changes in the far world on the page. */
    realm: far.realm,
    /** Whether the world this player is in is there to be drawn. */
    built: far.seen,
    /** Whether it can be seen, and not only a part of the first picture. */
    seen: (you: You) => whole && far.seen(you),
    /** Whether everything was in the last picture. The graphics card may still be reading how to draw some of it. */
    get complete() { return complete; },
    /** Get ready to draw the world this player is in. */
    enter: far.enter,
    /** Write the last kits on the Outfitter's board. */
    chalk: stall.write,
    /** The Outfitter has just said something. */
    nod: stall.nod,
    /** A snake has heard something: where it came from, as rings through the ground. */
    noise({x,z}: Point,ear: Point) {
      const at=new THREE.Vector3(x,floorHeight(x,z)+.08,z), {gain,pan}=heardFrom({x:camera.position.x,z:camera.position.z},at,yaw,45);
      // Along the ground it runs on past whoever hears it, so a cough behind them shows too. In the air it grows with the distance, and has a dark edge for bright fog.
      const far=Math.hypot(ear.x-x,ear.z-z), wide=Math.max(1,far/9), mouth=at.clone().setY(at.y+1.3);
      waves.start(x,z,far+12);
      for (const [size,color] of [[1.07,0x16240f],[1,0xf4ffc2]] as const) for (const [to,lasts] of [[1.1,1.4],[2.4,2.4]] as const) puffs.ripple({at:mouth,flat:false,from:.2*wide*size,to:to*wide*size,color,alpha:.95,lasts,through:true});
      sound.body("cough",.25+.7*gain,pan,false);
    },
    /** Somebody is about to go to this far world. */
    expect: far.expect,
    /** Everything near the player that they could look at. */
    named:()=>far.named(),
    sights(you: You,view: View,places: Marked[]): Sight[] {
      const snakes=view.snakes.flatMap(({id,size=1,finish,hidden})=>{
        const group=!hidden && id!==you.id && actors.get(id)?.group, wide=size ?? 1;
        return group ? [{what:wide>=3 ? "giant" : finish ?? "diamondback",x:group.position.x,y:group.position.y,z:group.position.z,tall:.4*wide,wide:1.3*wide,rank:0}] : [];
      });
      return [...snakes,...(you.there ? far.sights(you,you.there) : valley(you,view,places))];
    },
    /** Which of them is drawn at a point of the canvas. */
    sightAt:(point: readonly [number, number],sights: Sight[],spread: number)=>sightAt(point,sights,camera,canvas.clientWidth,canvas.clientHeight,spread),
    /** Just over someone's head, in pixels, or null if that is out of the picture. */
    above(id: string) {
      const group = actors.get(id)?.group;
      if (!group) return null;
      const at = group.position.clone();
      at.y += 2 * group.scale.y;
      return inPicture(at);
    },
    /** Whether nothing solid stands between the camera and somebody's head. */
    clear(id: string,you: You) {
      const group = actors.get(id)?.group;
      if (!group) return false;
      const away = group.position.clone();
      away.y += 1.6 * group.scale.y;
      raycaster.far = away.sub(camera.position).length() - .5;
      raycaster.set(camera.position,away.normalize());
      return !raycaster.intersectObjects(you.there ? far.solid : mineAt(you.x) ? [forest.pickTarget] : solidBlockers(false),true).length;
    },
    inPicture,
    /** Whether something small on the ground there is well inside the picture, and nothing solid hides it. */
    sees(x: number,z: number) {
      const at=new THREE.Vector3(x,(far.realm() ? 0 : groundHeight(x,z))+.6,z), seen=at.clone().project(camera);
      if (seen.z>1 || Math.abs(seen.x)>.85 || Math.abs(seen.y)>.8) return false;
      raycaster.far=at.sub(camera.position).length()-.6;
      raycaster.set(camera.position,at.normalize());
      return !raycaster.intersectObjects(solidBlockers(false),true).length;
    },
    yaw: () => yaw,
    /** The same player, whose connection is new. Their body stays as it is. */
    again(was: string, id: string) {
      const actor=actors.get(was);
      if (!actor || was===id) return;
      actors.delete(was);
      actors.set(id,actor);
    },
    /** Where a scene has just sent the player, if it has. */
    strolled: () => far.strolled(),
    turn(delta: number) {
      targetYaw += delta;
    },
    view: () => viewMode,
    fallTime(id: string) {
      const actor=actors.get(id);
      return actor?.fallen ? actor.fall!.time : null;
    },
    falling(id: string) {
      const actor=actors.get(id);
      return actor?.fallen && !actor.fall!.paused;
    },
    setView(mode: string) {
      targetYaw = yaw;
      cameraReach = Infinity;
      viewMode = mode === "follow" || mode === "trail" ? mode : "eyes";
      if (viewMode === "eyes") pitch = 0;
      if (viewMode === "follow") pitch = snakePlayer ? 0.24 : 0.035;
      if (viewMode === "trail") pitch = 0.72;
      targetPitch = pitch;
      applyZoom();
    },
    zoomIn() {
      setZoom(zoom * zoomStep);
    },
    zoomOut() {
      setZoom(zoom / zoomStep);
    },
    resetZoom() {
      setZoom(1);
    },
    faceEast() { targetYaw = yaw = -Math.PI / 2; },
    /** Turn to something that would be out of sight, or at the edge of it. `by` is where it is from here. */
    turnTo(by: {x: number, z: number}) {
      const turn=turned(Math.atan2(-by.x,-by.z)-yaw);
      if (Math.abs(turn)>.5) targetYaw=yaw+turn;
    },
    faceMine(target?: {x: number, z: number} | null) {
      targetYaw = yaw = target ? Math.atan2(target.x, target.z) : 0;
      targetPitch = pitch = viewMode === "eyes" ? -0.23 : viewMode === "follow" ? 0.08 : pitch;
    },
  };
}

/** Which way a snake faces, from the last view of it. */
function facing(id: string,{you,view}: State) {
  const snake=(view.snakes || []).find(one=>one.id===id) || you;
  return [snake.facingX || 0,snake.facingZ || 1];
}

function floorHeight(x: number,z: number) {
  for (const cabin of CABINS) {
    const dx=Math.abs(x-cabin.x), dz=z-cabin.z;
    if (dx<2.1 && dz> -1.7 && dz<2.94) {
      return groundHeight(cabin.x,cabin.z)+(dz>1.6 ? .225 : .08);
    }
  }
  return groundHeight(x,z);
}

function snakeBodyHeight(x: number, z: number) {
  const surface = waterSurface(x, z);
  return surface != null ? surface - 0.06 : floorHeight(x,z);
}

function hikerBodyHeight(x: number, z: number, person: Person) {
  const mode = person && person.role !== "snake" ? person.water || waterMode(x, z) : null;
  if (mode === "swim") {
    const surface = waterSurface(x, z);
    const bob = Math.sin(trailTime() / 420) * 0.035;
    return (surface == null ? groundHeight(x, z) : surface - 0.88) + bob;
  }
  return floorHeight(x,z);
}

/** How long a player takes to change form. */
const MORPH_MS = 650;
/** How bright a light is, from 0 up. */
const lit = (light: THREE.Light) => light.visible ? light.intensity*(.21*light.color.r+.72*light.color.g+.07*light.color.b) : 0;

/** A hiker has gone, or is drawn anew. Free what was made for them alone: the shapes, the cloth, and the pictures that say how their bones lie. What they carried may be on somebody else too. */
function sendOff(group: THREE.Object3D, worn?: Worn | null) {
  group.removeFromParent();
  worn?.skeleton.dispose();
  for (const fade of worn?.blends ?? []) fade?.material.dispose();
  group.traverse(part => {
    const body = part as THREE.SkinnedMesh;
    if (!body.isSkinnedMesh || worn?.parts.includes(body)) return;
    body.skeleton.dispose();
    if (!body.userData.kept) body.geometry.dispose();
    for (const cloth of [body.material].flat()) cloth.dispose();
  });
}

/** Hikers who have just become snakes. */
const leaving = new Set<THREE.Object3D>();
function sinkAway(scene: THREE.Scene, dt: number) {
  for (const group of leaving) {
    const left = group.scale.y - dt*1000/MORPH_MS;
    if (left > .04) group.scale.set(.4+.6*left,left,.4+.6*left);
    else {
      sendOff(group);
      leaving.delete(group);
    }
  }
}

function syncActors(scene: THREE.Scene, actors: Actors, avatars: Avatars, clips: Clips, state: State, dt: number, frame: number, shadow: THREE.Mesh, gear: RiverGear, camera: THREE.Camera, bodies: Bodies, seatOf: (along: Hiker["along"]) => Seat | null = () => null, cast: readonly Cue[]=[]) {
  const seen = new Set();
  sinkAway(scene,dt);
  gear.update(state.you?.kit);
  const {troubles, sips} = bodies;
  let people: Person[] = [];
  if (state.you) {
    const self = { ...state.you as Partial<You>, self: true } as Person;
    if (self.role === "snake") {
      const live = (state.view.snakes || []).find((snake) => snake.id === state.you.id);
      if (live) Object.assign(self, live, { role: "snake", self: true, id: state.you.id });
      else if (self.snake) Object.assign(self, self.snake, { role: "snake", self: true, id: state.you.id });
    }
    people.push(self);
  }
  for (const hiker of state.view.hikers || []) people.push(hiker as Partial<Hiker> as Person);
  for (const snake of state.view.snakes || []) {
    if (state.you && snake.id === state.you.id) continue;
    people.push({ ...snake, role: "snake" } as Person);
  }
  for (const cue of cast) {
    const {id,extra}=cue;
    if (extra) people.push({ id, x: extra.x, z: extra.z, look: extra.look, role: "hiker", stance: extra.crouch ? "crouch" : "stand", bites: 0, flungAt: 0, cue });
    else for (const person of people) if (person.id===id && (person.role!=="snake" || cue.leans || cue.gone)) person.cue=cue;
  }
  const me = state.you?.role === "hiker" ? people[0]! as Patient : null;
  people = sips.follow(people as (Person & Patient)[],me,dt);
  const hikers = people.filter(person=>person.role !== "snake") as (Person & Patient)[];
  const show = (person: Person) => {
    const {cue}=person;
    if (cue?.staff) person.carrying ||= "a scene";
    let actor: Drawn | null | undefined = actors.get(person.id);
    const clipSet = actor && actor.avatar
      ? (actor.avatar.startsWith("Female") || actor.avatar.includes("_Female_") ? clips.f : clips.m)
      : (clips.f || clips.m);
    if (actor && person.role !== "snake" && (actor.animal || actor.snakePending || actor.snakeFailed)) {
      disposeTrailSnake(actor, scene);
      actors.delete(person.id);
      actor = null;
    }
    // Say so with a plain shape if an avatar never came.
    if (actor?.fallback && !actor.group.children.length && missing.has(normalizeLook(person.look).body)) actor.group.add(fallbackHiker());
    if (actor && person.role !== "snake" && avatars.has(normalizeLook(person.look).body) && clipSet && (actor.fallback || !actor.idle)) {
      sendOff(actor.group,actor.worn);
      actors.delete(person.id);
      actor = null;
    }
    if (actor && person.role !== "snake" && (actor.lookKey !== lookKey(person.look) || startsOver(actor,person))) {
      sendOff(actor.group,actor.worn);
      actors.delete(person.id);
      actor = null;
    }
    if (actor && person.role === "snake" && actor.lookKey !== snakeLookKey(person)) {
      if (actor.mixer && !reduceMotion) {
        // A hiker who has changed sinks into the snake.
        leaving.add(actor.group);
        actor.group = new THREE.Group();
      }
      disposeTrailSnake(actor, scene);
      actors.delete(person.id);
      actor = null;
    }
    if (!actor) {
      actor = makeActor(person, avatars, clips);
      actors.set(person.id, actor);
      actor.group.userData.actor = true;
      scene.add(actor.group);
      actor.group.position.set(person.x, groundHeight(person.x, person.z), person.z);
      if (person.role !== "snake") actor.group.rotation.y = Math.PI / 2;
      if (!actor.fallback) cue?.dress?.(actor.group);
    }
    if(actor.planted) {
      actor.group.position.copy(actor.planted);
      actor.planted=null;
    }
    releasePose(actor);
    // The last pose goes first.
    if (actor.late) { restoreGrip(actor); actor.late=false; }
    relax(actor);
    stepOff(actor);
    actor.targetX = person.x;
    actor.targetZ = person.z;
    actor.self = Boolean(person.self);
    if (person.flingFrom && trailTime()-person.flungAt<620) {
      const t=THREE.MathUtils.clamp((trailTime()-person.flungAt)/620,0,1);
      actor.targetX=THREE.MathUtils.lerp(person.flingFrom.x,person.x,t);
      actor.targetZ=THREE.MathUtils.lerp(person.flingFrom.z,person.z,t);
    }
    if (person.role === "snake") ensureTrailSnake(bodies.programs, scene, actor, person, frame);
    const flew=Boolean(actor.sky), sky=actor.sky=person.bites>=3 ? null : (actor.follow ??= follower())(person,dt);
    if (flew && !sky) actor.touched=frame;
    // In a world that comes round to itself, go on from the other end.
    const round=underfoot.loops, over=actor.targetX-actor.group.position.x;
    if (round && Math.abs(over)>round/2) {
      actor.group.position.x+=Math.sign(over)*round;
      if (actor.aimX!=null) actor.aimX+=Math.sign(over)*round;
    }
    const dx = actor.targetX - actorX(actor);
    const dz = actor.targetZ - actorZ(actor);
    const remain = Math.hypot(dx, dz);
    const sprinting = person.self ? person.stamina?.running : person.sprinting;
    if (person.role !== "snake") {
      // Ease between trail snapshots. Snap only for a teleport like a shaft.
      const pos = actor.group.position;
      const snap = remain > 4;
      // Filter twice to ease velocity too. A single lerp accelerates
      // abruptly on each packet, especially when strafing past trees.
      actor.aimX = snap ? person.x : approach(actor.aimX ?? pos.x,person.x,dt,.052);
      actor.aimZ = snap ? person.z : approach(actor.aimZ ?? pos.z,person.z,dt,.052);
      pos.x = snap ? person.x : approach(pos.x,actor.aimX,dt,.052);
      pos.z = snap ? person.z : approach(pos.z,actor.aimZ,dt,.052);
      if (!snap && remain > .015) actor.heading = Math.atan2(dx,dz);
      const care = troubles.faces(person as Patient,hikers);
      const aim=person.line || (person.kit?.busy!>trailTime() && person.kit!.target) || care;
      if (aim) actor.heading=Math.atan2(aim.x-pos.x,aim.z-pos.z);
      else if (cue?.faces && remain<.03) actor.heading=Math.atan2(cue.faces.x-pos.x,cue.faces.z-pos.z);
      const left=remain<.03 && !person.jumping && justLeft(pos);
      if (left) actor.heading=Math.atan2(left.x-pos.x,left.z-pos.z);
      actor.heading=atTheRope(person,pos) ?? actor.heading;
      if (care?.step) {
        // A helper is drawn within arm's reach of whoever they help.
        actor.near = approach(actor.near ?? 0,care.step,dt,.12);
        actor.planted=pos.clone();
        pos.x+=Math.sin(actor.heading!)*actor.near;
        pos.z+=Math.cos(actor.heading!)*actor.near;
      } else actor.near=0;
      if (aim && aim!==care && !person.line && ["chop","cut"].includes(person.kit!.job!)) {
        // A short step plants the forward foot within arm's reach. Restore
        // the interpolated root before applying the next movement snapshot.
        const t=workTime(person.kit!);
        const step=THREE.MathUtils.smoothstep(t,0,.38)*(1-THREE.MathUtils.smoothstep(t,.72,1));
        const reach=person.kit!.job==="chop" ? .91 : .73;
        actor.planted=pos.clone();
        pos.x+=(aim.x-Math.sin(actor.heading!)*reach-pos.x)*step;
        pos.z+=(aim.z-Math.cos(actor.heading!)*reach-pos.z)*step;
      }
      restoreGrip(actor);
      if (person.pick && trailTime() < person.miningUntil!) actor.heading = Math.PI;
      if (sky) {
        pos.x = actor.aimX = sky.x;
        pos.z = actor.aimZ = sky.z;
        actor.group.rotation.y = actor.heading = sky.way;
      } else if (!actor.fallen && actor.heading != null) actor.group.rotation.y = turnToward(actor.group.rotation.y,actor.heading,dt);
    } else if (!actor.animal) {
      if (remain > 0.001) {
        const step = remain > 3 ? remain : Math.min(remain,10*dt);
        actor.group.position.x += (dx / remain) * step;
        actor.group.position.z += (dz / remain) * step;
        actor.group.rotation.y = Math.atan2(dx, dz);
      } else {
        actor.group.rotation.y = Math.atan2(person.facingX || 0, person.facingZ ?? 1);
      }
    }
    // A snake's leap is its own animation.
    actor.climb ??= climber();
    actor.shelf=person.climb && !person.climb.how ? underfoot.ledges.find(one=>one.id===person.climb!.ledge)?.high ?? 0 : 0;
    const hop = actor.up = person.bites>=3 ? 0 : sky ? actor.climb({up:sky.high-groundHeight(sky.x,sky.z)},dt)
      : actor.climb(person.role==="snake" ? {up:person.up} : person,dt);
    const water = person.water || waterMode(actor.group.position.x, actor.group.position.z);
    const snakeWater = person.role === "snake" ? waterSurface(person.x, person.z) : null;
    actor.group.position.y = person.cellar ? 0 : (snakeWater != null ? snakeWater - 0.06 : person.role === "snake" ? groundHeight(actor.group.position.x, actor.group.position.z) : hikerBodyHeight(actor.group.position.x, actor.group.position.z, { ...person, water })) + hop;
    if (person.role !== "snake") {
      const wade = water === "wade" ? 0.92 : 1;
      // A hiker who was a snake rises from the ground.
      const grown = person.morphedAt && !reduceMotion ? THREE.MathUtils.smoothstep(trailTime()-person.morphedAt,0,MORPH_MS) : 1;
      actor.group.scale.set(.4+.6*grown, (person.stance === "crouch" && !actor.mixer ? 0.72 : wade)*(.05+.95*grown), .4+.6*grown);
      actor.group.rotation.x = 0;
      actor.group.rotation.z = 0;
      if (cue?.height!=null) actor.group.position.y=cue.height;
      if (cue?.turn) actor.group.quaternion.copy(cue.turn);
    }
    const led = person.role !== "snake" ? stepIn(actor,seatOf(person.along),(x,z)=>hikerBodyHeight(x,z,{...person,water}),dt) : null;
    actor.floats=!sky && led==null && !person.climb && person.climbed==null && !person.jumping && person.bites<3 && (person.up ?? 0)>1.2;
    if (person.role === "snake") {
      if (actor.animal) {
        // Keep the displayed pose independent of the ground solver while held.
        if (person.carriedBy && actor.seated) {
          crawlFrom(actor,person.x,person.z);
          return;
        }
        actor.seated=Boolean(person.carriedBy);
        const at=person.x, z=person.z, floor=snakeGround(at,z)+hop, trunk=sky ? null : trunkAt(at,z,hop);
        actor.deck=!sky && trunk===null && hop>.3 ? floor : null;
        if (sky) poseGlider(actor,{x:sky.x,y:sky.high,z:sky.z},sky.way,sky.wing==="bark" ? 1.4 : Math.atan2(-sky.climb,sky.ahead)*.8,sky.wing==="ribs",sky.bank,dt,frame);
        else if (trunk!==null) poseGlider(actor,{x:at,y:floor,z},trunk+Math.PI,-1.45,false,0,dt,frame);
        else {
          settleGlider(actor,new THREE.Vector3(at,0,z),Math.atan2(person.facingX || 0,person.facingZ ?? 1));
          // Its own neck reaches somebody. Only a face that comes at the camera is held there.
          const reaches=actor.leap?.hiker!==state.you?.id, bite=reaches ? bittenBy(person.id,state,actors) : null;
          const strike=bite && {jumping:true,jumpUntil:bite.since+BITES,prey:bite.at.clone().setY(bite.at.y+(isGiant(actor.animal) ? 1.05 : .5))};
          if (reaches || !latched(actor.leap,performance.now(),reduceMotion)) {
            const {animal}=actor, log=person.self ? null : logOf(person);
            const head=log && lieThrough(Object.assign(actor,{animal}),log,person.x);
            if (head) {
              [actor.targetX,actor.targetZ]=[head.x,head.z];
              crawlFrom(actor,head.x,head.z);
            } else actor.through=null;
            // In there it looks along the log, wherever it looked when it slipped in.
            poseTrailSnake(actor,{...person as SnakePose,...head && {facingX:head.facingX,facingZ:head.facingZ},...strike,calm:reduceMotion},dt);
            // It bites from its real place.
            if (head) crawlFrom(actor,person.x,person.z);
          }
        }
      }
      else {
        actor.group.visible = isPlain(actor,frame);
        poseSnake(actor, person, frame);
      }
    }
    if (actor.fall && isDown(actor,person)) {
      restoreBalance(actor);
      restoreCrouch(actor);
      actor.crouch = 0;
      if (!actor.fallen) {
        actor.fallen=true;
        actor.mixer!.timeScale=1;
        for (const action of [actor.idle,actor.walk,actor.run]) action!.fadeOut(.18);
        actor.fall.reset().fadeIn(.18).play();
        actor.contact=shadow.clone();
        actor.contact.visible=!water;
        actor.group.add(actor.contact);
        // A witness arriving later sees the body already on the ground.
        if (person.fallAge!>0) actor.mixer!.update(person.fallAge!/1000);
      }
      actor.mixer!.update(dt);
      const t=actor.fall.time;
      const group=actor.group;
      group.scale.y=THREE.MathUtils.lerp(group.scale.y,1,THREE.MathUtils.smoothstep(t,0,.36));
      const drop=THREE.MathUtils.smoothstep(t,.28,1.38);
      const height=(actor.mixer!.getRoot() as THREE.Object3D).scale.x;
      actor.contact!.scale.set(1,1+1.45*drop,1).multiplyScalar(height);
      actor.contact!.position.set(0,.027+.029*drop,.72*drop*height);
      if (water==="swim") {
        group.position.y+=drop*.76;
      } else {
        // Match the slope along the body as the shoulders touch down.
        const {x,y,z}=group.position, yaw=group.rotation.y;
        const reach=1.35*height;
        const slope=(floorHeight(x+Math.sin(yaw)*reach,z+Math.cos(yaw)*reach)-y)/reach;
        group.rotation.set(-Math.atan(slope)*drop,yaw,0,"YXZ");
        group.position.y-=.029*drop*height;
      }
    } else if (actor.walk && actor.idle) {
      restoreBalance(actor);
      restoreCrouch(actor);
      if (led == null ? remain > .03 : led > .04) actor.lastMove = frame;
      const moving = frame-actor.lastMove! < .18 && !actor.floats;
      const run = moving && sprinting && !water && person.stance === "stand";
      actor.stride = approach(actor.stride!,moving ? 1 : 0,dt,.056);
      actor.sprint = approach(actor.sprint!,run ? 1 : 0,dt,.065);
      actor.idle.setEffectiveWeight(1-actor.stride);
      actor.walk.setEffectiveWeight(actor.stride*(1-actor.sprint));
      actor.run!.setEffectiveWeight(actor.stride*actor.sprint);
      // In step with a slow creature, the steps are slow too. In the air there is nothing to step on, so a stride is held until the ground comes.
      actor.mixer!.timeScale = (led != null ? THREE.MathUtils.clamp(led/1.5,.3,1) : water === "swim" ? .55 : water === "wade" ? .7 : person.jumping ? .22 : 1)*sips.pace(person as Patient,me);
      actor.mixer!.update(dt);
      const since=frame-(actor.touched ?? -9), eased=(leapt(person)-1)*2.2, light=lightness(underfoot.gravity);
      // Knees give a little when somebody comes down from high up.
      const soft=Math.max(since<.7 ? .75*Math.sin(Math.PI*since/.7) : 0,eased>0 && eased<1 ? (.36+.19*light)*Math.sin(Math.PI*eased) : 0);
      actor.crouch = approach(actor.crouch || 0,(person.stance === "crouch" || winded(person) || settles(person.id) || troubles.kneels(person as Patient)) && water !== "swim" ? 1 : sky ? 0 : Math.max(soft,cue?.low ?? 0,kneelsToDrink(person),pulling(person,actor.group.position) ? .3 : 0),dt,.09);
      poseCrouch(actor);
      showStagger(actor,person,trailTime(),reduceMotion);
    }
    if (person.role !== "snake") {
      actor.armDrive=carryMotion(actor);
      poseHikerPick(actor,person);
      const branch=person.climbed!=null ? branchAt(underfoot,actor.group.position.x,actor.group.position.z) : null;
      // Both hands are on a leaf, a vine, or a trunk, so nothing else is done with them.
      const busy=Boolean(sky || branch || person.leaf);
      const patient = (busy ? {...person,kit:null,line:null,carrying:"a leaf",jumping:true} : person) as Patient, treated = Boolean(troubles.faces(patient,hikers)) && !patient.health?.care;
      poseGear(actor,(busy ? {...person,kit:null,line:null} : troubles.emptied(patient,treated)) as Person & Hiker,gear);
      if (cue?.staff && actor.tool?.name==="staff") {
        holdOut(actor,cue.steady);
        actor.tool.updateWorldMatrix(true,false);
        cue.staff.copy(actor.tool.matrixWorld);
      }
      const able = Boolean(actor.mixer) && !actor.fallen, time = reduceMotion ? 0 : frame;
      const rolls = able && !busy && poseRoll(actor,person.rolledAt ? (trailTime()-person.rolledAt)/1000 : -1,reduceMotion);
      if (able && !busy && !rolls && person.jumping) poseLeap(actor,leapt(person),lightness(underfoot.gravity));
      const free = !busy && !actor.tool && !patient.health?.care && !treated;
      const crown=cue?.head && actor.group.getObjectByName("Bip01_Head");
      if (cue?.head && crown) {
        crown.updateWorldMatrix(true,false);
        cue.head.copy(crown.matrixWorld);
      }
      troubles.pose(actor,patient,actors.get(patient.health?.care?.whom ?? "") ?? null,treated,dt,frame,person.self ? bodies.eyes : null);
      sips.pose(actor,patient,dt,frame,free,bodies.light,person.self ? bodies.eyes : null);
      if (able && !busy) bodies.cups.pose(actor,person,free);
      poseHang(actor,reduceMotion ? 0 : frame);
      if (able && actor.floats) { poseFloat(actor,time); actor.late=true; }
      // After the arms of somebody who is cold, who can still wave.
      if (cue?.hand && able && !busy) giveHand(actor,cue.hand,cue.steady ?? 1);
      if (cue?.hand && cue.held) actor.group.localToWorld(cue.held.copy(cue.hand));
      if (able && !busy) poseSettle(actor,person.id);
      carrySail(actor,scene,Boolean(person.leaf) && !actor.fallen);
      if (person.along) slingSail(actor);
      else if (able && busy) {
        if (sky) poseFlyer(actor,sky,time);
        else if (branch && person.climbed!<.8) poseClimber(actor,branch,hop,time);
        else if (!poseRoll(actor,person.rolledAt ? (trailTime()-person.rolledAt)/1000 : -1,reduceMotion)) {
          if (person.jumping) poseLeap(actor,leapt(person),lightness(underfoot.gravity));
          if (person.leaf) poseCarrier(actor,time);
        }
        actor.late=true;
      }
      showTorch(actor,person,!busy && !treated && !patient.health?.care && !person.line && !person.carrying && !person.load && !(person.kit?.busy!>trailTime()));
      if (actor.torch?.visible && !person.self) {
        actor.torch.updateWorldMatrix(true,false);
        bodies.packs.burning.push({at:actor.torch.localToWorld(new THREE.Vector3(0,.48,.15)),look:"torch",self:false});
      }
      const full = busy || Boolean(patient.health?.care || treated || person.load || person.line || person.carrying || person.kit?.busy!>trailTime() || actor.torch?.visible);
      const dressed: Drawn = actor;
      bodies.odd.spare(person.id+" with their things",()=>{
        tipHat(dressed,"says" in person ? person.says : null,!full && (!dressed.tool || dressed.tool.name === "staff"));
        bodies.packs.wear(dressed,person,full,water === "swim",dt,frame);
        poseBurden(dressed,(person as Person & Hiker).load,reduceMotion ? 0 : frame,person.self===true);
        poseSprout(dressed,person,people,reduceMotion ? 0 : frame,dt);
      },()=>{ if (dressed.worn) strip(dressed.worn); });
    }
  };
  for (const person of people) {
    seen.add(person.id);
    bodies.odd.spare(person.id,()=>show(person),()=>{
      // Still there, and still in the right place.
      const actor=actors.get(person.id);
      actor?.group.position.set(person.x,floorHeight(person.x,person.z),person.z);
    });
  }
  // Both hands and rig attachments must be posed before seating the head.
  for (const s of state.view.snakes || []) {
    const actor=actors.get(s.id);
    if (!actor) continue;
    const fork=actors.get(s.carriedBy!)?.tool, cue=people.find(person=>person.id===s.id)?.cue, leans=cue?.leans;
    actor.gone=Boolean(cue?.gone);
    if (actor.animal) actor.animal.object.visible=!actor.gone;
    actor.drawnTo=approach(actor.drawnTo ?? 0,leans && fork ? 1 : 0,dt,.4);
    const t=(trailTime()-s.flungAt!)/620;
    if (fork?.name==="staff") bodies.odd.spare(s.id+" on a stick",()=>seatSnake(actor,fork,frame,leans && {much:actor.drawnTo!,...leans}),()=>{});
    else if (t>=0 && t<1) {
      const root=actor.animal?.object || actor.group;
      actor.restPose={root,pos:root.position.clone(),rotation:root.quaternion.clone()};
      root.position.y+=1.25*4*t*(1-t);
    }
  }
  for (const [id, actor] of actors) {
    if (id.startsWith("prop-")) continue;
    if (!seen.has(id)) {
      if (actor.animal || actor.snakePending) disposeTrailSnake(actor, scene);
      else sendOff(actor.group,actor.worn);
      actor.sail?.object.removeFromParent();
      actors.delete(id);
    }
  }
  const company=state.you.company, tied=(state.view.hikers || []).filter(hiker=>hiker.tied).map(({id,tied})=>[id,tied!]);
  if (company?.tied && company.part==="guide") tied.push([state.you.id,company.id]);
  drawRopes(scene,tied.map(([guest,guide])=>[actors.get(guest!)?.group,actors.get(guide!)?.group]));
  placeTracks(scene, actors, state.view.tracks || [], groundHeight);
  placeDangers(scene, actors, state.view.snakes || []);
  placeUnclaimed(bodies.programs,scene, actors, state.view.newborns || [],dt,frame,camera,CLAIM[state.you?.role==="snake" ? "snake" : "hiker"]);
}

/** Ring each snake that can bite, at the distance the server bites from. */
function placeDangers(scene: THREE.Scene, actors: Actors, snakes: SnakeSeen[]) {
  const seen = new Set();
  for (const snake of snakes) {
    const drawn = actors.get(snake.id);
    if (!snake.threat || !drawn) continue;
    const id = `prop-danger-${snake.id}`;
    seen.add(id);
    let actor = actors.get(id);
    if (actor && actor.sign!.radius !== snake.threat) {
      removeSign(actor.sign,scene);
      actors.delete(id);
      actor = undefined;
    }
    if (!actor) {
      const sign = dangerSign(snake.threat);
      actor = { group:sign.group, sign };
      actors.set(id,actor);
      scene.add(sign.group);
    }
    placeSign(actor.sign!,drawn.crawlX ?? snake.x,drawn.crawlZ ?? snake.z,snakeGround);
    showWindup(actor.sign!,snake.lungeIn);
  }
  for (const [id,actor] of actors) {
    if (!id.startsWith("prop-danger-") || seen.has(id)) continue;
    removeSign(actor.sign,scene);
    actors.delete(id);
  }
}

/** No snake strikes from farther away than this, not even a giant, in meters. */
const LEAPS = 7;
/** How long everybody sees a bite, in milliseconds. */
const BITES = 850;

/** Whom among the others this snake bites now, and where they stand. On a
 * practice run everybody has their own snakes, so the one that I see may lie
 * far from a hiker who was bitten by theirs. */
function bittenBy(id: string, {view}: State, actors: Actors) {
  const time = trailTime(), snake = actors.get(id), hiker = (view.hikers || []).find(({bitten}) => bitten?.by===id && time-bitten.at<1000);
  const at = hiker && actors.get(hiker.id)?.group.position;
  return snake && at && Math.hypot(actorX(snake)-at.x,actorZ(snake)-at.z)<LEAPS ? { id:hiker.id, at, since:hiker.bitten!.at } : null;
}

/** Throw each striking snake at what it struck. The player who is bitten sees
 * the face come at the camera. Everybody else sees the neck shoot out of the
 * coil, which slides along the ground as far as the neck is too short. */
function showLeaps(actors: Actors, state: State, camera: THREE.PerspectiveCamera) {
  const you = state.you, now = performance.now(), time = trailTime();
  for (const [id,snake] of actors) {
    const bite = you.bitten?.by===id ? { id:you.id, since:you.bitten.at } : bittenBy(id,state,actors);
    if (!bite || !snake.animal || snake.leap?.bite===bite.since || snake.shownStrike===bite.since || time-bite.since>1000) continue;
    snake.leap = { bite:bite.since, start:now, hiker:bite.id };
    snake.shownStrike = bite.since;
  }
  for (const seen of state.view.snakes || []) {
    const snake = actors.get(seen.id);
    if (!snake?.animal || snake.leap || seen.carriedBy || !(seen.jumping && seen.jumpUntil>time)) continue;
    // The strike of a bite that was shown already ends a little later.
    if (snake.shownStrike && Math.abs(seen.jumpUntil-snake.shownStrike)<900) continue;
    snake.leap = { bite:seen.jumpUntil, start:now, hiker:null };
    snake.shownStrike = seen.jumpUntil;
  }
  for (const snake of actors.values()) {
    const { leap, animal } = snake;
    if (!leap || !animal) continue;
    const height = leapHeight(now-leap.start,reduceMotion);
    const hiker = leap.hiker ? actors.get(leap.hiker) : null;
    if (height==null || (leap.hiker && !hiker)) {
      snake.leap = snake.slid = null;
      openMouth(animal,false);
      continue;
    }
    openMouth(animal,true);
    // The neck of a giant does it all, and its coil stays where it is.
    if (isGiant(animal) && leap.hiker!==you.id) continue;
    const root = animal.object;
    if (!snake.restPose) snake.restPose = { root, pos:root.position.clone(), rotation:root.quaternion.clone() };
    if (leap.hiker!==you.id) {
      const [x,z] = [snake.crawlX ?? actorX(snake),snake.crawlZ ?? actorZ(snake)];
      const short = snake.short ?? new THREE.Vector3(), part = height*(hiker ? 1 : Math.min(1,MISSES/(short.length() || 1)));
      snake.slid = short.clone().multiplyScalar(part);
      snake.slid.y = snakeGround(x+snake.slid.x,z+snake.slid.z)-snakeGround(x,z);
      root.position.add(snake.slid);
      root.updateMatrixWorld(true);
      continue;
    }
    const goal = new THREE.Vector3(), ahead = new THREE.Vector3(), away = closeUp(camera,animal.motion.headLen,reduceMotion);
    camera.getWorldDirection(ahead);
    goal.copy(camera.position).addScaledVector(ahead,away);
    // The open mouth hangs below the eyes. Center the whole face.
    goal.y += animal.motion.headLen*.4;
    camera.rotateX(jolt(now-leap.start,reduceMotion));
    camera.updateMatrixWorld();
    carryHead(animal,goal,ahead.negate(),height);
  }
}

function placeUnclaimed(programs: Programs, scene: THREE.Scene, actors: Actors, items: NewbornSeen[], dt: number, frame: number, camera: THREE.Camera, claim: number) {
  const seen = new Set();
  for (const item of items) {
    const id = `prop-newborn-${item.id}`;
    seen.add(id);
    let actor: Drawn | null | undefined = actors.get(id);
    const scale = TRAIL_SIZE[stageOf(item.stage)];
    const look = { ...(item.traits || item), stance: "coil", stage: item.stage };
    const lookKeyNow = snakeLookKey(look);
    if (actor && actor.lookKey !== lookKeyNow) {
      removeSign(actor.sign,scene);
      disposeTrailSnake(actor, scene);
      actors.delete(id);
      actor = null;
    }
    if (!actor) {
      actor = { group: snakeMesh(colorFor(look), scale, look), lookKey: lookKeyNow, alive: true };
      actors.set(id, actor);
      scene.add(actor.group);
      ensureTrailSnake(programs, scene, actor, { ...look, x: item.x, z: item.z, stance: "coil", stage: item.stage, facingX: 0, facingZ: 1 } as SnakeLook as Person, frame);
    }
    const dx=item.x-(actor.targetX ?? item.x), dz=item.z-(actor.targetZ ?? item.z);
    const distance=Math.hypot(dx,dz);
    const step=distance ? Math.min(1,dt*1.9/distance) : 1;
    actor.targetX=(actor.targetX ?? item.x)+dx*step;
    actor.targetZ=(actor.targetZ ?? item.z)+dz*step;
    if (distance>.001) actor.heading=Math.atan2(dx,dz);
    if (actor.animal) poseTrailSnake(actor, { ...look, stance: distance>.001 ? "crawl" : "coil",
      facingX:Math.sin(actor.heading || 0),facingZ:Math.cos(actor.heading || 0) } as Partial<SnakePose> as SnakePose,dt);
    actor.group.scale.setScalar(scale);
    actor.group.position.set(actor.targetX, groundHeight(actor.targetX,actor.targetZ)+.05, actor.targetZ);
    actor.group.visible = Boolean(actor.snakeFailed);
    // Never a circle with no snake in it.
    if (!actor.animal && !actor.snakeFailed) continue;
    if (!actor.sign) {
      actor.sign = friendSign(claim,.32*scale+.1);
      scene.add(actor.sign.group);
    }
    placeSign(actor.sign,actor.targetX,actor.targetZ,snakeGround);
    floatHeart(actor.sign,actor.targetX,snakeGround(actor.targetX,actor.targetZ),actor.targetZ,camera,frame,reduceMotion);
  }
  for (const [id, actor] of actors) {
    if (id.startsWith("prop-newborn-") && !seen.has(id)) {
      removeSign(actor.sign,scene);
      disposeTrailSnake(actor, scene);
      actors.delete(id);
    }
  }
}

/** After a long fall they roll, and then need a moment on one knee. */
function winded({rolledAt}: Person) {
  const age=rolledAt ? (trailTime()-rolledAt)/1000 : -1;
  return age>.45 && age<2.6;
}

function actorX(actor: Drawn) {
  return actor.animal ? actor.animal.position.x : actor.group.position.x;
}

function actorZ(actor: Drawn) {
  return actor.animal ? actor.animal.position.z : actor.group.position.z;
}

function snakeGround(x: number, z: number) {
  const surface = waterSurface(x, z);
  return surface != null ? surface - 0.04 : floorHeight(x,z);
}

/** The way that the branch over somebody goes, while they are on its trunk. */
function trunkAt(x: number,z: number,up: number): number | null {
  const {loft}=underfoot;
  if (!loft || up<.3) return null;
  for (const {foot,tip,up: top} of [...loft.launches,...loft.perches])
    if (up<top-.3 && Math.hypot(foot.x-x,foot.z-z)<.7) return Math.atan2(tip.x-foot.x,tip.z-foot.z);
  return null;
}

function snakeWater(x: number, z: number) {
  return waterSurface(x, z);
}

/** The real snake takes a moment to draw, and on a busy computer many. Nobody waits for longer than this to see one, in seconds. */
const PLAIN_AFTER = .8;
/** Whether a plain snake stands in for the real one: it takes long, or it could not be built the last time. */
const isPlain = (actor: Drawn,frame: number)=>!actor.animal && (!actor.snakePending || Boolean(actor.snakeFailed) || frame-actor.snakeFrom!>PLAIN_AFTER);

function ensureTrailSnake(programs: Programs, scene: THREE.Scene, actor: Drawn, person: Person, frame: number) {
  if (actor.animal || actor.snakePending) return;
  // Its builder comes from the server, which may have been away for a moment.
  if (actor.snakeFailed && performance.now() - actor.snakeFailed < 10000) return;
  actor.snakePending = true;
  actor.snakeFrom = frame;
  actor.alive = true;
  const look = { ...person, stance: person.stance || "coil" };
  createTrailSnake(look, {
    quality: snakeQuality(person, Boolean(person.self)),
    first: Boolean(person.self),
    ground: (x, z) => actor.swims ? 0 : actor.deck ?? logFloor(x, z, groundHeight) ?? snakeGround(x, z),
    water: (x, z) => actor.swims || actor.deck != null ? null : snakeWater(x, z),
    position: new THREE.Vector3(person.x, 0, person.z),
    heading: Math.atan2(person.facingX || 0, person.facingZ ?? 1),
    onTrail: true,
  }).then(async (animal) => {
    // Until it can be drawn without holding up the page, the simple body stays.
    await programs.ready(animal.object);
    actor.snakePending = false;
    if (!actor.alive) {
      animal.dispose();
      return;
    }
    actor.animal = animal;
    actor.snakeFailed = undefined;
    actor.group.visible = false;
    scene.add(animal.object);
  }).catch((error) => {
    actor.snakePending = false;
    actor.snakeFailed = performance.now();
    console.error(error);
  });
}

function makeActor(person: Partial<Person>, avatars: Avatars, clips: Clips, carries=true): Drawn {
  if (person.role === "snake") {
    const scale = TRAIL_SIZE[stageOf(person.stage)] * (person.stage === "newborn" || person.stage === "juvenile" ? 1 : person.build === "stout" ? 1.2 : person.build === "slender" ? 0.85 : 1);
    return {
      group: snakeMesh(colorFor(person), scale, person),
      mixer: null,
      stance: person.stance || "coil",
      lookKey: snakeLookKey(person),
      seed: Number(person.markSeed) || 1,
      width: person.build === "stout" ? 1.28 : person.build === "heavy" ? 1.16 : person.build === "slender" ? 0.86 : 1,
      alive: true,
    };
  }
  const look = normalizeLook(person.look);
  const name = look.body;
  const source = avatars.get(name);
  if (!source) return { group: missing.has(name) ? fallbackHiker() : new THREE.Group(), mixer: null, fallback: true, lookKey: lookKey(person.look) };
  const model = cloneSkinned(source.scene), marks = skinMarks();
  model.updateMatrixWorld(true);
  model.traverse((part) => {
    const child = part as THREE.Mesh;
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    const cloned = materials.map((material) => {
      const next = material.clone() as THREE.MeshStandardMaterial;
      if (next.map) next.map.colorSpace = THREE.SRGBColorSpace;
      dress(next, child, look, marks, model);
      return next;
    });
    child.material = Array.isArray(child.material) ? cloned : cloned[0]!;
  });
  model.rotation.y = 0;
  const limbs: Limbs = { group: model };
  learn(limbs,model);
  placeMarks(marks,limbs);
  const levels = drawBySize(limbs,name,model,look,marks);
  // Whoever stays behind a counter carries nothing.
  const worn = carries ? fit(limbs,model,name,look.pack,marks) : null;
  const height = person.look && person.look.height ? person.look.height / 100 : 1;
  model.scale.setScalar(height);
  const group = new THREE.Group();
  group.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const actor: Drawn = { ...limbs, group, mixer, marks, worn, levels, balanceBones:balanceBones(model), idle: null, walk: null, moving: false, avatar: name, lookKey: lookKey(person.look) };
  bindClips(actor, clips);
  return actor;
}

export async function createPreview(canvas: HTMLCanvasElement) {
  const renderer = drawer({ canvas, alpha:true, antialias:true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 12);
  camera.position.set(0, 1.08, 3.75);
  camera.lookAt(0, 0.94, 0);
  scene.add(new THREE.HemisphereLight(0xfff5e1, 0xb9b5aa, 1.7));
  const sun = new THREE.DirectionalLight(0xfff5e5, 1.78);
  sun.position.set(2, 3, 4);
  scene.add(sun);
  const { avatars, clips, ready } = models();
  await ready;
  let actor: Drawn | undefined, latest: Drawn | undefined;
  let angle = 0.35;
  function draw() {
    if (!canvas.clientWidth || !actor) return;
    renderer.setSize(canvas.clientWidth * 2, canvas.clientHeight * 2, false);
    settle(renderer);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    actor.group.rotation.y = angle;
    renderer.render(scene, camera);
  }
  // It also hears when somebody comes back to this picture.
  new ResizeObserver(redraw).observe(canvas);
  canvas.addEventListener("webglcontextrestored",draw);
  canvas.onpointerdown = event => canvas.setPointerCapture(event.pointerId);
  canvas.onpointermove = event => {
    if (canvas.hasPointerCapture(event.pointerId)) {
      angle += event.movementX * 0.025;
      draw();
    }
  };
  /** Whether there is a body at the belt, and not only a head and the straps of a pack. Ask right after a picture. */
  function whole() {
    const belt = new THREE.Vector3(0,.95,0).project(camera), gl = renderer.getContext(), dot = new Uint8Array(4);
    gl.readPixels(Math.round((belt.x+1)/2*canvas.width),Math.round((belt.y+1)/2*canvas.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,dot);
    return dot[3]! > 0;
  }
  // On a busy graphics card the first pictures of somebody can miss a part of
  // them, for as long as a minute. So nobody is shown before they are whole,
  // and the picture is taken again for a while. But not once they have gone out:
  // looking at a dot waits for all that the card has to do for the valley too,
  // and the first minute out there stood still for seconds.
  let again = 0, tries = 0;
  function redraw() {
    clearTimeout(again);
    if (!canvas.clientWidth || !actor) return;
    draw();
    if (whole() || tries > 40) canvas.style.opacity = "";
    if (tries++ < 60) again = window.setTimeout(redraw,tries < 8 ? 250 : 1000);
  }
  canvas.style.opacity = "0";
  return (look: Look, field?: string) => {
    const next = latest = makeActor({look}, avatars, clips);
    next.group.visible = false;
    scene.add(next.group);
    next.mixer?.update(0.12);
    // Whoever stood here stays until the graphics card can draw the other.
    void renderer.compileAsync(next.group, camera, scene).catch(() => {}).then(() => {
      if (next !== latest) return sendOff(next.group,next.worn);
      if (actor) sendOff(actor.group,actor.worn);
      actor = next;
      next.group.visible = true;
      if (field === "pack") angle = 2.86;
      if (field === "body" || field === "skin" || field === "shirt") angle = 0.35;
      tries = 0;
      redraw();
    });
  };
}

function bindClips(actor: Drawn, clips: Clips) {
  const name = actor.avatar || "";
  const set = name.startsWith("Female") || name.includes("_Female_") ? clips.f : clips.m;
  if (!set || !actor.mixer) return;
  actor.idle = actor.mixer.clipAction(set.idle);
  actor.walk = actor.mixer.clipAction(set.walk);
  actor.idle.reset().play();
  actor.mixer.update(0);
  set.run ||= runClip(actor.mixer.getRoot() as THREE.Object3D);
  set.collapse ||= collapseClip(actor.mixer.getRoot() as THREE.Object3D);
  actor.fall=actor.mixer.clipAction(set.collapse).setLoop(THREE.LoopOnce,1);
  actor.fall.clampWhenFinished=true;
  actor.run = actor.mixer.clipAction(set.run);
  actor.walk.setEffectiveWeight(0).play();
  actor.run.setEffectiveWeight(0).play();
  actor.stride = actor.sprint = 0;
}

function fallbackHiker() {
  const group = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: 0x355e45, roughness: 0.8 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xd2a679, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.7, 4, 8), cloth);
  body.position.y = 1.05;
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), skin);
  head.position.y = 1.62;
  head.castShadow = true;
  group.add(body, head);
  return group;
}

function snakeMesh(color: number, scale: number, traits: SnakeLook) {
  const group = new THREE.Group();
  const look = traits || {};
  const hue = look.hue ? Number(look.hue) || 0 : 0;
  const bodyColor = new THREE.Color(color).offsetHSL(hue / 360, 0.08, -0.02);
  if (look.rare === "albino" || look.rare === "ivoryGhost") bodyColor.set("#f4f0ea");
  if (look.rare === "melanistic") bodyColor.set("#1a1a1a");
  if (look.homage === "ivoryInk") bodyColor.set("#f3efe4");
  const contrast = look.contrast === "sharp" ? 0.46 : look.contrast === "high" ? 0.38 : look.contrast === "low" ? 0.2 : 0.3;
  const markColor = bodyColor.clone().offsetHSL(0.01, 0.1, -contrast);
  const bellyColor = new THREE.Color(BELLY[look.belly!] || 0xe7d7bf);
  const width = look.build === "stout" ? 1.28 : look.build === "heavy" ? 1.16 : look.build === "slender" ? 0.86 : 1;
  const seed = Number(look.markSeed) || 1;
  const coiled = (look.stance || "coil") === "coil";
  const curve = snakeCurve(coiled, seed, 0, false);
  const skin = snakeSkin(bodyColor, markColor, bellyColor, look, seed);
  const body = new THREE.Mesh(taperedTube(curve, 88, 20, (t: number) => snakeRadius(t, width)), skin);
  body.name = "snake-body";
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  const head = snakeHead(snakeHeadSkin(bodyColor, markColor, bellyColor, look), look, width);
  head.name = "snake-head";
  group.add(head);
  const tail = snakeTail(look, markColor);
  tail.name = "snake-tail";
  group.add(tail);
  placeSnakeParts(group, curve);
  addHomage(group, look);
  group.scale.setScalar(scale);
  overSigns(group);
  return group;
}

function snakeRadius(t: number, width: number) {
  const thick = t < 0.14 ? 0.05 + t * 0.7 : 0.148 - (t - 0.14) * 0.12;
  return Math.max(0.036, thick * width);
}

function snakeHeadSkin(bodyColor: THREE.Color, markColor: THREE.Color, bellyColor: THREE.Color, look: SnakeLook) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = drawOn(canvas);
  ctx.fillStyle = `#${bodyColor.getHexString()}`;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = `#${bellyColor.getHexString()}`;
  ctx.fillRect(352, 0, 128, 256);
  const scaleLight = bodyColor.clone().offsetHSL(0, 0.02, 0.07);
  const scaleDark = bodyColor.clone().offsetHSL(0, 0, -0.08);
  for (let y = 4; y < 190; y += 10) {
    for (let x = 4; x < 508; x += 12) {
      ctx.fillStyle = `#${((x + y) % 3 ? scaleLight : scaleDark).getHexString()}`;
      ctx.beginPath();
      ctx.ellipse(x + ((y / 10) % 2) * 5, y, 6, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `#${scaleDark.getHexString()}`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  if (look.headMark && look.headMark !== "plain") {
    ctx.fillStyle = `#${markColor.getHexString()}`;
    if (look.headMark === "stripe") ctx.fillRect(118, 8, 20, 170);
    else if (look.headMark === "blotch") {
      ctx.beginPath();
      ctx.ellipse(128, 48, 36, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (look.headMark === "band") ctx.fillRect(0, 70, 512, 28);
    else {
      ctx.fillRect(0, 78, 512, 22);
    }
  }
  for (const x of [8, 256]) {
    ctx.fillStyle = "#24180f";
    ctx.beginPath();
    ctx.ellipse(x, 96, 18, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a120c";
    ctx.beginPath();
    ctx.ellipse(x + (x < 100 ? 28 : -28), 118, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#1a120c";
  ctx.beginPath();
  ctx.ellipse(118, 28, 4, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(138, 28, 4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.52, metalness: 0.02 });
}

function snakeHead(skin: THREE.Material, look: SnakeLook, width: number) {
  const head = new THREE.Group();
  const skull = new THREE.Mesh(rattlesnakeHead(width), skin);
  skull.castShadow = true;
  skull.name = "snake-skull";
  head.add(skull);
  head.add(snakeEye(look, -1, width));
  head.add(snakeEye(look, 1, width));
  addRare(head, look);
  return head;
}

function snakeEye(look: SnakeLook, side: number, width: number) {
  const eye = new THREE.Group();
  const irisHex = look.rare === "skyEyes" ? 0x6a9bcc : look.rare === "albino" ? 0xe7a0b0 : look.rare === "heterochromia" && side > 0 ? 0x6a9bcc : EYE[look.eye!] || 0xd4af37;
  const iris = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 10, 8),
    new THREE.MeshStandardMaterial({ color: irisHex, roughness: 0.28, metalness: 0.08 }),
  );
  const pupil = new THREE.Mesh(
    new THREE.BoxGeometry(0.006, 0.026, 0.008),
    new THREE.MeshStandardMaterial({ color: 0x120e0a, roughness: 0.4 }),
  );
  pupil.position.x = side * 0.014;
  eye.add(iris);
  eye.add(pupil);
  eye.position.set(side * 0.128 * width, 0.022, 0.1);
  eye.name = side < 0 ? "snake-eye-left" : "snake-eye-right";
  return eye;
}

function rattlesnakeHead(width: number) {
  const rings = 22;
  const radial = 20;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= rings; i += 1) {
    const t = i / rings;
    const z = -0.05 + t * 0.34;
    const diamond = t < 0.18 ? 0.34 + t * 2.2 : t < 0.46 ? 0.74 + (t - 0.18) * 0.93 : t < 0.74 ? 1 - (t - 0.46) * 0.7 : 0.8 - (t - 0.74) * 1.5;
    const halfW = Math.max(0.034, 0.15 * diamond) * width;
    const halfH = Math.max(0.028, 0.058 * (t < 0.2 ? 0.8 + t : t > 0.82 ? 1 - (t - 0.82) * 1.5 : 1));
    for (let j = 0; j <= radial; j += 1) {
      const a = (j / radial) * Math.PI * 2;
      const x = Math.cos(a) * halfW;
      let y = Math.sin(a) * halfH;
      if (y > 0.008 && t > 0.18 && t < 0.5) y += 0.012;
      if (y < 0) y *= 0.78;
      if (t > 0.86) y -= 0.006;
      positions.push(x, y, z);
      uvs.push(j / radial, 1 - t);
    }
  }
  for (let i = 0; i < rings; i += 1) {
    for (let j = 0; j < radial; j += 1) {
      const a = i * (radial + 1) + j;
      const b = a + radial + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const snout = positions.length / 3;
  positions.push(0, -0.004, 0.31);
  uvs.push(0.25, 0);
  const last = rings * (radial + 1);
  for (let j = 0; j < radial; j += 1) indices.push(last + j, last + j + 1, snout);
  const neck = positions.length / 3;
  positions.push(0, 0, -0.05);
  uvs.push(0.25, 1);
  for (let j = 0; j < radial; j += 1) indices.push(j + 1, j, neck);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function snakeTail(look: SnakeLook, markColor: THREE.Color) {
  const tail = new THREE.Group();
  if (look.tailBand === "single" || look.tailBand === "double") {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 12), new THREE.MeshStandardMaterial({ color: markColor, roughness: 0.5 }));
    band.rotation.x = Math.PI / 2;
    band.position.z = -0.02;
    tail.add(band);
    if (look.tailBand === "double") {
      const second = band.clone();
      second.position.z = -0.1;
      tail.add(second);
    }
  }
  const rattleColor = look.rare === "goldenRattle" ? 0xd4af37 : 0xe0c48a;
  const rattles = look.stage === "newborn" ? 1 : Math.max(3, Math.min(8, Number(look.rattleCount) || 5));
  for (let i = 0; i < rattles; i += 1) {
    const thick = look.stage === "newborn" ? 0.028 : 0.03 + Math.min(i, 3) * 0.007 - Math.max(0, i - 4) * 0.003;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(thick * 0.72, thick, 0.046, 10),
      new THREE.MeshStandardMaterial({ color: i % 2 ? 0xc9b07a : rattleColor, roughness: 0.42 }),
    );
    seg.rotation.x = Math.PI / 2;
    seg.position.set(0, 0.01 * i, -0.03 - i * 0.044);
    seg.castShadow = true;
    tail.add(seg);
  }
  if (look.rare === "splitRattle") {
    const extra = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.12, 8), new THREE.MeshStandardMaterial({ color: rattleColor }));
    extra.rotation.x = Math.PI / 2;
    extra.position.set(0.06, 0.02, -0.14);
    tail.add(extra);
  }
  if (look.homage === "openGoal") {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 12), new THREE.MeshStandardMaterial({ color: 0xf4ead7 }));
    ring.position.set(0, 0.02, -0.2);
    tail.add(ring);
  }
  return tail;
}

function placeSnakeParts(group: THREE.Object3D, curve: THREE.CatmullRomCurve3) {
  const head = group.getObjectByName("snake-head");
  const tail = group.getObjectByName("snake-tail");
  const headAt = curve.getPoint(0);
  const headTan = curve.getTangent(0).normalize();
  const tailAt = curve.getPoint(1);
  const tailTan = curve.getTangent(1).normalize();
  if (head) {
    const forward = headTan.clone().negate();
    head.position.copy(headAt).addScaledVector(forward, 0.02);
    orientSnakePart(head, forward);
  }
  if (tail) {
    tail.position.copy(tailAt);
    orientSnakePart(tail, tailTan.clone().negate());
  }
}

function orientSnakePart(part: THREE.Object3D, forward: THREE.Vector3) {
  const up = new THREE.Vector3(0, 1, 0);
  if (Math.abs(forward.dot(up)) > 0.94) up.set(0, 0, 1);
  const right = new THREE.Vector3().crossVectors(up, forward).normalize();
  const trueUp = new THREE.Vector3().crossVectors(forward, right).normalize();
  part.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, trueUp, forward));
}

function poseSnake(actor: Drawn, person: Person, frame: number) {
  const group = actor.group;
  const coiled = (person.stance || "coil") === "coil";
  const jumping = Boolean(person.jumping);
  const moving = Math.hypot((actor.targetX || 0) - group.position.x, (actor.targetZ || 0) - group.position.z) > 0.04;
  const wave = reduceMotion ? 0 : frame * (moving || jumping ? 7.2 : coiled ? 1.6 : 2.4);
  const curve = snakeCurve(coiled, actor.seed || 1, wave, jumping);
  const body = group.getObjectByName("snake-body") as THREE.Mesh | undefined;
  if (body) {
    body.geometry.dispose();
    body.geometry = taperedTube(curve, 88, 20, (t: number) => snakeRadius(t, actor.width || 1));
  }
  placeSnakeParts(group, curve);
  const skull = group.getObjectByName("snake-skull");
  if (skull) skull.rotation.x = jumping ? 0.12 : 0;
  const tail = group.getObjectByName("snake-tail");
  if (tail && person.rattled && !reduceMotion) tail.rotation.z = Math.sin(frame * 36) * 0.18;
  group.rotation.z = 0;
}

function snakeCurve(coiled: boolean, seed: number, wave: number, jumping: boolean) {
  const points = [];
  if (coiled) {
    points.push(new THREE.Vector3(0, jumping ? 0.32 : 0.22, 0.5));
    points.push(new THREE.Vector3(0, 0.17, 0.32));
    points.push(new THREE.Vector3(0.04, 0.13, 0.14));
    for (let i = 0; i <= 36; i += 1) {
      const t = i / 36;
      const angle = -Math.PI * 0.2 + t * Math.PI * 4.6;
      const radius = 0.36 * (1 - t * 0.22);
      points.push(new THREE.Vector3(Math.cos(angle) * radius, 0.08 + t * 0.07, Math.sin(angle) * radius - 0.08));
    }
    points.push(new THREE.Vector3(0.28, 0.11, -0.4));
    points.push(new THREE.Vector3(0.34, 0.18, -0.54));
  } else {
    const lift = jumping ? 0.24 : 0.16;
    points.push(new THREE.Vector3(0, lift, 1.18));
    for (let i = 0; i <= 28; i += 1) {
      const t = i / 28;
      const sway = Math.sin(t * Math.PI * 2.4 + wave + seed * 0.01) * (jumping ? 0.07 : 0.16);
      points.push(new THREE.Vector3(sway, 0.09 + (jumping ? Math.sin(t * Math.PI) * 0.18 : 0), 0.98 - t * 2.35));
    }
    points.push(new THREE.Vector3(0.03, jumping ? 0.18 : 0.12, -1.48));
  }
  return new THREE.CatmullRomCurve3(points);
}

function taperedTube(curve: THREE.CatmullRomCurve3, tubular: number, radial: number, radiusAt: (t: number) => number) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();
  const normalUp = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  for (let i = 0; i <= tubular; i += 1) {
    const t = i / tubular;
    const point = curve.getPointAt(t);
    curve.getTangentAt(t, tangent);
    if (Math.abs(tangent.dot(up)) > 0.92) side.set(1, 0, 0);
    else side.crossVectors(up, tangent).normalize();
    normalUp.crossVectors(tangent, side).normalize();
    const radius = radiusAt(t);
    for (let j = 0; j <= radial; j += 1) {
      const v = (j / radial) * Math.PI * 2;
      const nx = side.x * Math.cos(v) * radius * 1.12 + normalUp.x * Math.sin(v) * radius * 0.72;
      const ny = side.y * Math.cos(v) * radius * 1.12 + normalUp.y * Math.sin(v) * radius * 0.72;
      const nz = side.z * Math.cos(v) * radius * 1.12 + normalUp.z * Math.sin(v) * radius * 0.72;
      const len = Math.hypot(nx, ny, nz) || 1;
      positions.push(point.x + nx, point.y + ny, point.z + nz);
      normals.push(nx / len, ny / len, nz / len);
      uvs.push(j / radial, t);
    }
  }
  for (let i = 0; i < tubular; i += 1) {
    for (let j = 0; j < radial; j += 1) {
      const a = i * (radial + 1) + j;
      const b = a + radial + 1;
      // Its outside looks out. The other way round one sees into it, and it looks torn.
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

function snakeSkin(bodyColor: THREE.Color, markColor: THREE.Color, bellyColor: THREE.Color, look: SnakeLook, seed: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = drawOn(canvas);
  ctx.fillStyle = `#${bodyColor.getHexString()}`;
  ctx.fillRect(0, 0, 512, 1024);
  const scaleLight = bodyColor.clone().offsetHSL(0, 0.03, 0.1);
  const scaleDark = bodyColor.clone().offsetHSL(0, 0, -0.09);
  for (let y = 0; y < 1024; y += 8) {
    for (let x = 0; x < 512; x += 11) {
      const oy = y + ((x / 11) % 2) * 4;
      ctx.fillStyle = `#${((x + y + seed) % 3 ? scaleLight : scaleDark).getHexString()}`;
      ctx.beginPath();
      ctx.ellipse(x, oy, 5.8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `#${scaleDark.getHexString()}`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.fillStyle = `#${bellyColor.getHexString()}`;
  ctx.fillRect(340, 0, 140, 1024);
  const pattern = look.pattern || "diamond";
  const cream = bellyColor.clone().offsetHSL(0, 0, 0.06);
  for (let y = 16; y < 900; y += pattern === "banded" || pattern === "striped" ? 48 : 42) {
    const shift = ((seed * 3 + y) % 17) - 8;
    if (pattern === "speckled") {
      ctx.fillStyle = `#${markColor.getHexString()}`;
      for (let i = 0; i < 16; i += 1) {
        ctx.beginPath();
        ctx.ellipse(18 + ((seed * (i + 5) + y) % 310), y + (i % 4) * 6, 6, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pattern === "banded" || pattern === "striped") {
      ctx.fillStyle = `#${markColor.getHexString()}`;
      ctx.fillRect(8, y, 328, pattern === "striped" ? 14 : 26);
      ctx.strokeStyle = `#${cream.getHexString()}`;
      ctx.lineWidth = 3;
      ctx.strokeRect(8, y, 328, pattern === "striped" ? 14 : 26);
    } else if (pattern === "blotched" || pattern === "hex") {
      ctx.fillStyle = `#${markColor.getHexString()}`;
      ctx.beginPath();
      ctx.ellipse(128 + shift, y + 16, pattern === "hex" ? 38 : 48, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `#${cream.getHexString()}`;
      ctx.lineWidth = 4;
      ctx.stroke();
    } else if (pattern === "chevron" || pattern === "chain") {
      ctx.strokeStyle = `#${markColor.getHexString()}`;
      ctx.lineWidth = pattern === "chain" ? 10 : 8;
      ctx.beginPath();
      ctx.moveTo(20, y + 8);
      ctx.lineTo(128 + shift, y + 30);
      ctx.lineTo(236, y + 8);
      ctx.stroke();
    } else {
      ctx.fillStyle = `#${markColor.getHexString()}`;
      ctx.beginPath();
      ctx.moveTo(128 + shift, y);
      ctx.lineTo(198 + shift, y + 22);
      ctx.lineTo(128 + shift, y + 44);
      ctx.lineTo(58 + shift, y + 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `#${cream.getHexString()}`;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = `#${markColor.clone().offsetHSL(0, 0, -0.06).getHexString()}`;
      ctx.beginPath();
      ctx.ellipse(36 + shift * 0.3, y + 22, 16, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(220 + shift * 0.3, y + 22, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = `#${markColor.getHexString()}`;
  for (let y = 860; y < 1024; y += 26) ctx.fillRect(8, y, 490, 13);
  if (look.homage === "claySpark") {
    ctx.fillStyle = "#d97757";
    ctx.beginPath();
    ctx.ellipse(128, 36, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.48, metalness: 0.04 });
}

function addHomage(group: THREE.Object3D, look: SnakeLook) {
  const homage = look.homage;
  if (!homage) return;
  if (homage === "backslash") {
    const slash = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.22), new THREE.MeshStandardMaterial({ color: 0x2b2b2b }));
    slash.position.set(0.1, 0.14, 0.1);
    slash.rotation.z = 0.7;
    group.add(slash);
  }
  if (homage === "hhhBands") {
    for (const z of [-0.04, -0.1, -0.16]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.015, 6, 10), new THREE.MeshStandardMaterial({ color: 0xf4ead7 }));
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0.02, z);
      group.add(band);
    }
  }
  if (homage === "proofLine") {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.02, 0.28), new THREE.MeshStandardMaterial({ color: 0xf4ead7 }));
    line.position.set(0, 0.08, -0.2);
    group.add(line);
  }
  if (homage === "skyPit" || homage === "oliveScale") {
    const pit = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: homage === "skyPit" ? 0x6a9bcc : 0x788c5d }));
    pit.position.set(0.18, 0.14, 0.16);
    group.add(pit);
  }
  if (homage === "skillStar") {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), new THREE.MeshStandardMaterial({ color: 0xf4ead7 }));
    star.position.set(0.18, 0.14, 0.12);
    group.add(star);
  }
  if (homage === "contractPair") {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 10), new THREE.MeshStandardMaterial({ color: 0xd9d0c1 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.14, 0.14, 0.18);
    group.add(ring);
  }
}

function addRare(group: THREE.Object3D, look: SnakeLook) {
  if (look.rare === "crown" || look.rare === "clayCrown" || look.rare === "proofSeal") {
    const crown = new THREE.Mesh(
      look.rare === "proofSeal" ? new THREE.CylinderGeometry(0.07, 0.07, 0.03, 12) : new THREE.ConeGeometry(0.08, 0.1, 5),
      new THREE.MeshStandardMaterial({ color: look.rare === "clayCrown" ? 0xd97757 : 0xd4a24a }),
    );
    crown.position.set(0, 0.08, 0.02);
    group.add(crown);
  }
  if (look.rare === "slashMark") {
    const slash = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.7), new THREE.MeshStandardMaterial({ color: 0x2b2b2b }));
    slash.position.set(0, 0.06, -0.08);
    slash.rotation.y = 0.7;
    group.add(slash);
  }
  if (look.rare === "oliveCrest") {
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.22), new THREE.MeshStandardMaterial({ color: 0x788c5d }));
    crest.position.set(0, 0.06, -0.12);
    group.add(crest);
  }
}

function poseHikerPick(actor: Drawn, person: Person) {
  if (person.cellar || person.kit?.hand!=="pick" || person.carrying || !person.pick || actor.fallen || person.line || person.kit?.busy!>trailTime()) {
    if (actor.heldPick) actor.heldPick.visible = false;
    return;
  }
  if (!actor.heldPick) {
    actor.heldPick = makePick();
    actor.group.add(actor.heldPick);
  } else if (actor.heldPick.parent !== actor.group) {
    actor.group.add(actor.heldPick);
  }
  actor.heldPick.visible = true;
  const mining=person.miningUntil!>trailTime();
  if(mining) actor.armDrive=0;
  carryTool(actor,actor.heldPick,swingAmount(person.miningUntil));
}

/** Everybody is told of the torch of others only while it burns. */
const bearsTorch=(person: Pick<Person, "lit" | "self"> & {torch?: boolean}) => Boolean(person.lit && (!person.self || person.torch));

/** The torch in somebody's hand. `free` is whether the left one has nothing else to do. */
function showTorch(actor: Drawn,person: Person,free: boolean) {
  const burns=bearsTorch(person) && !actor.fallen && person.water!=="swim";
  if (actor.torch) actor.torch.visible=burns;
  if (!burns) return;
  if (!actor.torch) actor.group.add(actor.torch=torchModel());
  carryTorch(actor,actor.torch,free);
}

function poseEyesPick(you: You, viewMode: string, camera: THREE.PerspectiveCamera, drive: number, heldPick: THREE.Object3D) {
  const show = Boolean(you && you.pick && you.kit?.hand==="pick" && you.role !== "snake" && viewMode === "eyes");
  heldPick.visible = show;
  if (!show) return;
  const swing = swingAmount(you.miningUntil);
  const t = THREE.MathUtils.clamp(1 - (you.miningUntil-trailTime())/1400,0,1);
  const backswing = t < 0.22 ? Math.sin(t/0.22*Math.PI) : 0;
  heldPick.scale.setScalar(0.9);
  const grip = new THREE.Vector3(0.315 - swing*0.275, -0.34 + backswing*0.23 + drive*.035, -0.51 - swing*0.2 - drive*.055);
  heldPick.position.copy(grip.applyQuaternion(camera.quaternion)).add(camera.position);
  heldPick.quaternion.copy(camera.quaternion);
  heldPick.rotateX(-0.48 - swing*0.94 + backswing*0.62 + drive*.105);
  heldPick.rotateZ(-0.24 + swing*0.28);
  heldPick.rotateY(0.82 + swing*0.57);
}

function swingAmount(until: number | null | undefined) {
  const remain = (until || 0) - trailTime();
  if (remain <= 0) return 0;
  const duration = 1400;
  const t = 1 - Math.min(duration, remain) / duration;
  if (t < 0.22) return 0;
  if (t <= 0.43) return Math.pow((t - 0.22) / 0.21, 2);
  return 1 - THREE.MathUtils.smoothstep(t, 0.43, 0.94);
}

function stepChips(scene: THREE.Scene, chips: Chips, you: You, dt: number) {
  const mining = you && trailTime() < (you.miningUntil || 0);
  const remain = mining ? (you.miningUntil || 0) - trailTime() : 0;
  const vein = veinAt(you.x,you.z);
  const impact = vein && mining && remain < 800 && remain > 80;
  if (impact && chips.stamp !== you.miningUntil) {
    chips.stamp = you.miningUntil;
    for (let i = 0; i < 16; i += 1) {
      const chip = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.009 + Math.random() * 0.024, 0),
        new THREE.MeshStandardMaterial({
          color: i % 5 ? 0x69564a : 0x428b84,
          roughness: 0.78,
          emissive: 0x6a5a44,
          emissiveIntensity: 0.35,
        }),
      );
      chip.scale.set(1,0.48+Math.random()*0.42,0.6);
      chip.rotation.set(i*4,i*3,i);
      chip.position.set(vein.x + (Math.random()-0.5)*0.55,1.05+Math.random()*0.35,vein.z+0.37);
      chip.userData.vx = (Math.random() - 0.5) * 2.1;
      chip.userData.vy = 1.3 + Math.random() * 1.4;
      chip.userData.vz = 0.2 + Math.random()*0.64;
      chip.userData.life = 1.35;
      scene.add(chip);
      chips.push(chip);
    }
  }
  for (let i = chips.length - 1; i >= 0; i -= 1) {
    const chip = chips[i];
    chip.userData.life -= dt;
    chip.userData.vy -= 9.81 * dt;
    chip.position.x += chip.userData.vx * dt;
    chip.position.y += chip.userData.vy * dt;
    chip.position.z += chip.userData.vz * dt;
    chip.rotation.x += dt * 6;
    if (chip.userData.life <= 0 || chip.position.y < groundHeight(chip.position.x, chip.position.z)) {
      scene.remove(chip);
      chip.geometry.dispose();
      chip.material.dispose();
      chips.splice(i, 1);
    }
  }
}

const PALETTES: Record<string, number> = {
  sand: 0xc4a574, rust: 0xa4512a, olive: 0x788c5d, slate: 0x64748b,
  cream: 0xefe6d2, charcoal: 0x3a3a3a, copper: 0xb87333, moss: 0x6b7d4a,
  clay: 0xb56a4a, ash: 0x8a8f86, gold: 0xc6a15b, pine: 0x3f5d45,
  dusk: 0x6a5a78, bone: 0xd9d0c1, brick: 0x8d3d32, kelp: 0x4d6b58,
  smoke: 0x7a756c, honey: 0xd4a24a, iron: 0x6a6e73, sage: 0x8aa07a,
};

const BELLY: Record<string, number> = { cream: 0xe7d7bf, yellow: 0xe2c56a, gray: 0x9aa0a6, rose: 0xc9898a };
const EYE: Record<string, number> = { gold: 0xd4af37, copper: 0xb87333, green: 0x3f7d4e, red: 0xa33b32, silver: 0xcfd4d8 };

function colorFor(traits: SnakeLook) {
  if (!traits || !traits.palette) return 0x788c5d;
  return PALETTES[traits.palette!] || 0xc4a574;
}

let loaded: { avatars: Avatars, clips: Clips, ready: Promise<unknown> } | undefined;
/** Avatars that could not be loaded. */
const missing = new Set<string>();

/** Every hiker's model and movement. Camp loads them, so they are ready on the trail. */
function models() {
  if (loaded) return loaded;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const avatars: Avatars = new Map(), clips: Clips = { f: null, m: null };
  return loaded = { avatars, clips, ready: Promise.all([loadAvatars(loader, avatars), loadClips(loader, clips)]) };
}

async function loadAvatars(loader: GLTFLoader, avatars: Avatars) {
  try {
    await MeshoptDecoder.ready;
  } catch (error) {
    console.error(error);
  }
  await Promise.all(LOOK_BODIES.map(async (name) => {
    try {
      const gltf = await loader.loadAsync(`/avatars/${name}.low.glb`);
      lighten(name, gltf.scene);
      avatars.set(name, gltf);
    } catch (error) {
      missing.add(name);
      console.error(name, error);
    }
  }));
}

async function loadClips(loader: GLTFLoader, clips: Clips) {
  try {
    const female = await loader.loadAsync("/animations/rocketbox-anims-female.glb");
    const male = await loader.loadAsync("/animations/rocketbox-anims-male.glb");
    clips.f = pickClips(female.animations);
    clips.m = pickClips(male.animations);
  } catch {
    clips.f = null;
    clips.m = null;
  }
}

function pickClips(animations: THREE.AnimationClip[]) {
  const idle = animations.find((clip) => clip.name === "idle") || animations.find((clip) => /idle/i.test(clip.name)) || animations[0];
  const walk = animations.find((clip) => clip.name === "walk") || animations.find((clip) => /walk/i.test(clip.name)) || idle;
  return { idle: inPlaceClip(idle), walk: inPlaceClip(walk) };
}

function inPlaceClip(clip: THREE.AnimationClip) {
  const next = clip.clone();
  for (const track of next.tracks) {
    if (!track.name.endsWith(".position") || !/Pelvis|Bip01$/.test(track.name)) continue;
    const values = track.values;
    const x = values[0];
    const z = values[2];
    for (let i = 0; i < values.length; i += 3) {
      values[i] = x;
      values[i + 2] = z;
    }
  }
  return next;
}
