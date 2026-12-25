// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The trees of Sail Wood. Each has a few black leaves as large as sails, and a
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
import { noise, rise, speck } from "../painter.ts";
import type { Model } from "../painter.ts";
import { limb, put } from "../props.ts";
import { clad, surface } from "../surfaces.ts";
import { cutOut, EDGES, letThrough } from "../thin.ts";
import { WIND, WINDY } from "../wind.ts";

/** How every sail stands now: `x` is how far it leans back to look at the sun, in radians, and `y` how far it has closed for the night, from 0 to 1. */
export const pose={value:new THREE.Vector2(.15,0)};

/** Lean back, close, and belly in the wind. `tied` is where a sail is tied to its pole, and how tall it is. */
const sailing=(shader: Parameters<THREE.Material["onBeforeCompile"]>[0])=>{
  Object.assign(shader.uniforms,WIND,{pose});
  shader.vertexShader=`attribute vec4 tied;uniform vec2 pose;${WINDY}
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
      float back=pose.x*(.85+.3*mood)+.012*flap*length(blown),fold=sign(hung.z)*pose.y*(.8+.4*mood)*smoothstep(0.,.3,up);
      hung=tied.xyz+lean(shut(hung,fold),back);`)
    .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=lean(shut(objectNormal,fold),back);")
    .replace("#include <begin_vertex>","vec3 transformed=hung;");
};

/** What a sail is made of. It drinks light, except near its edges, where it is thin. */
function drinking(map: THREE.Texture) {
  const leaf=cutOut(new THREE.MeshStandardMaterial({map,normalMap:surface("vesper-sail-bump"),normalScale:new THREE.Vector2(1.1,1.1),color:0xa8a4ac,roughness:.66,...EDGES}));
  // The back never sees the sun, so it never had a reason to be quite so black. All its veins show.
  rework(leaf,"back",shader=>{ shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb*=vec3(3.4,3.1,3.8);"); });
  letThrough(leaf,{color:0xff4a18,much:1.15,both:.015,share:"vesper-sail-share"});
  return partLeaves(leaf);
}
/** For one that the wind has torn off. */
export const loose=()=>clad("vesper-sail-cut","loose",drinking);
const canvas=()=>clad("vesper-sail-cut","sail",map=>{
  const leaf=rework(drinking(map),"sail",sailing);
  // It is drawn as one shape, and the camera goes through it.
  leaf.userData.alone=leaf.userData.airy=true;
  leaf.userData.shadow=rework(new THREE.MeshDepthMaterial({map,alphaTest:EDGES.alphaTest,side:THREE.DoubleSide}),"sail",sailing);
  return leaf;
});

interface Sail { /** Where it is tied, how tall and how wide it is, and which of the three pictures it wears. */ at: readonly [x: number, y: number, z: number]; tall: number; wide: number; which: number }

/** How wide a sail is at this height, as a share of its widest, from 0 at the foot to 1 at the tip. A little more than the leaf in the picture. */
const broad=(v: number)=>Math.min(1,.12+1.02*Math.sin(Math.PI*Math.min(1,.04+.93*v))**.62)*rise(-.004,.05,v);

/** One leaf, cupped to hold the light. */
function sail({at:[x,y,z],tall,wide,which}: Sail,across: number,up: number): THREE.BufferGeometry {
  const shape=new THREE.PlaneGeometry(1,1,across,up), spots=shape.attributes.position!, uv=shape.attributes.uv!, tied=new Float32Array(4*spots.count);
  for (let i=0;i<spots.count;i++) {
    // More of it near the foot, where it is round.
    const s=2*spots.getX(i), v=(spots.getY(i)+.5)**1.5, half=.5*broad(v), out=s*half*wide;
    const crease=.05*wide*noise(v*4+which*7,s*2+x)*Math.abs(s);
    spots.setXYZ(i,x-1.1*wide*(s*half)**2+.09*tall*v*v+crease,y+tall*v,z+out);
    uv.setXY(i,(which+.5-.986*s*half)/3,.004+.992*v);
    tied.set([x,y,z,tall],4*i);
  }
  shape.setAttribute("tied",new THREE.BufferAttribute(tied,4));
  shape.computeVertexNormals();
  return shape;
}

/** One leaf by itself, with its middle at the middle. */
export const looseSail=(tall: number,which: number)=>sail({at:[0,-tall/2,0],tall,wide:.74*tall,which},6,6);

/** Silver bark over a limb. It is darker near the ground, and the picture runs along it. */
function silver(points: [x: number, y: number, z: number][],thick: number,thin: number,around: number,steps: number): THREE.BufferGeometry {
  const shape=limb(points,thick,thin,around,steps), uv=shape.attributes.uv!, at=shape.attributes.position!, shades=new Float32Array(3*at.count);
  let long=0;
  points.forEach((one,i)=>{ const last=points[i-1]; if (last) long+=Math.hypot(one[0]-last[0],one[1]-last[1],one[2]-last[2]); });
  for (let i=0;i<at.count;i++) {
    uv.setXY(i,uv.getY(i)*Math.max(1,Math.round(6*thick)),uv.getX(i)*long/1.7+thick*31);
    const shade=(.42+.58*rise(-.1,1.1,at.getY(i)))*(.86+.2*speck(i%(around+1),Math.round(long*9)));
    shades.fill(shade,3*i,3*i+3);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  return shape;
}

interface Tree { trunk: number; top: number; bow: number; sails: Sail[] }
const TREES: Tree[]=[
  // One great leaf.
  {trunk:.24,top:9.4,bow:.3,sails:[{at:[.2,2.5,0],tall:6.7,wide:4.9,which:0}]},
  // Two, one over the other's shoulder.
  {trunk:.22,top:8.8,bow:-.4,sails:[{at:[.2,3.5,-.5],tall:5.3,wide:4,which:2},{at:[.45,1.5,1.35],tall:4.1,wide:3,which:1}]},
  // A young one, with everything still ahead of it.
  {trunk:.15,top:5.9,bow:.25,sails:[{at:[.15,2.2,.1],tall:3.7,wide:2.8,which:1},{at:[.3,.9,-.95],tall:2.5,wide:1.8,which:0},{at:[.35,1.3,1.1],tall:2.2,wide:1.6,which:2}]},
  // A great leaf, and one that is growing after it.
  {trunk:.26,top:8.6,bow:.45,sails:[{at:[.25,2.9,.25],tall:5.8,wide:4.6,which:2},{at:[.4,.8,-1.2],tall:2.7,wide:1.9,which:1}]},
];

/** `fine` is false for one that stands far away. */
function build({trunk,top,bow,sails}: Tree,seed: number,fine: boolean): THREE.Group {
  const tree=new THREE.Group(), wood: THREE.BufferGeometry[]=[], roll=(use: number)=>speck(use,seed*31);
  /** Where the trunk is at this height. */
  const mast=(y: number): [number, number, number]=>[-.05*Math.sin(y*.9)-.02*y,y,bow*Math.sin(Math.PI*Math.min(1,y/top)*.9)*.9];
  wood.push(silver([[0,-.35,0],mast(top*.12),mast(top*.3),mast(top*.55),mast(top*.8),mast(top)],trunk,.035,fine ? 7 : 4,fine ? 10 : 5));
  // Roots, that hold on to a planet where the wind never stops.
  if (fine) for (let i=0;i<5;i++) {
    const turn=i*1.257+.5*roll(i), bend=turn+(roll(i+50)-.5)*1.5, long=(.8+.9*roll(i+9))*trunk*4.6, x=Math.sin(turn), z=Math.cos(turn);
    const from=mast(trunk*3.2);
    wood.push(silver([[from[0]+.05*trunk*x,from[1],from[2]+.05*trunk*z],[trunk*1.15*x,trunk*1.05,trunk*1.15*z],[long*.55*x,.1*trunk,long*.55*z],[long*(.4*x+.6*Math.sin(bend)),-.12,long*(.4*z+.6*Math.cos(bend))]],trunk*.6,.03,4,4));
  }
  for (const {at:[x,y,z],tall,wide} of sails) {
    // The foot of the leaf. If the trunk is not behind it, the branch goes on, and turns up to be its pole.
    const from=mast(y-.35), own=Math.abs(z-mast(y)[2])>.6, foot: [number, number, number]=[x-.12,y+.01,z], joint=trunk*.34;
    if (Math.abs(z-from[2])>.3 || fine) wood.push(silver([from,[(from[0]+x)/2,y-.22,(from[2]+z)/2],foot],trunk*.42,own ? joint : .02,fine ? 5 : 3,fine ? 4 : 2));
    const pole=(v: number): [number, number, number]=>own ? [x-.16-.02*tall*v,y+tall*v*.94,z] : mast(y+tall*v);
    if (own) wood.push(silver([[x-.12,y-.6*joint,z-.4*joint*Math.sign(z)],[x-.13,y+.12*tall,z],pole(.4),pole(.7),pole(1)],joint,.02,fine ? 5 : 3,fine ? 6 : 3));
    const pairs=fine ? Math.round(1+wide) : wide>2.5 ? 3 : 2;
    for (let i=0;i<pairs;i++) for (const side of [-1,1]) {
      const v=.05+.68*(i+.35*roll(i*7+side+3))/pairs, end=Math.min(.97,v+.2+.1*roll(i+side*3+40)), foot=pole(v), out=side*.43*wide*broad(end)*(.8+.3*roll(i*5+side+70));
      // It sets out sideways, and then remembers where the light is.
      const tip: [number, number, number]=[foot[0]-.34-.25*roll(i+side*11+90),y+tall*end,z+out], mid: [number, number, number]=[foot[0]-.3,y+tall*(v*.62+end*.38)-.12,foot[2]+(tip[2]-foot[2])*(.5+.12*roll(i+side*5+33))];
      wood.push(silver([foot,mid,tip],trunk*(.31-.03*i),.01,3,fine ? 4 : 2));
      if (!fine) continue;
      // Twigs, most of them bare for ever.
      const twig=(share: number,climb: number,long: number)=>{
        const a: [number, number, number]=[mid[0],mid[1]+(tip[1]-mid[1])*share,mid[2]+(tip[2]-mid[2])*share];
        wood.push(silver([a,[a[0]-.16*long,a[1]+climb*.5,a[2]+side*long*.6],[a[0]-.1*long,a[1]+climb*1.2,a[2]+side*long*.85]],trunk*.1,.006,3,2));
      };
      twig(-.06,.7*tall/6,.32*wide/4);
      if (i%2 && wide>3.5) twig(.3,-.22*tall/6,.5*wide/4);
    }
  }
  // Branches that lost their leaves, low down.
  if (fine) for (let i=0;i<3;i++) {
    const y=top*(.1+.07*i+.04*roll(i+20)), side=i%2 ? 1 : -1, foot=mast(y), long=.6+.7*roll(i+30);
    wood.push(silver([foot,[foot[0]-.25*long,y+.1,foot[2]+side*.55*long],[foot[0]-.3*long,y+.1+.5*long,foot[2]+side*.95*long]],trunk*.24,.01,3,4));
  }
  put(tree,mergeGeometries(wood),bark("vesper-bark",{roughness:.7,parts:true}));
  put(tree,mergeGeometries(sails.map(one=>sail(one,fine ? 6 : 4,fine ? 8 : 4))),canvas());
  return tree;
}

export const sailTree=(seed: number): Model=>()=>{
  const one=TREES[seed-1]!, tree=build(one,seed,true);
  // They all look at the sun, and no two of them quite agree where it is.
  tree.userData.fixed=.16;
  tree.userData.far=build(one,seed,false);
  return tree;
};
