// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// A graphics card reads a program before it draws with it, and that takes from a
// moment to many seconds. If a picture needs it sooner, the whole page stands still.
// So nothing is in a picture until the card can draw it.
//
// Even a program that is read can hold up the page. The first time, three.js asks
// for its list of settings, and the card answers when it is through with all that
// it was asked for before. So the page asks in rounds. When all of a round is read,
// it fetches the settings, and only then does the next round begin. To ask and to
// fetch take a while too, so both are spread over many pictures.
//
// Any question to the card waits until it has taken note of all that it was asked
// for, even the question whether a program is read. For a whole world that can take
// minutes. So the page asks for a few, sets a flag behind them, and says no more
// before the card has passed it. It can see that without a question.
//
// Each program is for one number of lamps. So every picture has the same number,
// and most of them are dark. It is for one number of suns, too, and one world has
// two of them. So the page asks for a world with the lights that will be there.
//
// three.js forgets a program with the last thing that is drawn with it, and most
// things here come and go. So a program that was needed once is kept. A snake's are
// the longest, and here is a spare of all that it is drawn with: the card reads them
// before there is any snake.

import * as THREE from "three";
import { createCoatMaterials, createShadowMaterials, makeCoatUniforms } from "animal:core/render/coatMaterial.js";
import { createEyes } from "animal:core/render/eyes.js";
import { layScales } from "../snake-model/scales.ts";
import { spareEyes } from "./snake-eyes.ts";

export type Programs = ReturnType<typeof keepPrograms>;

/** How many lamps there are in every picture. Umbra needs that many, and the valley 13. */
export const LAMPS = 20;
/** How many new things one picture shows. The first drawing of each takes a while too, because its pictures have to get to the card. */
const FEW = 8;
/** For so many milliseconds a picture may ask for programs, or fetch their settings. While nobody sees anything yet, it may fetch longer, and show more new things. */
const SHARE = 8, UNSEEN = 6;
/** After so many milliseconds a round is taken as read, whatever the card says. The page may stand still then, but it goes on. On a very busy computer a round has taken more than one minute. */
const LATE = 180000;
/** Whoever has more to ask for and does not come back for so many pictures holds up nobody else. They are not counted in time, because a tool may stop the clock. */
const GONE = 60;
/** A program takes most of a megabyte. A phone keeps those of the last two far worlds, which are the gray one and the one behind it. */
const LANDS = globalThis.matchMedia?.("(pointer: coarse)").matches ? 2 : Infinity;

type Look = THREE.Material | THREE.Material[];
type Drawable = THREE.Object3D & { material?: Look; geometry?: THREE.BufferGeometry; isInstancedMesh?: boolean; isSkinnedMesh?: boolean; instanceColor?: unknown };
type Program = { cacheKey: string; usedTimes: number; isReady(): boolean; getUniforms(): unknown; getAttributes(): unknown };
/** What the card has of a material: for which kinds of thing it was asked, and every program for it and its shadow. */
type Asked = { kinds: Set<number>; programs: Set<Program> };

/** What three.js draws the shadow of a thing with: the far side of it, and the holes in its leaves. It sets up a material of the thing's own in the same way. */
function shadeOf(thing: Drawable, material: THREE.Material) {
  const { map = null, alphaMap = null } = material as THREE.MeshStandardMaterial, { alphaTest, shadowSide } = material;
  const side = shadowSide ?? (material.side === THREE.FrontSide ? THREE.BackSide : material.side === THREE.BackSide ? THREE.FrontSide : THREE.DoubleSide);
  return Object.assign(thing.customDepthMaterial ?? new THREE.MeshDepthMaterial(), { side, map, alphaMap, alphaTest });
}

const nap = () => new Promise(done => setTimeout(done, 20));

const isLamp = (one: THREE.Object3D) => (one as THREE.PointLight).isPointLight === true;
/** These have no light, and are the last in every picture. By their `decay` the loop in lamps.ts knows that it can stop. */
const darkLamps = () => Array.from({ length: LAMPS }, () => new THREE.PointLight(0, 0, 0, -1));
function thingsOf(...places: THREE.Object3D[]) {
  const all: Drawable[] = [];
  for (const place of places) place.traverse(one => { if ((one as Drawable).material) all.push(one); });
  return all;
}

/** What kind of thing this is, as a number. The same material needs a program of its own for each kind. */
function kindOf(thing: Drawable) {
  const { attributes = {}, morphAttributes = {} } = thing.geometry ?? {};
  return [thing.isInstancedMesh, thing.isSkinnedMesh, thing.instanceColor, attributes.normal, attributes.tangent, attributes.uv1, attributes.color?.itemSize === 4, morphAttributes.position]
    .reduce<number>((kind, has, i) => has ? kind | 1 << i : kind, 0);
}

export function keepPrograms(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const dot = new THREE.PlaneGeometry(), film = new THREE.WebGLRenderTarget(1, 1);
  const stateOf = (material: THREE.Material) => renderer.properties.get(material) as { programs: Map<string, Program> };

  /** Nobody ever sees this. It has the lights of a place, its fog and what its sky throws on things, because the text of a program depends on them. */
  const stage = new THREE.Scene(), spareLamps = darkLamps();
  /** The lights of a place. If there is a `land`, it is seen, and no other far world is. */
  function lightsOf(place: THREE.Scene, land?: THREE.Object3D) {
    const lamps: THREE.Object3D[] = [], suns: THREE.Object3D[] = [];
    const look = (one: THREE.Object3D) => {
      if (one !== land && (!one.visible || land && lands.has(one))) return;
      if ((one as THREE.Light).isLight) (isLamp(one) ? lamps : suns).push(one);
      one.children.forEach(look);
    };
    look(place);
    return { lamps, suns };
  }
  function setStage(place: THREE.Scene, { lamps, suns }: ReturnType<typeof lightsOf>) {
    stage.children = [...suns, ...lamps.slice(0, LAMPS), ...spareLamps.slice(lamps.length)];
    stage.fog = place.fog;
    stage.environment = place.environment;
  }

  /** Have the card start on one material of a thing, without what hangs on the thing. */
  function compile(thing: Drawable, material: THREE.Material) {
    const { children, material: all } = thing;
    Object.assign(thing, { children: [], material });
    try { renderer.compile(thing, camera, stage); }
    finally { Object.assign(thing, { children, material: all }); }
    // There are two for whatever is transparent and has two sides.
    return [...stateOf(material).programs.values()];
  }

  /** The same as three.js does it for a shadow: into a picture of its own, and without fog. */
  function compileShade(thing: Drawable, shade: THREE.Material) {
    const { fog } = stage, target = renderer.getRenderTarget();
    stage.fog = null;
    renderer.setRenderTarget(film);
    try { return compile(thing, shade); }
    finally {
      renderer.setRenderTarget(target);
      stage.fog = fog;
    }
  }

  /**
   * Keeps programs that nothing may be drawn with anymore. three.js lets go of a
   * program with the last material that has it. So the keeper is a material that
   * has them all.
   */
  function makeKeeper() {
    const holder = new THREE.MeshBasicMaterial(), spares: THREE.Material[] = [];
    compile(new THREE.Mesh(dot, holder), holder);
    const { programs } = stateOf(holder);
    return {
      /** Keep what was asked for with this. If it was a ShaderMaterial, `again` asks for the same with another one. */
      keep(program: Program, material: THREE.Material, again: (spare: THREE.Material) => void) {
        if (programs.has(program.cacheKey)) return;
        programs.set(program.cacheKey, program);
        program.usedTimes++;
        if (!(material instanceof THREE.ShaderMaterial) || material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return;
        // three.js forgets the text of a ShaderMaterial with the last one that has it, and then takes the same text for a new one.
        // So one more has it, but not the pictures and numbers.
        const { uniforms, userData } = material;
        Object.assign(material, { uniforms: material.lights ? THREE.UniformsLib.lights : {}, userData: {} });
        const spare = material.clone();
        Object.assign(material, { uniforms, userData });
        spares.push(spare);
        again(spare);
      },
      drop() { for (const one of [holder, ...spares]) one.dispose(); },
    };
  }
  type Keeper = ReturnType<typeof makeKeeper>;
  /** One for each far world, the last one last. And one for everything else, which is never thrown away. */
  const keepers = new Map<string, Keeper>(), lands = new WeakMap<THREE.Object3D, string>();
  let always: Keeper | null = null;

  function keeperOf(thing: THREE.Object3D) {
    for (let one: THREE.Object3D | null = thing; one; one = one.parent) {
      const keeper = keepers.get(lands.get(one) ?? "");
      if (keeper) return keeper;
    }
    return always ??= makeKeeper();
  }

  /** The dark lamps of a place. */
  const dark = new WeakMap<THREE.Scene, THREE.Group>();
  /** Turn on as many dark lamps as there are too few of others. */
  function fill(place: THREE.Scene, lamps: number) {
    let group = dark.get(place);
    if (!group) dark.set(place, group = new THREE.Group().add(...darkLamps()));
    if (place.children.at(-1) !== group) place.add(group);
    group.children.forEach((one, i) => { one.visible = i < LAMPS - lamps; });
  }

  const uniforms = makeCoatUniforms(), { base } = createCoatMaterials(uniforms), { depth } = createShadowMaterials(uniforms);
  const { eyes: [eye] } = createEyes([{ spec: { r: .01 }, look: { pupil: "slit", lids: "none" }, c: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], side: 1 }]);
  layScales(base);
  /** Nobody ever sees it. */
  const snake: Drawable[] = [Object.assign(new THREE.Mesh(dot, base), { castShadow: true, customDepthMaterial: depth }), spareEyes(eye.material)];
  // three.js draws the sky with a material that nobody else can reach. This one has the same name, the same text and a shape as bare, so the card reads it for both.
  const { vertexShader, fragmentShader } = THREE.ShaderLib.backgroundCube;
  const heaven = Object.assign(new THREE.ShaderMaterial({ name: "BackgroundCubeMaterial", vertexShader, fragmentShader, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, allowOverride: false }), { envMap: null as THREE.CubeTexture | null });
  const sky: Drawable = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3()]), heaven);
  /** These are never thrown away, so nobody has to keep what draws them. */
  const own = new Set<THREE.Material>([base, depth, eye.material, heaven]);

  /** What has to be read for a picture of this place, beside the things in it. */
  function around(place: THREE.Scene) {
    if (place !== scene) return [];
    const { background } = scene;
    if (!(background instanceof THREE.CubeTexture)) return snake;
    heaven.envMap = background;
    heaven.toneMapped = THREE.ColorManagement.getTransfer(background.colorSpace) !== THREE.SRGBTransfer;
    return [...snake, sky];
  }

  /** What the card is reading, and since when. */
  const round = new Set<Program>();
  let since = 0;
  /** Set behind all that the card was asked for. It may not have come there yet. */
  const card = renderer.getContext() as WebGL2RenderingContext;
  let flag: WebGLSync | null = null;
  /** Who has more to ask for in this round and had no time for it yet, and at which picture that was. */
  const askers = new Map<object, number>();
  let picture = 0;
  /** What the page has the settings of. */
  let settled = new WeakSet<Program>();
  let asked = new WeakMap<THREE.Scene, Map<number, WeakMap<THREE.Material, Asked>>>();
  /** Which place was in the last picture, with how many suns, and what each thing there was drawn with. */
  let last: THREE.Scene | null = null, lit = 0, drawn = new WeakMap<THREE.Object3D, Look>();
  const nobody = new THREE.Object3D();
  /** Every look that was ever drawn. */
  let shown = new WeakSet<Look>();
  // A new card has read nothing.
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    round.clear();
    askers.clear();
    keepers.clear();
    always = last = flag = null;
    [settled, asked, drawn, shown] = [new WeakSet(), new WeakMap(), new WeakMap(), new WeakSet()];
  });

  /** If the card has read all of this round, fetch what it says of each. Whether anything may be asked for now: the round is over, or still open. */
  function settle(share = SHARE) {
    const now = performance.now();
    if (flag) {
      if (now - since < LATE && card.getSyncParameter(flag, card.SYNC_STATUS) !== card.SIGNALED) return false;
      card.deleteSync(flag);
      flag = null;
    }
    for (const [who, at] of askers) if (picture - at > GONE) askers.delete(who);
    if (askers.size) return true;
    if (now - since < LATE) for (const program of round) if (program.usedTimes > 0 && !program.isReady()) return false;
    for (const program of round) {
      if (performance.now() - now > share) return false;
      if (program.usedTimes > 0) { program.getUniforms(); program.getAttributes(); }
      settled.add(program);
      round.delete(program);
    }
    return true;
  }

  /** What was asked of a material for a place with so many suns. The light of the sky is one of them. */
  function known(material: THREE.Material, place: THREE.Scene, suns: number) {
    let under = asked.get(place);
    if (!under) asked.set(place, under = new Map());
    let here = under.get(suns);
    if (!here) under.set(suns, here = new WeakMap());
    let it = here.get(material);
    if (!it) here.set(material, it = { kinds: new Set(), programs: new Set() });
    return it;
  }

  /** Have the card read what these need, and their shadows, if `settle` allows it. If there is no time for all of it, `who` has to ask again soon. */
  function ask(who: object, things: Drawable[], place: THREE.Scene, lights = lightsOf(place)) {
    askers.delete(who);
    const isNew = (thing: Drawable, material: THREE.Material) => !known(material, place, lights.suns.length).kinds.has(kindOf(thing));
    const news = things.flatMap(thing => [thing.material!].flat().filter(material => isNew(thing, material)).map(material => ({ thing, material })));
    if (!news.length) return true;
    since = performance.now();
    setStage(place, lights);
    for (const { thing, material } of news) {
      if (!isNew(thing, material)) continue;
      if (performance.now() - since > SHARE) {
        askers.set(who, picture);
        break;
      }
      const it = known(material, place, lights.suns.length), keeper = keeperOf(thing);
      it.kinds.add(kindOf(thing));
      const take = (look: THREE.Material, start: typeof compile) => {
        for (const program of start(thing, look)) {
          it.programs.add(program);
          if (!settled.has(program)) round.add(program);
          if (!own.has(look)) keeper.keep(program, look, spare => start(thing, spare));
        }
      };
      take(material, compile);
      if (!thing.castShadow) continue;
      const shade = shadeOf(thing, material);
      take(shade, compileShade);
      if (shade !== thing.customDepthMaterial) shade.dispose();
    }
    flag = card.fenceSync(card.SYNC_GPU_COMMANDS_COMPLETE, 0);
    card.flush();
    return !askers.has(who);
  }

  /** Whether this can be drawn without any wait. */
  const can = (thing: Drawable, place: THREE.Scene, suns: number) => [thing.material!].flat().every(material => {
    const { kinds, programs } = known(material, place, suns);
    return kinds.has(kindOf(thing)) && [...programs].every(program => settled.has(program) || program.usedTimes < 1);
  });

  /** Waits until all of these can be drawn. */
  async function until(things: Drawable[], place: THREE.Scene) {
    for (;;) {
      const free = settle(), suns = place === last ? lit : lightsOf(place).suns.length, missing = things.filter(thing => !can(thing, place, suns));
      if (free) ask(things, missing, place);
      if (!missing.length) return;
      await nap();
    }
  }

  return {
    /** Whether the card is still reading. Whoever asks it anything now has to wait. */
    get reading() { return round.size > 0; },
    /** Wait until the card can draw this, and any snake, without holding up the page. */
    ready: (object: THREE.Object3D) => until([...snake, ...thingsOf(object)], scene),
    /** The same for a far world that nobody is in yet, for whoever goes there, and for any snake that will come. */
    async land(land: THREE.Object3D, name: string) {
      const others = scene.children.filter(one => one.visible && !lands.has(one)), keeper = keepers.get(name) ?? makeKeeper();
      lands.set(land, name);
      keepers.delete(name);
      keepers.set(name, keeper);
      do while (!settle()) await nap(); while (!ask(land, [...around(scene), ...thingsOf(land, ...others)], scene, lightsOf(scene, land)));
      // What the new world shares with an old one is asked for by now, and stays.
      for (const [old, last] of keepers) {
        if (keepers.size <= LANDS) break;
        last.drop();
        keepers.delete(old);
      }
      while (!settle()) await nap();
    },
    /** The same for a place with a light of its own, and for somebody who may go there soon. */
    ahead: (place: THREE.Scene, guest: THREE.Object3D) => until(thingsOf(place, guest), place),
    /** Draws a picture, without what the card cannot draw yet. Whether nothing was missing. If it should be `whole`, nothing is drawn until all of it can be. */
    draw(place = scene, whole = false) {
      picture++;
      const often = whole ? UNSEEN : 1, free = settle(often * SHARE), lamps: THREE.Object3D[] = [], things: Drawable[] = [], own = dark.get(place);
      let suns = 0;
      place.traverseVisible(one => {
        if (isLamp(one)) { if (one.parent !== own) lamps.push(one); }
        else if ((one as THREE.Light).isLight) suns++;
        if ((one as Drawable).material) things.push(one);
      });
      fill(place, lamps.length);
      const back: (() => void)[] = [], hide = (one: THREE.Object3D) => {
        const { mask } = one.layers;
        one.layers.mask = 0;
        back.push(() => { one.layers.mask = mask; });
      };
      // With one lamp more, everything would have to be read again.
      for (const lamp of lamps.slice(LAMPS)) hide(lamp);
      if (place !== last || suns !== lit) {
        [last, lit, drawn] = [place, suns, new WeakMap()];
        // three.js draws the shadows before it counts the lights. So it counts them once more, or the first shadows need programs for no lights at all.
        renderer.compile(nobody, camera, place);
      }

      const news = things.filter(thing => drawn.get(thing) !== thing.material), left = new Set(news.filter(thing => !can(thing, place, suns))), more = around(place).filter(thing => !can(thing, place, suns));
      if (free) ask(scene, [...left, ...more], place);
      if (more.includes(sky)) {
        const { background } = scene;
        scene.background = null;
        back.push(() => { scene.background = background; });
      }
      const all = !left.size && !more.includes(sky);
      let first = 0;
      for (const thing of news) {
        const look = thing.material!;
        if (left.has(thing)) continue;
        if (!shown.has(look) && ++first > often * FEW) { left.add(thing); continue; }
        shown.add(look);
        drawn.set(thing, look);
      }
      // Whatever has a new look keeps the old one a little longer. What was never there is on no layer at all, so that whatever hangs on it is still drawn.
      for (const thing of left) {
        const look = thing.material!, old = drawn.get(thing);
        if (!old) { hide(thing); continue; }
        thing.material = old;
        back.push(() => { thing.material = look; });
      }
      const done = all && !left.size;
      try { if (!whole || all) renderer.render(place, camera); }
      finally { for (const undo of back) undo(); }
      return done;
    },
  };
}
