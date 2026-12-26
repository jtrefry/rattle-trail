// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A hiker's body as one shape, in several versions, all of them ranges in one
// list of faces and all moved by the same bones. Rocketbox bodies come in
// three parts with a picture for each, and that is three things to draw, and
// three more for the shadow. This joins the parts, and makes lighter ones:
//
// - `near` is every triangle of the body, with its pictures. Phones use it.
// - `middle` has a fifth of them, and still the same pictures, so the face is
//   still a face.
// - `far` has no pictures. Each corner has the color that they have there.
// - `shade` is what throws the shadow of all of them: the far one, with the
//   pack that everybody has on.
import * as THREE from "three";
import { simplify } from "../snake-model/simplify.ts";
import { drawOn } from "./draw-on.ts";
import { bodyPanels, scalpCoverage } from "./wardrobe.ts";
import type { Pictures } from "./wardrobe.ts";

export type Version="near" | "middle" | "far" | "shade";
export type Range=readonly [from: number, many: number];
/** What one avatar looks like from everywhere. Everybody with this body shares it. */
export interface Figure { shape: THREE.BufferGeometry; ranges: Record<Version, Range>; bones: string[]; female: boolean; pictures: Pictures }

/** How many triangles are left. */
const MIDDLE=1050, FAR=320;
/** Which picture a corner takes its color from. The last has none. */
const BODY=0, HEAD=1, STRANDS=2, PLAIN=3;
const V=THREE.Vector3;

const made=new Map<string, Figure>();
export const figureOf=(name: string)=>made.get(name);

/** Read a picture as so few dots that each is the mean of many. */
function reader(map: THREE.Texture) {
  const side=192, canvas=document.createElement("canvas");
  canvas.width=canvas.height=side;
  const pen=drawOn(canvas);
  pen.imageSmoothingQuality="high";
  pen.drawImage(map.image as CanvasImageSource,0,0,side,side);
  const {data}=pen.getImageData(0,0,side,side), dot=(value: number)=>Math.max(0,Math.min(side-1,Math.floor(value*side)));
  return (u: number,v: number)=>{ const at=4*(side*dot(v)+dot(u)); return [data[at]!,data[at+1]!,data[at+2]!] as const; };
}

/** The short name of a bone, as `limbs.ts` has it. */
const called=(bone: THREE.Object3D | undefined)=>/^Bip01[ _](.+)$/.exec(bone?.name ?? "")?.[1]?.replace(/ /g,"_") ?? "Pelvis";

/**
 * Join an avatar and make it lighter, once. It takes a moment, so it is done
 * while the camp is shown. `model` stands still, as it came.
 */
export function lighten(name: string,model: THREE.Object3D) {
  if (made.has(name)) return;
  const female=name.startsWith("Female"), bones: string[]=[], bone=(one: string)=>{ const at=bones.indexOf(one); return at<0 ? bones.push(one)-1 : at; };
  const spots: number[]=[], ways: number[]=[], places: number[]=[], panels: number[]=[], parts: number[]=[], tones: number[]=[], cover: number[]=[], joints: number[]=[], pulls: number[]=[];
  const near: number[]=[], bare: number[]=[], pictures={} as Pictures;
  const at=new V(), way=new V(), tone=new THREE.Color();
  model.updateMatrixWorld(true);
  const home=model.matrixWorld.clone().invert();
  const meshes: THREE.SkinnedMesh[]=[];
  model.traverse(one=>{ if ((one as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(one as THREE.SkinnedMesh); });
  for (const mesh of meshes) {
    const look=[mesh.material].flat()[0] as THREE.MeshStandardMaterial, {geometry}=mesh, first=panels.length;
    const part=/body/i.test(look.name) ? BODY : /opacity|hair/i.test(look.name) ? STRANDS : HEAD;
    if (!look.map || !geometry.index) return;
    pictures[(["body","head","strands"] as const)[part]!]=look;
    const uv=geometry.attributes.uv as THREE.BufferAttribute, position=geometry.attributes.position!, normal=geometry.attributes.normal!, {skinIndex,skinWeight}=geometry.attributes;
    const own=part===STRANDS ? null : bodyPanels(geometry.index,uv,female,part===HEAD), color=part===STRANDS ? null : reader(look.map), from=home.clone().multiply(mesh.matrixWorld);
    for (let i=0;i<position.count;i++) {
      mesh.getVertexPosition(i,at);
      way.fromBufferAttribute(position,i).addScaledVector(tip.fromBufferAttribute(normal,i),.01);
      mesh.applyBoneTransform(i,way);
      way.sub(at).transformDirection(from);
      at.applyMatrix4(from);
      spots.push(at.x,at.y,at.z);
      ways.push(way.x,way.y,way.z);
      const u=uv.getX(i), v=uv.getY(i), panel=own?.[i] ?? 0, [r,g,b]=color?.(u,v) ?? [0,0,0];
      places.push(u,v);
      parts.push(part);
      panels.push(panel+(part===HEAD ? 10 : 0));
      tone.setRGB(r/255,g/255,b/255,THREE.SRGBColorSpace);
      tones.push(tone.r,tone.g,tone.b);
      cover.push(part===HEAD && !panel && v<.5 ? scalpCoverage(female,400*u,400*v,r,g,b) : 0);
      for (let k=0;k<4;k++) { joints.push(bone(called(mesh.skeleton.bones[skinIndex!.getComponent(i,k)]))); pulls.push(skinWeight!.getComponent(i,k)); }
    }
    for (let i=0;i<geometry.index.count;i++) { const one=first+geometry.index.getX(i); near.push(one); if (part!==STRANDS) bare.push(one); }
  }
  if (!bare.length) return;
  const skin=(one: number)=>panels[one]===0 || panels[one]!>=10;
  const [middle]=simplify(spots,bare,[MIDDLE],skin);

  // Without pictures there are no seams, so all corners in one place become one, and nothing can come apart.
  const joined=new Map<string, number>(), stands: number[]=[], place=bare.map(one=>{
    const key=[0,1,2].map(k=>Math.round(spots[3*one+k]!*2000)).join();
    let found=joined.get(key);
    if (found===undefined) { joined.set(key,found=stands.length); stands.push(one); }
    return found;
  });
  const whole: number[]=[];
  for (let i=0;i<place.length;i+=3) { const [a,b,c]=[place[i]!,place[i+1]!,place[i+2]!]; if (a!==b && b!==c && c!==a) whole.push(a,b,c); }
  const rough=new THREE.BufferGeometry();
  rough.setAttribute("position",new THREE.Float32BufferAttribute(stands.flatMap(one=>spots.slice(3*one,3*one+3)),3));
  rough.setIndex(whole);
  rough.computeVertexNormals();
  const [least]=simplify(rough.attributes.position!.array,whole,[FAR],one=>skin(stands[one]!));
  const moved=new Map<number, number>(), corner=(x: number,y: number,z: number,nx: number,ny: number,nz: number)=>{ spots.push(x,y,z); ways.push(nx,ny,nz); places.push(0,0); parts.push(PLAIN); return parts.length-1; };
  const far=[...least!].map(one=>{
    let now=moved.get(one);
    if (now===undefined) {
      const old=stands[one]!, {position,normal}=rough.attributes;
      moved.set(one,now=corner(position!.getX(one),position!.getY(one),position!.getZ(one),normal!.getX(one),normal!.getY(one),normal!.getZ(one)));
      panels.push(panels[old]!); cover.push(cover[old]!); tones.push(...tones.slice(3*old,3*old+3));
      joints.push(...joints.slice(4*old,4*old+4)); pulls.push(...pulls.slice(4*old,4*old+4));
    }
    return now;
  });
  const shade=[...far], back=bone("Spine2");
  for (const lump of [new THREE.BoxGeometry(.35,.45,.21).translate(0,1.2,-.18),new THREE.CylinderGeometry(.068,.068,.49,7).rotateZ(Math.PI/2).translate(0,1.46,-.18)]) {
    const {position,normal}=lump.attributes, first=parts.length;
    for (let i=0;i<position!.count;i++) {
      corner(position!.getX(i),position!.getY(i),position!.getZ(i),normal!.getX(i),normal!.getY(i),normal!.getZ(i));
      panels.push(1); cover.push(0); tones.push(0,0,0); joints.push(back,0,0,0); pulls.push(1,0,0,0);
    }
    for (const one of lump.index!.array) shade.push(first+one);
  }

  const shape=new THREE.BufferGeometry(), ranges={} as Figure["ranges"], faces: number[]=[];
  for (const [version,list] of [["near",near],["middle",middle!],["far",far],["shade",shade]] as const) {
    ranges[version]=[faces.length,list.length];
    for (const one of list) faces.push(one);
  }
  for (const [key,values,size] of [["position",spots,3],["normal",ways,3],["uv",places,2],["panel",panels,1],["part",parts,1],["tone",tones,3],["cover",cover,1],["skinWeight",pulls,4]] as const) shape.setAttribute(key,new THREE.Float32BufferAttribute(values,size));
  shape.setAttribute("skinIndex",new THREE.Uint8BufferAttribute(joints,4));
  shape.setAttribute("rest",shape.attributes.position!);
  shape.setIndex(faces);
  made.set(name,{shape,ranges,bones,female,pictures});
}
const tip=new V();
