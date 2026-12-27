// SPDX-License-Identifier: MIT

// Draws whatever far world the player is in. The server says what is there
// and where, and the world's own folder says how it looks. Only what is near
// the player is ever built, so a world may be as large as it likes.
import * as THREE from "three";
import { api } from "./api.ts";
import type { Along, Realm, There, View, You } from "./api.ts";
import { makeCompany, makeStroll } from "./company.ts";
import { partCreature } from "./part.ts";
import type { Seat } from "./company.ts";
import { makeFlame } from "./flame.ts";
import { PAINTERS } from "./worlds/index.ts";
import { lookAt, noise, phone, speck, toLine, underfoot } from "./worlds/painter.ts";
import type { Air, Creature, Cue, Light, Model, Now, Painter, Room, Sound, Source, Stage } from "./worlds/painter.ts";
import { makeSoil, TILE } from "./worlds/ground.ts";
import { bothWays, drawPlainly, PLAINLY } from "./worlds/squares.ts";
import { withEnds } from "./worlds/ends.ts";
import { over } from "./brink.ts";
import { front } from "./worlds/front.ts";
import type { Shade } from "./worlds/ground.ts";
import { takeBehind } from "./worlds/behind.ts";
import { breathe, breatheHome, lostAt, AIR, HEAVEN } from "./worlds/haze.ts";
import { evenly } from "./worlds/scene.ts";
import { CALM, WIND } from "./worlds/wind.ts";
import { gather, keepOnly, nearer } from "./worlds/surfaces.ts";
import { DARK } from "./worlds/thin.ts";
import { buildLedges, dipping, holes, ledgePictures, levelled, nearLedge } from "./worlds/ledge.ts";
import { growCover } from "./worlds/cover.ts";
import { makePrints } from "./worlds/prints.ts";
import { roofing } from "./worlds/roof.ts";
import { followed, makeWalk, treadOf, wornBy } from "./worlds/tread.ts";
import { herd, makeSight } from "./worlds/herd.ts";
import type { Herd } from "./worlds/herd.ts";
import { patience } from "./patience.ts";
import { shadowGap } from "./shadow.ts";
import type { Programs } from "./programs.ts";
import { lasting } from "./lasting.ts";
import type { Sight } from "./sights.ts";
import { WAKES } from "../layout.ts";
import { makeEvents } from "./events/index.ts";
import { isCold } from "./rings.ts";
import { campTent } from "./worlds/camp.ts";
import { airWell, grain, lump, matte, put, ringStones, stoneRing, weld } from "./worlds/props.ts";
import type { Size } from "./worlds/props.ts";

/** Into how many parts the shape and the picture of a square of ground divide. */
const CELLS=32, DOTS=96;
/** Things are placed again each time the player has gone this far. */
const STEP=8;
/** Only what is this near the player casts a shadow. */
const SHADE=phone ? 24 : 40;
/** Something this many times as far away as it is large is not drawn. It would be a dot or two in the haze. */
const TINY=phone ? 45 : 75;
/** From this far on, a simpler model does. For a small one it is nearer. */
const PLAIN=phone ? 16 : 44;

interface Spot { x: number; z: number }

/** Every picture that a world is drawn with, its ledges too. */
const pictures=(painter?: Painter)=>[...painter?.pictures ?? [],...ledgePictures(Object.values(painter?.ledges ?? {}))];

/** The lights and the sky that every world shares. */
interface Lights {
  scene: THREE.Scene;
  sun: THREE.DirectionalLight;
  ambient: THREE.HemisphereLight;
  lamp: THREE.PointLight;
  renderer: THREE.WebGLRenderer;
  programs: Programs;
}

/** After this many milliseconds nobody will answer, so ask again. On a slow line the answer takes longer, so each try gets twice the time of the last. */
const LOST=8000;
/** A world stands without a picture that takes longer than this. It is gray where that belongs, until it comes. */
const LATE=20000;

export type Far=ReturnType<typeof createFar>;

export function createFar(lights: Lights,sound: Sound,still: boolean) {
  /** The world on the page, or on its way. Only one is ever kept, and it goes when nobody is in it. */
  let next: { id: string; world: ReturnType<typeof buildWorld> | null } | null=null;
  let shown: ReturnType<typeof buildWorld> | null=null;

  let tries=0;

  /** Ask for a world, before anybody is there. */
  function fetchWorld(id: string) {
    const painter=PAINTERS[id];
    if (!painter || next?.id===id) return;
    next?.world?.discard();
    keepOnly(pictures(painter));
    const coming: NonNullable<typeof next>={id,world:null};
    next=coming;
    // A question that got lost, as when the server stops, is never answered.
    Promise.all([api("GET /worlds/{id}",undefined,{path:{id},signal:patience(LOST*2**Math.min(tries,4))}),gather(pictures(painter),LATE)]).then(async ([realm])=>{
      if (next!==coming) return;
      tries=0;
      const world=buildWorld(realm,painter,lights,sound,still);
      // The graphics card reads what draws it while everybody still walks, and not at the first step there.
      try { await lights.programs.land(world.group,id); } catch (error) { world.discard(); throw error; }
      if (next===coming) coming.world=world; else world.discard();
    }).catch(error=>{
      // Ask again: without its world a player would walk in the dark.
      console.error(error);
      tries++;
      setTimeout(()=>{ if (next===coming) next=null; },2000);
    });
  }
  /** Nobody is there anymore. */
  function letGo() {
    next?.world?.discard();
    next=null;
    keepOnly([]);
  }

  return {
    /** Before anything is drawn: which ground everybody stands on. Whoever has just arrived is told where to look, if there is a place for it. */
    enter(you: You): Painter["gaze"] {
      if (you.there) fetchWorld(you.there.id);
      const here=you.there && next?.id===you.there.id ? next.world : null;
      underfoot.height=you.there ? here?.floor ?? PAINTERS[you.there.id]?.height ?? (()=>0) : null;
      underfoot.dip=here?.dip ?? (()=>0);
      underfoot.ledges=here?.ledges ?? [];
      underfoot.loops=here ? wraps(here.realm) : 0;
      underfoot.chill=(x,z)=>here && you.there ? PAINTERS[you.there.id]?.chill?.(x,z,you.there,here.realm.things) ?? 0 : 0;
      underfoot.gravity=here?.realm.gravity ?? 1;
      underfoot.loft=here?.realm.loft ?? null;
      const {there}=you, painter=there && PAINTERS[there.id];
      underfoot.top=painter ? (x,z)=>Math.max(painter.height(x,z),painter.fog?.(x,z,there) ?? -Infinity) : null;
      if (here!==shown) {
        shown?.hide();
        shown=here;
        shown?.show();
        if (here && you.there) return PAINTERS[you.there.id]?.gaze;
        // Whoever wakes in the glade sees the ring, the trail behind it, and what somebody left for them.
        if (!you.there && Math.hypot(you.x-WAKES.x,you.z-WAKES.z)<6) return [-.16,-.14];
      }
      // Home again, and not beside a ring that could lead back.
      if (!you.there && !you.ring && next) letGo();
    },
    /** Somebody is about to go there: ask for it now. The world they are still in stays, so its pictures only come nearer. */
    expect(id: string) {
      if (shown) nearer(pictures(PAINTERS[id]));
      else fetchWorld(id);
    },
    /** Move the creatures on, before anybody who goes along with one is drawn. `pace` is how fast they seem to go. */
    move(you: You,dt: number,pace=1) { if (you.there) shown?.move(you,you.there,dt,pace); },
    /** Where somebody is drawn who goes along with a creature. */
    seat:(along: Along | null | undefined): Seat | null=>along ? shown?.seat(along) ?? null : null,
    /** Draw the world around the player. False if they are in the valley. */
    draw(you: You,view: View,focus: THREE.Vector3,camera: THREE.PerspectiveCamera,dt: number,time: number) {
      if (!you.there) return false;
      if (shown) shown.draw(you,you.there,view,focus,camera,dt,time);
      else {
        (lights.scene.fog as THREE.Fog).far=12;
        lights.scene.background=(lights.scene.fog as THREE.Fog).color;
      }
      return true;
    },
    /** Whether there is anything to see yet. A world takes a moment to load, and until then all of it is fog. */
    seen:(you: You)=>!you.there || Boolean(shown),
    /** Who plays a part in a scene here. */
    get cast(): readonly Cue[] { return shown?.cast ?? []; },
    /** How far a scene has turned the view over. */
    get rolled() { return shown?.rolled ?? 0; },
    /** A scene has something small to show, and how far the view has come to it. */
    get close() { return shown?.close?.share ?? 0; },
    comeClose(camera: THREE.Camera) {
      if (!shown?.close?.share) return;
      const was=camera.position.clone();
      comeClose(camera,shown.close);
      // The sky comes along, or the sun would stand somewhere else from there.
      shown.sky.position.add(camera.position).sub(was);
    },
    /** Where a scene has just sent the player, once. */
    strolled() { const to=shown?.stroll; if (shown) shown.stroll=undefined; return to; },
    /** Where a scene has just asked the player to look, once. */
    glanced() { const to=shown?.glance; if (shown) shown.glance=undefined; return to; },
    /** What a world has just named by itself, once. */
    named() { const what=shown?.names ?? null; if (shown) shown.names=null; return what; },
    realm:()=>shown?.realm ?? null,
    sights:(at: Spot,there: There)=>shown?.sights(at,there) ?? [],
    get ground() { return shown?.ground ?? null; },
    get solid() { return shown?.solid ?? []; },
    /** How far the view can go along `way` before it would be behind a wall, or over the ceiling. */
    within(from: THREE.Vector3,way: THREE.Vector3) {
      const room=shown?.room;
      if (!room) return Infinity;
      const wide=Math.abs(way.z)>.001 ? (Math.sign(way.z)*room.wide-from.z)/way.z : Infinity;
      return Math.max(0,Math.min(wide,way.y>.001 ? (room.high-from.y)/way.y : Infinity));
    },
  };
}

export interface Close { at: THREE.Vector3; from: THREE.Vector3; share: number }
/** Take the camera this share of the way to something small. With `ground`, it goes over a mound that lies between, and not through it. */
export function comeClose(camera: THREE.Camera,{at,from,share}: Close,ground?: (x: number,z: number) => number) {
  const looks=camera.quaternion.clone(), over=({x,y,z}: THREE.Vector3)=>ground ? y-ground(x,z) : 0;
  const low=Math.min(.9,over(camera.position),over(from));
  camera.position.lerp(from,share);
  if (ground) camera.position.y+=Math.max(0,low-over(camera.position));
  camera.lookAt(at);
  camera.quaternion.slerpQuaternions(looks,camera.quaternion.clone(),Math.min(1,share*1.6));
  camera.updateMatrixWorld();
}

interface Part { mesh: THREE.InstancedMesh; herd: Herd; local: THREE.Matrix4 }
/** Many copies of one model, of which those near the player are drawn. */
interface Crowd {
  at: Realm["things"][number]["at"];
  parts: Part[];
  /** The simpler ones, for those that are far away, and for the shadows of those that are near. */
  plain: Part[];
  casts: Part[];
  /** From this far away on the simpler ones are drawn, whatever its size. If it is not set, that is PLAIN, or nearer for a small one. And from where on the simplest are, if it has any. */
  plainFrom: number | undefined;
  faint: Part[];
  faintFrom: number;
  /** All that are this near throw a shadow, also the simpler ones. If it is not set, those do not. */
  shadeTo: number | undefined;
  reach: number;
  /** From this far away it is too small to see, if it is of its usual size. */
  small: number;
  /** What it is, how high it stands, and how wide. */
  kind: string;
  tall: number;
  wide: number;
  /** The dark spots under one of them. */
  foot: Shade[];
  /** Which way one faces, by the turn that the server gave it. */
  facing(turn: number): number;
  /** How many of those that are drawn stand near enough to cast a shadow. They come first. */
  near: number;
}

/** How far it is round, for whoever may come over its end to the other one. */
const wraps=(realm: Realm)=>realm.loops ?? realm.round ?? 0;

function buildWorld(realm: Realm,painter: Painter,lights: Lights,sound: Sound,still: boolean) {
  const {scene,sun,ambient,lamp,renderer}=lights;
  const group=new THREE.Group(), sky=new THREE.Group(), ground=new THREE.Group(), things=new THREE.Group();
  group.add(sky,ground,things);
  scene.add(group);
  const land=withEnds(painter,realm), ended=levelled(land.height,realm.ledges), whole=levelled(painter.height,realm.ledges), [west,east,north,south]=realm.ground as [number, number, number, number];
  /** Whether the player may walk on where a round world ends. Then they see the other side of it there, and otherwise an end. */
  let lets=false;
  const height=(x: number,z: number)=>(lets ? whole : ended)(x,z);
  /** What everybody walks on: the ground, or the ice over it. */
  const floor=(x: number,z: number)=>Math.max(height(x,z),painter.over?.(x,z) ?? -Infinity);
  const length=wraps(realm);
  /** The nearest copy of a place, in a world that comes round to itself. */
  const nearest=(x: number,by: number)=>length ? x+length*Math.round((by-x)/length) : x;
  /** Whether that is on the other side of an end, where one sees no end. */
  const past=(x: number)=>length>0 && !realm.loops && (x<west || x>east);
  /** Where one thing is seen from there, if it is. What stands beyond an end is only for whoever has to turn round, and the other side of the world only for the others. */
  const seenAt=(x: number,by: number)=>{ const at=past(x) ? x : nearest(x,by); return past(at) && lets===past(x) ? null : at; };

  const dome=makeDome();
  sky.add(dome.mesh,takeBehind());
  /** The dark spots under what stands here once. */
  const under: Shade[]=[], stood: THREE.Object3D[]=[];
  const stand=(object: THREE.Object3D,x: number,z: number,parent: THREE.Object3D=group)=>{
    under.push(...footing(object).map(one=>({...one,x:one.x+x,z:one.z+z})));
    object.position.set(x,height(x,z),z);
    parent.add(object);
    stood.push(object);
    return object;
  };

  const rings=realm.rings.map(([x,z])=>{ const ring=stoneRing(); stand(ring.object,x,z); return ring; });
  // The tent, the lamp, and whatever else there is stand round the middle of the camp, and not on it.
  const camp=stand(painter.camp?.() ?? campTent(),realm.camp.x,realm.camp.z);
  camp.updateWorldMatrix(true,true);
  const pitched=camp.children.map(part=>({what:part.name || "camp",box:new THREE.Box3().setFromObject(part)})).filter(({box})=>!box.isEmpty());
  const flame=makeFlame();
  const {x:fireX,z:fireZ}=painter.fire ?? {x:1.6,z:-3.4};
  stand(flame,realm.camp.x+fireX,realm.camp.z+fireZ);
  flame.position.y+=.35;
  const sources: Source[]=realm.sources.map(([x,z])=>{ const source=painter.source?.() ?? airWell(); stand(source.object,x,z); return source; });
  const creatures=realm.creatures.map(id=>{
    const creature: Creature=painter.creatures?.[id]?.() ?? {object:new THREE.Group()};
    group.add(creature.object);
    partCreature(creature.object);
    const box=new THREE.Box3().setFromObject(creature.object);
    return {is:id,creature,stroll:makeStroll(),...room(box),reaches:reaching(creature.object,box),lamp:hasLamp(creature.object)};
  });
  const company=makeCompany(realm.rides,creatures.map(one=>one.creature),group);
  const treads=realm.rides.flatMap(ride=>{ const tread=treadOf(creatures[ride.which]!.creature.object); return tread ? [{tread,walk:makeWalk(ride.way,realm.loops ?? 0)}] : []; });
  for (const {tread,walk} of treads) tread.follow(walk,realm.loops ?? 0);
  const heavy=treads.filter(one=>one.tread.gait.print);
  const prints=painter.marks && heavy.length ? makePrints(group,realm.camp.x,heavy.map(({tread,walk})=>(
    {tread,lasts:followed(walk,treads.filter(one=>one.walk!==walk).map(one=>one.walk),phone ? 60 : 130)})),floor,painter.marks) : null;
  const bag=fallenPack();
  group.add(bag);
  // What stands where the world ends is like what stands in it, so it is drawn together with that.
  const stands=new Map(realm.things.map(({kind,at})=>[kind,at]));
  for (const {kind,at} of land.things) stands.set(kind,[...stands.get(kind) ?? [],...at]);
  const crowds=[...stands].flatMap(([kind,at])=>{
    const models=painter.models[kind];
    // What `build` draws is no business of this.
    if (models===null) return [];
    if (!models) { console.warn("Nothing draws "+kind); return []; }
    const all=Array.isArray(models) ? models : [models];
    return all.map((model,which)=>crowd(kind,at.filter(([x,z])=>lookAt(all.length,x,z)===which),model,things));
  });
  const fronts=(realm.loops ? [] : painter.ends?.faces ?? []).flatMap(face=>front(realm.ground,land.height,face));
  if (fronts.length) things.add(...fronts);
  const ledges=buildLedges(realm.ledges,painter,(object,x,z)=>stand(object,x,z));
  group.add(ledges.solid);
  const onTrail=(x: number,z: number)=>realm.trails.reduce((least,[a,b,c,d])=>{ const by=nearest((a+c)/2,x)-(a+c)/2; return Math.min(least,toLine(x,z,[a+by,b,c+by,d])); },Infinity);
  /** Nothing grows on a ledge, over a hole, or where a herd walks. */
  const worn=wornBy(treads.map(one=>one.tread));
  const bare: (readonly [x: number, z: number, wide: number])[]=[...realm.rings.map(([x,z])=>[x,z,2.7] as const),...realm.things.flatMap(({kind,at})=>{ const wide=painter.bares?.[kind]; return wide ? at.map(([x,z,,size=1])=>[x,z,wide*size] as const) : []; })];
  const cover=painter.cover && growCover(painter.cover.map(one=>({...one,where:(x: number,z: number,trail: number)=>nearLedge(realm.ledges,x,z) || worn(x,z) ? 0 : land.grows(x,z)*one.where(x,z,trail)})),height,onTrail,(x,z)=>past(x) && !lets || bare.some(([ax,az,wide])=>Math.hypot(x-ax,z-az)<wide),x=>nearest(x,(west+east)/2),things,phone);
  const cast: Cue[]=[], solid: THREE.Object3D[]=[things,ledges.solid], rooms: Room[]=[], dip=dipping(realm.ledges);
  const eyes=new THREE.Vector3();
  const stage: Stage={realm,group,sky,height,sound,phone,air:dome.air,cast,solid,rooms,glance:(turn,up,aside=0)=>{ world.glance=[turn+aside*Math.min(1,.25+.75*innerWidth/innerHeight),up]; },stroll:(x,z,fast=false)=>{ world.stroll={x,z,fast}; },roll:turn=>{ world.rolled=turn; },
    close(at,from,share) { world.close={at,from,share}; },name(what) { world.names=what; },
    eyes:camera=>world.close?.share ? eyes.copy(camera.position).lerp(world.close.from,world.close.share) : camera.position};
  const live=painter.build?.(stage), events=makeEvents(stage), roof=roofing(group,floor,sound);

  // ---- The ground, a square at a time ----

  const left=holes(realm.ledges), tiles=new Map<string, { mesh: THREE.Mesh; free(): void }>();
  const pictured=painter.ground && makeSoil({...painter,height,ground:painter.ground},phone ? 26 : 40,left[0]);
  const bumps=grain().clone();
  bumps.repeat.setScalar(TILE/6);
  const soil=earth(left);
  function tile(i: number,j: number) {
    const middle=(i+.5)*TILE, trails=realm.trails.map(one=>{
      const shift=nearest((one[0]+one[2])/2,middle)-(one[0]+one[2])/2;
      return [one[0]+shift,one[1],one[2]+shift,one[3]] as [number, number, number, number];
    });
    const one=pictured ? pictured.tile(i,j,trails,shades(i,j)) : makeTile(i,j,{...painter,height},trails,bumps,soil);
    tiles.set(i+","+j,one);
    ground.add(one.mesh);
  }
  /** The dark spots under everything that stands on one square, or near it. */
  function shades(i: number,j: number): Shade[] {
    const x=(i+.5)*TILE, z=(j+.5)*TILE, far=TILE/2+6, all: Shade[]=[];
    const near=(px: number,pz: number)=>Math.abs(px-x)<far && Math.abs(pz-z)<far;
    for (const one of under) if (near(nearest(one.x,x),one.z)) all.push({...one,x:nearest(one.x,x)});
    for (const {at,foot,facing} of crowds) for (const [sx,pz,,size,turn] of at) {
      const px=seenAt(sx,x), cos=Math.cos(facing(turn)), sin=Math.sin(facing(turn));
      if (px!==null && near(px,pz)) for (const one of foot) all.push({x:px+size*(one.x*cos+one.z*sin),z:pz+size*(one.z*cos-one.x*sin),wide:one.wide*size,dark:one.dark});
    }
    return all.concat(cover?.shades(x-far,x+far,z-far,z+far) ?? []);
  }
  /** Build what is missing near the player, nearest first, and let go of what is far. */
  let laidAt=NaN;
  function lay(at: Spot,reach: number,most: number) {
    if (!painter.soil && !pictured) return;
    // Over the end of a round world everything is one whole round further on. What is built comes along.
    const over=length && Math.abs(at.x-laidAt)>length/2 ? length*Math.sign(at.x-laidAt) : 0;
    laidAt=at.x;
    if (over && Number.isInteger(over/TILE)) {
      const built=[...tiles];
      tiles.clear();
      for (const [key,one] of built) {
        const [i,j]=key.split(",").map(Number) as [number, number];
        one.mesh.position.x+=over;
        tiles.set((i+over/TILE)+","+j,one);
      }
    }
    const wanted: [away: number, i: number, j: number][]=[];
    const spread=Math.ceil(reach/TILE), ci=Math.floor(at.x/TILE), cj=Math.floor(at.z/TILE);
    for (let i=ci-spread;i<=ci+spread;i++) for (let j=cj-spread;j<=cj+spread;j++) {
      if (!length && ((i+1)*TILE<west-TILE || i*TILE>east+TILE)) continue;
      if ((j+1)*TILE<north-TILE || j*TILE>south+TILE) continue;
      const away=Math.hypot((i+.5)*TILE-at.x,(j+.5)*TILE-at.z)-TILE*.7;
      if (away<reach) wanted.push([away,i,j]);
    }
    wanted.sort((a,b)=>a[0]-b[0]);
    // Some that are no longer wanted are kept, because players turn back. Nobody can see those.
    const near=new Set(wanted.map(([,i,j])=>i+","+j));
    for (const [key,{mesh}] of tiles) {
      mesh.visible=near.has(key);
      if (mesh.visible) drawPlainly(mesh.geometry,Math.hypot(mesh.position.x-at.x,mesh.position.z-at.z)>PLAINLY);
    }
    for (const [,i,j] of wanted) if (!tiles.has(i+","+j)) {
      if (most--<=0) break;
      tile(i,j);
    }
    if (tiles.size<wanted.length*2+20) return;
    for (const [key,{mesh,free}] of tiles) if (!near.has(key)) {
      free();
      ground.remove(mesh);
      tiles.delete(key);
    }
  }

  /** Where a round world ends, somebody may walk on or not, and that can change while they stand there. The rise hides it. */
  function turnOver({marks}: There,x: number) {
    if (!length || realm.loops) return;
    // Whoever has just come over sees where they came from, until they have gone on a little.
    const way=over(marks), may=way ? way.open : lets && Math.min(x-west,east-x)<60;
    if (may===lets) return;
    lets=may;
    for (const [key,{mesh,free}] of tiles) if (past((Number(key.split(",")[0])+.5)*TILE)) {
      free();
      ground.remove(mesh);
      tiles.delete(key);
    }
    placedAt=null;
    cover?.again(true);
  }

  // ---- Everything that stands on it ----

  let placedAt: Spot | null=null, placedFor=0;
  const matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), where=new THREE.Vector3(), scale=new THREE.Vector3();
  /** `lost(high)` is how far away the haze has taken whatever is no higher than that. */
  function place(at: Spot,reach: number,lost: (high: number) => number) {
    if (placedAt && placedFor===reach && Math.hypot(at.x-placedAt.x,at.z-placedAt.z)<STEP) return;
    placedAt={x:at.x,z:at.z}; placedFor=reach;
    const farthest=lost(Infinity);
    for (const piece of fronts) {
      const {x,z}=piece.userData.middle, there=nearest(x,at.x);
      piece.position.x=there-x;
      piece.visible=Math.hypot(there-at.x,z-at.z)<reach+30 && (lets || there===x);
    }
    for (const one of crowds) {
      const {at: spots,plain,plainFrom,faint,faintFrom,shadeTo,reach: own,small,facing}=one, spread: Bands=[[],[],[],[]], casting: Placed[]=[];
      for (const spot of spots) {
        const x=seenAt(spot[0],at.x);
        if (x===null) continue;
        const away=Math.hypot(x-at.x,spot[1]-at.z), edge=away-own*spot[3]-STEP;
        // The haze lies low, so the top of something tall is seen from farther off than its foot.
        if (away>=small*spot[3] || edge>farthest || edge>lost(height(x,spot[1])+one.tall*spot[3])) continue;
        const band=faint.length && away>faintFrom ? 3 : plain.length && away>(plainFrom ?? PLAIN*Math.min(1,spot[3])) ? 2 : edge<SHADE ? 0 : 1, here: Placed=[x,...spot];
        spread[band].push(here);
        if (shadeTo===undefined ? !band : edge<shadeTo) casting.push(here);
      }
      const [near,rest,far,farther]=spread;
      // Those that cast a shadow come first.
      one.near=casting.length;
      fill(one.parts,[...near,...rest],near.length,spots.length>3,facing);
      fill(plain,far,0,spots.length>3,facing);
      fill(faint,farther,0,spots.length>3,facing);
      fill(one.casts,casting,casting.length,false,facing);
    }
  }
  type Bands=[near: Placed[], rest: Placed[], far: Placed[], farther: Placed[]];
  /** Where it is seen, and then what the server said about it. */
  type Placed=[x: number, ...Crowd["at"][number]];
  function fill(parts: Part[],spots: Placed[],near: number,tinted: boolean,facing: Crowd["facing"]) {
    spots.forEach(([x,sx,z,,size,way],n)=>{
      matrix.compose(where.set(x,height(x,z),z),turn.setFromAxisAngle(up,facing(way)),scale.setScalar(size));
      for (const {mesh,local} of parts) {
        mesh.setMatrixAt(n,part.multiplyMatrices(matrix,local));
        if (tinted) mesh.setColorAt(n,tone.setHSL(speck(Math.round(sx*5),Math.round(z*5)),.1,.86+.12*speck(Math.round(z*5),Math.round(sx*5))));
      }
    });
    // Whatever is behind the player still throws its shadow, if it has one.
    for (const {mesh,herd} of parts) { herd.settle(spots.length,mesh.castShadow ? near : 0); herd.show(sight); }
  }
  const tone=new THREE.Color(), part=new THREE.Matrix4(), sight=makeSight(), beside=new THREE.PerspectiveCamera();

  // ---- Its clock ----

  let phase=NaN;
  const dials: number[]=[], scenes=evenly();
  /** The last view, moved on to this moment. */
  function smooth(there: There,dt: number): There {
    const gap=((there.phase-phase)%1+1.5)%1-.5;
    phase=Number.isNaN(phase) || Math.abs(gap)>.05 ? there.phase : (phase+dt*1000/realm.year+gap*Math.min(1,dt*2)+1)%1;
    const share=1-Math.exp(-dt/.35);
    there.dials.forEach((value,i)=>{ dials[i]=dials[i]==null || Math.abs(value-dials[i])>60 ? value : dials[i]+(value-dials[i])*share; });
    return {...there,phase,dials:[...dials],scenes:scenes(there.scenes,dt)};
  }

  /** Where the creatures are, if they are not where the server has them. */
  let theirs: There["creatures"] | null=null;

  const fog=scene.fog as THREE.Fog, tint=new THREE.Color();
  /** Take the color out of the whole picture, and of nothing that is written over it. */
  function fade(drain: number) {
    const style=renderer.domElement.style, filter=drain>.01 ? "saturate("+(1-.9*drain).toFixed(2)+")" : "";
    if (style.filter!==filter) style.filter=filter;
  }
  function shadowed(much: number) {
    sun.shadow.intensity=much;
    sun.shadow.autoUpdate=much>0;
    // Whatever can have a shadow on it needs a map of them, even an empty one, or the card draws none of it. Whoever wakes up in the dark has no map yet.
    if (!sun.shadow.map) sun.shadow.needsUpdate=true;
  }
  const gaze=new THREE.Vector3(), burns=[lamp.decay,lamp.distance] as const;
  function shine(light: Light,focus: THREE.Vector3,camera: THREE.PerspectiveCamera,lit: boolean) {
    sun.color.set(light.sun);
    sun.intensity=light.strength;
    sun.position.set(...light.from).normalize().multiplyScalar(34).add(focus);
    shadowGap(sun);
    shadowed(light.shadows ?? 1);
    if (light.fillColor===undefined) ambient.color.set(light.sky).lerp(tint.set(0xffffff),.35); else ambient.color.set(light.fillColor);
    ambient.position.set(...light.fillFrom ?? [0,1,0]);
    ambient.groundColor.set(light.bounce);
    ambient.intensity=light.fill;
    fog.color.set(light.horizon);
    [fog.near,fog.far]=light.haze;
    scene.background=fog.color;
    scene.backgroundIntensity=1;
    scene.environmentIntensity=.16*light.fill;
    renderer.toneMappingExposure=1.08;
    breathe(light,dome.air);
    DARK.airDark.value=light.gloom ?? 0;
    // Eyes get used to the dark, and lose its colors. For more than this, there is a lamp to pack.
    [lamp.decay,lamp.distance]=burns;
    if (light.gloom && !lit) {
      lamp.color.set(0xa9c0e6);
      // From behind whoever looks: close to a wall it would burn a spot on it.
      camera.getWorldDirection(gaze);
      lamp.position.copy(focus).addScaledVector(gaze,-2.2);
      lamp.position.y=Math.max(lamp.position.y,focus.y+.7);
      // Eyes are no flame: a trunk right beside them is hardly brighter than one a few steps off.
      lamp.decay=.2; lamp.distance=8;
      lamp.intensity=1.1*light.gloom;
      // Beside a lamp that somebody has lit, there is that one instead.
      if (light.lantern) {
        const {at,strength,color,share}=light.lantern;
        lamp.position.lerp(gaze.set(...at),share);
        lamp.color.lerp(tint.set(color),share);
        for (const [key,to] of [["intensity",strength],["decay",burns[0]],["distance",burns[1]]] as const) lamp[key]+=(to-lamp[key])*share;
      }
    }
    fade(light.drain ?? 0);
    const far=Math.max(180,light.haze[1]*1.4);
    if (camera.far!==far) { camera.far=far; camera.updateProjectionMatrix(); }
  }

  // The least wind there was so far, and how many times harder it blows now.
  let calmest=Infinity, gust=1;
  /** What bends in the wind bends more in a gust, which also takes sunshades. */
  function blow([east,south]: There["wind"],dt: number) {
    const hard=Math.hypot(east,south);
    calmest=Math.min(calmest,hard);
    gust+=((calmest>0 ? hard/calmest : 1)-gust)*Math.min(1,dt*2);
    WIND.blows.value.set(...painter.wind ?? CALM).multiplyScalar(1+.6*(gust-1));
  }

  // Whoever comes stands at the camp first. So the card learns how to draw the ground before that.
  lay(realm.camp,TILE,9);
  group.visible=false;
  const world={
    realm, ground, sky, cast, floor,
    dip:(x: number,z: number)=>rooms.reduce((low,{shelf,wide,high,open})=>open && Math.hypot(x-shelf.x,z-shelf.z)<wide+6 ? Math.min(low,high) : low,dip(x,z)),
    get ledges() { return rooms.length ? [...realm.ledges,...rooms] : realm.ledges; },
    glance:undefined as Painter["gaze"], stroll:undefined as { x: number; z: number; fast: boolean } | undefined, rolled:0, close:undefined as Close | undefined, names:null as string | null,
    /** What the camera must not go through. */
    solid,room:painter.room,
    group,
    show() { calmest=Infinity; gust=1; WIND.blows.value.set(...painter.wind ?? CALM); group.visible=true; placedAt=null; phase=NaN; dials.length=0; cover?.again(); },
    hide() {
      group.visible=false;
      [lamp.decay,lamp.distance]=burns;
      cast.length=world.rolled=0;
      world.close=undefined;
      fade(0);
      breatheHome();
      shadowed(1);
      DARK.airDark.value=0;
      ambient.position.set(0,1,0);
      ambient.color.set(0xdaebff);
      ambient.groundColor.set(0x957150);
    },
    /** Free everything that the graphics card holds of it. What other worlds share is simply sent there again. */
    discard() {
      this.hide();
      scene.remove(group);
      for (const {free} of tiles.values()) free();
      pictured?.free();
      group.traverse(one=>{
        const mesh=one as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const look of [mesh.material ?? []].flat()) {
          for (const value of Object.values(look)) if (value instanceof THREE.Texture) value.dispose();
          for (const {value} of Object.values((look as THREE.ShaderMaterial).uniforms ?? {})) if (value instanceof THREE.Texture) value.dispose();
          look.dispose();
        }
        if (one instanceof THREE.InstancedMesh) one.dispose();
        // Where its bones are is a small picture too.
        if (one instanceof THREE.SkinnedMesh) one.skeleton.dispose();
      });
    },
    move(you: You,there: There,dt: number,pace: number) {
      (theirs ?? there.creatures).forEach(([x,z,up],i)=>{
        const one=creatures[i];
        if (one) one.stroll.step(one.creature.object,{x:nearest(x,you.x),z,up},floor,dt,pace);
      });
    },
    /** Everything near a point that somebody could look at. */
    sights({x,z}: Spot,there: There): Sight[] {
      // Whoever is in a room under the ground sees nothing of what stands on it.
      if (rooms.some(({shelf,wide,open})=>open && Math.hypot(shelf.x-x,shelf.z-z)<wide)) return [];
      const near=(sx: number,sz: number,most: number)=>Math.hypot(sx-x,sz-z)<most, all=cover?.sights(x,z,9) ?? [];
      const add=(what: string,sx: number,sz: number,tall: number,wide: number,most=40,rank=0)=>{ const at=seenAt(sx,x); if (at!==null && near(at,sz,most)) all.push({what,x:at,y:height(at,sz),z:sz,tall,wide,rank}); };
      // A bed with something in it is not left for anybody.
      const sown=(sx: number,sz: number)=>lasting.world===there.id && lasting.all.some(one=>Math.hypot(one.x-sx,one.z-sz)<.1);
      for (const {kind,at,tall,wide} of crowds) for (const [sx,sz,,size] of at) add(kind==="garden-bed" && sown(sx,sz) ? "garden-sown" : kind,sx,sz,tall*size,wide*size,Math.max(40,12*tall*size));
      for (const {is,creature: {object},tall,wide} of creatures) if (near(object.position.x,object.position.z,60)) all.push({what:is,x:object.position.x,y:object.position.y,z:object.position.z,tall,wide,rank:0});
      for (const [what,sx,sz,tall,wide] of [...painter.sights ?? [],...painter.around?.({x,z}) ?? []]) add(what,sx,sz,tall,wide,40+wide,tall<1 ? 1 : 0);
      realm.sources.forEach(([sx,sz],i)=>add(painter.called && !there.full.includes(i) ? "empty-source" : "source",sx,sz,1,1.4));
      for (const [sx,sz] of realm.rings) { add("ring",sx,sz,2.4,5); for (const stone of ringStones) add("ring",sx+stone.x,sz+stone.z,2,1); }
      for (const {foot} of realm.ledges) add("ledge",foot.x,foot.z,3,3);
      for (const {what,box: {min,max}} of pitched) if (max.y-min.y>.4) add(what,(min.x+max.x)/2,(min.z+max.z)/2,max.y-min.y,Math.min(4,max.x-min.x));
      for (const {id,at,range} of realm.places) add("place/"+id,at.x,at.z,6,2*range,160,2);
      const far=painter.sees?.(there) ?? Infinity, seen=all.filter(one=>near(one.x,one.z,far));
      // Half of a world may be out of season.
      return painter.called ? seen.flatMap(one=>{
        const [what,grown]=painter.called!(one.what,one.x,one.z,there) ?? ["",0];
        return grown>0 ? [{...one,what,tall:one.tall*grown,wide:one.wide*grown}] : [];
      }) : seen;
    },
    seat:({ride,place}: Along)=>company.seat(ride,place,creatures[realm.rides[ride]?.which ?? -1]?.stroll.pace ?? 0),
    draw(you: You,raw: There,view: View,focus: THREE.Vector3,camera: THREE.PerspectiveCamera,dt: number,time: number) {
      const there=smooth(raw,dt);
      const now: Now={realm,there,you,view,focus,camera,time:still ? 0 : time,dt,still};
      const light=painter.light(now), reach=light.reach ?? light.haze[1];
      WIND.breeze.value=now.time;
      if (!still) blow(raw.wind,dt);
      shine(light,focus,camera,Boolean(you.gear?.some(one=>one.id==="lamp" && one.on)));
      sky.position.set(camera.position.x,0,camera.position.z);
      turnOver(there,focus.x);
      lay(focus,reach,tiles.size<9 ? 9 : 1);
      // Something small may be seen from close by, and then that is where the camera is.
      if (world.close?.share) comeClose(beside.copy(camera,false),world.close);
      const turned=sight.follow(world.close?.share ? beside : camera);
      if (turned) for (const {parts,plain,faint} of crowds) for (const {herd} of [...parts,...plain,...faint]) herd.show(sight);
      const lost=(high: number)=>light.reach ?? lostAt(light,high);
      place(focus,reach,lost);
      for (const one of stood) {
        const {high=Infinity,wide=20}=one.userData as Partial<Size>;
        one.visible=Math.hypot(nearest(one.position.x,focus.x)-focus.x,one.position.z-focus.z)<Math.max(reach,lost(high))+wide;
      }
      cover?.follow(now,sight,turned);
      const heard=ringHears(you,view);
      rings.forEach(({glow},i)=>{
        const [x,z]=realm.rings[i]!;
        glow.emissiveIntensity=isCold(realm,[x,z]) ? 0 : glowing(Math.hypot(x-focus.x,z-focus.z),heard,now.time);
      });
      sources.forEach((source,i)=>source.show(there.full.includes(i),now));
      // Some have stopped to look at something. Then their clock is behind ours, but not that of one that carries somebody.
      const own=painter.beasts?.(now) ?? now;
      theirs=own===now ? null : own.there.creatures;
      creatures.forEach(({creature,stroll,tall,reaches,lamp},i)=>{
        const {object,move}=creature;
        // Once the haze has taken all of it, it is not drawn. A lamp always counts: with one more or one less, every material would be made anew.
        object.visible=lamp || Math.hypot(object.position.x-focus.x,object.position.z-focus.z)<Math.min(reach+60,lostAt(light,object.position.y+tall+3)+reaches);
        if (object.visible) move?.(theirs?.[i]===there.creatures[i] ? now : own,stroll.pace);
      });
      prints?.follow();
      roof(now,[you,...view.hikers].filter(one=>!one.climb?.how && one.gear?.some(({id,on})=>id==="sunshade" && on)).map(({x,z})=>({x:nearest(x,focus.x),z})));
      const goers=[you,...view.hikers].flatMap(({along})=>along ? [along] : []);
      company.stream((ride,place)=>goers.some(one=>one.ride===ride && one.place===place),now.time,which=>creatures[which]?.stroll.pace ?? 0);
      bag.visible=Boolean(there.fallen);
      if (there.fallen) bag.position.set(there.fallen.x,floor(there.fallen.x,there.fallen.z),there.fallen.z);
      ledges.draw(there,id=>[you,...view.hikers].some(one=>one.climb?.ledge===id && one.climb.throws),dt,now.time);
      cast.length=world.rolled=0;
      world.close=undefined;
      ledges.take(now,stage);
      live?.(now);
      events(now);
    },
  };
  return world;
}

/** Whether somebody near this player is rattling, or a snake is close. */
export const ringHears=(you: You,view: View)=>
  you.role==="snake" || Boolean(view.snakes?.some(snake=>snake.rattled && Math.hypot(snake.x-you.x,snake.z-you.z)<14));

/** How bright the carved lines of a ring are, from this far. */
export const glowing=(away: number,heard: boolean,time: number)=>
  (heard ? 2.2 : .35)*Math.max(0,1-away/(heard ? 26 : 9))*(1+.25*Math.sin(time*(heard ? 9 : 1.6)));

/** How far a creature reaches from where it is, with some room to move. One that no haze touches, or whose size nobody can tell beforehand, can be seen from anywhere. */
function reaching(creature: THREE.Object3D,{min,max}: THREE.Box3) {
  let clear=max.x<min.x;
  creature.traverse(one=>{ if (one instanceof THREE.Mesh) for (const look of [one.material].flat() as THREE.Material[]) clear||=!one.frustumCulled || !("fog" in look) || !look.fog; });
  return clear ? Infinity : 4+1.2*Math.hypot(Math.max(-min.x,max.x),Math.max(-min.z,max.z));
}
function hasLamp(creature: THREE.Object3D) { let lamp=false; creature.traverse(one=>{ lamp||=one instanceof THREE.Light; }); return lamp; }
/** How much room a model takes, for whoever looks at it. What is drawn elsewhere has none of its own, and is as large as a person. */
const room=(box: THREE.Box3)=>box.isEmpty() ? {tall:1.7,wide:1} : {tall:Math.max(.25,box.max.y),wide:Math.max(.25,(box.max.x-box.min.x+box.max.z-box.min.z)/2)};

function crowd(kind: string,at: Crowd["at"],model: Model,parent: THREE.Object3D): Crowd {
  const whole=weld(model()), {far,farther,casts=far,plainFrom,faintFrom=Infinity,shadeTo,fixed}=whole.userData as { far?: THREE.Object3D; farther?: THREE.Object3D; casts?: THREE.Object3D; plainFrom?: number; faintFrom?: number; shadeTo?: number; fixed?: boolean | number };
  whole.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(whole);
  const one: Crowd={at,kind,...room(box),parts:[],plain:[],casts:[],faint:[],plainFrom,faintFrom,shadeTo,near:0,foot:footing(whole),facing:fixed===undefined ? turn=>turn : turn=>Number(fixed===true ? 0 : fixed)*(turn/Math.PI-1),reach:box.isEmpty() ? 0 : Math.max(-box.min.x,box.max.x,-box.min.z,box.max.z),small:TINY*box.getSize(new THREE.Vector3()).length()};
  const many=(meshes: THREE.Object3D[],into: Part[])=>{
    for (const mesh of meshes as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
      const herded=new THREE.InstancedMesh(mesh.geometry,mesh.material,Math.max(1,at.length)), {airy,shadow}=mesh.material.userData as { airy?: boolean; shadow?: THREE.Material };
      let all=0;
      herded.count=0;
      if (at.length>3 && into!==one.casts) herded.setColorAt(0,new THREE.Color(1,1,1));
      herded.name=kind;
      // A simple model throws nearly the same shadow, and is drawn much faster.
      herded.castShadow=mesh.castShadow && into===(far ? one.casts : one.parts);
      herded.receiveShadow=mesh.receiveShadow;
      herded.renderOrder=mesh.renderOrder;
      herded.customDepthMaterial=shadow;
      herded.onBeforeShadow=()=>{ all=herded.count; herded.count=one.near; };
      herded.onAfterShadow=()=>{ herded.count=all; };
      // Only its shadow can be seen, or only the shadows of those that are behind the player.
      if (herded.castShadow) { herded.onBeforeRender=()=>{ all=herded.count; if (into===one.casts || herded.userData.unseen) herded.count=0; }; herded.onAfterRender=()=>{ herded.count=all; }; }
      if (airy || into!==one.parts) herded.raycast=()=>{};
      parent.add(herded);
      into.push({mesh:herded,herd:herd(herded),local:mesh.matrixWorld.clone()});
    }
  };
  many(whole.children,one.parts);
  if (far) many(weld(far).children,one.plain);
  if (farther) many(weld(farther).children,one.faint);
  if (casts) many(weld(casts).children,one.casts);
  return one;
}

/** The dark spots that a model leaves on the ground: one under a trunk or a stone, and several under anything wide. */
function footing(model: THREE.Object3D): Shade[] {
  const spots: [x: number, z: number][]=[], at=new THREE.Vector3();
  model.updateMatrixWorld(true);
  model.traverse(one=>{
    const {geometry,castShadow}=one as THREE.Mesh, corners=geometry?.attributes.position;
    if (corners && castShadow) for (let i=0;i<corners.count;i++) {
      at.fromBufferAttribute(corners,i).applyMatrix4(one.matrixWorld);
      if (at.y>-.25 && at.y<.4) spots.push([at.x,at.z]);
    }
  });
  if (!spots.length) return [];
  const x=spots.reduce((sum,one)=>sum+one[0],0)/spots.length, z=spots.reduce((sum,one)=>sum+one[1],0)/spots.length;
  const wide=Math.sqrt(spots.reduce((sum,one)=>sum+(one[0]-x)**2+(one[1]-z)**2,0)/spots.length);
  if (wide<1.6) return [{x,z,wide:.3+2.1*wide,dark:.78}];
  const cells=new Set(spots.map(([a,b])=>Math.round(a)+","+Math.round(b)));
  return [...cells].slice(0,200).map(key=>{ const [a,b]=key.split(",").map(Number) as [number, number]; return {x:a,z:b,wide:1.25,dark:.5}; });
}

/** The light and the haze of the sky, on the inside of a great ball. */
function makeDome() {
  const air: Air={top:{value:new THREE.Color()},low:{value:new THREE.Color()},haze:{value:new THREE.Vector2()}};
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(150,32,24),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:AIR,
    vertexShader:"varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    // So dark a sky has few colors in it. A little noise hides where one ends and the next begins.
    fragmentShader:`varying vec3 v;${HEAVEN}
      void main(){gl_FragColor=vec4(heaven(normalize(v)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
      }`,
  }));
  mesh.renderOrder=-20;
  mesh.frustumCulled=false;
  return {mesh,air};
}

/** Grit and small stones, for whoever looks down. Both sizes fit a square a whole number of times, so no seam shows. No ground is drawn over a hole. */
const earth=(holes: THREE.Vector3[]): THREE.Material["onBeforeCompile"]=>shader=>{
  shader.uniforms.grain={value:grain()};
  shader.uniforms.hole={value:holes[0] ?? new THREE.Vector3(0,0,-1)};
  shader.vertexShader="varying vec2 groundAt;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ngroundAt=(modelMatrix*vec4(position,1.)).xz;");
  shader.fragmentShader="uniform sampler2D grain;uniform vec3 hole;varying vec2 groundAt;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
    if(distance(groundAt,hole.xy)<hole.z)discard;
    float away=length(vViewPosition),far=smoothstep(8.,46.,away);
    float grit=.5*texture2D(grain,vBumpMapUv*3.).r+.5*mix(texture2D(grain,vBumpMapUv*13.).r,.5,far);
    diffuseColor.rgb*=.5+grit;`)
    // Far off, one pixel holds many bumps, and would show only one of them.
    .replace("#include <normal_fragment_maps>","normal=perturbNormalArb(-vViewPosition,normal,dHdxy_fwd()*(1.-.92*smoothstep(4.,22.,away)),faceDirection);");
};

function makeTile(i: number,j: number,painter: Painter,trails: [number, number, number, number][],bumps: THREE.Texture,soil: THREE.Material["onBeforeCompile"]) {
  const x0=i*TILE, z0=j*TILE;
  const shape=new THREE.PlaneGeometry(TILE,TILE,CELLS,CELLS);
  bothWays(shape,CELLS);
  shape.rotateX(-Math.PI/2);
  const at=shape.attributes.position!, normal=shape.attributes.normal!, side=TILE/CELLS, way=new THREE.Vector3();
  const lies=(x: number,z: number)=>painter.height(x,z)-(painter.under?.(x,z) ?? 0);
  for (let n=0;n<at.count;n++) {
    const x=at.getX(n)+x0+TILE/2, z=at.getZ(n)+z0+TILE/2;
    at.setY(n,lies(x,z));
    // From the world and not from this square, so that no seam shows.
    way.set(lies(x-side,z)-lies(x+side,z),2*side,lies(x,z-side)-lies(x,z+side)).normalize();
    normal.setXYZ(n,way.x,way.y,way.z);
  }
  shape.computeBoundingSphere();
  const near=trails.filter(([a,b,c,d])=>Math.min(a,c)<x0+TILE+3 && Math.max(a,c)>x0-3 && Math.min(b,d)<z0+TILE+3 && Math.max(b,d)>z0-3);
  const dots=new Uint8Array(DOTS*DOTS*4), color=new THREE.Color(), worn=new THREE.Color(painter.trail);
  for (let v=0;v<DOTS;v++) for (let u=0;u<DOTS;u++) {
    // The edge dots of two squares lie on the same line.
    const x=x0+TILE*u/(DOTS-1), z=z0+TILE*(1-v/(DOTS-1)), n=4*(v*DOTS+u);
    painter.soil?.(x,z,color);
    let away=Infinity;
    for (const trail of near) away=Math.min(away,toLine(x,z,trail));
    if (away<2.5) color.lerp(worn,.85*(1-THREE.MathUtils.smoothstep(away+.45*noise(x*.7,z*.7),.6,2)));
    const {r,g,b}=color.clone().convertLinearToSRGB();
    dots[n]=255*Math.min(1,r); dots[n+1]=255*Math.min(1,g); dots[n+2]=255*Math.min(1,b); dots[n+3]=255;
  }
  const map=new THREE.DataTexture(dots,DOTS,DOTS);
  map.colorSpace=THREE.SRGBColorSpace;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.anisotropy=4;
  // The dots stand on the edges of the square, so the picture is a little wider than it.
  map.repeat.setScalar((DOTS-1)/DOTS);
  map.offset.setScalar(.5/DOTS);
  map.needsUpdate=true;
  const look=new THREE.MeshStandardMaterial({map,bumpMap:bumps,bumpScale:1.4,roughness:.95});
  look.onBeforeCompile=soil;
  const mesh=new THREE.Mesh(shape,look);
  mesh.position.set(x0+TILE/2,0,z0+TILE/2);
  mesh.receiveShadow=true;
  return {mesh,free() { shape.dispose(); map.dispose(); look.dispose(); }};
}

/** What a hiker dropped, with a light to find it by. */
function fallenPack() {
  const object=new THREE.Group();
  put(object,lump(.36,31,.2),matte(0xb5593c),0,.24,0).scale.set(1,.8,.75);
  const light=put(object,new THREE.CylinderGeometry(.05,.16,5,10,1,true),new THREE.MeshBasicMaterial({color:0xffd58c,transparent:true,opacity:.4,depthWrite:false,blending:THREE.AdditiveBlending}),0,2.7,0);
  light.castShadow=light.receiveShadow=false;
  return object;
}
