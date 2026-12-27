// SPDX-License-Identifier: MIT

// What the finds are made of: simple shapes, the looks of metal, glass, and
// light, and a way to paint a pattern on something round.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Build = (group: THREE.Group) => void;
export type Point = [x: number, y: number];
export type Place3 = [x: number, y: number, z: number];

export const TAU = Math.PI*2;
export const lit = (color: number,extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .2, roughness: .6, side: THREE.DoubleSide, ...extra });
export const metal = (color: number) => lit(color,{ metalness: .55, roughness: .32 });
export const clear = (color: number,opacity: number) => lit(color,{ transparent: true, opacity, roughness: .12, depthWrite: false });
export const glow = (color: number) => new THREE.MeshBasicMaterial({ color, fog: false, side: THREE.DoubleSide });

export function put(group: THREE.Object3D,shape: THREE.BufferGeometry,look: THREE.Material,at: Place3 = [0,0,0],turn: Place3 = [0,0,0]) {
  const mesh = new THREE.Mesh(shape,look);
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  group.add(mesh);
  return mesh;
}
export const ball = (x: number,y = x,z = x) => new THREE.SphereGeometry(1,16,12).scale(x,y,z);
export const rod = (top: number,bottom: number,height: number,sides = 14) => new THREE.CylinderGeometry(top,bottom,height,sides);
export const cone = (radius: number,height: number,sides = 10) => new THREE.ConeGeometry(radius,height,sides);
export const box = (x: number,y: number,z: number) => new THREE.BoxGeometry(x,y,z);
export const hoop = (radius: number,thick: number,arc = TAU) => new THREE.TorusGeometry(radius,thick,8,28,arc);
/** Turned on a wheel: distance from the middle, and height. */
export const turned = (...points: Point[]) => new THREE.LatheGeometry(points.map(([x,y]) => new THREE.Vector2(x,y)),22);
/** Cut from a flat sheet. */
export const cut = (points: Point[],thick: number) =>
  new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x,y]) => new THREE.Vector2(x,y))),{ depth: thick, bevelEnabled: false }).translate(0,0,-thick/2);
export const path = (...points: Place3[]) => new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
/** A tube whose thickness changes along its way, from 0 to 1. */
export function horn(curve: THREE.Curve<THREE.Vector3>,radius: (t: number) => number,steps = 26) {
  const shape = new THREE.TubeGeometry(curve,steps,1,9);
  const at = shape.attributes.position!, middle = new THREE.Vector3(), point = new THREE.Vector3();
  for (let i = 0; i<at.count; i++) {
    const t = Math.floor(i/10)/steps;
    curve.getPointAt(t,middle);
    point.fromBufferAttribute(at,i).sub(middle).multiplyScalar(radius(t)).add(middle);
    at.setXYZ(i,point.x,point.y,point.z);
  }
  shape.computeVertexNormals();
  return shape;
}
export const around = (count: number,act: (angle: number,i: number) => void) => { for (let i = 0; i<count; i++) act(i*TAU/count,i); };

export const pebble = (x: number,y: number,z: number,seed: number) => {
  const shape = new THREE.IcosahedronGeometry(1,4), at = shape.attributes.position!;
  for (let i = 0; i<at.count; i++) {
    const [a,b,c] = [at.getX(i),at.getY(i),at.getZ(i)];
    const r = 1+.08*Math.sin(2.3*a+seed)+.07*Math.cos(2.9*b-seed)+.06*Math.sin(3.1*c+2*seed);
    at.setXYZ(i,a*r*x,b*r*y,c*r*z);
  }
  shape.computeVertexNormals();
  return shape;
};

/** Colors that go into the shape itself, by a rule that is asked about each of its points. */
export function paint(shape: THREE.BufferGeometry,rule: (x: number,y: number,z: number) => number) {
  const at = shape.attributes.position!, colors = new Float32Array(at.count*3), color = new THREE.Color();
  for (let i = 0; i<at.count; i++) color.set(rule(at.getX(i),at.getY(i),at.getZ(i))).toArray(colors,3*i);
  shape.setAttribute("color",new THREE.BufferAttribute(colors,3));
  return shape;
}
/** For a shape that has its colors in it. */
export const painted = (extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0x30302c, emissiveIntensity: .6, roughness: .55, side: THREE.DoubleSide, ...extra });

/** Each part shines a little in its own color, also when they are one shape. */
function inOwnLight(look: THREE.MeshStandardMaterial) {
  look.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>","totalEmissiveRadiance *= vColor.rgb;"); };
  look.customProgramCacheKey = () => "own-light";
  return look;
}
/**
 * The same thing in as few parts as it can be, because each part is one more
 * thing to draw, and several finds may lie along one bend of the trail. Parts
 * that differ only in color become one.
 */
export function joined(thing: THREE.Object3D): THREE.Group {
  const whole = new THREE.Group(), kinds = new Map<string,{ look: THREE.Material; shapes: THREE.BufferGeometry[] }>();
  thing.updateMatrixWorld(true);
  thing.traverse(part => {
    if (!(part instanceof THREE.Mesh)) return;
    const look = part.material as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial, shape = (part.geometry as THREE.BufferGeometry).clone().applyMatrix4(part.matrixWorld);
    const solid = look instanceof THREE.MeshStandardMaterial, own = look.vertexColors || (solid && look.emissive.getHex()!==look.color.getHex());
    if (look.map || look.transparent || own) { whole.add(new THREE.Mesh(shape,look)); return; }
    const plain = shape.index ? shape.toNonIndexed() : shape, count = plain.attributes.position!.count;
    for (const name of Object.keys(plain.attributes)) if (name!=="position" && name!=="normal") plain.deleteAttribute(name);
    plain.setAttribute("color",new THREE.Float32BufferAttribute(Array.from({ length: count },() => look.color.toArray()).flat(),3));
    const key = solid ? [look.roughness,look.metalness,look.emissiveIntensity,look.flatShading,look.side].join() : "glow";
    let kind = kinds.get(key);
    if (!kind) {
      const { roughness, metalness, emissiveIntensity, flatShading, side } = look as THREE.MeshStandardMaterial;
      kind = { look: solid ? inOwnLight(new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff, roughness, metalness, emissiveIntensity, flatShading, side })) : new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side }), shapes: [] };
      kinds.set(key,kind);
    }
    kind.shapes.push(plain);
  });
  for (const { look, shapes } of kinds.values()) whole.add(new THREE.Mesh(mergeGeometries(shapes),look));
  return whole;
}
