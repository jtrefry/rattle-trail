// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  MIN_X,
  RING,
  STALL,
  MAX_X,
  HOLLOW_LOGS,
  LOGS,
  CABINS,
  MINE,
  RIVER_LOGS,
  RIVER_ROCKS,
  STUMPS,
  TRAILS,
  forestLayout,
  waterSurface,
  inRiver,
  inPond,
  onTrail,
} from "../layout.ts";
import { makeWorldMaps, mulberry32, skyLight, standardSurface } from "./maps.ts";

import { createAnimal } from "procedural-animals";
import { cellarRoom, trapdoor } from "./cellar.ts";
import { logWalls, sawnPine } from "./timber.ts";
import { buildMine, torchModel } from "./underground.ts";
import { MINES, mineAt, mineFloor, veinAt } from "../mines.ts";
import { underfoot } from "./worlds/painter.ts";
import { partLeaves } from "./part.ts";
import { bank, groundBeyond, growBeyond } from "./edge.ts";
import { diggable, pitHeight } from "./worlds/valley/pit.ts";
import type { Mine } from "../mines.ts";
import { cookstove } from "./range.ts";
import { makePick } from "./pickaxe.ts";
import { addWildlife, addWildflowers } from "./scenery.ts";
import type { Animal } from "procedural-animals";
import type { View, You } from "./api.ts";
import type { WorldMaps } from "./maps.ts";
import type { BuiltMine } from "./underground.ts";
import { trailTime } from "./clock.ts";
import type { Point, Spot as Plant } from "../layout.ts";

/** Many copies of one plant or stone. */
type Instances = THREE.InstancedMesh;

/** What the parts of the forest that move need for each frame. */
interface ForestState {
  /** Waits until the graphics card can draw something. */
  ready(object: THREE.Object3D): Promise<unknown>;
  water: THREE.Group;
  frogs: Frog[];
  grassShader: { uniforms: THREE.WebGLProgramParametersWithUniforms["uniforms"] | null };
  wildlife: ReturnType<typeof addWildlife>;
  observer: You;
  others: View["hikers"];
  fish: View["fish"];
  lastFrame?: number;
}

interface Frog extends Point {
  y: number;
  heading: number;
  scene: THREE.Object3D;
  seed: number;
  animal?: Animal;
  loading?: boolean;
}

const width = MAX_X - MIN_X;
const centerX = (MIN_X + MAX_X) / 2;
const dummy = new THREE.Object3D();
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function groundHeight(x: number, z: number) {
  if (underfoot.height) return underfoot.height(x,z);
  const ground = naturalHeight(x,z);
  return pitHeight(x,z,ground) ?? ground;
}

/** The ground as it was before anybody dug in it. */
export function naturalHeight(x: number, z: number) {
  if (x < MIN_X - 100) return z<0 && mineAt(x) ? mineFloor(mineAt(x)!,x,z) : 0;
  return valleyHeight(x,z) + bank(x,z);
}

function valleyHeight(x: number, z: number) {
  if (MINES.some(m => Math.abs(x-m.x)<2.6 && Math.abs(z-m.z)<3)) return 0;
  if (inRiver(x, z)) return -0.62;
  if (Math.hypot(x - 20, z - 58) < 5.6) return -0.38;
  if (Math.hypot(x - 50, z - 18) < 3.7) return -0.32;
  if (Math.hypot(x - 28, z - 30) < 3.2) return -0.3;
  let height = Math.sin(x * 0.17) * Math.cos(z * 0.12) * 0.34;
  height += Math.sin((x + z) * 0.05) * 0.22;
  height += Math.sin(x * 0.41) * Math.sin(z * 0.37) * 0.08;
  // The original cliff tops out at the edge of the old map.
  if (x > 68) height += Math.max(0, Math.min(x - 68, 12, (104 - x) / 2)) * 0.72;
  const foothills = THREE.MathUtils.smoothstep(Math.abs(x - 40), 40, 62);
  height += foothills * (1.4 * Math.sin(x * 0.11 + z * 0.08) + 0.7 * Math.cos(z * 0.24));
  if (nearCave(x, z)) height += 1.6;
  const bank = Math.abs(x - 40) - 5;
  if (bank < 2) {
    const shore = -0.23 + 0.09*Math.sin(z*1.7) + 0.03*Math.cos(z*4);
    height = THREE.MathUtils.lerp(shore,height,THREE.MathUtils.smoothstep(bank,0,2));
  }
  return height;
}

export function inCave(x: number, z: number) {
  return Math.hypot(x - 14, z - 28) < 3.2 || Math.hypot(x - 48, z - 8) < 3.2 || Math.hypot(x - 70, z - 54) < 3.2;
}

function nearCave(x: number, z: number) {
  return Math.hypot(x - 14, z - 28) < 2.2 || Math.hypot(x - 48, z - 8) < 2.2 || Math.hypot(x - 70, z - 54) < 2.4;
}

function finishInstances(mesh: THREE.InstancedMesh) {
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
}

function addCameraTrunks(scene: THREE.Object3D, pines: Plant[], oaks: Plant[]) {
  const mesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1, 1, 1, 8),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    Math.max(pines.length + oaks.length, 1),
  );
  let index = 0;
  const place = (spot: Plant, radius: number, height: number) => {
    const y = groundHeight(spot.x, spot.z);
    dummy.position.set(spot.x, y + (height * spot.scale) / 2, spot.z);
    dummy.scale.set(radius * spot.scale, height * spot.scale, radius * spot.scale);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    index += 1;
  };
  pines.forEach((spot) => place(spot, 0.32, 5.6));
  oaks.forEach((spot) => place(spot, 0.36, 4.4));
  mesh.name = "camera-trunks";
  mesh.userData.cameraBlock = true;
  mesh.frustumCulled = false;
  finishInstances(mesh);
  scene.add(mesh);
}

function mergeParts(parts: THREE.BufferGeometry[]) {
  return mergeGeometries(parts.map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry)), false);
}

const SPRING_SKY = 0xffe5bf;

function terrainColor(x: number, z: number) {
  if (inRiver(x, z) || inPond(x, z)) return new THREE.Color(0x91a59b);
  if (Math.abs(Math.abs(x - 40) - 5) < 1.5) return new THREE.Color(0xc69d68);
  if (x > 70 && x < 82) return new THREE.Color(0xb5a595);
  const light = 0.48 + 0.23 * Math.sin(0.67 * x + 0.42 * z)
    + 0.16 * Math.cos(0.32 * x - 0.74 * z) + 0.12 * Math.cos(2.21 * x + z);
  return new THREE.Color(0x9daeb0).lerp(new THREE.Color(0xffe4a8), light);
}

/** `ready` waits until the graphics card can draw something. */
export function createForest(scene: THREE.Scene, renderer: THREE.WebGLRenderer, ready: ForestState["ready"]) {
  const maps = makeWorldMaps();
  const depths = new Map<Mine, BuiltMine>();
  const lights = Array.from({length:4}, () => {
    const light = new THREE.PointLight(0xffb664,0,15,1.75);
    scene.add(light);
    return light;
  });
  let active: BuiltMine | undefined;
  const surface = new THREE.Group();
  scene.add(surface);
  const sky = skyLight(renderer, scene);

  const terrain = buildTerrain(maps);
  surface.add(terrain);
  const water = buildWater(maps);
  surface.add(water);
  const { grassShader, stands, flowers } = addForest(surface, maps);
  const cabins = addBuildings(surface, maps);
  const frogs = addAmbiance(surface,maps);
  addCliffDressing(surface, maps);

  const state = {
    ready,
    water,
    frogs,
    grassShader,
    wildlife: addWildlife(surface, groundHeight, MIN_X, MAX_X),
  } as ForestState;
  scene.fog!.color.set(SPRING_SKY);
  return {
    terrain, cabins, maps, lights, frogs, flowers,
    /** Where the bluebirds are now. */
    birds:state.wildlife.flock,
    cellar:cellarRoom(sawnPine(0xaf906e),standardSurface(maps.rock,{color:0x968d81})),
    get pickTarget() { return active?.group || terrain; },
    /** Work out the light of the sky again, for a graphics card that has forgotten it. */
    shine: sky.shine,
    surface,
    tick(frame: number) {
      tickForest(state, frame);
      for (const c of cabins) {
        const cooking=(p: Pick<You, "x" | "z" | "kit">)=>p.kit?.cooking!>trailTime() && Math.abs(p.x-c.x)<2.1 && Math.abs(p.z-c.z)<1.75;
        c.range(cooking(state.observer) || state.others.some(cooking),frame);
      }
    },
    /** Light one lantern outside, where it hangs. It goes out with the next view. */
    lantern(at: THREE.Vector3) {
      if (active) return;
      const light=lights[0]!;
      light.position.copy(at);
      light.color.setHex(0xffb664);
      light.intensity=4.5;
    },
    /** Turn a mine's lamps down to a share of their light. */
    dimLamps(share: number) {
      if (!active) return;
      for (const light of lights) light.intensity = light.userData.full*share;
      active.lamp.color.setHex(0xffcc78).multiplyScalar(share);
    },
    paintInterior(you: You, view: View) {
      state.observer = you;
      state.others=view.hikers || [];
      state.fish=view.fish;
      const mine = mineAt(you.x);
      surface.visible = !mine && !you.there;
      scene.background=mine ? scene.fog!.color : sky.cube;
      if (mine && !depths.has(mine)) {
        const depth = buildMine(mine,maps,makeVein);
        depths.set(mine,depth);
        scene.add(depth.group);
      }
      active = depths.get(mine!);
      for (const depth of depths.values()) depth.group.visible = depth === active;
      const player = new THREE.Vector3(you.x,groundHeight(you.x,you.z)+1.3,you.z);
      if (active) {
        active.animate(performance.now()/1000);
        for (const {id,stones} of active.mouths) {
          const shaken=view.dust?.includes(id);
          stones.forEach((rock,i)=>{
            rock.position.y=rock.userData.rest+(shaken ? .092*Math.abs(Math.sin(performance.now()*.014+i)) : 0);
          });
        }
      }
      if (active) active.lamps.sort((a,b) => a.distanceToSquared(player)-b.distanceToSquared(player));
      lights.forEach((light,i) => {
        light.intensity = active ? 16 : 0;
        if (active) {
          const at=active.lamps[i]!;
          const bridge=at.z<-37 && at.z>-46;
          light.color.setHex(at.glow || (bridge && at.z<-42 ? 0x6fcde8 : 0xffb664));
          if(bridge || at.glow) light.intensity=at.glow ? 62 : 29;
        }
        light.userData.full = light.intensity;
        if (active) light.position.copy(active.lamps[i]!);
      });
      paintInterior(scene,you,view,active);
      // Leave room for the follow camera and the sun's shadow footprint.
      for (const stand of stands) {
        const bounds = stand.boundingBox!, far = stand.parent?.name === "grass" ? 30 : 62;
        stand.visible = !you || (you.x > bounds.min.x - 110 && you.x < bounds.max.x + 110
          && you.z > bounds.min.z - far && you.z < bounds.max.z + far);
      }
    },
  };
}

// Bake the union of the trail segments into the terrain. The rounded ends
// meet at bends without extra surfaces, depth fighting or texture restarts.
function groundMasks(geometry: THREE.PlaneGeometry) {
  const positions = geometry.attributes.position;
  const { widthSegments: cols, heightSegments: rows } = geometry.parameters;
  const masks = new Float32Array(positions.count * 2);
  const visit = (x0: number, z0: number, x1: number, z1: number, fn: (i: number, x: number, z: number) => void) => {
    const left = Math.max(0, Math.floor((x0 - MIN_X) * cols / width));
    const right = Math.min(cols, Math.ceil((x1 - MIN_X) * cols / width));
    const top = Math.max(0, Math.floor(z0 * rows / 80));
    const bottom = Math.min(rows, Math.ceil(z1 * rows / 80));
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        const i = row * (cols + 1) + col;
        fn(2 * i, positions.getX(i) + centerX, positions.getZ(i) + 40);
      }
    }
  };
  for (const [x0, z0, x1, z1] of TRAILS) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len2 = dx * dx + dz * dz || 1;
    visit(Math.min(x0, x1) - 2, Math.min(z0, z1) - 2, Math.max(x0, x1) + 2, Math.max(z0, z1) + 2,
      (i: number, x: number, z: number) => {
        if (inRiver(x, z) || inPond(x, z)) return;
        const t = THREE.MathUtils.clamp(((x - x0) * dx + (z - z0) * dz) / len2, 0, 1);
        const distance = Math.hypot(x - x0 - t * dx, z - z0 - t * dz);
        const wear = 0.13 * Math.sin(x * 2.6 + z) + 0.08 * Math.cos(x + z * 4.7);
        masks[i] = Math.max(masks[i], 1 - THREE.MathUtils.smoothstep(distance + wear, 0.5, 1.42));
      });
  }
  const shade = ({ x, z }: Point, radius: number, depth: number) => {
    visit(x - radius, z - radius, x + radius, z + radius, (i: number, px: number, pz: number) => {
      const d = Math.hypot(px - x, pz - z) / radius;
      const occlusion = depth * (1 - THREE.MathUtils.smoothstep(d, 0.16, 1));
      masks[i + 1] = Math.max(masks[i + 1], occlusion);
    });
  };
  const { pines, oaks, rocks, brush } = forestLayout();
  for (const tree of [...pines, ...oaks]) shade(tree, 1.35 * tree.scale, 0.84);
  for (const stone of rocks) shade(stone, 1.62, 0.73);
  for (const plant of brush) shade(plant, 0.72 * plant.scale, 0.48);
  for (const stump of STUMPS) shade(stump, 1, 0.7);
  geometry.setAttribute("groundMasks", new THREE.BufferAttribute(masks, 2));
}

function buildTerrain(maps: WorldMaps) {
  const geometry = new THREE.PlaneGeometry(width, 80, Math.ceil(width * 2.5), 200);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const uvs = geometry.attributes.uv;
  groundMasks(geometry);
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i) + centerX;
    const z = positions.getZ(i) + 40;
    const home = CABINS.find(c=>Math.abs(x-c.x)<2.4 && z-c.z> -2 && z-c.z<3.1);
    positions.setY(i,home ? groundHeight(home.x,home.z)-.035 : groundHeight(x,z));
    uvs.setXY(i, x / 4.2 + 0.1 * Math.sin(z * 0.76), z / 4.2 + 0.08 * Math.sin(x));
    terrainColor(x, z).toArray(colors, i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = standardSurface(maps.ground, { vertexColors: true, bumpScale: 0.12 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.trailMap = { value: maps.dirt.map };
    shader.vertexShader = `attribute vec2 groundMasks;
      varying vec2 vGroundMasks;
      ${shader.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>
        vGroundMasks = groundMasks;`);
    shader.fragmentShader = `uniform sampler2D trailMap;
      varying vec2 vGroundMasks;
      ${shader.fragmentShader}`.replace("#include <color_fragment>", `#include <color_fragment>
        vec3 pathColor = texture2D(trailMap, vMapUv * 0.78).rgb;
        float wear = smoothstep(0.08, 0.95, vGroundMasks.x + (pathColor.g - 0.2) * 0.84);
        diffuseColor.rgb = mix(diffuseColor.rgb, pathColor * vec3(0.85,0.74,0.63), wear);
        diffuseColor.rgb *= 1.0 - vGroundMasks.y;`);
    diggable(shader);
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(centerX, 0, 40);
  mesh.receiveShadow = true;
  mesh.name = "terrain";
  const all = new THREE.Group();
  all.add(mesh, groundBeyond(material, groundHeight, terrainColor));
  return all;
}

/** The edge of a pond. It is never inside the circle that fish swim in and hikers wade in, with room for a fish's head. */
function pondShape(kind: number, radius: number) {
  const shape = new THREE.Shape();
  const points = 36;
  for (let i = 0; i <= points; i += 1) {
    const a = (i / points) * Math.PI * 2;
    const r = radius + 0.42 + 0.12 * Math.sin(a * (kind + 2)) + 0.06 * Math.cos(a * 5);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  return new THREE.ShapeGeometry(shape, 10);
}

function buildWater(maps: WorldMaps) {
  const group = new THREE.Group();
  group.name = "water";
  const riverMat = standardSurface(maps.water, {
    bumpScale: 0.19,
    roughness: 0.26,
    metalness: 0.08,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    envMapIntensity: 1.25,
    color: 0x72c8be,
  });
  riverMat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float edge = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
      diffuseColor.a = mix(0.48,0.96,edge * edge);
      #include <opaque_fragment>`);
  };
  const pondMat = riverMat.clone();
  pondMat.onBeforeCompile = riverMat.onBeforeCompile;
  pondMat.opacity = 0.48;
  pondMat.roughness = 0.28;
  // It comes from past the edge of the map, and goes on past the other.
  const river = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 124, 12, 74), riverMat);
  const uv = river.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 6 * 124 / 80);
  river.rotation.x = -Math.PI / 2;
  river.position.set(40, -0.18, 40);
  river.name = "river";
  river.receiveShadow = true;
  group.add(river);
  const bed = new THREE.Mesh(
    new THREE.PlaneGeometry(9.4, 124, 8, 24),
    standardSurface(maps.rock, { color: 0x9baea2, bumpScale: 0.14 }),
  );
  bed.rotation.x = -Math.PI / 2;
  bed.position.set(40, -0.58, 40);
  bed.receiveShadow = true;
  group.add(bed);

  const ponds = [
    { x: 20, z: 58, r: 5.6, kind: 0, y: -0.08 },
    { x: 50, z: 18, r: 3.7, kind: 1, y: -0.08 },
    { x: 28, z: 30, r: 3.2, kind: 2, y: -0.08 },
  ];
  ponds.forEach((pond, index) => {
    const mesh = new THREE.Mesh(pondShape(pond.kind, pond.r), pondMat);
    const uv = mesh.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 12, uv.getY(i) / 12);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pond.x, pond.y, pond.z);
    mesh.name = `pond-${index}`;
    group.add(mesh);
    const mud = new THREE.Mesh(
      new THREE.RingGeometry(pond.r * 0.9, pond.r + 1.1, 32),
      standardSurface(maps.dirt, { color: 0x4a3a28, bumpScale: 0.12 }),
    );
    mud.rotation.x = -Math.PI / 2;
    mud.position.set(pond.x, groundHeight(pond.x, pond.z) + 0.03, pond.z);
    mud.receiveShadow = true;
    group.add(mud);
  });
  return group;
}

function displaceTrunk(geometry: THREE.BufferGeometry, amount: number) {
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 1 + Math.sin(y * 3.1 + x * 8) * amount + Math.cos(z * 7 + y * 2.2) * amount * 0.6;
    pos.setXYZ(i, x * n, y, z * n);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function trunkRoots(radius: number) {
  const roots = [];
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.4;
    const spread = radius * (1.75 + 0.6 * Math.sin(i * 3.7));
    const root = new THREE.CylinderGeometry(0.035, radius * 0.58, 1, 5, 1, true);
    const pos = root.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const t = pos.getY(j) + 0.5;
      pos.setXYZ(j, radius * 0.56 + spread * t, 0.43 - 0.73 * t - pos.getX(j), pos.getZ(j));
    }
    root.rotateY(angle);
    root.computeVertexNormals();
    roots.push(root);
  }
  return roots;
}

function treeTrunkGeometry() {
  const trunk = displaceTrunk(new THREE.CylinderGeometry(0.036, 0.235, 7.6, 11, 9), 0.095);
  trunk.translate(0, 3.35, 0);
  return mergeParts([trunk, ...trunkRoots(0.225)]);
}

// Layer curved, intersecting foliage around a solid stem. Cut off the
// photographed lower trunk where the real bark and roots take over.
function foliageLayers(column: number, w: number, h: number, base: number, tree: boolean) {
  const layers = [];
  for (let i=0; i<3; i++) {
    const sheet = new THREE.PlaneGeometry(w, h, 6, 4);
    const pos = sheet.attributes.position;
    const uv = sheet.attributes.uv;
    for (let v=0; v<pos.count; v++) {
      const edge = Math.abs(uv.getX(v) - 0.5) * 2;
      const level = uv.getY(v);
      const lower = tree ? [0.084,0.265,0.238][column]! : 0.028;
      const shift = tree ? [-0.014,0.005,0.005][column]! : 0;
      uv.setXY(v,(column + 0.022 + uv.getX(v)*0.956)/3 + shift,lower+level*(0.998-lower));
      pos.setXYZ(v,pos.getX(v),base + level*h - edge * h * 0.06,
        edge*edge*w*0.105 * (i===1 ? -1 : 1));
    }
    sheet.rotateY(i*Math.PI/3);
    sheet.computeVertexNormals();
    layers.push(sheet);
  }
  return mergeParts(layers);
}

function plantLayers(scene: THREE.Object3D, stands: THREE.InstancedMesh[], plants: Plant[], map: THREE.Texture, column: number, w: number, h: number, base: number, tree: boolean) {
  if (!plants.length) return;
  const material = new THREE.MeshLambertMaterial({
    map, side: THREE.DoubleSide, alphaTest:0.4,
    emissive:0xffffff, emissiveMap:map, emissiveIntensity:tree ? 0.25 : 0.19,
  });
  const mesh = new THREE.InstancedMesh(foliageLayers(column,w,h,base,tree), partLeaves(material), plants.length);
  const color = new THREE.Color();
  plants.forEach(({ x,z,kind,scale },i) => {
    dummy.position.set(x,groundHeight(x,z),z);
    dummy.rotation.set(0,x*2.4,0);
    dummy.scale.set(scale,scale*(0.94+0.12*Math.sin(z)),scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
    mesh.setColorAt(i,color.set(0xa9c7c1).lerp(new THREE.Color(0xffda8b),kind));
  });
  mesh.castShadow = tree;
  mesh.receiveShadow = true;
  addSections(scene,stands,mesh);
}

function rockGeometry(seed: number) {
  const geometry = new THREE.IcosahedronGeometry(0.72, 2);
  const phase = seed * 2.718;
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // A nonindexed icosahedron repeats each corner. Keep all copies together.
    const n = 0.98 + 0.14 * Math.sin(x * 6 + z * 4 + phase) + 0.08 * Math.cos(y * 8 - phase);
    pos.setXYZ(i, x * n + y * 0.16, Math.min(y * n, 0.54 + x * 0.16) * 0.82, z * n);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function logGeometry(hollow: boolean,inner=false) {
  const radius=inner ? .223 : .365;
  const geometry = new THREE.CylinderGeometry(radius,radius+.025,2.6,18,6,hollow);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const n = 1 + Math.sin(y * 2.4) * 0.05;
    pos.setX(i, pos.getX(i) * n + Math.sin(y * 1.4) * 0.03);
    pos.setZ(i, pos.getZ(i) * n + Math.cos(y * 1.1) * 0.025);
  }
  geometry.computeVertexNormals();
  geometry.rotateZ(Math.PI / 2);
  return geometry;
}

function stumpGeometry() {
  const parts = [];
  const body = displaceTrunk(new THREE.CylinderGeometry(0.28, 0.4, 0.58, 12, 3), 0.05);
  parts.push(body);
  for (let i = 0; i < 5; i += 1) {
    const root = new THREE.CylinderGeometry(0.05, 0.09, 0.42, 5);
    root.rotateZ(1.15);
    root.rotateY(i * 1.25);
    root.translate(Math.cos(i * 1.25) * 0.28, -0.18, Math.sin(i * 1.25) * 0.28);
    parts.push(root);
  }
  return mergeParts(parts);
}

// Use solid tapered leaves instead of fine alpha-tested lines that disappear
// into dots at the follow camera's viewing distance.
function foliageGeometry(kind: string) {
  const rand = mulberry32(kind === "grass" ? 804 : kind === "fern" ? 805 : 806);
  const positions: number[] = [];
  const colors: number[] = [];
  const indices = [];
  const low = new THREE.Color(0x364823);
  const high = new THREE.Color(kind === "grass" ? 0xa7bb5e : 0x88b24d);
  const tint = new THREE.Color();
  const count = kind === "grass" ? 9 : 13;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4 + rand() * 0.35;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const length = 0.48 + rand() * 0.65;
    const reach = (kind === "grass" ? 0.23 : 0.62) * length;
    const h = (kind === "grass" ? 0.37 : 0.73) * (1.32 - 0.59 * length);
    const vertex = (t: number, w: number, elevation = 0) => {
      const d = reach * (0.1 + 0.9 * t * t);
      const y = h * t * (1.85 - t) - 0.045 + elevation;
      positions.push(d * cos - w * sin, y, d * sin + w * cos);
      tint.copy(low).lerp(high, t * (0.72 + 0.28 * rand()));
      colors.push(tint.r, tint.g, tint.b);
      return positions.length / 3 - 1;
    };
    const segments = kind === "grass" ? 2 : 6;
    const radius = kind === "grass" ? 0.022 : kind === "fern" ? 0.011 : 0.098;
    for (let part = 0; part < segments; part++) {
      const t = part / segments;
      const span = kind === "broad" ? radius * (0.13 + Math.sin(Math.PI * t)) : radius * (1 - 0.6 * t);
      const a = vertex(t, -span);
      vertex(t, span);
      indices.push(a, a + 1, a + 2);
      if (part < segments - 1) indices.push(a + 1, a + 3, a + 2);
    }
    vertex(1, 0);
    if (kind !== "fern") continue;
    for (let j = 0; j < 8; j++) {
      const t = 0.27 + j * 0.084;
      for (const side of [-1, 1]) {
        const spread = side * 0.128 * Math.sin(t * Math.PI);
        const a = vertex(t, 0);
        vertex(t + 0.06, spread * 0.53, 0.02);
        vertex(t + 0.11, spread, 0.016);
        vertex(t + 0.084, 0);
        indices.push(a, a + 1, a + 2, a, a + 2, a + 3);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Bound each stand separately so distant trees also leave the shadow pass.
function addSections(scene: THREE.Object3D, sections: Instances[], source: Instances) {
  const stands = new Map<string, number[]>();
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  for (let i = 0; i < source.count; i++) {
    source.getMatrixAt(i, matrix);
    // What grows past the edge stands by itself, so that it costs nothing to whoever looks the other way.
    const z = matrix.elements[14]!, side = z < 0 ? "north" : z > 80 ? "south" : "";
    const key = `${Math.floor((matrix.elements[12]! - MIN_X) / (side ? 80 : 32))} ${side}`;
    if (!stands.has(key)) stands.set(key, []);
    stands.get(key)!.push(i);
  }
  const group = new THREE.Group();
  group.name = source.name;
  for (const indices of stands.values()) {
    const stand = new THREE.InstancedMesh(source.geometry, source.material, indices.length);
    indices.forEach((index, i) => {
      source.getMatrixAt(index, matrix);
      stand.setMatrixAt(i, matrix);
      if (source.instanceColor) {
        source.getColorAt(index, color);
        stand.setColorAt(i, color);
      }
    });
    stand.castShadow = source.castShadow;
    stand.receiveShadow = source.receiveShadow;
    finishInstances(stand);
    group.add(stand);
    sections.push(stand);
  }
  scene.add(group);
}

/** Every tree of the valley, for whoever looks for a clear view. */
let standing: Plant[] = [];
/** How far the nearest trunk is from the straight way between two places. */
export const nearestTrunk = (x: number, z: number, toX: number, toZ: number) => {
  const dx = toX - x, dz = toZ - z, long = dx * dx + dz * dz || 1;
  return standing.reduce((least, tree) => {
    const part = Math.max(0, Math.min(1, ((tree.x - x) * dx + (tree.z - z) * dz) / long));
    return Math.min(least, Math.hypot(tree.x - x - part * dx, tree.z - z - part * dz));
  }, Infinity);
};

function addForest(scene: THREE.Object3D, maps: WorldMaps) {
  const layout = forestLayout(), beyond = growBeyond(), { rocks, brush, grass } = layout;
  const pines = [...layout.pines, ...beyond.pines], oaks = [...layout.oaks, ...beyond.oaks];
  const stands: THREE.InstancedMesh[] = [];
  const tint = new THREE.Color();
  const bark = partLeaves(standardSurface(maps.bark, { bumpScale: 0.18 }),"limb");
  const trees = standing = [...pines, ...oaks];
  const trunks = new THREE.InstancedMesh(treeTrunkGeometry(),bark,trees.length);
  trees.forEach(({x,z,kind,scale},i) => {
    dummy.position.set(x,groundHeight(x,z),z);
    dummy.rotation.set(0,x*2.4,0);
    dummy.scale.set(scale,scale,scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i,dummy.matrix);
    trunks.setColorAt(i,tint.set(0x968779).lerp(new THREE.Color(0xffdfbd),kind));
  });
  trunks.castShadow = trunks.receiveShadow = true;
  addSections(scene,stands,trunks);
  plantLayers(scene,stands,pines.filter(p => p.kind < 0.38),maps.trees,0,4.6,9.8,0.72,true);
  plantLayers(scene,stands,pines.filter(p => p.kind >= 0.38),maps.trees,1,4.9,8.5,2.6,true);
  plantLayers(scene,stands,oaks,maps.trees,2,3.3,6.9,1.75,true);
  addCameraTrunks(scene, pines, oaks);

  const rockMesh = new THREE.InstancedMesh(
    rockGeometry(17),
    standardSurface(maps.rock, { bumpScale: 0.2 }),
    Math.max(rocks.length, 1),
  );
  rocks.forEach((spot, index) => {
    dummy.position.set(spot.x, groundHeight(spot.x, spot.z) + 0.22, spot.z);
    dummy.scale.set(0.7 + spot.kind, 0.62 + 0.21 * spot.scale, 1.28);
    dummy.rotation.set(0.11, spot.scale * 8, 0.16);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(index, dummy.matrix);
  });
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  rockMesh.userData.cameraBlock = true;
  finishInstances(rockMesh);
  scene.add(rockMesh);

  const clearOfCabins = (p: Point)=>!CABINS.some(c=>Math.abs(p.x-c.x)<2.8 && p.z-c.z> -2.3 && p.z-c.z<3.35);
  // By the ring, where people stand and look about, the edge of the valley grows over. A bush is in nobody's way.
  const hedge = mulberry32(1187);
  const edge = Array.from({length:34},(_,i)=>({x:MIN_X+.35+1.1*hedge()*hedge(),z:RING.z-19+38*(i+hedge())/34,kind:hedge(),scale:1.5+1.1*hedge()}));
  const shrubs = [...beyond.bushes, ...brush.filter(p => !inPond(p.x,p.z) && clearOfCabins(p)),...edge.filter(p => Math.abs(p.z-STALL.z)>1.9)];
  plantLayers(scene,stands,shrubs.filter(p => p.kind < 0.6),maps.understory,0,1.35,0.86,-0.07,false);
  plantLayers(scene,stands,shrubs.filter(p => p.kind >= 0.6),maps.understory,2,1.24,0.97,-0.05,false);
  const brushMaterial = partLeaves(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  {
    const kind = "fern";
    const plants = shrubs.filter((spot) => spot.kind < 0.56);
    const brushMesh = new THREE.InstancedMesh(foliageGeometry(kind), brushMaterial, plants.length);
    plants.forEach((spot, index) => {
      dummy.position.set(spot.x, groundHeight(spot.x, spot.z), spot.z);
      dummy.scale.set(spot.scale * 1.2, spot.scale * (0.66 + spot.kind * 0.58), spot.scale);
      dummy.rotation.set(0, spot.x * 2.32, 0);
      dummy.updateMatrix();
      brushMesh.setMatrixAt(index, dummy.matrix);
      brushMesh.setColorAt(index, tint.set(index % 3 ? 0xbfd8b7 : 0xe5c573));
    });
    brushMesh.receiveShadow = true;
    addSections(scene, stands, brushMesh);
  }

  const extraGrass: Plant[] = [];
  const rand = mulberry32(404);
  for (let i = 0; i < width * 55; i += 1) {
    extraGrass.push({
      x: MIN_X + 1 + rand() * (width - 2),
      z: 1 + rand() * 78,
      kind: rand(),
      scale: 0.55 + rand() * 0.8,
    });
  }
  const blades = grass.concat(extraGrass, beyond.grass).filter((spot) => (
    clearOfCabins(spot) && !inRiver(spot.x, spot.z) && !inPond(spot.x, spot.z)
    && !onTrail(spot.x, spot.z)
    && Math.hypot(spot.x - MINE.x, spot.z - MINE.z) > 6.4
    && !(Math.abs(spot.x - MINE.x) < 3.4 && spot.z > MINE.z - 3.4 && spot.z < MINE.z + 4.2)
  ));

  const grassMesh = new THREE.InstancedMesh(
    foliageGeometry("grass"),
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    blades.length,
  );
  const flowers = addWildflowers(scene, blades, groundHeight);
  blades.forEach((spot, index) => {
    dummy.position.set(spot.x, groundHeight(spot.x, spot.z), spot.z);
    dummy.scale.set(1, spot.scale, 1);
    dummy.rotation.set(0.04, spot.kind * 6, 0.03);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(index, dummy.matrix);
    grassMesh.setColorAt(index, tint.set(spot.kind > 0.7 ? 0xffdc97 : 0xcfe3ca));
  });
  const grassShader: ForestState["grassShader"] = { uniforms: null };
  grassMesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uWind = { value: reduceMotion ? 0 : 1 };
    grassShader.uniforms = shader.uniforms;
    shader.vertexShader = `uniform float uTime;\nuniform float uWind;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        float blade = max(transformed.y, 0.0);
        float breeze = uWind * 0.34;
        transformed.x += sin(uTime * 1.8 + instPos.x * 0.65 + instPos.z * 0.4) * breeze * blade;
        transformed.z += cos(uTime * 1.35 + instPos.z * 0.55) * breeze * 0.55 * blade;
      #endif`,
    );
  };
  grassMesh.material.customProgramCacheKey = () => "trail-grass-wind";
  grassMesh.name = "grass";
  grassMesh.receiveShadow = true;
  addSections(scene, stands, grassMesh);

  const riverRockMat = standardSurface(maps.rock, { bumpScale: 0.16, color: 0xb0aa9c });
  for (const rock of RIVER_ROCKS) {
    const mesh = new THREE.Mesh(rockGeometry(rock.z), riverRockMat);
    mesh.position.set(rock.x, -0.08, rock.z);
    mesh.scale.set(1.15, 0.55, 0.95);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  const pebbleRand = mulberry32(77);
  const pebbles = new THREE.InstancedMesh(rockGeometry(90),
    standardSurface(maps.rock, { bumpScale: 0.12 }), 84);
  for (let i = 0; i < pebbles.count; i++) {
    const side = i % 2 === 0 ? 34.9 : 45.1;
    const bank = i >= 48;
    const x = bank ? side + (pebbleRand() - 0.5) * 0.5 : 36.2 + pebbleRand() * 7.6;
    const z = 3 + pebbleRand() * 74;
    dummy.position.set(x, bank ? groundHeight(side, z) + 0.08 : -0.42, z);
    dummy.scale.set(0.3 + pebbleRand() * 0.3, 0.17, 0.26 + pebbleRand() * 0.22);
    dummy.rotation.set(pebbleRand(), pebbleRand() * 3, 0.15);
    dummy.updateMatrix();
    pebbles.setMatrixAt(i, dummy.matrix);
    pebbles.setColorAt(i, tint.setScalar(0.46 + pebbleRand() * 0.54));
  }
  pebbles.receiveShadow = true;
  finishInstances(pebbles);
  scene.add(pebbles);

  const logMat = standardSurface(maps.bark, { bumpScale: 0.14 });
  for (const log of LOGS.concat(RIVER_LOGS)) {
    const hollow=HOLLOW_LOGS.includes(log);
    const mesh = new THREE.Mesh(logGeometry(hollow), logMat);
    mesh.name="log";
    const y=waterSurface(log.x,log.z) ?? groundHeight(log.x,log.z);
    mesh.position.set(log.x,y+(inRiver(log.x,log.z) ? .11 : .31),log.z);
    mesh.rotation.z=Math.atan((groundHeight(log.x+1.3,log.z)-groundHeight(log.x-1.3,log.z))/2.6);
    if (hollow) {
      const inside=logMat.clone();
      inside.color.set(0x271b17);
      inside.side=THREE.BackSide;
      mesh.add(new THREE.Mesh(logGeometry(true,true),inside));
      for (const side of [-1,1]) {
        const rim=new THREE.Mesh(new THREE.RingGeometry(.215,side>0 ? .4 : .385,18),
          new THREE.MeshStandardMaterial({map:maps.bark.map,color:0xd39863,side:THREE.DoubleSide}));
        rim.rotation.y=side*Math.PI/2;
        rim.position.set(side*1.3,side*.028,.004);
        mesh.add(rim);
      }
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  const stumpMat = standardSurface(maps.bark, { bumpScale: 0.14 });
  for (const stump of STUMPS) {
    const mesh = new THREE.Mesh(stumpGeometry(), stumpMat);
    mesh.position.set(stump.x, groundHeight(stump.x, stump.z) + 0.28, stump.z);
    mesh.castShadow = true;
    scene.add(mesh);
  }

  return { stands, grassShader, flowers };
}

function addCliffDressing(scene: THREE.Object3D, maps: WorldMaps) {
  const mat = standardSurface(maps.rock, { bumpScale: 0.2 });
  const rand = mulberry32(202);
  for (let i = 0; i < 28; i += 1) {
    const x = 69.4 + rand() * 8;
    const z = 4 + rand() * 72;
    if (Math.hypot(x - 70, z - 54) < 4) continue;
    const mesh = new THREE.Mesh(rockGeometry(300 + i), mat);
    mesh.position.set(x, groundHeight(x, z) + 0.7, z);
    mesh.scale.set(1.5 + rand() * 1.2, 1.2 + rand(), 1.3 + rand());
    mesh.rotation.set(rand(), rand() * 3, rand() * 0.3);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}

function addBuildings(scene: THREE.Object3D, maps: WorldMaps) {

  cave(scene, maps, 14, 28);
  cave(scene, maps, 48, 8);
  cave(scene, maps, 70, 54);
  for (const mine of MINES) mineshaft(scene,maps,mine.x,mine.z);
  return CABINS.map(({x,z})=>cabin(scene,maps,x,z));
}

function cabin(scene: THREE.Object3D, maps: WorldMaps, x: number, z: number) {
  const y = groundHeight(x, z);
  const dark = standardSurface(maps.wood, { bumpScale: 0.1, color: 0x8a7058 });
  maps.roof.map!.repeat.set(3, 2);
  maps.roof.roughnessMap!.repeat.set(3, 2);
  maps.roof.bumpMap.repeat.set(3, 2);
  const roofMat = standardSurface(maps.roof, { bumpScale: 0.18, color: 0xb7aa9a });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x343732,
    emissive: 0x120d08,
    roughness: 0.18,
    metalness: 0.38,
    envMapIntensity: 0.8,
  });
  const group = new THREE.Group();
  const sections = logWalls(group,Math.floor(x*2071+z*20));
  const base=new THREE.Mesh(new THREE.BoxGeometry(4.33,.52,3.53),
    standardSurface(maps.rock,{color:0x766c60,bumpScale:.065}));
  base.position.y=-.225;
  base.receiveShadow=true;
  group.add(base);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(4, 0.08, 3.2), dark);
  floor.position.set(0, 0.04, 0);
  floor.receiveShadow = true;
  group.add(floor);
  trapdoor(group,sawnPine(0x907454));
  for (const side of [-1.2, 1.2]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, 0.08), dark);
    frame.position.set(side, 1.35, 1.83);
    sections.front.add(frame);
    const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.54, 0.04), glass);
    windowMesh.position.set(side, 1.35, 1.88);
    sections.front.add(windowMesh);
    for (const [w,h,dy] of [[.05,.58,0],[.68,.045,0],[.92,.06,-.38]]) {
      const trim=new THREE.Mesh(new THREE.BoxGeometry(w,h,.105),dark);
      trim.position.set(side,1.35+dy,1.87);
      trim.castShadow=true;
      sections.front.add(trim);
    }
  }
  const pitch = Math.atan2(1.27, 2.1);
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.1, 2.05);
  gableShape.lineTo(0, 3.32);
  gableShape.lineTo(2.1, 2.05);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.06, bevelEnabled: false });
  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.98, 0.14, 5.28), roofMat);
    roof.position.set(side * 1.25, 3.4 - 1.25 * Math.tan(pitch), .42);
    roof.rotation.z = -side * pitch;
    roof.castShadow = true;
    sections.roof.add(roof);
    const gable = new THREE.Mesh(gableGeo, dark);
    gable.position.z = side * 1.66 - 0.03;
    gable.castShadow = true;
    sections.roof.add(gable);
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 5.34), dark);
  ridge.position.set(0, 3.41, .42);
  sections.roof.add(ridge);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.38, 0.58),
    standardSurface(maps.rock, { bumpScale: 0.16, color: 0xbeb6ad }));
  chimney.position.set(1.35, 2.99, -0.55);
  chimney.castShadow = true;
  sections.roof.add(chimney);
  for (const side of [-1.84,1.84]) {
    const pier=new THREE.Mesh(new THREE.BoxGeometry(.37,.62,.4),base.material);
    pier.position.set(side,-.18,2.68);
    group.add(pier);
  }
  const step = new THREE.Mesh(new THREE.BoxGeometry(1.2,.22,.48),base.material);
  step.position.set(0,.015,3.08);
  group.add(step);
  const lamp = new THREE.PointLight(0xf0d7a2, 3.2, 10, 2);
  lamp.position.set(0, 1.8, 0);
  group.add(lamp);
  group.position.set(x, y, z);
  group.userData.solid = true;
  group.userData.cabin = true;
  scene.add(group);
  return {x,y,z,sections,range:cookstove(group)};
}

function cave(scene: THREE.Object3D, maps: WorldMaps, x: number, z: number) {
  const y = groundHeight(x, z);
  const rock = standardSurface(maps.rock, { bumpScale: 0.24, color: 0xb4aea4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14110e, roughness: 1, metalness: 0 });
  const group = new THREE.Group();
  const chunks = [
    [0.05, 1.85, -1.45, 2.15, 1.65, 1.8, 11],
    [-1.85, 1.45, -0.8, 1.55, 1.45, 1.4, 17],
    [1.9, 1.48, -0.75, 1.58, 1.48, 1.42, 19],
    [-1.15, 2.35, -0.55, 1.28, 1.05, 1.15, 23],
    [1.2, 2.4, -0.5, 1.3, 1.08, 1.18, 29],
    [0.0, 2.85, -0.95, 1.55, 0.92, 1.3, 31],
    [-2.25, 1.05, -0.25, 1.25, 1.15, 1.2, 37],
    [2.3, 1.08, -0.2, 1.28, 1.18, 1.22, 41],
    [-1.55, 0.72, 0.55, 0.95, 0.7, 0.85, 43],
    [1.6, 0.74, 0.52, 0.98, 0.72, 0.88, 47],
    [0.1, 0.55, -2.05, 1.7, 0.85, 1.15, 53],
  ];
  for (const [dx, dy, dz, sx, sy, sz, seed] of chunks) {
    const chunk = new THREE.Mesh(rockGeometry(Math.round(x * seed + z)), rock);
    chunk.position.set(dx, dy, dz);
    chunk.scale.set(sx, sy, sz);
    chunk.rotation.set(seed * 0.07, seed * 0.11, seed * 0.03);
    chunk.castShadow = true;
    chunk.receiveShadow = true;
    group.add(chunk);
  }
  for (const [dx, dz, s] of [
    [-1.8, -0.2, 1.8],
    [1.8, -0.1, 1.9],
    [0.1, -1.6, 1.7],
  ]) {
    const wall = new THREE.Mesh(rockGeometry(Math.round((x + z + s) * 10)), rock);
    wall.position.set(dx, s * 0.48, dz);
    wall.scale.set(s * 0.95, s * 0.88, s * 0.92);
    wall.castShadow = true;
    wall.receiveShadow = true;
    wall.userData.solid = true;
    group.add(wall);
  }
  const leftJamb = new THREE.Mesh(rockGeometry(Math.round(x * 5 + z)), rock);
  leftJamb.position.set(-0.95, 0.82, 1.08);
  leftJamb.scale.set(0.68, 1.12, 0.58);
  leftJamb.castShadow = true;
  group.add(leftJamb);
  const rightJamb = new THREE.Mesh(rockGeometry(Math.round(x * 7 + z * 2)), rock);
  rightJamb.position.set(0.96, 0.8, 1.05);
  rightJamb.scale.set(0.66, 1.1, 0.56);
  rightJamb.castShadow = true;
  group.add(rightJamb);
  const brow = new THREE.Mesh(rockGeometry(Math.round(x * 9 + z)), rock);
  brow.position.set(0, 1.82, 0.92);
  brow.scale.set(1.45, 0.46, 0.68);
  brow.castShadow = true;
  group.add(brow);
  const chamber = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.95, 2.9), dark);
  chamber.position.set(0, 0.95, -0.4);
  chamber.name = "dark";
  chamber.receiveShadow = true;
  group.add(chamber);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.78, 20), dark);
  mouth.position.set(0, 0.9, 1.32);
  mouth.name = "dark";
  group.add(mouth);
  const recess = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.9, 1.1, 12, 1, true), dark);
  recess.rotation.x = Math.PI / 2;
  recess.position.set(0, 0.9, 0.85);
  recess.name = "dark";
  group.name = "cave";
  group.add(recess);
  group.position.set(x, y, z);
  scene.add(group);
}

function mineshaft(scene: THREE.Object3D, maps: WorldMaps, x: number, z: number) {
  const y = groundHeight(x, z);
  const timber = standardSurface(maps.wood, { bumpScale: 0.12, color: 0xb08960 });
  const rock = standardSurface(maps.rock, { bumpScale: 0.22, color: 0xb7b1a6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0c0b09, roughness: 1 });
  const hill = new THREE.Group();
  const addWall = (px: number, py: number, pz: number, sx: number, sy: number, sz: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), rock);
    mesh.position.set(px, py, pz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    hill.add(mesh);
  };
  addWall(0, 1.85, -2.75, 6.4, 3.7, 1.5);
  addWall(-2.35, 1.7, 0.15, 1.7, 3.4, 2.6);
  addWall(2.35, 1.7, 0.15, 1.7, 3.4, 2.6);
  addWall(0, 3.15, 0.35, 3.1, 0.85, 2.2);
  const addChunk = (seed: number, px: number, py: number, pz: number, sx: number, sy: number, sz: number) => {
    const mesh = new THREE.Mesh(rockGeometry(seed), rock);
    mesh.position.set(px, py, pz);
    mesh.scale.set(sx, sy, sz);
    mesh.rotation.set(seed * 0.04, seed * 0.07, seed * 0.02);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    hill.add(mesh);
  };
  addChunk(404, -2.7, 1.15, 1.15, 1.35, 1.45, 1.2);
  addChunk(411, 2.75, 1.12, 1.1, 1.32, 1.4, 1.18);
  addChunk(419, 0, 3.35, -0.4, 2.2, 1.05, 1.5);
  addChunk(427, -1.6, 2.55, -1.7, 1.5, 1.2, 1.3);
  addChunk(433, 1.7, 2.5, -1.65, 1.45, 1.15, 1.25);
  hill.position.set(x, y, z);
  hill.userData.cameraBlock = true;
  scene.add(hill);

  const frame = new THREE.Group();
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.85, 0.28), timber);
  left.position.set(-0.92, 1.42, 1.62);
  left.castShadow = true;
  frame.add(left);
  const right = left.clone();
  right.position.x = 0.92;
  frame.add(right);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.28, 0.32), timber);
  lintel.position.set(0, 2.78, 1.62);
  lintel.castShadow = true;
  frame.add(lintel);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 0.7), timber);
  sill.position.set(0, 0.08, 1.85);
  sill.receiveShadow = true;
  frame.add(sill);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 3.2), dark);
  floor.position.set(0, 0.02, -0.2);
  floor.receiveShadow = true;
  frame.add(floor);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.35, 3.1), rock);
  leftWall.position.set(-0.92, 1.18, -0.15);
  leftWall.receiveShadow = true;
  frame.add(leftWall);
  const rightWall = leftWall.clone();
  rightWall.position.x = 0.92;
  frame.add(rightWall);
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 3.1), rock);
  ceiling.position.set(0, 2.38, -0.15);
  frame.add(ceiling);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.4, 0.18), rock);
  back.position.set(0, 1.2, -1.78);
  back.receiveShadow = true;
  frame.add(back);
  const iron = new THREE.MeshStandardMaterial({ color:0x584436, metalness:0.68, roughness:0.55 });
  function beam(w: number,h: number,d: number,px: number,py: number,pz: number,mat: THREE.Material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    mesh.position.set(px,py,pz);
    mesh.receiveShadow = true;
    frame.add(mesh);
    return mesh;
  }
  for (const side of [-1,1]) {
    beam(0.072,0.08,5,side*0.47,0.15,1.25,iron);
    beam(0.14,0.85,0.14,side*0.59,2.31,1.64,timber).rotation.z = side * 0.78;
    for (const pz of [0.34,-1.18]) {
      beam(0.16,2.36,0.18,side*0.81,1.16,pz,timber);
      beam(1.8,0.18,0.18,0,2.25,pz,timber);
    }
  }
  for (let i=0; i<10; i++) beam(1.37,0.12,0.15,0,0.065,i*0.48-1.0,timber);
  const glass = new THREE.MeshBasicMaterial({color:0xffce65});
  for (const side of [-1,1]) {
    beam(0.13,0.24,0.13,side*0.71,1.82,1.84,glass);
    for (const dy of [-0.14,0.14]) beam(0.18,0.045,0.18,side*0.71,1.82+dy,1.84,iron);
  }
  const pick = makePick();
  pick.name = "mine-pick-" + x;
  pick.position.set(-0.57,0.52,1.98);
  pick.rotation.z = -0.32;
  frame.add(pick);
  const torch = torchModel();
  torch.name = "torch-" + x;
  torch.position.set(0.52,0.78,1.97);
  frame.add(torch);
  const lamp = new THREE.PointLight(0xffad56, 7, 9, 2);
  lamp.position.set(0,2.13,1.42);
  frame.add(lamp);
  frame.position.set(x,y,z);
  scene.add(frame);
}

function makeVein(maps: WorldMaps,color: number) {
  const frame = new THREE.Group();
  const veinMat = standardSurface(maps.rock, { bumpScale: 0.085, color:0x958571 });
  const vein = new THREE.Mesh(rockGeometry(67),veinMat);
  vein.name = "mine-rock";
  vein.position.set(0,1.18,-1.38);
  vein.receiveShadow = true;
  frame.add(vein);
  const crystal = new THREE.MeshStandardMaterial({
    color,emissive:color,emissiveIntensity:0.32,roughness:0.26,metalness:0.29,
  });
  // The fracture follows the surface. Its shards break away in four groups.
  const rng = mulberry32(945);
  const probe = new THREE.Raycaster();
  for (let i=0; i<4; i++) {
    const seam = new THREE.Group();
    seam.name = "mine-crack-" + i;
    vein.scale.set(1.08-i*0.08,0.96-i*0.07,0.52-i*0.03);
    vein.position.z = -1.38+i*0.03;
    vein.updateMatrixWorld();
    for (let j=0; j<24; j++) {
      const t = (j-12)*0.031;
      const px = t + rng()*0.042;
      const py = 1.11 + t*0.61 + i*0.065 + Math.sin(18*t)*0.04 + rng()*0.05;
      probe.set(new THREE.Vector3(px,py,0),new THREE.Vector3(0,0,-1));
      const hit = probe.intersectObject(vein)[0];
      if (!hit) continue;
      const shard = new THREE.Mesh(new THREE.IcosahedronGeometry(0.016+rng()*0.033),crystal);
      shard.position.copy(hit.point);
      shard.scale.set(1,0.5+rng(),0.6+rng());
      shard.rotation.z = rng()*2;
      seam.add(shard);
    }
    frame.add(seam);
  }
  const gem = new THREE.Group();
  gem.name = "mine-gem";
  const gemStone = new THREE.Mesh(
    new THREE.LatheGeometry([[0,-0.16],[0.145,-0.018],[0.15,0.005],[0.098,0.073],[0,0.076]].map(([r,y]) => new THREE.Vector2(r,y)), 10).toNonIndexed(),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.04,
      metalness: 0.72,
      emissive: color,
      emissiveIntensity: 0.64,
    }),
  );
  gemStone.material.flatShading = true;
  gemStone.rotation.set(0.57,0.42,-0.26);
  gemStone.castShadow = true;
  gem.add(gemStone);
  gem.position.set(0.02,1.26,-0.74);
  gem.visible = false;
  frame.add(gem);
  return frame;
}

// Each bullfrog sits on a low, partly submerged stone. Use the same
// waterline as the river and ponds to keep the feet above the surface.
function addAmbiance(scene: THREE.Object3D,maps: WorldMaps): Frog[] {
  const stone = standardSurface(maps.rock,{color:0x93876a,bumpScale:.045,roughness:.54,vertexColors:true});
  return [
    [16.2,56,1.1], [22.6,60,-1.9], [48,17,.9], [27,31,-.4], [36,22,1.4], [44,48,-2],
  ].map(([x,z,heading]: number[],i) => {
    const random = mulberry32(i+701);
    const surface = waterSurface(x!,z!);
    const y = surface!+.045+random()*.045;
    const geometry = new THREE.IcosahedronGeometry(1,7);
    const pos = geometry.attributes.position;
    const shade = new Float32Array(3*pos.count);
    for (let n=0; n<pos.count; n++) {
      const u = pos.getX(n), v = pos.getY(n), w = pos.getZ(n);
      const warp = .03*Math.sin(6*u+3*w+i)*Math.cos(4*v+w);
      pos.setXYZ(n,u*(.32+warp),Math.min(0,(v-.8)*.39)+warp*.05,w*(.26+warp));
      geometry.attributes.uv.setXY(n,u*.27+.5,w*.25+.5);
      const light=.23+.77*THREE.MathUtils.smoothstep(Math.hypot(u*1.25,w),.14,.45);
      shade.fill(light,n*3,n*3+3);
    }
    geometry.setAttribute("color",new THREE.BufferAttribute(shade,3));
    geometry.computeVertexNormals();
    const rock = new THREE.Mesh(geometry,stone);
    rock.position.set(x!,y,z!);
    rock.rotation.y = heading!;
    rock.castShadow = rock.receiveShadow = true;
    scene.add(rock);
    return {x:x!,z:z!,y,heading:heading!,scene,seed:804+i%2};
  });
}

function tickForest(state: ForestState, frame: number) {
  const river = state.water.getObjectByName("river") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  if (river && river.material.map && !reduceMotion) {
    river.material.map.offset.y = (frame * 0.08) % 1;
    if (river.material.bumpMap) river.material.bumpMap.offset.y = (frame * 0.16) % 1;
  }
  if (state.grassShader.uniforms) {
    state.grassShader.uniforms.uTime!.value = frame;
    state.grassShader.uniforms.uWind!.value = reduceMotion ? 0 : 1;
  }
  state.wildlife(frame,state.fish,reduceMotion);
  moveAmbiance(state,frame);
}

function moveAmbiance(state: ForestState,frame: number) {
  const dt = Math.min(.08,frame-(state.lastFrame ?? frame));
  state.lastFrame = frame;
  for (const frog of state.frogs) {
    const {x,z,y,heading,seed} = frog;
    const near = Math.hypot(x-state.observer.x,z-state.observer.z) < 24;
    if (frog.animal) {
      frog.animal.object.visible = near;
      if (near && !reduceMotion) frog.animal.update(dt);
    } else if (near && !frog.loading) {
      // Reuse the existing animal worker. Frogs are ambient, never hunt targets.
      frog.loading = true;
      createAnimal("frog",{
        variant:"bullfrog", seed, quality:"high", heading,
        position:new THREE.Vector3(x,y,z), ground:()=>y,
        castShadow:true, receiveShadow:true,
      }).then(async animal=>{
        await state.ready(animal.object);
        frog.animal = animal;
        animal.object.name = "bullfrog";
        frog.scene.add(animal.object);
      }).catch(error=>console.error("Could not build bullfrog",error));
    }
  }
}

/** A hiker underground with no torch lit. A snake finds its way without one. */
export const inTheDark = (you: You) => Boolean(mineAt(you.x)) && you.role !== "snake" && !you.lit;

function paintInterior(scene: THREE.Scene,you: You,view: View,active: BuiltMine | undefined) {
  const inside = active || inCave(you.x,you.z);
  (scene.fog as THREE.Fog).near = inside ? 5 : 7;
  (scene.fog as THREE.Fog).far = active ? 38 : inside ? 16 : 69;
  (scene.fog as THREE.Fog).color.set(inside ? 0x211d19 : SPRING_SKY);
  if(active && you.z<0) {
    const blend=THREE.MathUtils.smoothstep(-you.z,0,18);
    (scene.fog as THREE.Fog).color.lerp(new THREE.Color(0x102735),blend);
    (scene.fog as THREE.Fog).near+=blend*6;
    (scene.fog as THREE.Fog).far+=blend*20;
  }
  if (active && inTheDark(you)) (scene.fog as THREE.Fog).color.multiplyScalar(.05);
  if (!active) {
    for (const mine of MINES) {
      scene.getObjectByName("mine-pick-" + mine.x)!.visible = !you.pick;
      scene.getObjectByName("torch-" + mine.x)!.visible = !you.torch;
    }
    return;
  }
  for (const {vein,deposit} of active.deposits) {
    const pending = you.miningUntil - trailTime() > 800 && veinAt(you.x,you.z) === vein;
    const found = !pending && view.gems.some(gem => gem.id === vein.id);
    const hits = found ? 4 : Math.max(0,(you.strikes[vein.id] || 0) - Number(pending));
    const rock = deposit.getObjectByName("mine-rock")!;
    rock.scale.set(1.08 - hits*0.08,0.96-hits*0.07,0.52-hits*0.03);
    rock.position.z = -1.38 + hits*0.03;
    for (let i=0;i<4;i++) deposit.getObjectByName("mine-crack-"+i)!.visible = hits <= i;
    deposit.getObjectByName("mine-gem")!.visible = found;
  }
}
