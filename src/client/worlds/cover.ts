// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The small growth that fills the ground of a far world: grass, moss, pebbles,
// and flowers. It is only for show, so the server does not know of it. Each
// square of the ground always grows the same thing, and only the squares near
// the player are ever drawn.
import * as THREE from "three";
import { speck } from "./painter.ts";
import type { Cover, Model, Now, Painter } from "./painter.ts";
import { herd } from "./herd.ts";
import type { Sight as Seen } from "./herd.ts";
import { grain, weld } from "./props.ts";
import { surface } from "./surfaces.ts";
import { cutOut, EDGES, letThrough, sheets, starlit } from "./thin.ts";
import type { Cut } from "./thin.ts";
import type { Shade } from "./ground.ts";
import { shy } from "./shy.ts";
import type { Sight } from "../sights.ts";
import { WIND, WINDY } from "./wind.ts";
import { rework } from "../rework.ts";
import { partLeaves } from "../part.ts";

/** Squares are looked at again each time the player has gone this far, in meters. */
const STEP=3;
/** A phone draws less of it, and not as far away. */
const PHONE={reach:.7,share:.6};
/** Something this tall, in meters, can stand between a player and the camera. */
const HIDES=1.15;

const middle={value:new THREE.Vector3()};

/** The closest snakes and finds, and in `w` how far the grass lies flat round each. Nothing that grows may hide them. */
export const plain={value:Array.from({length:8},()=>new THREE.Vector4())};
function find({view: {snakes},you,focus}: Now,height: Painter["height"]) {
  const spots=[...snakes.map(({x,z,size})=>({x,z,wide:1.9*Math.max(1,size ?? 1)**.7})),...(you.legend?.glints ?? []).map(([,x,z])=>({x,z,wide:1}))];
  const away=({x,z}: { x: number; z: number })=>Math.hypot(x-focus.x,z-focus.z);
  spots.sort((a,b)=>away(a)-away(b));
  plain.value.forEach((into,i)=>{ const spot=spots[i]; if (spot) into.set(spot.x,height(spot.x,spot.z),spot.z,spot.wide); else into.w=0; });
}

/** Bends in the wind, lies down round a snake, and thins out to nothing where it ends, so that nobody sees it come. */
function sprouting({sway=0,glow=0,grown={value:1},picture,tint=0xffffff,through,black,also}: Cover,low: boolean) {
  const leaf=picture
    ? cutOut(new THREE.MeshLambertMaterial({map:surface(picture),color:tint,...EDGES}))
    : new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.85});
  rework(leaf,"cover"+(picture ? "-cut" : "")+(glow ? "-shy" : ""),shader=>{
    Object.assign(shader.uniforms,WIND,{middle,plain,sway:{value:sway},glow:{value:glow},grown,grain:{value:grain()}});
    shader.vertexShader=WINDY+"attribute float seen;uniform float sway,grown;uniform vec3 middle;uniform vec4 plain[8];varying vec2 grainAt;varying float faint;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vec3 root=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
      float bend=sway*max(0.,position.y)*position.y;
      // The wind is the same for all of it, whichever way each one is turned.
      vec2 blown=bend*push(root.xz);
      transformed+=vec3(blown.x,-.3*bend*length(blown),blown.y)*mat3(instanceMatrix)/max(1e-4,dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz));
      faint=smoothstep(seen*.68,seen,distance(root.xz,middle.xz));
      transformed*=grown*(1.-${picture ? "smoothstep(.75,1.,faint)" : "faint"});
      float stands=1.;
      for (int i=0;i<8;i++) if (plain[i].w>0.) stands=min(stands,smoothstep(.45,1.,distance(root.xz,plain[i].xz)/plain[i].w));
      transformed*=vec3(.7+.3*stands,.1+.9*stands,.7+.3*stands);
      grainAt=position.xz+position.y;`);
    shader.fragmentShader="uniform sampler2D grain;uniform float glow;varying vec2 grainAt;varying float faint;\n"+shader.fragmentShader
      .replace("#include <color_fragment>",picture ? "#include <color_fragment>\ndiffuseColor.a*=1.-.62*faint;" : "#include <color_fragment>\ndiffuseColor.rgb*=.7+.6*texture2D(grain,grainAt*1.3).r;")
      // Leaves are thin. Lit from behind they are as bright as from in front.
      .replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*glow;");
    if (glow) shy(shader);
  });
  if (picture && through) letThrough(leaf,through);
  if (picture && black) starlit(leaf,black,through?.share);
  if (picture) partLeaves(leaf,low ? "low" : "leaf");
  // Two that differ only in `also` must not share a program.
  if (also) rework(leaf,"also"+also,also);
  return leaf;
}

/** One kind of plant from the picture of its cover. */
export const cut=(one: Cut): Model=>()=>new THREE.Group().add(new THREE.Mesh(sheets(one),CUT));
const CUT=new THREE.MeshBasicMaterial();

/** `seen` is how far away this one can be seen. Few can be seen from afar, so the ground thins out and never ends. */
interface Sprout { x: number; y: number; z: number; size: number; turn: number; which: number; tint: number; seen: number }

/** Grow a world's cover. What it returns runs for each frame. `onTrail` is how far a point is from a trail, and nothing grows where it is `bare`. */
export function growCover(layers: Cover[],height: Painter["height"],onTrail: (x: number,z: number)=>number,bare: (x: number,z: number)=>boolean,nearest: (x: number)=>number,group: THREE.Group,phone: boolean) {
  const all=layers.map((one,layer)=>{
    const {models,apart,where,sizes,reach: far=26,fixed=false}=one;
    const reach=far*(phone ? PHONE.reach : 1), most=Math.ceil(Math.PI*(reach/apart+2)**2/models.length);
    const shapes=models.map(model=>(weld(model()).children[0] as THREE.Mesh).geometry);
    const boxes=shapes.map(shape=>{ shape.computeBoundingBox(); return shape.boundingBox!; });
    const tall=Math.max(...boxes.map(box=>box.max.y))*sizes[1], leaf=sprouting(one,tall<HIDES);
    const kinds=shapes.map(shape=>{
      const mesh=new THREE.InstancedMesh(shape,leaf,most);
      mesh.receiveShadow=true;
      // The camera goes through it.
      mesh.raycast=()=>{};
      mesh.name="cover"; mesh.count=0;
      mesh.setColorAt(0,new THREE.Color(1,1,1));
      mesh.geometry.setAttribute("seen",new THREE.InstancedBufferAttribute(new Float32Array(most),1));
      group.add(mesh);
      return {mesh,herd:herd(mesh)};
    });
    const known=new Map<string, Sprout | null>();
    /** What grows in one square, or nothing. */
    function sprout(i: number,j: number): Sprout | null {
      const key=i+","+j, old=known.get(key);
      if (old!==undefined) return old;
      const roll=(use: number)=>speck(i*13+use+layer*977,j*7-use*3);
      const x=(i+roll(1))*apart, z=(j+roll(2))*apart, away=onTrail(x,z), chance=bare(x,z) ? 0 : where(nearest(x),z,away)*(phone ? PHONE.share : 1);
      const one=roll(3)>=chance ? null : {x,z,y:height(x,z),size:sizes[0]+(sizes[1]-sizes[0])*roll(4)**1.5,turn:fixed ? 0 : 6.283*roll(5),which:Math.floor(models.length*roll(6)),tint:roll(7),seen:reach*(.3+.7*roll(8)**1.6)};
      known.set(key,one);
      return one;
    }
    return {is:one.is,boxes,kinds,known,sprout,apart,reach,most,shade:one.shade,grown:one.grown,out:true};
  });

  const matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), spot=new THREE.Vector3(), size=new THREE.Vector3(), tint=new THREE.Color();
  let x=NaN, z=NaN;
  return {
    /** The dark spots under the larger plants of one square of ground. */
    shades(west: number,east: number,north: number,south: number): Shade[] {
      return all.flatMap(({shade,sprout,apart})=>{
        const spots: Shade[]=[];
        if (shade) for (let i=Math.floor(west/apart);i<=east/apart;i++) for (let j=Math.floor(north/apart);j<=south/apart;j++) {
          const one=sprout(i,j);
          if (one) spots.push({x:one.x,z:one.z,wide:shade*one.size,dark:.5});
        }
        return spots;
      });
    },
    /** What grows within so many meters of a point, for whoever looks at it. */
    sights(x: number,z: number,wide: number): Sight[] {
      return all.flatMap(({is,boxes,sprout,apart,out})=>{
        const found: Sight[]=[];
        if (out) for (let i=Math.floor((x-wide)/apart);i<=(x+wide)/apart;i++) for (let j=Math.floor((z-wide)/apart);j<=(z+wide)/apart;j++) {
          const one=sprout(i,j), box=one && boxes[one.which];
          if (box && Math.hypot(one.x-x,one.z-z)<wide) found.push({what:is,x:one.x,y:one.y,z:one.z,tall:box.max.y*one.size,wide:(box.max.x-box.min.x)*one.size,rank:1});
        }
        return found;
      });
    },
    /** Forget where the player was, and what grows where, if that is another ground now. */
    again(anew=false) { x=NaN; if (anew) for (const {known} of all) known.clear(); },
    follow(now: Now,sight: Seen,turned: boolean) {
      const {focus}=now;
      find(now,height);
      middle.value.copy(focus);
      const stays=Math.hypot(focus.x-x,focus.z-z)<STEP;
      for (const layer of all) {
        // Out of season it is nothing, and nothing is quick to draw.
        const out=!layer.grown || layer.grown.value>.02, changed=out!==layer.out;
        layer.out=out;
        if (stays && (turned || changed)) for (const {mesh,herd} of layer.kinds) if (out) herd.show(sight); else mesh.visible=false;
      }
      if (stays) return;
      x=focus.x; z=focus.z;
      for (const {kinds,known,sprout,apart,reach,most,out} of all) {
        const counts=kinds.map(()=>0), wide=reach+STEP;
        if (known.size>most*12) known.clear();
        for (let i=Math.floor((x-wide)/apart);i<=(x+wide)/apart;i++) for (let j=Math.floor((z-wide)/apart);j<=(z+wide)/apart;j++) {
          if (Math.hypot(i*apart-x,j*apart-z)>wide) continue;
          const one=sprout(i,j);
          if (!one || counts[one.which]!>=most || Math.hypot(one.x-x,one.z-z)>one.seen+STEP) continue;
          const {mesh}=kinds[one.which]!, n=counts[one.which]!++;
          mesh.setMatrixAt(n,matrix.compose(spot.set(one.x,one.y,one.z),turn.setFromAxisAngle(up,one.turn),size.setScalar(one.size)));
          mesh.geometry.attributes.seen!.setX(n,one.seen);
          mesh.setColorAt(n,tint.setRGB(.82+.36*one.tint,.84+.3*one.tint,.86+.22*(1-one.tint)));
        }
        kinds.forEach(({mesh,herd},k)=>{ herd.settle(counts[k]!); if (out) herd.show(sight); else mesh.visible=false; });
      }
    },
  };
}

// ---- Shapes to grow ----

export interface Blades {
  count: number;
  /** How tall and how wide a blade is, in meters. */
  tall: number; wide: number;
  /** How far the roots stand from the middle, how far a blade leans out, and how much its tip hangs. */
  spread: number; lean: number; droop?: number;
  /** Dark at the root and bright at the tip, as grass is. */
  root: number; tip: number;
  seed?: number;
}
/** Blades of grass, or anything else long and thin. Three triangles each. */
export function blades({count,tall,wide,spread,lean,droop=.3,root,tip,seed=1}: Blades): THREE.BufferGeometry {
  const spots: number[]=[], shades: number[]=[], ways: number[]=[], faces: number[]=[], dark=new THREE.Color(root), bright=new THREE.Color(tip), shade=new THREE.Color();
  for (let i=0;i<count;i++) {
    const turn=i*2.4+speck(i,seed), out=spread*Math.sqrt(speck(i,seed+1)), high=tall*(.6+.6*speck(i,seed+2)), over=lean*(.5+speck(i,seed+3)), face=turn+1.2*speck(i,seed+4);
    const dx=Math.sin(turn), dz=Math.cos(turn), sx=Math.cos(face)*wide/2, sz=-Math.sin(face)*wide/2, first=spots.length/3;
    [[0,0,1],[.55,.42,.8],[1-.35*droop,1,0]].forEach(([y,bow,width],k)=>{
      const a=out+over*high*bow!*(1+droop*k*.4), h=high*y!;
      for (const s of width ? [-1,1] : [0]) {
        spots.push(dx*a+sx*s*width!,h,dz*a+sz*s*width!);
        // The light on grass is the light on the ground under it.
        ways.push(.35*dx,1,.35*dz);
        shade.copy(dark).lerp(bright,Math.min(1,k*.5+.15*speck(i,seed+5)));
        shades.push(shade.r,shade.g,shade.b);
      }
    });
    faces.push(first,first+1,first+2, first+1,first+3,first+2, first+2,first+3,first+4);
  }
  return shaped(spots,ways,shades,faces);
}

export interface Leaves {
  count: number;
  /** How long and how wide a leaf is. */
  long: number; wide: number;
  /** How far up it stands, from 0 flat on the ground to 1 straight up, and how high the first and last ones grow. */
  rise: number; from?: number; to?: number;
  root: number; tip: number;
  /** Where the leaf is widest, from 0 at the root to 1 at the tip. */
  belly?: number;
  /** How far from the middle it begins. */
  out?: number;
  seed?: number;
}
/** Broad leaves or petals round a middle. Four triangles each, folded along the rib. */
export function leaves({count,long,wide,rise,from=0,to=from,root,tip,belly=.45,out=0,seed=1}: Leaves): THREE.BufferGeometry {
  const spots: number[]=[], shades: number[]=[], ways: number[]=[], faces: number[]=[], dark=new THREE.Color(root), bright=new THREE.Color(tip), shade=new THREE.Color();
  for (let i=0;i<count;i++) {
    const turn=count<9 ? 6.283*i/count+.5*speck(i,seed) : i*2.4, size=long*(.75+.5*speck(i,seed+1)), up=Math.min(1.45,rise*1.57*(.8+.4*speck(i,seed+2))), y0=from+(to-from)*i/Math.max(1,count-1);
    const dx=Math.sin(turn), dz=Math.cos(turn), first=spots.length/3, half=wide*size/long/2;
    // Root, belly on the left, rib, belly on the right, and tip.
    for (const [along,side,lift,light] of [[0,0,0,0],[belly,-1,.12,.55],[belly,0,0,.4],[belly,1,.12,.55],[1,0,-.18,1]] as const) {
      const a=out+size*along*Math.cos(up), h=y0+size*(along*Math.sin(up)+lift*wide/long);
      spots.push(dx*a+dz*half*side,h,dz*a-dx*half*side);
      ways.push(dx*(.5-Math.cos(up)*.3)+dz*side*.3,1,dz*(.5-Math.cos(up)*.3)-dx*side*.3);
      shade.copy(dark).lerp(bright,light);
      shades.push(shade.r,shade.g,shade.b);
    }
    faces.push(first,first+2,first+1, first,first+3,first+2, first+1,first+2,first+4, first+2,first+3,first+4);
  }
  return shaped(spots,ways,shades,faces);
}

/** A frond with leaflets in pairs, as a fern has. It rises, bows, and hangs. */
export function frond(long: number,high: number,wide: number,pairs: number,dark: number,bright: number): THREE.BufferGeometry {
  const spots: number[]=[], ways: number[]=[], shades: number[]=[], faces: number[]=[], low=new THREE.Color(dark), tip=new THREE.Color(bright), shade=new THREE.Color();
  const along=(t: number)=>[long*(t*.55+.45*t*t),high*(1.9*t-1.15*t*t)] as const;
  for (let i=0;i<pairs;i++) for (const side of [-1,1]) {
    const t=.12+.88*i/pairs, [z,y]=along(t), [nz,ny]=along(t+1.05/pairs), out=wide*Math.sin(Math.PI*Math.min(1,t*.85+.14)), first=spots.length/3;
    spots.push(0,y,z, 0,ny,nz, side*out,y-.22*out,z+.55*out);
    ways.push(-side*.25,1,-.2, -side*.25,1,-.2, side*.25,1,.1);
    for (const k of [.1,.25,1]) { shade.copy(low).lerp(tip,Math.min(1,.7*k+.3*t)); shades.push(shade.r,shade.g,shade.b); }
    faces.push(first,first+1,first+2);
  }
  return shaped(spots,ways,shades,faces);
}

function shaped(spots: number[],ways: number[],shades: number[],faces: number[]) {
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  shape.setIndex(faces);
  shape.normalizeNormals();
  return shape;
}
