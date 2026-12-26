// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Thaw looks: white and silent, and then all of it at once.
// `seasons.ts` has the snow and the lake. `server/src/game/worlds/thaw.rt`
// says what is where.
import * as THREE from "three";
import { hills, noise, rise, speck } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { stairGround, stairUnder, stairward } from "./crack.ts";
import { finds } from "./finds.ts";
import { seedBed, THAW_KEEPERS } from "./grove.ts";
import { mound, nightShift } from "./ending.ts";
import { hauler, haulerSigns, marks } from "./hauler.ts";
import { airBlock } from "./oldair.ts";
import { called } from "./called.ts";
import { clink, ping } from "./life.ts";
import { outlook } from "./outlook.ts";
import { secrets } from "./secrets.ts";
import { regular } from "./shift.ts";
import { blueStair, snowTracks } from "./stair.ts";
import { climbed, early, follow, iceOver, isFrozen, LAKE, lakeSheet, lakeward, phone, rillward, ROCKS, season, snowfield, SPRING, SUN, tarnward, untilBreak, X } from "./seasons.ts";
import { cover, leafy } from "./land.ts";
import { dream } from "./sleepers.ts";
import { steam } from "./steam.ts";
import { skies } from "./sky.ts";
import { models, snowHouse } from "./things.ts";


function height(x: number,z: number) {
  const roll=1.8*hills(x/52,z/52)+.5*noise(x/13,z/13), stream=rillward(x,z);
  // Flat wherever somebody has to stand still, and level at the shore.
  const calm=rise(5,18,Math.hypot(x-X,z))*rise(1,1.45,lakeward(x,z))*rise(9,20,Math.hypot(x-SPRING.x,z-SPRING.z))
    *rise(5,18,stairward(x,z))*rise(11,22,Math.hypot(x-X-288,z-54))*rise(12,34,Math.hypot(x-X-416,z+20));
  // The tarn lies in a level hollow of its own.
  const tarn=tarnward(x,z);
  // The rocks rise in steps, as rock does.
  const climb=climbed(x,z), steps=climb*5+.35*noise(x/9,z/9), bed=steps-Math.floor(steps), ledges=climb+.055*Math.sin(Math.PI*climb)*(rise(.25,.75,bed)-bed);
  return stairGround(x,z,roll*calm*rise(1.1,2,tarn)*rise(1,16,stream)-.6*(1-rise(.72,1.12,tarn))+ROCKS.high*ledges-(.15+.3*climb)*(1-rise(-1.4,.7,stream)));
}

const GRASS=new THREE.Color(0x5f8145), MOSS=new THREE.Color(0x8a9f56), EARTH=new THREE.Color(0x6a5638);
const SAND=new THREE.Color(0x9ab39a), DEEP=new THREE.Color(0x06222f), ROCK=new THREE.Color(0x6b6d74), OCHER=new THREE.Color(0xb9793c);
/** The four deeps, as `DEEPS` in thaw.rt has them: west edge, north end, and south end. */
const DEEPS=[[120,-48,24],[136,-80,44],[152,-80,48],[168,-52,28]] as const;

function soil(x: number,z: number,color: THREE.Color) {
  const grain=1+.2*hills(x/4,z/4);
  color.copy(GRASS).lerp(MOSS,rise(-.2,.5,hills(x/14,z/14))).lerp(EARTH,.8*rise(.12,.5,noise(x/9+40,z/9)));
  color.lerp(OCHER,.8*(1-rise(5,11,Math.hypot(x-SPRING.x,z-SPRING.z)+2*noise(x/3,z/3))));
  // The high rocks are rock.
  const climb=climbed(x,z);
  if (climb) color.lerp(ROCK,rise(.02,.3,climb*(1-climb)*4)*rise(-.35,.25,hills(x/7+3,z/7)));
  const wet=1-Math.min(rise(.96,1.06,lakeward(x,z)+.03*noise(x/4,z/4)),rise(-.6,.9,rillward(x,z)));
  if (wet>0) {
    const across=x-X, east=across+.7*noise(x/3,z/3), south=z+2*noise(x/5,z/5);
    let deep=0;
    for (const [west,north,end] of DEEPS) deep=Math.max(deep,Math.min(rise(west-.8,west+.8,east)*(1-rise(west+7.2,west+8.8,east)),rise(north-2,north+1,south)*(1-rise(end-1,end+2,south))));
    color.lerp(SAND,wet).lerp(DEEP,wet*deep);
  }
  color.multiplyScalar(grain);
}

/** The color of something in winter, in summer, and in the Laying Down. */
/** How much winter is in the light where the player is: an early spring is warm as soon as it is there. */
let chill=1;
const palette=(winter: number,summer: number,gold: number)=>{
  const [cold,warm,late,out]=[winter,summer,gold,0].map(hex=>new THREE.Color(hex)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color];
  return ()=>out.copy(warm).lerp(late,rise(38,43,season.minute)).lerp(cold,chill);
};
const sunTone=palette(0xffeeda,0xfff0cc,0xffc87a), skyTone=palette(0x3d78c4,0x2f86d8,0x6f86b4), rimTone=palette(0xc2d8ef,0xcde6ea,0xf0c890), bounceTone=palette(0xb9cce0,0x6f9440,0x9a7a40);
const mix=THREE.MathUtils.lerp;
/** How far one can see from the high rocks: 0 is into the haze, and 1 is over the whole valley. */
const clearing=({focus}: Now)=>rise(.35,.95,climbed(focus.x,focus.z))*Math.max(rise(20.5,22,season.minute)*(1-rise(41,45,season.minute)),early.value.w);

// No picture on the website yet: thaw. See NOT_YET in tools/pictures/shots.mjs.
export const thaw: Painter={
  height,soil,under:stairUnder,over:(x,z)=>iceOver(x,z,height),
  trail:0xa98f62,
  light(now) {
    follow(now);
    const {x,y,z,w}=early.value, spring=w*rise(-10,45,z-Math.hypot(now.focus.x-X-x,now.focus.z-y));
    const light=mix(season.light,Math.max(season.light,1.1),spring), snow=chill=season.snow.value*(1-spring);
    // From the high rocks one looks out over the ice in the air, once winter is nearly done.
    const clear=clearing(now), far=phone ? mix(112,84,snow) : mix(140,98,snow);
    return {
      sun:sunTone(),strength:1.9+1.1*light,from:[30*SUN.x,30*SUN.y,30*SUN.z],
      sky:skyTone(),horizon:rimTone(),
      fill:mix(1.05,1,snow),bounce:bounceTone(),
      // The air is full of small ice in winter.
      haze:[mix(mix(40,16,snow),110,clear),mix(far,560,clear)],
      // In steps, so that things are not laid out again for each hand's width.
      reach:phone && clear>.01 ? 84 : 14*Math.round(Math.max(far,140*rise(0,.2,clear))/14),
    };
  },
  models:{...models,"seed-bed":seedBed},
  lasting:THAW_KEEPERS,
  ledges:{"old-mask":{shape:"crack",layers:[0xffffff,0xdff1f8,0xb9dcea,0x9ccbe0],thick:.7,top:0xf4fbff}},
  cover:cover(),
  source:airBlock,
  camp:snowHouse,
  creatures:{hauler,clink,mound},
  marks,
  companions:{clink:ping},
  finds,
  called,
  // A pale winter skin, that lets the summer colors through.
  build,
};

function build(stage: Stage) {
  const {group,sound}=stage;
  // First, because it can bring the spring forward, and everything else follows that.
  const ending=nightShift(stage), snow=snowfield(stage), lake=lakeSheet(stage), beyond=outlook(stage,soil,snow.edge);
  const heavens=skies(stage), green=new THREE.Color(0xffffff), gold=new THREE.Color(1.9,1.05,.42);
  const wheels=snowTracks(stage);
  const falls=blueStair(stage), dust=glitter(group), steam=mist(group);
  const stories=secrets(stage), bather=regular(stage), signs=haulerSigns(stage);
  let next=0, whole=isFrozen();
  return (now: Now)=>{
    ending(now);
    dream();
    const clear=clearing(now);
    snow.follow(now.focus,clear);
    beyond(now,clear);
    lake();
    heavens(now);
    // Larches are the only needle trees that turn.
    leafy.color.copy(green).lerp(gold,rise(38,42,season.minute));
    falls(now);
    wheels.visible=season.snow.value>.9;
    dust(now);
    steam(now);
    stories(now);
    bather(now);
    signs(now);
    // The lake talks all winter, and faster and faster near the end.
    const loud=1-rise(40,190,Math.hypot(now.focus.x-LAKE.x,now.focus.z-LAKE.z)), left=untilBreak();
    next-=now.dt;
    if (isFrozen() && next<=0) {
      next=left<90 ? 2+left/15 : 14+22*Math.random();
      if (loud>0) { sound.tone(72,1.7,.16*loud,"sine",31); sound.tone(410,.5,.03*loud,"sine",90,.1); }
    }
    if (whole && !isFrozen() && season.minute<24) { sound.tone(58,4,.3,"sine",24); sound.rustle(5,.25,500); sound.rustle(3,.2,1900,.4); }
    whole=isFrozen();
  };
}

const away=(from: { x: number; z: number },to: { x: number; z: number })=>Math.hypot(from.x-to.x,from.z-to.z);

function points(count: number,size: number,color: number) {
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.BufferAttribute(new Float32Array(count*3),3));
  const cloud=new THREE.Points(shape,new THREE.PointsMaterial({size,sizeAttenuation:false,color,transparent:true,opacity:.8,depthWrite:false}));
  cloud.frustumCulled=false;
  return cloud;
}

/** Small ice in the winter air, pollen in summer, and leaves in the Laying Down. */
function glitter(group: THREE.Group) {
  const count=420, wide=26, cloud=points(count,2,0xffffff), color=palette(0xffffff,0xffe9a0,0xf0a23c);
  group.add(cloud);
  const wrap=(value: number,by: number)=>by+((value-by)%wide+wide*1.5)%wide-wide/2;
  return ({focus,time}: Now)=>{
    const at=cloud.geometry.attributes.position!;
    for (let i=0;i<count;i++) {
      const fall=(speck(i,2)*7+100000-time*(.12+.1*speck(i,5)))%7;
      at.setXYZ(i,wrap(X+wide*speck(i,1)+.6*Math.sin(time*.3+i),focus.x),focus.y-1+fall,wrap(wide*speck(i,3)+.6*Math.cos(time*.24+i),focus.z));
    }
    at.needsUpdate=true;
    cloud.material.color.copy(color());
  };
}

/** Steam over the Warm Spring. */
function mist(group: THREE.Group) {
  const puffs=steam(group,phone ? 20 : 34);
  return ({time,focus}: Now)=>{
    puffs.cloud.visible=away(focus,SPRING)<90;
    if (puffs.cloud.visible) puffs.each((i,set)=>{
      const t=(speck(i,7)+time*(.05+.03*speck(i,3)))%1, out=4.4*Math.sqrt(speck(i,8));
      set(SPRING.x+out*Math.sin(i*2.4)+1.4*t,.3+3.6*t,SPRING.z+out*Math.cos(i*2.4)+.5*Math.sin(t*4+i),1+2.4*t,.17*Math.sin(Math.PI*t));
    });
  };
}
