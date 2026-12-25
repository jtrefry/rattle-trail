// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Yon looks: high, dry, and gold, and every tree in it leans one way.
// `server/src/game/worlds/yon.rt` says what is where.
import * as THREE from "three";
import { hills, noise, rise, speck } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { layered, matte, painted, put } from "../props.ts";
import { archShape, pool, ranges } from "../vista.ts";
import { HITHER, noticeStone } from "../hither/index.ts";
import { garden, slowPost } from "../hither/life.ts";
import { SERPENT } from "../hither/sign.ts";
import { camp, GAZE, light, raise } from "../hither/sky.ts";
import { archFoot, cover, leanTree, spire, STRATA, stone } from "./land.ts";

/** The server's middle of Yon. */
const X=21000;
const MIRROR={x:X+160,z:0,wide:56}, POST={x:X+470,z:-20}, DIAL={x:X+146,z:22};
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
  light:now=>light(now,{
    day:0x3f78b8,dayEdge:0xf2ddb0, dusk:0x7a4f7c,duskEdge:0xff9a5c, night:0x0f0d2a,nightEdge:0x382f55,
    bounce:0xb5854a,shine:0x9fd0ff,
  }),
  ledges:{"long-step":{shape:"block",layers:[0xe9dcc6,0xd6c2a6,0xf2e8d6,0xc9b093],thick:.8,top:0xf6eee0}},
  models:{
    "lean-tree":[leanTree(1),leanTree(2),leanTree(3)],
    spire:[spire(1,6.2),spire(2,8.6),spire(3,4.4),spire(4,7.2)],
    stone:[stone(1),stone(2),stone(3),stone(4)],
    "arch-foot":archFoot,
    notes:()=>noticeStone(0xa9794c),
    postbox() {
      const one=new THREE.Group(), red=matte(0xa8323a,{roughness:.5});
      put(one,new THREE.CylinderGeometry(.06,.08,1.1,8),matte(0x5f4a38),0,.55,0);
      put(one,new THREE.BoxGeometry(.5,.42,.62),red,0,1.25,0);
      put(one,new THREE.CylinderGeometry(.25,.25,.62,18,1,false,-Math.PI/2,Math.PI),red,0,1.46,0).rotation.x=-Math.PI/2;
      put(one,new THREE.BoxGeometry(.32,.035,.02),matte(0x1f1512),0,1.38,-.32);
      return one;
    },
    stump() {
      const one=new THREE.Group(), bark=matte(0x7a5638,{side:THREE.DoubleSide});
      put(one,new THREE.CylinderGeometry(.62,.8,1.1,14,1,true,.45,2*Math.PI-.9),bark,0,.5,0);
      for (let i=0;i<22;i++) {
        const letter=put(one,new THREE.BoxGeometry(.3,.012,.2),matte(i%4 ? 0xf3ead2 : 0xdfe8ea),.75*(speck(i,1)-.5),.12+.022*i,.75*(speck(i,2)-.5));
        letter.rotation.set(.3*(speck(i,3)-.5),i*1.7,.3*(speck(i,4)-.5));
      }
      for (let i=0;i<3;i++) put(one,new THREE.BoxGeometry(.3,.012,.2),matte(0xf3ead2),.5*(i-1),.05,1.1+.2*(i%2)).rotation.y=i*1.1;
      return one;
    },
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
  camp:()=>camp(0xd9a85a),
  source:()=>garden(0x4f9fe0,0xe4f6ff),
  creatures:{"slow-post":slowPost},
  // Dry gold over whatever they were born with.
  finishes:{yon:{dark:0x8a4a0c,light:0xffd56a,share:.65}},
  gaze:GAZE,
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
  const sky=raise(stage,HITHER), {group,air}=stage;
  ranges(stage.sky,air,[{seed:44,high:15,kind:"mesas",shade:.8,gap:1.41},{seed:91,high:9,kind:"mesas",shade:.62,gap:1.41},{seed:17,high:4.5,kind:"hills",shade:.5}]);
  const archLook=painted().clone();
  archLook.onBeforeCompile=painted().onBeforeCompile;
  archLook.transparent=true;
  const arch=put(group,layered(archShape(ARCH.wide,ARCH.high,ARCH.thick,5),STRATA,1.15,5),archLook,ARCH.x,0,ARCH.z);
  const brine=pool(height,{west:X+2,east:X+50,north:-24,south:0,level:BRINE.level,deep:0x4d6a5c,rough:.05,air,
    heavens:sky.heavens.replace("vec3 heavens(","vec3 above(")+behindArch+"vec3 heavens(vec3 from,vec3 way,vec3 color){return arched(from,way,above(from,way,color));}",uniforms:sky.uniforms});
  group.add(brine.mesh);
  // Nobody casts it.
  const third=new THREE.Group(), ink=new THREE.MeshBasicMaterial({color:0x1a1410,transparent:true,opacity:0,depthWrite:false});
  for (const [x,y] of SERPENT) {
    const dot=new THREE.Mesh(new THREE.CircleGeometry(.2,12),ink);
    dot.rotation.x=-Math.PI/2;
    dot.position.set(1.9*x,0,-1.9*y);
    third.add(dot);
  }
  third.position.set(DIAL.x+.6,yon.height(DIAL.x,DIAL.z)+.13,DIAL.z+1.9);
  stage.group.add(third);
  return (now: Now)=>{
    sky.follow(now);
    brine.flow(now.time);
    // It is taller than the haze is deep, so it has to go by itself.
    const seen=1-rise(85,140,Math.abs(now.focus.x-ARCH.x));
    arch.visible=seen>0;
    archLook.opacity=seen;
    const scene=now.there.scenes.find(one=>one.id==="third-shadow");
    third.visible=Boolean(scene);
    if (scene) ink.opacity=.6*rise(0,.8,scene.age)*(1-rise(3.6,4.8,scene.age));
  };
}
