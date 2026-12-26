// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The pack that every hiker has, with a bedroll on top. It is placed as on a
// body that stands still, in meters from its feet.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { LOOK_COLORS } from "../../look.ts";
import { DOTS } from "../dither.ts";
import { weld } from "../worlds/props.ts";
import { at, blending, LEATHER, made, METAL, QUILT, SAIL } from "./stuff.ts";
import type { Piece } from "./stuff.ts";
import { bedroll } from "./things.ts";

let packMap: THREE.Texture | undefined;
/** The cloth of a pack. One picture does for everybody. */
function cloth() {
  if (packMap) return packMap;
  packMap = new THREE.TextureLoader().load("/pack.webp");
  packMap.colorSpace = THREE.SRGBColorSpace;
  return packMap;
}

const toneOf = (color: string) => new THREE.Color(LOOK_COLORS[color]).lerp(new THREE.Color(0xffffff),0.15);
/** Where a shoulder strap lies, on the side of this `sign`. */
function strapLine(sign: number,female: boolean,thick: number) {
  const x = 0.108*sign, shoulder = (female ? 1.47 : 1.546)+thick, chest = (female ? .105 : .145)+thick;
  return { chest, path:new THREE.CatmullRomCurve3([
    new THREE.Vector3(x,1.22,-0.28-thick), new THREE.Vector3(x,1.36,-0.272-thick),
    new THREE.Vector3(x,1.44,-0.255-thick), new THREE.Vector3(x,1.53+thick*.3,-0.18-thick),
    new THREE.Vector3(x,shoulder,-0.074-thick*.4),new THREE.Vector3(x,shoulder-.026,.034+thick*.5),
    new THREE.Vector3(x,1.36,chest-.01),new THREE.Vector3(x,1.245,chest),
    new THREE.Vector3(1.24*x,1.13,.073+thick),new THREE.Vector3((1.36+thick*4)*x,1.08,-.11-thick*.5),
  ]) };
}
/** A strap: a round line, pressed flat. */
function ribbonOf(path: THREE.Curve<THREE.Vector3>,steps: number,round: number) {
  const ribbon = new THREE.TubeGeometry(path,steps,.021,round), pos = ribbon.attributes.position!;
  for (let k=0;k<pos.count;k++) {
    const center = path.getPointAt(Math.floor(k/(round+1))/steps);
    pos.setY(k,center.y+(pos.getY(k)-center.y)*.38);
    pos.setZ(k,center.z+(pos.getZ(k)-center.z)*.38);
  }
  ribbon.computeVertexNormals();
  return ribbon;
}

/** The same pack out of the stuff that all things are made of, so that it is drawn at once with them. For phones, and for whoever is not near. */
export function packPieces(color: string,female: boolean,{thick=0,quilted=false}={}): Piece[] {
  const tone = toneOf(color), of = quilted ? QUILT : SAIL, size = quilted ? .17 : .3;
  const box = (w: number,h: number,d: number,x: number,y: number,z: number) => at(new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.35),x,y,z);
  const pieces: Piece[] = [
    { shape:box(.35,.45,.21,0,1.2,-.18-thick), of, color:tone, size },
    ...bedroll().map(one=>({ ...one, shape:at(one.shape,0,1.46+thick*.3,-.18-thick) })),
  ];
  for (const sign of [-1,1]) {
    const { path, chest } = strapLine(sign,female,thick), x = .108*sign;
    pieces.push(
      { shape:ribbonOf(path,22,6), of:LEATHER, color:0x513831 },
      { shape:at(new THREE.BoxGeometry(.042,.026,.018),x,1.26,chest+.003), of:METAL, color:0xdaad65 },
      { shape:at(new THREE.BoxGeometry(.043,.035,.024),x,1.28,-.277-thick), of:METAL, color:0xdaad65 },
      { shape:box(.083,.19,.125,sign*.186,1.135,-.173-thick), of, color:tone, size },
      { shape:at(new THREE.TorusGeometry(.045,.004,3,12),sign*.246,1.46+thick*.3,-.18-thick,[0,Math.PI/2,0]), of:LEATHER, color:0x513831 },
    );
  }
  return pieces;
}

/** `thick` is how much lies between it and the body, in meters: a coat. */
export function backpack(color: string,female: boolean,{thick=0,quilted=false,dots={value:0}}={}) {
  const pack = new THREE.Group(), sewn: Piece[] = [];
  const tone = toneOf(color);
  const fabric = new THREE.MeshStandardMaterial({ color: tone, map:cloth(), roughness:0.85 });
  const strap = new THREE.MeshStandardMaterial({ color: 0x513831 });
  const buckle = new THREE.MeshStandardMaterial({ color: 0xdaad65, metalness:0.45 });
  for (const one of [fabric,strap,buckle]) {
    one.customProgramCacheKey = () => "pack";
    one.onBeforeCompile = shader => {
      shader.uniforms.dots = dots;
      shader.fragmentShader = "uniform float dots;\n"+shader.fragmentShader.replace("#include <clipping_planes_fragment>",DOTS);
    };
  }
  function add(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x,y,z);
    mesh.castShadow = true;
    pack.add(mesh);
    return mesh;
  }
  function pocket(w: number,h: number,d: number,x: number,y: number,z: number,material: THREE.Material) {
    const shape = new RoundedBoxGeometry(w,h,d,3,Math.min(w,h,d)*0.35);
    if (quilted && material === fabric) sewn.push({ shape:shape.translate(x,y,z), of:QUILT, color:tone, size:.17 });
    else add(shape,material,x,y,z);
  }
  pocket(0.35,0.45,0.21,0,1.20,-0.18-thick,fabric);
  for (const piece of bedroll()) sewn.push({ ...piece, shape:at(piece.shape,0,1.46+thick*.3,-.18-thick) });
  for (const sign of [-1,1]) {
    const x = 0.108*sign;
    const { path, chest } = strapLine(sign,female,thick);
    add(ribbonOf(path,44,10),strap,0,0,0);
    pocket(.042,.026,.018,x,1.26,chest+.003,buckle);
    pocket(.029,.012,.02,x,1.26,chest+.004,strap);
    pocket(0.043,0.035,0.024,x,1.28,-0.277-thick,buckle);
    pocket(0.083,0.19,0.125,sign*0.186,1.135,-0.173-thick,fabric);
  }
  // One thing to draw for each material, and not one for each buckle.
  const whole = weld(pack);
  const cloths = new THREE.Mesh(made(sewn),blending(false,dots).material);
  cloths.castShadow = cloths.receiveShadow = true;
  whole.add(cloths);
  return whole;
}
