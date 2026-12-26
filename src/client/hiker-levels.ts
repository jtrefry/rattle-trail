// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Which version of a hiker is drawn. `hiker-light.ts` makes those of the body,
// and `gear/wear.ts` those of what is on it. All of them move with the same
// bones, so whatever a trouble or a tonic does to somebody shows on each.
//
// What counts is how tall somebody is on the screen, so whoever is seen
// through a spyglass is drawn finely. While one version takes over from
// another, each is drawn on a part of the dots, and nobody sees a step, just
// as with the snakes in `snake-levels.ts`.
import * as THREE from "three";
import type { Actor } from "./actor.ts";
import type { Look } from "./api.ts";
import { figureOf } from "./hiker-light.ts";
import type { Figure, Range } from "./hiker-light.ts";
import type { Marks } from "./marks.ts";
import { finely } from "./gear/wear.ts";
import type { Worn } from "./gear/wear.ts";
import { dotsOf, whole } from "./hiker-level.ts";
import type { Change, Level } from "./hiker-level.ts";
import { wholeCloth } from "./wardrobe.ts";
import { phone } from "./worlds/painter.ts";

const VERSIONS=["near","middle","far"] as const;
/** From this many points of the page from head to foot each is drawn. */
const FROM=phone ? [230,92] as const : [215,78] as const;
/** Whoever is drawn finely stays so until they are this much smaller, or it would go back and forth. */
const STAYS=.85;
/** No more hikers than this are drawn finely at once, and yourself. */
const FINE=phone ? 3 : 8;
/** Seconds that a change takes. */
const TURN=.35;
/** What a hiker is tall, about, in meters. */
const TALL=1.75;

export interface Levels extends Change {
  /** The body as it came, in its three parts. */
  parts: THREE.Object3D[];
  /** The version that is there, and the one that goes. */
  figure: THREE.SkinnedMesh;
  old: THREE.SkinnedMesh;
  marks: Marks;
  /** Whether anybody has looked at them yet. */
  seen: boolean;
}

/** Let a new hiker be drawn lightly. Call it once their bones are known, and before they move. */
export function drawBySize({bones,pins}: Pick<Actor, "bones" | "pins">,name: string,model: THREE.Object3D,look: Look,marks: Marks): Levels | null {
  const figure=figureOf(name);
  if (!figure || !bones || !pins || figure.bones.some(one=>!bones.has(one))) return null;
  const parts: THREE.Object3D[]=[];
  model.traverse(one=>{ if ((one as THREE.Mesh).isMesh) parts.push(one); });
  const skeleton=new THREE.Skeleton(figure.bones.map(one=>bones.get(one) as THREE.Bone),figure.bones.map(one=>pins.get(one)!.clone().invert()));
  const body=(level: () => Level | null)=>{
    // Each has a cloth of its own, since the two show different dots.
    const {material,dots}=wholeCloth(look,figure.female,figure.pictures,{...marks,dots:{value:0}}), mesh=new THREE.SkinnedMesh(figure.shape,material);
    // Whoever lies down, or reaches up, is still inside this.
    mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),1.9);
    mesh.receiveShadow=true;
    mesh.visible=false;
    // The next one who looks like this needs the shape again.
    mesh.userData.kept=true;
    model.add(mesh);
    mesh.bind(skeleton,new THREE.Matrix4());
    mesh.onBeforeRender=()=>{ const one=level() ?? levels.shown; range(figure,VERSIONS[one]); dots.value=dotsOf(levels,one); };
    return mesh;
  };
  const levels: Levels={parts,figure:body(()=>levels.shown),old:body(()=>levels.before),marks,shown:0,before:null,share:1,seen:false};
  // One light shadow does for all of them, and for the pack.
  levels.figure.castShadow=true;
  levels.figure.onBeforeShadow=()=>range(figure,"shade");
  return levels;
}
function range({shape,ranges}: Figure,version: keyof Figure["ranges"]) { const [from,many]: Range=ranges[version]; shape.setDrawRange(from,many); }


const eye=new THREE.Vector3();
interface Drawable { levels?: Levels | null; group: THREE.Object3D; self?: boolean; tool?: THREE.Object3D | null; worn?: Worn | null }
/** Choose how everybody is drawn. `high` is how high the picture is, in points of the page. */
export function drawPeople(people: Iterable<Drawable>,camera: THREE.PerspectiveCamera,high: number,dt: number) {
  const all: { one: Levels; tall: number; own: Drawable }[]=[], much=camera.projectionMatrix.elements[5]!*high/2*TALL;
  eye.setFromMatrixPosition(camera.matrixWorld);
  for (const own of people) if (own.levels) all.push({one:own.levels,own,tall:own.self ? Infinity : much/Math.max(.5,eye.distanceTo(own.group.position))});
  // The largest in the picture are drawn finely first, and whoever is drawn finely already is not sent away for a little less.
  const size=({one,tall}: (typeof all)[number])=>one.seen && one.shown===0 ? tall/STAYS : tall;
  all.sort((a,b)=>size(b)-size(a)).forEach(({one,own,tall},rank)=>{
    const from=(level: 0 | 1)=>FROM[level]*(one.seen && one.shown<=level ? STAYS : 1);
    const wanted: Level=own.self || (rank<=FINE && tall>=from(0)) ? 0 : tall>=from(1) ? 1 : 2;
    // Nobody saw them a moment ago, so nobody sees a change.
    if (!one.seen) { one.seen=true; one.shown=wanted; }
    if (one.before!==null && (one.share+=dt/TURN)>=1) one.before=null;
    if (one.before===null && one.shown!==wanted) { one.before=one.shown; one.shown=wanted; one.share=0; }
    const fine=[one.shown,one.before].find(level=>level!==null && !whole(level));
    for (const part of one.parts) part.visible=fine!==undefined;
    one.marks.dots.value=fine===undefined ? 0 : dotsOf(one,fine);
    one.figure.visible=whole(one.shown);
    one.old.visible=one.before!==null && whole(one.before);
    if (own.worn) finely(own.worn,one,own.tool ?? null);
  });
}
