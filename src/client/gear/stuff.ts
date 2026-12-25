// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the things in a pack are made of. All of them share one picture, which
// has sixteen kinds of stuff in it, so that everything on a hiker is drawn at
// once. `tools/surfaces/kit.mjs` made the picture.
import * as THREE from "three";

/** The squares of the picture, four in a row, from its top left. */
export const CLOTH=0, WOOL=1, LEATHER=2, WOOD=3, METAL=4, PAINT=5, BRAID=6, KNIT=7, QUILT=8, PATCHES=9, ENAMEL=10, RUBBER=11, FUR=12, SAIL=13, STEEL=14, PAPER=15;
/** How rough each is, how much of a metal, and how deep its bumps are. */
const TOUCH: [rough: number, metal: number, deep: number][]=[[.95,0,1],[1,0,1.2],[.62,0,1],[.6,0,.6],[.36,.85,.22],[.42,.15,.3],[.9,0,1.2],[.95,0,1.4],[.8,0,1.6],[.95,0,1],[.25,.1,.4],[.8,0,1],[1,0,1.6],[.55,0,1],[.3,.95,.2],[.9,0,.6]];

/** One piece of a thing: a shape, what it is made of, and its color. */
export interface Piece {
  shape: THREE.BufferGeometry;
  of: number;
  color: THREE.ColorRepresentation;
  /** How many meters one square covers. */
  size?: number;
  /** For something long, such as a rope: how often the square goes round it, and along it, in place of `size`. */
  wrap?: [round: number, along: number];
  /** How much of its color it shines with, with no light on it. */
  shine?: number;
}

/** Turn and move a shape, in that order. */
export function at(shape: THREE.BufferGeometry,x=0,y=0,z=0,turn: [number, number, number]=[0,0,0],scale: [number, number, number] | number=1) {
  const size=typeof scale==="number" ? [scale,scale,scale] as const : scale;
  return shape.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),new THREE.Vector3(...size)));
}

/** Join pieces into one shape. The picture is laid on each from the side that it faces most. */
export function made(pieces: readonly Piece[]): THREE.BufferGeometry {
  const spots: number[]=[], ways: number[]=[], places: number[]=[], shades: number[]=[], kinds: number[]=[];
  const one=new THREE.Color(), a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3(), face=new THREE.Vector3(), edge=new THREE.Vector3(), three=[a,b,c];
  for (const {shape,of,color,size=.22,wrap,shine=0} of pieces) {
    const flat=shape.index ? shape.toNonIndexed() : shape, position=flat.attributes.position!, normal=flat.attributes.normal!, uv=flat.attributes.uv, own=flat.attributes.color;
    one.set(color);
    // Every piece begins somewhere else in its square, so that two straps do not have the same scratch.
    const shift=(spots.length*.0137)%1;
    for (let i=0;i<position.count;i+=3) {
      a.fromBufferAttribute(position,i); b.fromBufferAttribute(position,i+1); c.fromBufferAttribute(position,i+2);
      face.subVectors(b,a).cross(edge.subVectors(c,a));
      const x=Math.abs(face.x), y=Math.abs(face.y), z=Math.abs(face.z);
      for (let k=0;k<3;k++) {
        const p=three[k]!;
        spots.push(p.x,p.y,p.z);
        ways.push(normal.getX(i+k),normal.getY(i+k),normal.getZ(i+k));
        if (wrap && uv) places.push(uv.getX(i+k)*wrap[0],uv.getY(i+k)*wrap[1]);
        else places.push((x>y && x>z ? p.z : p.x)/size+shift,(y>=x && y>=z ? p.z : p.y)/size+shift);
        shades.push(one.r*(own?.getX(i+k) ?? 1),one.g*(own?.getY(i+k) ?? 1),one.b*(own?.getZ(i+k) ?? 1));
        kinds.push(of,shine);
      }
    }
  }
  const all=new THREE.BufferGeometry();
  for (const [name,list,many] of [["position",spots,3],["normal",ways,3],["uv",places,2],["color",shades,3],["stuff",kinds,2]] as const) all.setAttribute(name,new THREE.Float32BufferAttribute(list,many));
  return all;
}

/** When both pictures are here, for whoever draws something only once. */
let here: Promise<unknown> | undefined;
export function pictured() { ask(); return here!; }
let pictures: { skins: { value: THREE.Texture }; rises: { value: THREE.Texture }; seen: { value: number } } | undefined;
function ask() {
  if (pictures) return pictures;
  const loader=new THREE.TextureLoader(), seen={value:0}, load=(name: string)=>{ let map!: THREE.Texture; const done=new Promise<void>(resolve=>{ map=loader.load(`/surfaces/${name}.webp`,()=>resolve(),undefined,()=>resolve()); }); return {map,done}; };
  const {map: skins,done: first}=load("kit-gear"), {map: rises,done: second}=load("kit-gear-bump");
  here=Promise.all([first.then(()=>{ if (skins.image) seen.value=1; }),second]);
  skins.colorSpace=THREE.SRGBColorSpace;
  for (const map of [skins,rises]) map.anisotropy=8;
  return pictures={skins:{value:skins},rises:{value:rises},seen};
}

const SHADER=`
  uniform sampler2D skins,rises;uniform float seen;varying vec2 vPlace,vStuff;
  const vec3 TOUCH[16]=vec3[16](${TOUCH.map(one=>`vec3(${one.map(n=>n.toFixed(2)).join(",")})`).join(",")});
  /** One dot of a square. What is woven or painted repeats. The others are laid mirrored, so that no edge shows. */
  vec4 dab(sampler2D map,vec2 at,vec2 dx,vec2 dy){
    int n=int(vStuff.x+.5);
    vec2 in2=n==${BRAID}||n==${KNIT}||n==${QUILT}||n==${PATCHES}||n==${RUBBER}||n==${PAINT}||n==${ENAMEL}?fract(at):1.-abs(mod(at,2.)-1.);
    float most=max(length(dx),length(dy));float far=min(1.,.045/max(most,1e-6));
    return textureGrad(map,(vec2(mod(float(n),4.),3.-floor(float(n)/4.))+.012+in2*.976)*.25,dx*far*.25,dy*far*.25);
  }
  vec3 leant(vec3 spot,vec3 normal,vec2 rise,float face){
    vec3 x=dFdx(spot),y=dFdy(spot),r1=cross(y,normal),r2=cross(normal,x);float d=dot(x,r1)*face;
    return normalize(abs(d)*normal-sign(d)*(rise.x*r1+rise.y*r2));
  }
`;

/** The one material of everything that is carried. `sheer` is for thin cloth, which is seen from both sides. */
export function stuff(sheer=false): THREE.MeshStandardMaterial {
  return sheer ? thin ??= material(true) : thick ??= material(false);
}
let thick: THREE.MeshStandardMaterial | undefined, thin: THREE.MeshStandardMaterial | undefined;
function material(sheer: boolean) {
  const all=new THREE.MeshStandardMaterial({vertexColors:true,side:sheer ? THREE.DoubleSide : THREE.FrontSide});
  all.customProgramCacheKey=()=>"gear";
  all.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,ask());
    shader.vertexShader="attribute vec2 stuff;varying vec2 vPlace,vStuff;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvPlace=uv;vStuff=stuff;");
    shader.fragmentShader=SHADER+shader.fragmentShader
      .replace("#include <color_fragment>",`#include <color_fragment>
        vec2 along=dFdx(vPlace),down=dFdy(vPlace);
        // Before the picture is here, everything has its plain color.
        diffuseColor.rgb*=mix(vec3(.7),1.3*dab(skins,vPlace,along,down).rgb,seen);`)
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=TOUCH[int(vStuff.x+.5)].x;")
      .replace("#include <metalnessmap_fragment>","float metalnessFactor=TOUCH[int(vStuff.x+.5)].y;")
      .replace("#include <normal_fragment_maps>",`
        float high=dab(rises,vPlace,along,down).r;
        // From afar, what is rough is only a color.
        float near=1.-smoothstep(3.,9.,length(vViewPosition));
        if(near>0.)normal=leant(-vViewPosition,normal,.004*near*TOUCH[int(vStuff.x+.5)].z*vec2(dab(rises,vPlace+along,along,down).r-high,dab(rises,vPlace+down,along,down).r-high),faceDirection);`)
      .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=vStuff.y*diffuseColor.rgb;");
  };
  return all;
}

let pane: THREE.MeshStandardMaterial | undefined;
/** The glass of lamps and jars, tinted by its corners. */
export function glass(): THREE.MeshStandardMaterial {
  if (pane) return pane;
  pane=new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.34,roughness:.06,depthWrite:false});
  pane.customProgramCacheKey=()=>"gear-glass";
  pane.onBeforeCompile=shader=>{
    shader.vertexShader="attribute vec2 stuff;varying float shines;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nshines=stuff.y;");
    shader.fragmentShader="varying float shines;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=shines*diffuseColor.rgb;");
  };
  return pane;
}
