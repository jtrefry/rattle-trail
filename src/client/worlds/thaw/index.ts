// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Thaw looks: white and silent, and then all of it at once.
// `seasons.ts` has the snow and the lake. `server/src/game/worlds/thaw.rt`
// says what is where.
import * as THREE from "three";
import { hills, noise, rise, speck } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { matte, put, skyline } from "../props.ts";
import { finds } from "./finds.ts";
import { clink, hauler, mound, ping } from "./life.ts";
import { follow, isFrozen, LAKE, lakeSheet, lakeward, season, snowfield, SPRING, STAIR, untilBreak, X } from "./seasons.ts";
import { airBlock, models, snowHouse } from "./things.ts";

const PIT=15, FLOOR=5, DOWN=4.5, LAYERS=7;
/** The sun does not set here. It only comes and goes. */
const SUN=new THREE.Vector3(-.5,.55,.62).normalize();

/** How far down the Blue Stair somebody is: 0 at the rim, 1 on its floor. */
const under=(x: number,z: number)=>THREE.MathUtils.clamp((PIT-Math.hypot(x-STAIR.x,z-STAIR.z))/(PIT-FLOOR),0,1);

function height(x: number,z: number) {
  const down=under(x,z);
  if (down) return -DOWN*down;
  const roll=1.8*hills(x/52,z/52)+.5*noise(x/13,z/13);
  // Flat wherever somebody has to stand still, and level at the shore.
  const calm=rise(5,18,Math.hypot(x-X,z))*rise(1,1.45,lakeward(x,z))*rise(9,20,Math.hypot(x-SPRING.x,z-SPRING.z))
    *rise(PIT,PIT+16,Math.hypot(x-STAIR.x,z-STAIR.z))*rise(11,22,Math.hypot(x-X-288,z-54))*rise(6,26,Math.hypot(x-X-416,z+20));
  return roll*calm;
}

const GRASS=new THREE.Color(0x5f8145), MOSS=new THREE.Color(0x8a9f56), EARTH=new THREE.Color(0x6a5638);
const NEW_ICE=new THREE.Color(0xb4def0), OLD_ICE=new THREE.Color(0x1f5680), SAND=new THREE.Color(0x9ab39a), DEEP=new THREE.Color(0x06222f), OCHER=new THREE.Color(0xb9793c);
/** The four deeps, as `DEEPS` in thaw.rt has them: west edge, north end, and south end. */
const DEEPS=[[120,-48,24],[136,-80,44],[152,-80,48],[168,-52,28]] as const;

function soil(x: number,z: number,color: THREE.Color) {
  const grain=1+.2*hills(x/4,z/4);
  color.copy(GRASS).lerp(MOSS,rise(-.2,.5,hills(x/14,z/14))).lerp(EARTH,.8*rise(.12,.5,noise(x/9+40,z/9)));
  color.lerp(OCHER,.8*(1-rise(5,11,Math.hypot(x-SPRING.x,z-SPRING.z)+2*noise(x/3,z/3))));
  const down=under(x,z);
  // Each band is another age of ice, and the oldest is on the floor.
  if (down) color.copy(NEW_ICE).lerp(OLD_ICE,Math.ceil(down*LAYERS)/LAYERS);
  const wet=1-rise(.96,1.06,lakeward(x,z)+.03*noise(x/4,z/4));
  if (wet>0) {
    const across=x-X, east=across+.7*noise(x/3,z/3), south=z+2*noise(x/5,z/5);
    let deep=0;
    for (const [west,north,end] of DEEPS) deep=Math.max(deep,Math.min(rise(west-.8,west+.8,east)*(1-rise(west+7.2,west+8.8,east)),rise(north-2,north+1,south)*(1-rise(end-1,end+2,south))));
    color.lerp(SAND,wet).lerp(DEEP,wet*deep);
  }
  color.multiplyScalar(grain);
}

/** The color of something in winter, in summer, and in the Laying Down. */
const palette=(winter: number,summer: number,gold: number)=>{
  const [cold,warm,late,out]=[winter,summer,gold,0].map(hex=>new THREE.Color(hex)) as [THREE.Color, THREE.Color, THREE.Color, THREE.Color];
  return ()=>out.copy(warm).lerp(late,rise(38,43,season.minute)).lerp(cold,season.snow.value);
};
const sunTone=palette(0xf4f1ff,0xfff0cc,0xffc87a), skyTone=palette(0x6fa3dc,0x2f86d8,0x6f86b4), rimTone=palette(0xcfe3f5,0xcde6ea,0xf0c890), bounceTone=palette(0xb9cce0,0x6f9440,0x9a7a40);
const mix=THREE.MathUtils.lerp;

export const thaw: Painter={
  height,soil,
  trail:0xa98f62,
  light(now) {
    follow(now);
    const {light,snow:{value:snow}}=season;
    return {
      sun:sunTone(),strength:1.7+.9*light,from:[30*SUN.x,30*SUN.y,30*SUN.z],
      sky:skyTone(),horizon:rimTone(),
      fill:mix(1.05,1.25,snow),bounce:bounceTone(),
      // The air is full of small ice in winter.
      haze:[mix(40,16,snow),mix(140,98,snow)],
    };
  },
  models,
  source:airBlock,
  camp:snowHouse,
  creatures:{hauler,clink,mound},
  companions:{clink:ping},
  finds,
  // A pale winter skin, that lets the summer colors through.
  finishes:{thaw:{dark:0x4b6480,light:0xf4faff,share:.6}},
  build,
};

function build(stage: Stage) {
  const {sky,group,sound}=stage;
  const snow=snowfield(stage), lake=lakeSheet(stage);
  const ridge=skyline(24,57,1.6);
  sky.add(ridge);
  // It looks two thirds wider in summer than in winter, because it is that much nearer.
  const disc=new THREE.Mesh(new THREE.CircleGeometry(4,40),new THREE.MeshBasicMaterial({color:0xfffbea,fog:false,depthWrite:false,depthTest:false,toneMapped:false}));
  disc.renderOrder=-18;
  disc.position.copy(SUN).multiplyScalar(140);
  disc.lookAt(0,0,0);
  sky.add(disc);
  const wheels=tracks(stage);
  const falls=blueStair(stage), dust=glitter(group), steam=mist(group);
  // Whoever is in the kettle.
  const {object: guest}=clink();
  guest.position.set(X+5,height(X+5,3)+.62,3);
  guest.children.slice(1).forEach(extra=>{ extra.visible=false; });
  group.add(guest);
  let next=0, whole=isFrozen(), rung=false, rattled=0;
  return (now: Now)=>{
    snow(now.focus);
    lake();
    ridge.material.color.copy(rimTone()).lerp(skyTone(),.35);
    disc.scale.setScalar(Math.sqrt(season.light/.905));
    falls(now);
    wheels.visible=season.snow.value>.9;
    dust(now);
    steam(now);
    const bath=now.there.scenes.find(one=>one.id==="kettle");
    guest.visible=Boolean(bath);
    if (bath) guest.position.y=height(X+5,3)+.35+.45*rise(3,4,bath.age)*(1-rise(bath.lasts-3,bath.lasts,bath.age));
    // The lake talks all winter, and faster and faster near the end.
    const loud=1-rise(40,190,Math.hypot(now.focus.x-LAKE.x,now.focus.z-LAKE.z)), left=untilBreak();
    next-=now.dt;
    if (isFrozen() && next<=0) {
      next=left<90 ? 2+left/15 : 14+22*Math.random();
      if (loud>0) { sound.tone(72,1.7,.16*loud,"sine",31); sound.tone(410,.5,.03*loud,"sine",90,.1); }
    }
    if (whole && !isFrozen() && season.minute<24) { sound.tone(58,4,.3,"sine",24); sound.rustle(5,.25,500); sound.rustle(3,.2,1900,.4); }
    whole=isFrozen();
    const wake=now.there.scenes.find(one=>one.id==="wake");
    if (wake && !rung) { sound.tone(196,4,.2,"sine",194); sound.tone(587,2.5,.08,"sine",585); }
    rung=Boolean(wake);
    // Eleven rings of rattle, once, properly.
    rattled-=now.dt;
    if (wake && wake.age>6 && wake.age<14 && rattled<=0) { rattled=.06; sound.rustle(.05,.2,2600); }
  };
}

/** Two straight lines in this year's snow. They begin nowhere, and stop at the stair. */
function tracks({group,height}: Stage) {
  const shapes=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,.04,.14),matte(0x7f95ad),120), matrix=new THREE.Matrix4();
  for (let i=0;i<120;i++) {
    const x=STAIR.x+16+.5*Math.floor(i/2), z=STAIR.z+(i%2 ? .35 : -.35);
    shapes.setMatrixAt(i,matrix.makeTranslation(x,height(x,z)+.11,z));
  }
  shapes.frustumCulled=false;
  shapes.receiveShadow=true;
  group.add(shapes);
  return shapes;
}

/** Steps cut in the ice, a pale line where each age begins, and in summer a waterfall. */
function blueStair({group,height}: Stage) {
  const pale=matte(0xd9f0fa,{roughness:.2}), treads=14, slope=Math.atan2(DOWN,PIT-FLOOR);
  for (let i=1;i<LAYERS;i++) {
    const out=PIT-(PIT-FLOOR)*i/LAYERS, line=put(group,new THREE.TorusGeometry(out,.05,5,72),pale,STAIR.x,-DOWN*i/LAYERS+.02,STAIR.z);
    line.rotation.x=Math.PI/2;
    line.castShadow=false;
  }
  for (let i=0;i<treads;i++) {
    // They come down from the trail, on the south side.
    const z=STAIR.z+PIT-(i+.5)*(PIT-FLOOR)/treads;
    put(group,new THREE.BoxGeometry(2.6,.34,.8),matte(i%2 ? 0xb9deee : 0xa4d0e6,{roughness:.25}),STAIR.x,height(STAIR.x,z)-.06,z);
  }
  const falls=put(group,new THREE.PlaneGeometry(Math.hypot(DOWN,PIT-FLOOR),2.4),matte(0xd2eff8,{transparent:true,opacity:.55,roughness:.1,depthWrite:false}),STAIR.x-(PIT+FLOOR)/2,-DOWN/2+.12,STAIR.z);
  falls.rotation.set(-Math.PI/2,-slope,0,"ZYX");
  falls.castShadow=false;
  const count=160, drops=points(count,3,0xf4fcff);
  group.add(drops);
  return ({time}: Now)=>{
    falls.visible=drops.visible=season.snow.value<.6;
    if (!falls.visible) return;
    const at=drops.geometry.attributes.position!;
    for (let i=0;i<count;i++) {
      const down=(speck(i,1)+time*(.25+.1*speck(i,3)))%1;
      at.setXYZ(i,STAIR.x-PIT+(PIT-FLOOR)*down,-DOWN*down+.15+.3*speck(i,4),STAIR.z+2.2*(speck(i,2)-.5));
    }
    at.needsUpdate=true;
  };
}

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
  const puffs=Array.from({length:12},()=>{
    const puff=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false}));
    group.add(puff);
    return puff;
  });
  return ({time}: Now)=>puffs.forEach((puff,i)=>{
    const t=(speck(i,7)+time*.06)%1, out=4*Math.sqrt(speck(i,8));
    puff.position.set(SPRING.x+out*Math.sin(i*2.4)+t,.4+4*t,SPRING.z+out*Math.cos(i*2.4));
    puff.scale.setScalar(.6+1.5*t);
    puff.material.opacity=.16*Math.sin(Math.PI*t);
  });
}
