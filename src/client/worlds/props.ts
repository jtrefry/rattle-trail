// SPDX-License-Identifier: MIT

// Models that more than one world uses.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { hills, noise, speck } from "./painter.ts";
import type { Source } from "./painter.ts";

const materials=new Map<string, THREE.MeshStandardMaterial>();
/** A plain material. The same request gives the same one, so things draw together. */
export function matte(color: number, extras: THREE.MeshStandardMaterialParameters={}): THREE.MeshStandardMaterial {
  const key=color+JSON.stringify(extras);
  let material=materials.get(key);
  if (!material) {
    materials.set(key,material=new THREE.MeshStandardMaterial({color,roughness:.9,...extras}));
    material.userData.extras=extras;
    // Glass, ice, and metal are smooth. Everything else has a grain up close.
    if (material.roughness>.5 && !material.transparent) material.onBeforeCompile=grained;
  }
  return material;
}
/** For shapes that bring their own colors, such as `rock` and `blades`. */
export const painted=(extras: THREE.MeshStandardMaterialParameters={})=>matte(0xffffff,{vertexColors:true,...extras});

// ---- Grain ----

let grainMap: THREE.DataTexture | null=null;
/** Uneven gray, the same on all four edges, so that it can be laid side by side for ever. */
export function grain(): THREE.DataTexture {
  if (grainMap) return grainMap;
  const side=256, dots=new Uint8Array(side*side*4);
  for (let i=0;i<side*side;i++) {
    const u=(i%side)/side, v=Math.floor(i/side)/side;
    let sum=0, size=.42;
    for (let cells=8;cells<=128;cells*=2) {
      const x=u*cells, y=v*cells, a=Math.floor(x), b=Math.floor(y), s=ease(x-a), t=ease(y-b);
      const at=(p: number,q: number)=>speck(p%cells+cells*7,q%cells);
      sum+=size*((at(a,b)*(1-s)+at(a+1,b)*s)*(1-t)+(at(a,b+1)*(1-s)+at(a+1,b+1)*s)*t);
      size*=.66;
    }
    dots.fill(255*Math.max(0,Math.min(1,.5+1.9*(sum-.54))),4*i,4*i+3);
    dots[4*i+3]=255;
  }
  grainMap=new THREE.DataTexture(dots,side,side);
  grainMap.wrapS=grainMap.wrapT=THREE.RepeatWrapping;
  grainMap.magFilter=THREE.LinearFilter;
  grainMap.minFilter=THREE.LinearMipmapLinearFilter;
  grainMap.generateMipmaps=true;
  grainMap.anisotropy=4;
  grainMap.needsUpdate=true;
  return grainMap;
}
const ease=(t: number)=>t*t*(3-2*t);

type Compiled=Parameters<THREE.Material["onBeforeCompile"]>[0];
/** Lay the grain on a model, from whichever side its surface faces. */
export function grained(shader: Compiled) {
  shader.uniforms.grain={value:grain()};
  shader.vertexShader="varying vec3 grainAt,grainUp;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ngrainAt=position;grainUp=normal;");
  shader.fragmentShader="uniform sampler2D grain;varying vec3 grainAt,grainUp;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
    vec3 side=abs(grainUp);
    vec2 flatly=side.y>max(side.x,side.z) ? grainAt.xz : side.x>side.z ? grainAt.zy : grainAt.xy;
    diffuseColor.rgb*=.62+.76*(.55*texture2D(grain,flatly*.31).r+.45*texture2D(grain,flatly*1.7+.3).r);`);
}

/** How high something goes over the ground it stands on, and how far to its sides, so that nobody draws it where the haze has all of it. */
export interface Size { high: number; wide: number }
export function sizeOf(object: THREE.Object3D): Size {
  const {min,max}=new THREE.Box3().setFromObject(object);
  return {high:max.y,wide:Math.max(-min.x,max.x,-min.z,max.z)};
}

// ---- Fewer, larger pieces ----

/**
 * The same model in as few pieces as it can be, so that many of them draw
 * quickly. Plain materials that differ only in color become one, and the
 * color goes into the shape. A material with `userData.alone` is left as it is,
 * and one with `userData.white` says itself what it looks like without a color.
 */
export function weld(model: THREE.Object3D): THREE.Group {
  const kinds=new Map<string, { material: THREE.Material; first: THREE.Mesh; parts: THREE.BufferGeometry[] }>(), whole=new THREE.Group();
  model.updateMatrixWorld(true);
  whole.userData=model.userData;
  model.traverse(node=>{
    const mesh=node as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    if (!mesh.isMesh) return;
    const {material,geometry}=mesh, extras=material.userData.extras as THREE.MeshStandardMaterialParameters | undefined, plain=Boolean(extras) && !material.map;
    if (material.userData.alone) {
      const copy=new THREE.Mesh(geometry,material);
      mesh.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);
      copy.castShadow=mesh.castShadow;
      copy.receiveShadow=mesh.receiveShadow;
      copy.renderOrder=mesh.renderOrder;
      whole.add(copy);
      return;
    }
    const look=plain ? (material.userData.white as (() => THREE.Material) | undefined)?.() ?? painted({...extras,vertexColors:true}) : material;
    const key=[look.uuid,mesh.castShadow,mesh.receiveShadow,mesh.renderOrder].join();
    const kind=kinds.get(key) ?? {material:look,first:mesh,parts:[]};
    kind.parts.push(colored(geometry,mesh.matrixWorld,plain ? material.color : null,material.vertexColors));
    kinds.set(key,kind);
  });
  for (const {material,first,parts} of kinds.values()) {
    const mesh=put(whole,mergeGeometries(parts),material);
    mesh.castShadow=first.castShadow;
    mesh.receiveShadow=first.receiveShadow;
    mesh.renderOrder=first.renderOrder;
  }
  return whole;
}

/** A copy of a shape, moved into place, with only what every shape has: a color, or where it is in a picture, or both. */
function colored(shape: THREE.BufferGeometry,place: THREE.Matrix4,color: THREE.Color | null,shaded: boolean) {
  const part=new THREE.BufferGeometry(), count=shape.attributes.position!.count, own=shape.attributes.color;
  part.setAttribute("position",shape.attributes.position!.clone());
  part.setAttribute("normal",shape.attributes.normal!.clone());
  if (!color) part.setAttribute("uv",shape.attributes.uv?.clone() ?? new THREE.BufferAttribute(new Float32Array(2*count),2));
  if (color || shaded) {
    const shades=new Float32Array(3*count), {r,g,b}=color ?? {r:1,g:1,b:1};
    for (let i=0;i<count;i++) shades.set([r*(own?.getX(i) ?? 1),g*(own?.getY(i) ?? 1),b*(own?.getZ(i) ?? 1)],3*i);
    part.setAttribute("color",new THREE.BufferAttribute(shades,3));
  }
  part.setIndex(shape.index ? shape.index.clone() : Array.from({length:count},(_,i)=>i));
  return part.applyMatrix4(place);
}

/** Add a mesh to `parent` and return it. */
export function put(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x=0, y=0, z=0): THREE.Mesh {
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}

const spot=new THREE.Vector3(), turned=new THREE.Quaternion(), tipped=new THREE.Quaternion(), size=new THREE.Vector3(), matrix=new THREE.Matrix4(), up=new THREE.Vector3(0,1,0), right=new THREE.Vector3(1,0,0);
/** Many copies of one shape that move by themselves. `place` moves one of them. */
export function swarm(parent: THREE.Object3D,shape: THREE.BufferGeometry,material: THREE.Material,count: number) {
  const mesh=new THREE.InstancedMesh(shape,material,count);
  mesh.frustumCulled=false;
  parent.add(mesh);
  return {mesh,place(i: number,x: number,y: number,z: number,scale=1,facing=0,tips=0) {
    turned.setFromAxisAngle(up,facing);
    if (tips) turned.multiply(tipped.setFromAxisAngle(right,tips));
    mesh.setMatrixAt(i,matrix.compose(spot.set(x,y,z),turned,size.setScalar(scale)));
    mesh.instanceMatrix.needsUpdate=true;
  }};
}

/** An uneven ball of about this radius: a clump of leaves, a cushion of moss. Every `seed` is another one. */
export function lump(radius: number, seed=1, rough=.32, detail=2): THREE.BufferGeometry {
  const shape=ball(radius,detail), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), k=1.7/radius;
    const swell=1+rough*(hills(x*k+seed*7.3+y*k*.6,z*k-seed*3.1+y*k*.8,3));
    at.setXYZ(i,x*swell,y*swell,z*swell);
  }
  shape.computeVertexNormals();
  return shape;
}
/** A ball with no seams, so that light rolls over it. */
function ball(radius: number,detail: number) {
  const shape=new THREE.IcosahedronGeometry(radius,detail);
  shape.deleteAttribute("uv");
  shape.deleteAttribute("normal");
  return mergeVertices(shape,radius/1000);
}

export interface Stone {
  /** Its color, and what has settled on top of it. */
  color: number; top?: number;
  /** Colors of the layers it was laid down in, from the bottom up, and how thick a layer is. */
  layers?: number[]; thick?: number;
  /** How far the flat faces cut into it, from 0 to 1. */
  cut?: number;
  detail?: number;
}
/** A stone with broken faces, dark where it meets the ground. Use it with `painted()`. */
export function rock(radius: number,seed: number,{color,top=color,layers,thick=radius*.3,cut=.5,detail=5}: Stone): THREE.BufferGeometry {
  const shape=ball(1,detail), at=shape.attributes.position!, p=new THREE.Vector3(), shades=new Float32Array(3*at.count);
  const faces=Array.from({length:11},(_,i)=>{
    const y=1-2*speck(i,seed), turn=6.283*speck(i,seed+50), wide=Math.sqrt(1-y*y);
    return {way:new THREE.Vector3(wide*Math.sin(turn),y,wide*Math.cos(turn)),far:1-cut*(.25+.55*speck(i,seed+99))};
  });
  for (let i=0;i<at.count;i++) {
    p.fromBufferAttribute(at,i);
    p.multiplyScalar(1+.22*noise(p.x*1.6+seed*5,p.z*1.6+p.y*1.9));
    for (const {way,far} of faces) p.addScaledVector(way,-Math.max(0,p.dot(way)-far)*.94);
    p.multiplyScalar(radius*(1+.07*hills(p.x*4+seed,p.z*4-p.y*3,2)));
    // Soft layers wear back, and hard ones stand out.
    if (layers) { const wear=1+.06*Math.sin(2*Math.PI*p.y/thick); p.x*=wear; p.z*=wear; }
    at.setXYZ(i,p.x,p.y,p.z);
  }
  shape.computeVertexNormals();
  const ground=new THREE.Color(color), dust=new THREE.Color(top), beds=layers?.map(one=>new THREE.Color(one)), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const y=at.getY(i), up=shape.attributes.normal!.getY(i), patch=.5+.5*noise(at.getX(i)*2.3/radius+seed,at.getZ(i)*2.3/radius+y/radius);
    if (beds) shade.copy(beds[Math.abs(Math.floor(y/thick+.35*patch+20))%beds.length]!); else shade.copy(ground);
    shade.lerp(dust,Math.max(0,Math.min(1,(up-.35)*1.9))*(.45+.55*patch));
    shade.multiplyScalar((.8+.32*patch)*(.5+.5*ease(Math.max(0,Math.min(1,y/radius+.75)))));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  return shape;
}

/** A clump of leaves: dark below, bright on top, and ragged all round. Use it with `painted({side:THREE.DoubleSide})`. */
export function foliage(radius: number,seed: number,dark: number,bright: number,{flat=1,cards=18,long=.34,detail=1}={}): THREE.BufferGeometry {
  const mass=lump(radius*.86,seed,.5,detail).scale(1,flat,1), spots=[...mass.attributes.position!.array], ways=[...mass.attributes.normal!.array], faces=[...mass.index!.array];
  const way=new THREE.Vector3(), aside=new THREE.Vector3(), tip=new THREE.Vector3();
  for (let i=0;i<cards;i++) {
    // Each leaf lies nearly along the surface, and lifts at its end.
    const y=1-1.7*(i+.5)/cards, wide=Math.sqrt(Math.max(0,1-y*y)), turn=i*2.4+seed, first=spots.length/3, size=radius*long*(.7+.7*speck(i,seed));
    way.set(wide*Math.sin(turn),y*flat,wide*Math.cos(turn));
    aside.set(Math.cos(turn),.4*(speck(i,seed+1)-.5),-Math.sin(turn)).multiplyScalar(size*.42);
    tip.copy(way).multiplyScalar(size).add({x:0,y:-size*.35,z:0});
    const at=way.clone().multiplyScalar(radius*.8);
    for (const [along,side] of [[0,0],[.5,-1],[.5,1],[1.3,0]] as const) {
      spots.push(at.x+tip.x*along+aside.x*side,at.y+tip.y*along+aside.y*side,at.z+tip.z*along+aside.z*side);
      ways.push(way.x,way.y+.4,way.z);
    }
    faces.push(first,first+1,first+2, first+1,first+3,first+2);
  }
  const shape=new THREE.BufferGeometry(), low=new THREE.Color(dark), high=new THREE.Color(bright), shade=new THREE.Color(), shades: number[]=[];
  for (let i=0;i<spots.length;i+=3) {
    shade.copy(low).lerp(high,Math.max(0,Math.min(1,.45+.55*spots[i+1]!/(radius*flat)+.35*(speck(i,seed)-.5))));
    shades.push(shade.r,shade.g,shade.b);
  }
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.normalizeNormals();
  return shape;
}

/** A limb or a root along a line of points, thinner toward the end. `thin` is how thick it is there, or a function that says how thick it is anywhere, from 0 at the start to 1 at the end. It is a little rough all along. A simpler one with fewer steps is rough in the same places, if `knots` is how many steps the other has. */
export function limb(points: [x: number, y: number, z: number][],thick: number,thin: number | ((along: number) => number),around=7,steps=points.length*3,knots=steps): THREE.BufferGeometry {
  const line=new THREE.CatmullRomCurve3(points.map(one=>new THREE.Vector3(...one))), shape=new THREE.TubeGeometry(line,steps,1,around), at=shape.attributes.position!, middle=new THREE.Vector3();
  for (let i=0;i<=steps;i++) {
    line.getPointAt(i/steps,middle);
    for (let k=0;k<=around;k++) {
      // The last line of it lies on the first, so that it closes.
      const n=i*(around+1)+k, wide=(typeof thin==="number" ? thick+(thin-thick)*i/steps : thin(i/steps))*(1+.16*Math.sin(k%around*4.1+i*knots/steps*.9));
      at.setXYZ(n,middle.x+(at.getX(n)-middle.x)*wide,middle.y+(at.getY(n)-middle.y)*wide,middle.z+(at.getZ(n)-middle.z)*wide);
    }
  }
  shape.computeVertexNormals();
  return shape;
}

/** A six-sided crystal that stands on the ground, dark at the root and clear at the tip. */
export function crystal(wide: number,tall: number,root: number,tip: number): THREE.BufferGeometry {
  const shape=new THREE.CylinderGeometry(wide*.82,wide,tall,6,3), at=shape.attributes.position!, shades=new Float32Array(3*at.count), dark=new THREE.Color(root), clear=new THREE.Color(tip), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const v=Math.max(0,at.getY(i)/tall+.5);
    // The end is cut to a point, a little to one side, as crystals are.
    if (v>.98) at.setXYZ(i,at.getX(i)*.12+wide*.2,at.getY(i)+wide*.9,at.getZ(i)*.12);
    shade.copy(dark).lerp(clear,v**1.4);
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  // Without the end that is in the ground, so that it may lean.
  shape.setIndex([...shape.index!.array].slice(0,-18));
  shape.computeVertexNormals();
  return shape.translate(0,tall*.42,0);
}

/** Stone in layers, from bottom to top, with the grain of old weather. Give it any shape that is fine enough. */
export function layered(shape: THREE.BufferGeometry,colors: number[],thick: number,seed=1): THREE.BufferGeometry {
  const at=shape.attributes.position!, shades=new Float32Array(3*at.count), beds=colors.map(one=>new THREE.Color(one)), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const y=at.getY(i), tilt=.5*noise(at.getX(i)/(thick*5)+seed,at.getZ(i)/(thick*5)), bed=y/thick+tilt+40, n=Math.floor(bed), edge=bed-n;
    shade.copy(beds[(n*7+Math.floor(3*speck(n,seed)))%beds.length]!).multiplyScalar((.78+.4*speck(n,seed+3))*(edge<.16 ? .7 : 1));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  return shape;
}

/** A shape from its corners, a color for each, and which three make a face. */
export function faceted(spots: number[],shades: number[],faces: number[]): THREE.BufferGeometry {
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

export const RING_STONES=11;
/** Where they stand, from the middle of the ring. Whoever looks at one of them looks at the ring. */
export const ringStones=Array.from({length:RING_STONES},(_,i)=>({x:3*Math.sin(2*Math.PI*i/RING_STONES),z:3*Math.cos(2*Math.PI*i/RING_STONES)}));

/** Somebody set this stone up, so it is broad where it goes into the ground. */
function standing(stone: THREE.BufferGeometry) {
  const spots=stone.attributes.position!;
  for (let i=0;i<spots.count;i++) {
    const x=spots.getX(i), y=spots.getY(i), z=spots.getZ(i), low=Math.min(1,Math.max(0,-y)/.42), out=Math.hypot(x,z) || 1;
    // From its middle down it does not get narrower again.
    const wide=THREE.MathUtils.lerp(out,Math.max(out,.4+.05*Math.sin(5*Math.atan2(z,x)+y*4)),Math.min(1,low*3)*Math.min(1,out/.1));
    spots.setX(i,x/out*wide); spots.setZ(i,z/out*wide);
  }
  stone.computeVertexNormals();
  return stone;
}

/** A ring of standing stones, the same on every world. `glow` is what lights up when it hears a rattle. */
export function stoneRing() {
  const parts=new THREE.Group(), glow=new THREE.MeshStandardMaterial({color:0x2b2620,emissive:0xffb656,emissiveIntensity:0,roughness:.6});
  const stone=painted(), flat=matte(0x5c564a);
  for (let i=0;i<RING_STONES;i++) {
    const turn=2*Math.PI*i/RING_STONES, tall=1.3+.5*speck(i,3);
    const slab=put(parts,standing(rock(.52,i+1,{color:0x655f54,top:0x8f8a76,cut:.42,detail:3})),stone,ringStones[i]!.x,tall*.42,ringStones[i]!.z);
    slab.scale.set(.75,tall,.5);
    slab.rotation.y=turn;
    // A line carved in each, like a row of scales.
    for (let k=0;k<3;k++) put(parts,new THREE.OctahedronGeometry(.075),glow,2.71*Math.sin(turn),tall*(.35+.17*k),2.71*Math.cos(turn)).scale.set(1,1.4,1);
  }
  const floor=put(parts,new THREE.CylinderGeometry(2.45,2.6,.08,40),flat,0,.03,0);
  floor.castShadow=false;
  // The rattle in the middle: a button and seven rings, cut in the floor.
  for (let i=0;i<8;i++) {
    const cut=put(parts,new THREE.TorusGeometry(.34-.028*i,.045,6,24),glow,0,.085,-1.3+.37*i);
    cut.rotation.x=-Math.PI/2;
    cut.castShadow=false;
  }
  return {object:weld(parts),glow};
}

/** A cup on a stone, where a snake is asked for one drop of venom. */
export function venomCup(stone: THREE.Material=matte(0x81756c),cup: THREE.Material=matte(0xd9cbb4,{side:THREE.DoubleSide})): THREE.Object3D {
  const one=new THREE.Group();
  put(one,lump(.4,17,.18),stone,0,.2,0);
  put(one,new THREE.CylinderGeometry(.13,.09,.16,14,1,true),cup,0,.62,0);
  return one;
}

/** Cloth over a pole, tied down on both sides, and a bed that somebody meant to come back to. */
export function tent(color: number): THREE.Group {
  const one=new THREE.Group(), wood=matte(0x6e5036), rope=matte(0xd8c9a4), long=3.2, high=1.8, wide=1.45;
  const cloth=(at: (u: number,v: number)=>[x: number, y: number, z: number],across: number,down: number)=>{
    const spots: number[]=[], shades: number[]=[], faces: number[]=[], shade=new THREE.Color();
    for (let j=0;j<=down;j++) for (let i=0;i<=across;i++) {
      const u=i/across, v=j/down;
      spots.push(...at(u,v));
      // Bleached along the top, muddy at the hem, with a seam between one width and the next.
      shade.setHex(color).multiplyScalar(1.12-.34*v**3-(i%3===0 ? .13 : 0));
      shades.push(shade.r,shade.g,shade.b);
      if (i<across && j<down) { const a=j*(across+1)+i, b=a+across+1; faces.push(a,b,a+1, b,b+1,a+1); }
    }
    put(one,faceted(spots,shades,faces),painted({side:THREE.DoubleSide}));
  };
  // It sags between its poles, and is pulled out wherever a rope holds it.
  const sag=(u: number)=>high-.09*Math.sin(Math.PI*u);
  for (const side of [-1,1]) cloth((u,v)=>[side*wide*(v-.13*Math.sin(Math.PI*v)*(.6+.4*Math.sin(3*Math.PI*u)**2)),sag(u)*(1-v)+.05*v*(1+Math.cos(6*Math.PI*u)),long*(u-.5)],12,5);
  cloth((u,v)=>[wide*(2*u-1)*v,high*(1-v)+.04,-long/2+.12*Math.sin(Math.PI*u)*v],6,4);
  for (const z of [-long/2,long/2]) put(one,new THREE.CylinderGeometry(.035,.045,high+.15,7),wood,0,high/2,z);
  const line=(a: [number, number, number],b: [number, number, number])=>put(one,limb([a,[(a[0]+b[0])/2,(a[1]+b[1])/2-.04,(a[2]+b[2])/2],b],.012,.012,3,3),rope).castShadow=false;
  for (const z of [-1.5,0,1.5]) for (const side of [-1,1]) {
    line([side*wide,.1,z],[side*(wide+.7),.03,z*1.12]);
    put(one,new THREE.CylinderGeometry(.018,.028,.26,5),wood,side*(wide+.72),.08,z*1.12).rotation.z=-side*.5;
  }
  for (const side of [-1,1]) line([0,high+.04,side*long/2],[0,.03,side*(long/2+1.3)]);
  // A mat, a rolled blanket with two straps, and a pillow.
  put(one,new THREE.BoxGeometry(.95,.07,2.2),matte(0x7d6a58),.1,.05,-.1);
  put(one,new THREE.CapsuleGeometry(.17,.62,5,12),matte(0xa8503c),.1,.24,.75).rotation.z=Math.PI/2;
  for (const x of [-.12,.32]) put(one,new THREE.TorusGeometry(.176,.014,5,14),wood,x,.24,.75).rotation.y=Math.PI/2;
  put(one,lump(.22,18,.1),matte(0xe4dcc8),.1,.16,-.85).scale.set(1.4,.5,.8);
  return one;
}

/** A low ring of stones with air shimmering out of it. */
export function airWell(color=0x9fe8da): Source {
  const object=new THREE.Group(), stone=matte(0x6f7672);
  for (let i=0;i<9;i++) {
    const turn=2*Math.PI*i/9;
    put(object,lump(.24+.08*speck(i,9),i+20,.3,1),stone,.9*Math.sin(turn),.1,.9*Math.cos(turn));
  }
  const shimmer=new THREE.Mesh(new THREE.CylinderGeometry(.45,.8,2.8,18,1,true),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.2,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  shimmer.position.y=1.4;
  object.add(shimmer);
  return {object,show(full,{time}) {
    shimmer.visible=full;
    shimmer.material.opacity=.07+.025*Math.sin(time*1.7);
    shimmer.scale.y=1+.08*Math.sin(time*1.1);
  }};
}
