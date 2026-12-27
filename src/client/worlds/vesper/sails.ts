// SPDX-License-Identifier: MIT

// The trees of Sail Wood. Each has one black leaf, as large as a sail, and a
// bare silver frame. The wind on Vesper always blows from the cold side to the
// hot one, so it comes from behind a leaf that faces the sun, and would carry
// it off. That is why the frame stands on the sunny side, for the leaf to lean
// on. From the shadows a wood of them is a black wall. From the sun it is
// a winter forest of silver poles, with nothing behind them but the dark.
import * as THREE from "three";
import { partLeaves } from "../../part.ts";
import { rework } from "../../rework.ts";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bark } from "../clad.ts";
import { lookAt, noise, phone, rise, speck } from "../painter.ts";
import type { Things } from "../../api.ts";
import type { Model } from "../painter.ts";
import { limb, put } from "../props.ts";
import { clad, surface } from "../surfaces.ts";
import { cutOut, EDGES, letThrough, starlit } from "../thin.ts";
import { WIND, WINDY } from "../wind.ts";

/** How every sail stands now: `x` is how far it leans back to look at the sun, in radians, and `y` how far it has closed for the night, from 0 to 1. */
export const pose={value:new THREE.Vector2(.15,0)};

/** One dot for each square meter of the wood: how far a leaf that is tied there can lean back before it meets the tree behind it, in radians. */
const WIDE=128, space=new THREE.DataTexture(new Float32Array(WIDE*WIDE).fill(2),WIDE,WIDE,THREE.RedFormat,THREE.FloatType), corner=new THREE.Vector2();
const SPACE={space:{value:space},corner:{value:corner}};
/** A leaf that leans on somebody else's trunk lets the tip of it through. So each looks at who stands behind it. `trees` are as the server tells of them. */
export function makeSpace(trees: Things["at"],middle: { x: number; z: number }) {
  const all=space.image.data as Float32Array;
  corner.set(Math.floor(middle.x)-WIDE/2,Math.floor(middle.z)-WIDE/2);
  all.fill(2);
  for (const [x,z,,size] of trees) {
    const i=Math.floor(Math.fround(x))-corner.x, j=Math.floor(Math.fround(z))-corner.y;
    if (i<0 || j<0 || i>=WIDE || j>=WIDE) continue;
    for (const [ox,oz,,other] of trees) {
      // From the leaf to the limbs of the tree behind it, which reach out toward the sun, and how far up the two of them can meet.
      const gap=ox-x-.3*size-.6*other, high=Math.min(8.7*size,10.9*other-size);
      if (ox-x<.5 || ox-x>7 || Math.abs(oz-z)>2.9*size+1.6*other) continue;
      all[j*WIDE+i]=Math.min(all[j*WIDE+i]!,Math.max(0,Math.atan2(gap-.07*high*high/(8.7*size),high)));
    }
  }
  space.needsUpdate=true;
}

/** Lean back, close, and belly in the wind. `tied` is where a sail is tied to its pole, and how tall it is. */
const sailing=(shader: Parameters<THREE.Material["onBeforeCompile"]>[0])=>{
  Object.assign(shader.uniforms,WIND,SPACE,{pose});
  shader.vertexShader=`attribute vec4 tied;uniform vec2 pose,corner;uniform highp sampler2D space;${WINDY}
    float room(vec2 root){ivec2 at=ivec2(floor(root)-corner);return any(lessThan(at,ivec2(0))) || any(greaterThanEqual(at,ivec2(${WIDE}))) ? 2. : texelFetch(space,at,0).r;}
    vec3 lean(vec3 v,float by){float c=cos(by),s=sin(by);return vec3(v.x*c+v.y*s,v.y*c-v.x*s,v.z);}
    vec3 shut(vec3 v,float by){float c=cos(by),s=sin(by);return vec3(v.x*c-v.z*s,v.y,v.x*s+v.z*c);}
  `+shader.vertexShader
    .replace("#include <uv_vertex>",`#include <uv_vertex>
      vec3 hung=position-tied.xyz;
      vec2 root=vec2(0.);
      #ifdef USE_INSTANCING
        root=instanceMatrix[3].xz;
      #endif
      float up=clamp(hung.y/tied.w,0.,1.),aside=abs(hung.z)/tied.w,mood=fract(root.x*.37+root.y*.73);
      vec2 blown=push(root+vec2(0.,hung.z));
      float flap=sin(breeze*(2.2+mood)+root.x*.7+root.y*.9+up*4.+hung.z*.8);
      hung.x+=tied.w*up*(.05*blown.x*(.4+3.*aside)+.045*length(blown)*flap*aside);
      float back=min(pose.x*(.85+.3*mood),room(root))+.012*flap*length(blown),fold=sign(hung.z)*pose.y*(.8+.4*mood)*smoothstep(0.,.3,up);
      hung=tied.xyz+lean(shut(hung,fold),back);`)
    // The light comes from behind a leaf, so it would lie in its own shadow, in stripes. It looks half a meter nearer to the sun, where only another leaf can be in the way.
    .replace("#include <shadowmap_vertex>",`#include <shadowmap_vertex>
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        vDirectionalShadowCoord[0].z-=.0085;
      #endif`)
    .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=lean(shut(objectNormal,fold),back);")
    .replace("#include <begin_vertex>","vec3 transformed=hung;");
};

/** Where the player is. */
export const beside={value:new THREE.Vector2()};
/** The light is so low that the shadow of a tree thirty meters off lies over everything here. Trees further off than that throw none, and the shadow of a whole leaf would come at one step. So it opens as somebody walks up, over some ten meters. */
const opening=(shader: Parameters<THREE.Material["onBeforeCompile"]>[0])=>{
  shader.uniforms.beside=beside;
  shader.vertexShader="uniform vec2 beside;\n"+shader.vertexShader.replace("vec3 hung=position-tied.xyz;",`vec3 hung=position-tied.xyz;
      #ifdef USE_INSTANCING
        hung*=1.-smoothstep(22.,32.,distance(beside,instanceMatrix[3].xz));
      #endif`);
};

/** What a sail is made of. It drinks light, except near its edges, where it is thin. */
function drinking(map: THREE.Texture,parts=true) {
  const leaf=cutOut(new THREE.MeshStandardMaterial({map,normalMap:surface("vesper-sail-bump"),normalScale:new THREE.Vector2(1.1,1.1),color:0xa8a4ac,roughness:.66,...EDGES}));
  // The back never sees the sun, so it never had a reason to be quite so black. All its veins show.
  rework(leaf,"back",shader=>{ shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb*=vec3(3.4,3.1,3.8);"); });
  letThrough(leaf,{color:0xff4a18,much:1.2,both:.015,round:.5,narrow:5,share:"vesper-sail-share"});
  starlit(leaf,1,"vesper-sail-share");
  return parts ? partLeaves(leaf) : leaf;
}
/** Runs along the torn edge of a loose sail, in seconds. */
export const smolder={value:0};
/** For one that the wind has torn off. What light it drank runs out along the tear, so it can be seen against a black sky. */
const torn=(leaf: THREE.MeshStandardMaterial)=>rework(leaf,"loose",shader=>{
  shader.uniforms.smolder=smolder;
  shader.vertexShader="attribute float rim;varying vec3 vTear;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvTear=vec3(position.yz,rim);");
  shader.fragmentShader="uniform float smolder;varying vec3 vTear;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
    float ragged=.5+.25*sin(vTear.x*9.+smolder*1.7)+.25*sin(vTear.y*13.-vTear.x*5.-smolder*2.3),tear=smoothstep(.72-.16*ragged,1.,vTear.z);
    totalEmissiveRadiance+=vec3(1.,.27+.3*tear*tear,.05+.12*tear*tear)*tear*(1.4+2.2*tear*ragged);`);
});
export const loose=()=>clad("vesper-sail-cut","loose",map=>torn(drinking(map)));
/** The same for one that somebody has picked. Whoever bends over it wants to see it, so it makes no room for them. */
export const picked=()=>clad("vesper-sail-cut","picked",map=>torn(drinking(map,false)));
const canvas=()=>clad("vesper-sail-cut","sail",map=>{
  const leaf=rework(drinking(map),"sail",sailing);
  // It is drawn as one shape, and the camera goes through it.
  leaf.userData.alone=leaf.userData.airy=true;
  leaf.userData.shadow=rework(new THREE.MeshDepthMaterial({map,alphaTest:EDGES.alphaTest,side:THREE.DoubleSide}),"opening-sail",shader=>{ sailing(shader); opening(shader); });
  return leaf;
});

/** How much of Vesper's flare is in the sky, for a tree that stands far from home, and the time in seconds. */
export const homesick={value:new THREE.Vector2()};
/** The leaf of a tree that somebody planted elsewhere. When the sun that it was made for flashes, its veins light up, wherever it is. */
const abroad=()=>clad("vesper-sail-cut","abroad",map=>{
  const leaf=rework(rework(drinking(map),"sail",sailing),"abroad",shader=>{
    shader.uniforms.homesick=homesick;
    shader.fragmentShader="uniform vec2 homesick;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      { float vein=texture2D(throughShare,vMapUv).r,runs=.6+.4*sin(vMapUv.y*26.-homesick.y*2.1);
        totalEmissiveRadiance+=homesick.x*vec3(.05,.95,.42)*vein*vein*(.35+1.5*runs*vein); }`);
  });
  leaf.userData.airy=true;
  return leaf;
});

interface Sail { /** Where it is tied, how tall and how wide it is, and which of the three pictures it wears. */ at: readonly [x: number, y: number, z: number]; tall: number; wide: number; which: number }

/** How wide a sail is at this height, as a share of its widest, from 0 at the foot to 1 at the tip. A little more than the leaf in the picture. */
const broad=(v: number)=>Math.min(1,.2+1.02*Math.sin(Math.PI*Math.min(1,.04+.93*v))**.62)*rise(-.15,.03,v);

/** How far a leaf stands from where it is tied, this far up it and this far out, in meters. It is cupped to hold the light. */
const cup=({tall,wide}: Sail,up: number,out: number)=>.07*tall*up*up-.5*out*out/wide;

function sail(one: Sail,across: number,up: number): THREE.BufferGeometry {
  const {at:[x,y,z],tall,wide,which}=one;
  const shape=new THREE.PlaneGeometry(1,1,across,up), spots=shape.attributes.position!, uv=shape.attributes.uv!, tied=new Float32Array(4*spots.count);
  for (let i=0;i<spots.count;i++) {
    // More of it near the foot, where it is round.
    const s=2*spots.getX(i), v=(spots.getY(i)+.5)**1.5, half=.5*broad(v), out=s*half*wide;
    const crease=.05*wide*noise(v*4+which*7,s*2+x)*Math.abs(s);
    // The picture ends flat at the foot. A leaf runs down into its stalk.
    const drawn=2.2*Math.min(.16,Math.abs(out)/wide)**2*(1-v)**6;
    spots.setXYZ(i,x+cup(one,v,out)+crease,y+tall*(v+drawn),z+out);
    uv.setXY(i,(which+.5-.986*s*half)/3,.004+.992*v);
    tied.set([x,y,z,tall],4*i);
  }
  shape.setAttribute("tied",new THREE.BufferAttribute(tied,4));
  shape.computeVertexNormals();
  return shape;
}

/** One leaf by itself, with its middle at the middle. `rim` is 1 at its edge, and 0 along its middle. */
export function looseSail(tall: number,which: number): THREE.BufferGeometry {
  const many=6, shape=sail({at:[0,-tall/2,0],tall,wide:.74*tall,which},many,many), rim=new Float32Array((many+1)**2);
  for (let i=0;i<rim.length;i++) {
    const out=Math.abs(2*(i%(many+1))/many-1), row=Math.floor(i/(many+1));
    rim[i]=row===0 || row===many ? 1 : out;
  }
  shape.setAttribute("rim",new THREE.BufferAttribute(rim,1));
  return shape;
}

/**
 * A leaf of any other shape, for one that has ended up somewhere. `at` places
 * a point of it: how far out from the middle rib, from -.5 to .5 where it is
 * widest, and how far up from its foot, from 0 to 1.
 */
export function bentSail(across: number,up: number,which: number,at: (out: number,v: number)=>readonly [x: number, y: number, z: number]): THREE.BufferGeometry {
  const shape=new THREE.PlaneGeometry(1,1,across,up), spots=shape.attributes.position!, uv=shape.attributes.uv!;
  for (let i=0;i<spots.count;i++) {
    const s=2*spots.getX(i), v=spots.getY(i)+.5, out=s*.5*broad(v);
    spots.setXYZ(i,...at(out,v));
    uv.setXY(i,(which+.5-.986*out)/3,.004+.992*v);
  }
  shape.computeVertexNormals();
  return shape;
}

/** The point this far along a limb of so many straight pieces, where it is drawn, and not where its curve would be. What grows there is joined to it. */
function along(points: Spot[],steps: number,share: number): Spot {
  const line=new THREE.CatmullRomCurve3(points.map(one=>new THREE.Vector3(...one))), piece=Math.min(steps-1,Math.floor(share*steps));
  const {x,y,z}=line.getPointAt(piece/steps).lerp(line.getPointAt((piece+1)/steps),share*steps-piece);
  return [x,y,z];
}

/** Silver bark over a limb. It is darker near the ground, and the picture runs along it. */
function silver(points: [x: number, y: number, z: number][],thick: number,thin: Parameters<typeof limb>[2],around: number,steps: number,knots=steps): THREE.BufferGeometry {
  const shape=limb(points,thick,thin,around,steps,knots), uv=shape.attributes.uv!, at=shape.attributes.position!, shades=new Float32Array(3*at.count);
  let long=0;
  points.forEach((one,i)=>{ const last=points[i-1]; if (last) long+=Math.hypot(one[0]-last[0],one[1]-last[1],one[2]-last[2]); });
  for (let i=0;i<at.count;i++) {
    uv.setXY(i,uv.getY(i)*Math.max(1,Math.round(6*thick)),uv.getX(i)*long/1.7+thick*31);
    const shade=(.42+.58*rise(-.1,1.1,at.getY(i)))*(.86+.2*speck(i%(around+1),Math.round(long*9)));
    shades.fill(shade,3*i,3*i+3);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  // Where it ends in a point, half of the last triangles have no width.
  const last=steps*(around+1), all=[...shape.index!.array], end=typeof thin==="number" ? thin : thin(1);
  if (end<.03) shape.setIndex(all.filter((_,i)=>{ const first=i-i%3; return all.slice(first,first+3).filter(one=>one>=last).length<2; }));
  return shape;
}

/** What one sees of a root from far away: its back, and both sides of it down to the ground. `line` is its middle, and `thick` how thick it is at each of those points. */
function rootBack(line: Spot[],thick: number[],wear: number): THREE.BufferGeometry {
  const spots: number[]=[], uv: number[]=[], shades: number[]=[], faces: number[]=[];
  let long=0;
  line.forEach(([x,y,z],i)=>{
    const before=line[Math.max(0,i-1)]!, after=line[Math.min(line.length-1,i+1)]!, dx=after[0]-before[0], dz=after[2]-before[2], much=Math.hypot(dx,dz) || 1, wide=thick[i]!, first=3*i;
    long+=Math.hypot(x-before[0],y-before[1],z-before[2]);
    for (const side of [-1,0,1]) {
      const up=side ? y-.35*wide : y+wide;
      spots.push(x-side*1.05*wide*dz/much,up,z+side*1.05*wide*dx/much);
      uv.push(.5+.5*side,long/1.7+wear);
      shades.push(...Array<number>(3).fill((.42+.58*rise(-.1,1.1,up))*.96));
    }
    if (i) for (const k of [0,1]) faces.push(first-3+k,first-2+k,first+k, first-2+k,first+1+k,first+k);
  });
  const shape=new THREE.BufferGeometry();
  for (const [name,values,size] of [["position",spots,3],["uv",uv,2],["color",shades,3]] as const) shape.setAttribute(name,new THREE.Float32BufferAttribute(values,size));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

type Spot=[x: number, y: number, z: number];
interface Tree { trunk: number; top: number; bow: number; foot: number; tall: number; wide: number; which: number }
/** One tree, one leaf. It has put everything it has into that. The server knows these three as well, and gives shade where the shadows of their leaves lie: `LEAVES` in `shadow.rt`. */
export const TREES: Tree[]=[
  {trunk:.27,top:10.9,bow:.3,foot:1.6,tall:8.7,wide:6.1,which:0},
  // This one never grew tall, and is as wide as a barn door.
  {trunk:.25,top:9,bow:-.35,foot:.95,tall:7.6,wide:6,which:2},
  // A young one, with everything still ahead of it.
  {trunk:.19,top:7.9,bow:.25,foot:1.3,tall:6.2,wide:4.3,which:1},
];

/** Where the middle of a trunk is at each height. */
const mastOf=({top,bow}: Pick<Tree,"top" | "bow">)=>(y: number): Spot=>[-.05*Math.sin(y*.9)-.02*y,y,bow*Math.sin(Math.PI*Math.min(1,y/top)*.9)*.9];
/** They all look at the sun, and no two of them quite agree where it is. */
const AGREE=.16;
/** The trunk of the tree that stands here, in its full size: where its middle is at each height, from its foot, and how thick it is there. */
export function trunkOf(x: number,z: number,turn=0) {
  const tree=TREES[lookAt(TREES.length,x,z)]!, mast=mastOf(tree), facing=AGREE*(turn/Math.PI-1), low=Math.cos(facing), side=Math.sin(facing);
  return (y: number)=>{ const [across,,along]=mast(y); return {x:across*low+along*side,z:along*low-across*side,thick:tree.trunk*(1-y/tree.top)**.7}; };
}

/** How thick a limb is along its length: one that ends in a point, and one that the wind has broken off. */
const pointed=(thick: number)=>(along: number)=>thick*(1-along)**.8+.003;
const snapped=(thick: number)=>(along: number)=>thick*(along<.84 ? 1-.35*along : .72*Math.max(.02,(1-along)/.16));

/**
 * `fine` is for one that is near, and `far` for one that is not. The two trade
 * places while people look, so the far one has every limb, root and twig of the
 * near one, with fewer sides. On a phone `farther` leaves out what is thinner
 * than a dot from there. `shade` only throws a shadow.
 */
function build({trunk,top,bow,foot,tall,wide,which}: Tree,seed: number,how: "fine" | "far" | "farther" | "shade"): THREE.Group {
  const tree=new THREE.Group(), wood: THREE.BufferGeometry[]=[], roll=(use: number)=>speck(use,seed*31), near=how==="fine" && !phone, fine=how==="fine" || how==="far" && !phone, faint=how==="farther", twin=how==="far" && phone || faint;
  const mast=mastOf({top,bow});
  wood.push(silver([[0,-.35,0],mast(top*.12),mast(top*.3),mast(top*.55),mast(top*.8),mast(top)],trunk,along=>trunk*((1-along)**.7+(fine || twin ? 0 : .5*Math.max(0,1-9*along)))+.004,near ? 8 : fine ? 6 : faint ? 4 : twin ? 5 : 3,near ? 11 : fine ? 10 : twin ? 6 : 4,near ? 11 : fine || twin ? 10 : 4));
  // Roots, that hold on to a planet where the wind never stops.
  if (fine || twin) for (let i=0;i<5;i++) {
    const turn=i*1.257+.5*roll(i), bend=turn+(roll(i+50)-.5)*1.5, long=(.8+.9*roll(i+9))*trunk*4.6, x=Math.sin(turn), z=Math.cos(turn);
    const from=mast(trunk*3.2);
    if (twin) {
      wood.push(rootBack([[trunk*.7*x,trunk*1.75,from[2]+trunk*.7*z],[long*.5*x,.22*trunk,long*.5*z],[long*(.4*x+.6*Math.sin(bend)),-.12,long*(.4*z+.6*Math.cos(bend))]],[trunk*.52,trunk*.34,.02],trunk*18));
      continue;
    }
    wood.push(silver([[from[0]+.05*trunk*x,from[1],from[2]+.05*trunk*z],[trunk*1.15*x,trunk*1.05,trunk*1.15*z],[long*.55*x,.1*trunk,long*.55*z],[long*(.4*x+.6*Math.sin(bend)),-.12,long*(.4*z+.6*Math.cos(bend))]],trunk*.6,.02,near ? 5 : 4,near ? 5 : 3));
  }
  // On the dark side of the bark, and not in it.
  const leaf: Sail={at:[1.25*trunk,foot,mast(foot+.4*tall)[2]],tall,wide,which}, [x,y,z]=leaf.at;
  // The stalk of the leaf. It ends just above where the leaf is tied. Higher up the leaf leans one way and then another with the sun, and would let the tip of it through.
  const low=mast(y-.7), stalk=trunk*.42;
  if (how!=="shade") wood.push(silver([low,[(low[0]+x)/2+.06,y-.4,(low[2]+z)/2],[x-.02,y-.02,z],[x-.01,y+.13,z]],stalk,along=>stalk*(1-along)**.5+.003,fine ? 5 : 3,fine ? 6 : 3,twin ? 6 : undefined));
  /** Just in front of the leaf, on the sunny side of it, where it leans on whatever is there. */
  const against=(up: number,out: number): Spot=>[x+cup(leaf,up,out)-.09,y+tall*up,z+out];
  const pairs=how==="shade" ? 2 : phone ? 4 : 7;
  for (let i=0;i<pairs;i++) for (const side of [-1,1]) {
    const start=.03+.72*(i+.75*roll(i*7+side+3))/pairs, end=Math.min(.95,start+.17+.12*roll(i+side*3+40)), out=side*.45*wide*broad(end)*(.8+.25*roll(i*5+side+70));
    // It sets out sideways, and then remembers where the light is.
    const from=mast(y+tall*start), tip=against(end,out), half=against(start*.6+end*.4,.52*out), mid: Spot=[half[0]-.1-.22*roll(i+side*11+90),half[1]-.12,half[2]], thick=trunk*(.33-.16*i/pairs);
    const gone=(fine || twin) && roll(i*3+side+130)>.86, steps=near ? 6 : fine ? 4 : 2;
    const line: Spot[]=gone ? [from,mid,[(mid[0]+tip[0])/2,(mid[1]+tip[1])/2-.05,(mid[2]+tip[2])/2]] : [from,mid,tip];
    wood.push(silver(line,thick,(gone ? snapped : pointed)(thick),near ? 5 : 3,steps,near ? 6 : fine || twin ? 4 : 2));
    if (!fine && !twin || faint || gone) continue;
    // Twigs, most of them bare for ever.
    const inner=Math.hypot(mid[0]-from[0],mid[1]-from[1],mid[2]-from[2]), outer=Math.hypot(tip[0]-mid[0],tip[1]-mid[1],tip[2]-mid[2]);
    const twig=(share: number,climb: number,long: number)=>{
      const a=along(line,steps,(inner+outer*share)/(inner+outer));
      wood.push(silver([a,[a[0]-.2*long,a[1]+climb*.5,a[2]+side*long*.6],[a[0]-.16*long,a[1]+climb*1.2,a[2]+side*long*.85]],thick*.34,pointed(thick*.34),3,near ? 3 : fine ? 2 : 1,near ? 3 : 2));
    };
    twig(.02,.16*tall*(.7+.6*roll(i+side+160)),.09*wide);
    if (!phone && i%2) twig(.38,-.05*tall,.12*wide);
  }
  // Branches that lost what they had, low down, some of them to the wind.
  if (fine || twin && !faint) for (let i=0;i<3;i++) {
    const at=top*(.09+.06*i+.04*roll(i+20)), side=i%2 ? 1 : -1, from=mast(at), long=.6+.8*roll(i+30), thick=trunk*.26, lost=roll(i+33)>.45;
    wood.push(silver([from,[from[0]-.25*long,at+.1,from[2]+side*.5*long],[from[0]-.3*long,at+.1+.45*long,from[2]+side*.9*long]],thick,(lost ? snapped : pointed)(thick),near ? 5 : 3,near ? 7 : fine ? 4 : 2,near ? 7 : 4));
  }
  put(tree,mergeGeometries(wood),bark("vesper-bark",{roughness:.7,parts:true}));
  put(tree,sail(leaf,near ? 10 : fine ? 6 : how==="shade" ? 2 : 4,near ? 12 : fine ? 7 : how==="shade" ? 4 : 5),canvas());
  return tree;
}

export const sailTree=(seed: number): Model=>()=>{
  const one=TREES[seed-1]!, tree=build(one,seed,"fine");
  tree.userData.fixed=AGREE;
  tree.userData.far=build(one,seed,"far");
  tree.userData.casts=build(one,seed,"shade");
  // The light reaches 35 meters. A trunk that begins to throw a shadow nearer than that would draw a line over the ground at once.
  tree.userData.shadeTo=phone ? 33 : 40;
  if (phone) Object.assign(tree.userData,{plainFrom:22,farther:build(one,seed,"farther"),faintFrom:40});
  return tree;
};

/** One tree by itself, for whoever grows one at home: all of it, its leaf, which hangs in a group where it is tied, and how tall it would be here. */
export function planted(which: number) {
  const one=TREES[which]!, tree=build(one,which+1,"fine"), sail=tree.children[1] as THREE.Mesh, hinge=new THREE.Group();
  hinge.position.set(1.25*one.trunk,one.foot,mastOf(one)(one.foot+.4*one.tall)[2]);
  sail.position.copy(hinge.position).negate();
  sail.material=abroad();
  sail.customDepthMaterial=clad("vesper-sail-cut","abroad-shade",map=>new THREE.MeshDepthMaterial({map,alphaTest:EDGES.alphaTest,side:THREE.DoubleSide,depthPacking:THREE.RGBADepthPacking}));
  tree.add(hinge.add(sail));
  return {tree,hinge,tall:one.top};
}
