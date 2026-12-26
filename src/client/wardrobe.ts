// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";
import { LOOK_COLORS } from "../look.ts";
import type { Look } from "./api.ts";
import { rememberRest, showMarks } from "./marks.ts";
import type { Marks } from "./marks.ts";
import { drawOn } from "./draw-on.ts";

/** Where one panel of clothing lies in the atlas, and what it is. */
interface Panel {
  left: number;
  right: number;
  top: number;
  bottom: number;
  id: number;
}

// The Rocketbox body is one material, but the artist separated the individual
// garment panels at UV seams. Assign a single constant to each connected panel.
// The two 01 rigs have different atlas layouts. We measure both texture
// atlases on a 600-unit grid, from the top left.
export function bodyPanels(index: THREE.BufferAttribute, uv: THREE.BufferAttribute, female: boolean, head=false) {
  const parent = Uint32Array.from({length:uv.count}, (_,i) => i);
  function root(i: number) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]!]!;
      i = parent[i]!;
    }
    return i;
  }
  for (let i=0; i<index.count; i+=3) {
    const a = root(index.getX(i));
    parent[root(index.getX(i+1))] = a;
    parent[root(index.getX(i+2))] = a;
  }
  const pieces = new Map<number, Panel>();
  for (let i=0;i<uv.count;i++) {
    const id = root(i);
    if (!pieces.has(id)) pieces.set(id,{left:600,right:0,top:600,bottom:0} as Panel);
    const part = pieces.get(id)!;
    const u = 600*Math.min(uv.getX(i),1-uv.getX(i));
    const v = 600*uv.getY(i);
    part.left = Math.min(part.left,u);
    part.right = Math.max(part.right,u);
    part.top = Math.min(part.top,v);
    part.bottom = Math.max(part.bottom,v);
  }
  // 0 skin, 1 shirt, 2 trousers, 3 footwear, 4 trim, 5 outsole.
  for (const part of pieces.values()) {
    const u = (part.left+part.right)/2, v = (part.top+part.bottom)/2;
    if (head) {
      // The face spans the atlas. The eyes, mouth and ponytail are detached.
      part.id = part.top<30 ? 0 : female && part.left<146 && part.top>360 && part.bottom-part.top>130 ? 1 : 2;
    } else if (female) {
      if (u<190 && v>340) part.id = 2;
      else if (v<160 && u>85) part.id = part.bottom<95 ? 5 : 3;
      else if (v<160 || (u>15 && u<130 && v<320) || (part.left>275 && v<315)) part.id = 0;
      else part.id = 1;
    } else {
      if (u<190 && v<150) part.id = 2;
      else if ((u<130 && (v<260 || v>365)) || part.top>568) part.id = 0;
      else if (u<240 && v>410) part.id = part.bottom<515 ? 5 : 3;
      else if (v>510 || part.left>260 || (part.right<240 && u>200)) part.id = 4;
      else part.id = 1;
    }
  }
  return Float32Array.from(parent,(_,i)=>pieces.get(root(i))!.id);
}

const fabric = `
  float lightness = sqrt(dot(diffuseColor.rgb, vec3(.26,.62,.12)));
  vec3 tone;
  if (vPanel < .5) {
    tone = skinTone * pow(max(.06,lightness / (female ? .60 : .565)),1.7);
  } else if (vPanel < 1.5) {
    float folds = lightness / (female ? .482 : .73);
    tone = shirtTone * pow(max(.12,folds),female ? 1.95 : 1.28);
  } else if (vPanel < 2.5) {
    tone = pantsTone * pow(max(.09,lightness / (female ? .263 : .59)),1.65);
  } else if (vPanel < 3.5) {
    float leather = lightness / (female ? .103 : .355);
    tone = bootTone * clamp(pow(leather,1.38),.13,2.1);
    if (!female && lightness > .51) tone = mix(tone, vec3(.43,.385,.30),smoothstep(.51,.7,lightness));
  } else if (vPanel < 4.5) {
    tone = shirtTone * (.21+lightness);
  } else {
    tone = vec3(.013,.011,.009) + bootTone * lightness * .23;
  }
  diffuseColor.rgb = tone;
`;

// Hair and skin share the head material. Trace each 01 atlas separately on a
// 400-unit grid, including the ears, part, sideburns and uneven nape. Inside
// the narrow fringe, use the source pixels to resolve the individual wisps.
const crop: [x: number, y: number][] = [[0,166],[15,166],[27,171],[45,179],[60,177],[72,171],[84,162],
  [85,142],[102,140],[106,145],[110,136],[114,148],[123,134],[136,101],
  [149,89],[166,78],[176,75],[188,68],[237,59],[244,60],[263,94],
  [272,127],[281,149],[282,135],[294,142],[308,139],[319,166],[330,172],
  [337,188],[350,187],[384,167],[400,166]];
const swept: [x: number, y: number][] = [[0,171],[31,158],[51,151],[68,136],[78,122],[91,116],[108,121],[118,133],
  [125,124],[132,95],[146,65],[170,58],[200,48],[226,55],[259,63],
  [276,98],[282,128],[288,131],[296,119],[317,116],[331,125],[341,138],[353,151],
  [379,161],[400,171]];

function fade(lo: number,hi: number,n: number) {
  const t = Math.max(0,Math.min(1,(n-lo)/(hi-lo)));
  return t*t*(3-2*t);
}

export function scalpCoverage(female: boolean,x: number,y: number,r: number,g: number,b: number) {
  const line = female ? swept : crop;
  let i = 1;
  while (i < line.length-1 && line[i]![0] < x) i++;
  const [x0,y0] = line[i-1]!, [x1,y1] = line[i]!;
  const inside = y < y0 + (x-x0)*(y1-y0)/(x1-x0);
  const feather = female ? 5 : 4;
  // Distance to the nearest point on the whole contour stays continuous
  // where a steep temple meets the shallower forehead.
  let nearest = 4*feather*feather;
  for (let j=1; j<line.length; j++) {
    const [ax,ay] = line[j-1]!, [bx,by] = line[j]!;
    if (ax>x+2*feather) break;
    if (bx<x-2*feather) continue;
    const dx=bx-ax, dy=by-ay;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
    nearest = Math.min(nearest,(x-ax-t*dx)**2+(y-ay-t*dy)**2);
  }
  const distance = (inside ? 1 : -1)*Math.sqrt(nearest);
  // The swept hair is less red than the adjacent skin. The short cut
  // has a stronger contrast in brightness. Keep ear shadows out of both.
  const strand = female ? 1-fade(36,49,r-g) : 1-fade(63,146,.45*r+.45*g+.1*b);
  const boundary = fade(-feather,feather,distance);
  const weight = (female ? .57 : .9)*(1-fade(feather*.5,feather*2,Math.abs(distance)));
  const coverage = boundary + weight*(strand-boundary);
  // The darker roots behind the ears share the skin's red tones. Keep
  // the fine boundary, but don't let skin tint bleed into solid hair.
  return female ? fade(.12,.82,coverage) : coverage;
}

const scalpMaps = new WeakMap<THREE.Texture, THREE.Texture>();
function scalpMap(map: THREE.Texture,female: boolean) {
  if (scalpMaps.has(map)) return scalpMaps.get(map);
  const {width,height} = map.image as HTMLImageElement;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = drawOn(canvas);
  ctx.drawImage(map.image as HTMLImageElement,0,0);
  const {data} = ctx.getImageData(0,0,width,height);
  const mask = new Uint8Array(width*height);
  for (let row=0; row<height/2; row++) {
    for (let col=0; col<width; col++) {
      const i = row*width+col;
      mask[i] = Math.round(255*scalpCoverage(female,400*(col+.5)/width,400*(row+.5)/height,
        data[4*i]!,data[4*i+1]!,data[4*i+2]!));
    }
  }
  const texture = new THREE.DataTexture(mask,width,height,THREE.RedFormat);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  scalpMaps.set(map,texture);
  return texture;
}

// Both the scalp and the translucent cards retain the original highlights.
// Limit the contribution of skin baked into antialiased hairline pixels.
const hairShader = `
  vec3 shadeHair(vec3 source, float coverage) {
    float value = sqrt(dot(source,vec3(.26,.62,.12)));
    float base = female ? .59 : .145;
    float strand = (value - (1.-coverage)*.62) / max(.3,coverage);
    float light = mix(1.,clamp(strand/base,.36,1.48),smoothstep(.55,1.,coverage));
    return hairTone * pow(light,1.48);
  }
`;
/** `cover` is code for how much of a pixel is hair, and `tie` for how much is the band round it. */
const face = (cover: string, tie: string) => `
  if (vPanel < .5) {
    float coverage = ${cover};
    vec3 skin = diffuseColor.rgb * skinTone / vec3(.612,.365,.228);
    skin = mix(skin, skinTone * .82, smoothstep(.04,.82,coverage));
    vec3 tinted = mix(skin, shadeHair(diffuseColor.rgb,coverage),coverage);
    diffuseColor.rgb = mix(tinted,diffuseColor.rgb,${tie});
    cheek = 1.-coverage;
  } else if (vPanel < 1.5) {
    diffuseColor.rgb = shadeHair(diffuseColor.rgb,1.);
  } else {
    diffuseColor.rgb *= .69;
  }
`;
// The black elastic lies at both edges of the swept hair island.
const TIE = "female && vMapUv.y < .19 && abs(vMapUv.x-.5) > .40 ? 1.-smoothstep(.003,.016,diffuseColor.r) : 0.";
const nearFace = "float cheek = 0.;\n" + face("texture2D(scalp, vMapUv).r",TIE);
const hair = `diffuseColor.rgb = shadeHair(diffuseColor.rgb,1.);`;

function dye(shader: THREE.WebGLProgramParametersWithUniforms, look: Look) {
  for (const field of ["skin","shirt","pants","hair","boots"] as const) {
    const name = field === "boots" ? "boot" : field;
    shader.uniforms[name+"Tone"] = {value:new THREE.Color(LOOK_COLORS[look[field]]!)};
  }
}

/** The materials that an avatar came with. */
export interface Pictures { body: THREE.MeshStandardMaterial; head: THREE.MeshStandardMaterial; strands?: THREE.MeshStandardMaterial }

/**
 * The same clothes, the same face and the same hair, for a body that is one
 * shape: see `hiker-light.ts`. `part` says which picture a corner has its
 * color from: the body, the head, the loose strands, or 3 for none, where the
 * color comes with the shape. A `panel` from 10 on is a part of the head.
 */
export function wholeCloth(look: Look, female: boolean, {body,head,strands}: Pictures, marks: Marks) {
  const material = new THREE.MeshStandardMaterial({ map:body.map, normalMap:body.normalMap, normalScale:body.normalScale.clone(), roughness:.85, side:THREE.DoubleSide, shadowSide:THREE.BackSide });
  material.customProgramCacheKey = () => "whole hiker " + female;
  material.onBeforeCompile = shader => {
    dye(shader,look);
    Object.assign(shader.uniforms,{ headMap:{value:head.map}, headBumps:{value:head.normalMap}, strandMap:{value:(strands ?? head).map}, scalp:{value:scalpMap(head.map!,female)} });
    shader.vertexShader = "attribute vec3 tone;attribute float panel,cover,part;varying vec3 vTone;varying float vCover;flat varying float vPanels,vPart;\n" +
      shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvTone = tone;vCover = cover;vPanels = panel;vPart = part;");
    showMarks(shader,marks,`
      vec4 skull = texture2D(headMap,vMapUv), lock = texture2D(strandMap,vMapUv);
      float hairline = texture2D(scalp,vMapUv).r, band = ${TIE.replace("diffuseColor","skull")};
      float cheek = 0., vPanel = vPanels > 9. ? vPanels - 10. : vPanels;
      bool plain = vPart > 2.5;
      if (plain) diffuseColor.rgb = vTone;
      else if (vPart > .5) diffuseColor.rgb = vPart > 1.5 ? lock.rgb : skull.rgb;
      if (vPart > 1.5 && !plain) { if (lock.a < .4) discard; ${hair} }
      else if (vPanels > 9.) { ${face("plain ? vCover : hairline","plain ? 0. : band")} }
      else { ${fabric} cheek = vPanel < .5 ? 1. : 0.; }
    `,"cheek");
    shader.fragmentShader = `
      uniform vec3 skinTone, shirtTone, pantsTone, hairTone, bootTone;
      uniform sampler2D headMap, headBumps, strandMap, scalp;
      const bool female = ${female};
      varying vec3 vTone;varying float vCover;flat varying float vPanels,vPart;
      ${hairShader}
    ` + shader.fragmentShader.replace("#include <normal_fragment_maps>",`
      if (vPart < 1.5) {
        vec3 bump = (vPart > .5 ? texture2D(headBumps,vNormalMapUv) : texture2D(normalMap,vNormalMapUv)).xyz * 2. - 1.;
        bump.xy *= normalScale;
        normal = normalize(tbn * bump);
      }`);
  };
  return { material, dots:marks.dots };
}

/** `model` is the whole body, before it has moved. */
export function dress(material: THREE.MeshStandardMaterial, mesh: THREE.Mesh, look: Look, marks: Marks, model: THREE.Object3D) {
  const female = look.body === "Female_Adult_01";
  const body = /body/i.test(material.name);
  const strands = /opacity|hair/i.test(material.name);
  const source = mesh.geometry;
  mesh.geometry = source.clone();
  rememberRest(mesh,model,source);
  if (!strands) {
    mesh.geometry.setAttribute("panel", new THREE.BufferAttribute(
      bodyPanels(source.index!,source.attributes.uv as THREE.BufferAttribute,female,!body),1));
    material.transparent = false;
    material.opacity = 1;
    material.alphaTest = 0;
  }
  if (strands) {
    material.transparent = true;
    material.depthWrite = false;
    material.alphaTest = .025;
  }
  const scalp = !body && !strands ? scalpMap(material.map!,female) : null;
  const code = body ? fabric : strands ? hair : nearFace;
  material.customProgramCacheKey = () => "rocketbox-" + material.name;
  material.onBeforeCompile = shader => {
    if (scalp) shader.uniforms.scalp = {value:scalp};
    dye(shader,look);
    if (!strands) {
      shader.vertexShader = "attribute float panel; varying float vPanel;\n" +
        shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvPanel = panel;");
    }
    showMarks(shader,marks,code,body ? "vPanel<.5?1.:0." : strands ? "0." : "cheek");
    shader.fragmentShader = `
      uniform vec3 skinTone, shirtTone, pantsTone, hairTone, bootTone;
      const bool female = ${female};
      ${scalp ? "uniform sampler2D scalp;" : ""}
      ${!body ? hairShader : ""}
      ${!strands ? "varying float vPanel;" : ""}
    ` + shader.fragmentShader;
  };
}
