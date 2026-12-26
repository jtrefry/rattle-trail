// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Yon looks: high, dry, and gold, and every tree in it leans one way.
// `server/src/game/worlds/yon.rt` says what is where.
import * as THREE from "three";
import { hills, noise, rise, speck } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { layered, matte, painted, put } from "../props.ts";
import { archShape, pool, ranges } from "../vista.ts";
import { garden, slowPost } from "../hither/life.ts";
import { bedsOf, greenDots, keepersOf } from "../hither/gardens.ts";
import { handle } from "../hither/handle.ts";
import { bigLamp } from "../hither/lamp.ts";
import { lightLamps } from "../hither/lamps.ts";
import { LAMP } from "../hither/places.ts";
import { noticeStone } from "../hither/notes.ts";
import { penPals } from "../hither/penpals.ts";
import { reading } from "../hither/reading.ts";
import { SERPENT } from "../hither/sign.ts";
import { camp, GAZE, light, raise } from "../hither/sky.ts";
import { ends } from "./ends.ts";
import { boxPost, counter, mail, silver, stump } from "./post.ts";
import { thirdShadow } from "./shadow.ts";
import { archFoot, cover, leanTree, spire, STRATA, stone } from "./land.ts";

/** The server's middle of Yon. */
const X=21000;
const MIRROR={x:X+160,z:0,wide:56}, POST={x:X+470,z:-20};
/** The arch stands where the other world is, for whoever has just come through the ring. The brine lies between. */
const ARCH={x:X+48,z:-7.6,wide:21,high:36,thick:2.8}, BRINE={x:X+25,z:-12,level:-.14};

const DUST=new THREE.Color(0xc08a45), STRAW=new THREE.Color(0xd9b25e), SALT=new THREE.Color(0xe6eff2);

/** From 0 beyond the edge of the Mirror to 1 on it. */
const mirror=(x: number,z: number)=>1-rise(MIRROR.wide-6,MIRROR.wide+1,Math.hypot(x-MIRROR.x,z-MIRROR.z)+4*noise(x/8,z/8));

/** Salt dries into plates with raised edges, and most of them have six sides. */
function plateEdge(x: number,z: number) {
  let near=9, next=9;
  const i=Math.floor(x/5), j=Math.floor(z/5);
  for (let a=i-1;a<=i+1;a++) for (let b=j-1;b<=j+1;b++) {
    const away=Math.hypot(x/5-a-.2-.6*speck(a,b),z/5-b-.2-.6*speck(b,a));
    if (away<near) { next=near; near=away; } else if (away<next) next=away;
  }
  return 1-rise(.04,.24,next-near);
}

/** From 0 on dry land to 1 in the brine. */
const wet=(x: number,z: number)=>1-rise(.72,1.12,Math.hypot((x-BRINE.x)/20,(z-BRINE.z)/8.5)+.16*noise(x/4,z/4));

function height(x: number,z: number) {
  const roll=2.4*hills(x/40,z/40)+.2*noise(x/5,z/5);
  // Level all round the brine, so that it stays where it is.
  const calm=rise(6,26,Math.hypot(x-X,z))*rise(1.1,2.1,Math.hypot((x-BRINE.x)/20,(z-BRINE.z)/8.5))*rise(8,24,Math.hypot(x-POST.x,z-POST.z))*rise(0,24,Math.hypot(x-MIRROR.x,z-MIRROR.z)-MIRROR.wide+4);
  const brine=wet(x,z);
  return roll*calm*(1-brine)-.42*brine;
}

// No picture on the website yet: yon. See NOT_YET in tools/pictures/shots.mjs.
export const yon: Painter={
  height,
  soil(x,z,color) {
    color.copy(DUST).lerp(STRAW,.5+.5*noise(x/11,z/11)).multiplyScalar(1+.26*hills(x/3.5,z/3.5));
    const salt=mirror(x,z);
    if (salt) color.lerp(SALT,salt).multiplyScalar(1-.55*salt*plateEdge(x,z));
    // The brine leaves a white line wherever it has been.
    const brine=wet(x,z);
    if (brine) color.lerp(SALT,.9*rise(.02,.3,brine)).multiplyScalar(1-.35*rise(.5,1,brine));
  },
  trail:0xe3cfa0,
  light,
  ledges:{"long-step":{shape:"step",layers:[0xe9dcc6,0xe0cfb4,0xf2e8d6,0xe4d6bd],top:0xf6eee0}},
  lasting:keepersOf("yon"),
  ends,
  models:{
    ...bedsOf("yon"),
    "lean-tree":[leanTree(1),leanTree(2),leanTree(3)],
    spire:[spire(1,6.2),spire(2,8.6),spire(3,4.4),spire(4,7.2)],
    stone:[stone(1),stone(2),stone(3),stone(4)],
    "arch-foot":archFoot,
    notes:noticeStone(false),
    postbox:boxPost,
    stump,
    // Too bright to be salt, and too neat to be an accident.
    "mirror-sign"() {
      const one=new THREE.Group(), bright=matte(0xffffff,{emissive:0xffe3a0,emissiveIntensity:1.1,metalness:.4,roughness:.1});
      for (const [x,y] of SERPENT) put(one,new THREE.CylinderGeometry(.26,.3,.14,6),bright,8*x,.07,-8*y).castShadow=false;
      return one;
    },
    "dial-stone"() {
      const one=new THREE.Group();
      put(one,new THREE.CylinderGeometry(1.5,1.6,.1,36),matte(0xb9a98c),0,.05,0);
      for (let i=0;i<12;i++) put(one,new THREE.BoxGeometry(.07,.03,.26),matte(0x5f4a38),1.25*Math.sin(i*Math.PI/6),.11,1.25*Math.cos(i*Math.PI/6)).rotation.y=i*Math.PI/6;
      return one;
    },
  },
  cover:cover(mirror,wet,plateEdge),
  camp:()=>camp(0xd9a85a,.12),
  source:()=>garden(0x4f9fe0,0xe4f6ff),
  creatures:{"slow-post":slowPost},
  // Dry gold over whatever they were born with.
  gaze:GAZE,
  sights:[["arch",ARCH.x,ARCH.z,ARCH.high,ARCH.wide],["brine",X+26,BRINE.z,.2,40],["big-lamp",X+LAMP.x,LAMP.z,LAMP.high,1.2]],
  build,
};

/** The arch, for the brine: a line of sight either meets the stone or goes on to the sky. */
const behindArch=`
  vec3 arched(vec3 from,vec3 way,vec3 color){
    float gone=(${ARCH.x.toFixed(1)}-from.x)/way.x;
    if (way.x<=0. || gone<=0.) return color;
    vec2 on=vec2((from.z+way.z*gone-(${ARCH.z.toFixed(1)}))/${ARCH.wide.toFixed(1)},max(0.,way.y*gone)/${ARCH.high.toFixed(1)});
    float off=abs(length(vec2(on.x,pow(on.y,1.39)))-1.),thick=${(ARCH.thick/ARCH.wide).toFixed(3)}*(.62+.75*on.x*on.x);
    vec3 stone=mix(vec3(.42,.2,.1),vec3(.62,.38,.2),step(.5,fract(on.y*6.)))*(low+.35*top)*.8;
    return mix(stone,color,smoothstep(thick*.86,thick*1.06,off));
  }`;

function build(stage: Stage) {
  const sky=raise(stage,"yon"), {group,air}=stage;
  ranges(stage.sky,air,[{seed:44,high:15,kind:"mesas",shade:.8,gap:1.41},{seed:91,high:9,kind:"mesas",shade:.62,gap:1.41},{seed:17,high:4.5,kind:"hills",shade:.5}]);
  const archLook=painted().clone();
  archLook.onBeforeCompile=painted().onBeforeCompile;
  archLook.transparent=true;
  const arch=put(group,layered(archShape(ARCH.wide,ARCH.high,ARCH.thick,5),STRATA,1.15,5),archLook,ARCH.x,0,ARCH.z);
  const brine=pool(height,{west:X+2,east:X+50,north:-24,south:0,level:BRINE.level,deep:0x4d6a5c,rough:.05,air,
    heavens:sky.heavens.replace("vec3 heavens(","vec3 above(")+behindArch+"vec3 heavens(vec3 from,vec3 way,vec3 color){return arched(from,way,above(from,way,color));}",uniforms:sky.uniforms});
  group.add(brine.mesh);
  const third=thirdShadow(stage), post=mail(stage,{x:X+463,z:-10.8}), serve=counter(stage), read=reading(stage,[
    {id:"replies",at:[X+476.04,1.33,-28.2],from:[X+476.04,1.42,-26.3]},
    {id:"unsent",at:[X+372,.6,-55.08],from:[X+372,1.36,-54.04]},
  ]);
  silver(stage);
  const introduce=penPals(stage,sky.theirs,POST,null), bar=handle(stage,{x:X,z:0}), flash=bigLamp(stage,{x:X,z:0},"yon",bar);
  const lamps=lightLamps(stage,"yon",bar), dots=greenDots(stage,"yon");
  return (now: Now)=>{
    sky.follow(now);
    introduce(now);
    flash(now);
    lamps(now);
    dots(now);
    bar.follow(now);
    brine.flow(now.time);
    // It is taller than the haze is deep, so it has to go by itself.
    const seen=1-rise(85,140,Math.abs(now.focus.x-ARCH.x));
    arch.visible=seen>0;
    archLook.opacity=seen;
    third(now);
    post(now);
    serve(now);
    read(now);
  };
}
