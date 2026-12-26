// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Hither looks: wet, mild, and blue, with a sea that never goes home.
// `server/src/game/worlds/hither.rt` says what is where.
import * as THREE from "three";
import { hills, noise, rise } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { lump, matte, put } from "../props.ts";
import { clouds, pool, ranges } from "../vista.ts";
import { ceiling } from "./ceiling.ts";
import { BED, crop } from "./crop.ts";
import { endModels, ends } from "./ends.ts";
import { finds } from "./finds.ts";
import { cover, CURTAIN, LAGOON, lagoonward, lilies, NEST, plants, STOOD, stands } from "./land.ts";
import { curtain, familyStone, lateShift } from "./family.ts";
import { bedsOf, greenDots, keepersOf } from "./gardens.ts";
import { handle } from "./handle.ts";
import { bigLamp } from "./lamp.ts";
import { lightLamps } from "./lamps.ts";
import { LAMP } from "./places.ts";
import { garden, looker, makesRoom, postSnail } from "./life.ts";
import { noticeStone } from "./notes.ts";
import { nestStone, penPals } from "./penpals.ts";
import { HOOP, SERPENT, ZIGZAG } from "./sign.ts";
import { lookPast } from "../still.ts";
import { reading } from "./reading.ts";
import { camp, GAZE, light, raise } from "./sky.ts";

/** The server's middle of Hither. */
const X=18000;
const SLATE={x:X+180,z:-14,wide:50}, STAIRS={x:X+372,z:84}, POST={x:X+460,z:8}, SERPENT_BED={x:X+196,z:-36};
/** How high the sea stands. The other world pulled it in once, and has not let go. */
const SEA=-2.3;

const MOSS=new THREE.Color(0x2f7068), BANK=new THREE.Color(0x4f9682), SAND=new THREE.Color(0x8fa3a0), BLACK=new THREE.Color(0x22384a);

/** From 0 beyond the edge of the Slate to 1 on it. */
const slate=(x: number,z: number)=>1-rise(SLATE.wide-7,SLATE.wide+1,Math.hypot(x-SLATE.x,z-SLATE.z)+5*noise(x/9,z/9));

function height(x: number,z: number) {
  const roll=1.5*hills(x/34,z/34)+.25*noise(x/6,z/6);
  const calm=rise(6,24,Math.hypot(x-X,z))*rise(8,22,Math.hypot(x-POST.x,z-POST.z))*rise(9,20,Math.hypot(x-STAIRS.x,z-STAIRS.z))*rise(4.6,14,Math.hypot(x-CURTAIN.x,z-CURTAIN.z-1))*(1-slate(x,z));
  const lagoon=lagoonward(x,z);
  // The land goes down under the sea in the south. The stairs go with it.
  return roll*calm*rise(1.1,2.1,lagoon)-.75*(1-rise(.72,1.12,lagoon))-.24*Math.max(0,z-STAIRS.z-1.2);
}

// No picture on the website yet: hither. See NOT_YET in tools/pictures/shots.mjs.
export const hither: Painter={
  height,
  soil(x,z,color) {
    color.copy(MOSS).lerp(BANK,.5+.5*noise(x/13,z/13)).lerp(SAND,rise(78,92,z+4*noise(x/8,z/8)));
    const bare=slate(x,z);
    if (bare) color.lerp(BLACK,bare);
    // Fine cracks in the Slate, and grass everywhere else.
    color.multiplyScalar(bare>.5 ? 1+.8*Math.max(0,1-14*Math.abs(noise(x/5,z/5))) : 1+.28*hills(x/3,z/3));
  },
  trail:0x9fb3a4,
  light,
  ledges:{bottles:{shape:"sink",layers:[0xefe6cc,0xdccfb0,0xc6c2a8,0xe4dbbc],thick:.5,top:0xf4eed8,deep:0x3f8fb0}},
  lasting:keepersOf("hither"),
  ends,
  models:{
    ...plants,
    ...endModels,
    ...bedsOf("hither"),
    notes:noticeStone(true),
    curtain,
    "family-stone":familyStone,
    stairs() {
      const one=new THREE.Group(), slab=matte(0x8fa2a8);
      for (let i=0;i<10;i++) put(one,new THREE.BoxGeometry(8-.2*(i%3),.5,1.55),slab,.1*(i%2),-.34-.36*i,1.7+1.5*i);
      for (const x of [-4.4,4.4]) put(one,new THREE.BoxGeometry(.7,1.5,.7),matte(0x6e8188),x,.6,1.2);
      return one;
    },
    nest:nestStone,
    "ring-bed":()=>bed(HOOP),
    "serpent-bed":()=>bed(SERPENT),
    "zigzag-bed":()=>bed(ZIGZAG),
  },
  cover:cover(slate),
  camp:()=>camp(0x7fa9b8,.62),
  source:()=>garden(0xf0b13c,0xfff0b8),
  creatures:{looker},
  companions:{postsnail:postSnail},
  finds,
  // Wet blue slate over whatever they were born with.
  gaze:GAZE,
  sights:[["lagoon",LAGOON.x,LAGOON.z,.2,40],["sea",STAIRS.x,STAIRS.z+20,.2,34],["big-lamp",X+LAMP.x,LAMP.z,LAMP.high,1.2]],
  build,
};

/** A bed for seeds, marked out in white stones. */
function bed(shape: typeof SERPENT) {
  const one=new THREE.Group(), white=matte(0xd6dde0);
  shape.forEach(([x,y],i)=>put(one,lump(.13,i%5+1,.25,1),white,BED*x,.05,-BED*y));
  return one;
}

function build(stage: Stage) {
  const {group,air}=stage, sky=raise(stage,"hither"), drift=clouds(stage.sky,air,.5);
  const land=ranges(stage.sky,air,[{seed:73,high:17,kind:"peaks",shade:.78,gap:1.41},{seed:28,high:9,kind:"peaks",shade:.6,gap:1.41},{seed:52,high:4,kind:"hills",shade:.46}]);
  const lagoon=pool(height,{west:LAGOON.x-28,east:LAGOON.x+28,north:LAGOON.z-16,south:LAGOON.z+16,level:LAGOON.level,deep:0x1c5a66,rough:.05,air,land,
    heavens:sky.heavens.replace("vec3 heavens(","vec3 above(")+STOOD+"vec3 heavens(vec3 from,vec3 way,vec3 color){return stood(from,way,above(from,way,color));}",uniforms:{...sky.uniforms,...stands}});
  group.add(lagoon.mesh);
  lilies(stage);
  const water=new THREE.Mesh(new THREE.PlaneGeometry(1100,420),matte(0x2f7396,{roughness:.12,metalness:.3}));
  water.rotation.x=-Math.PI/2;
  water.position.set(X+200,SEA,STAIRS.z+215);
  water.receiveShadow=true;
  group.add(water);

  const sown=crop(stage,SERPENT_BED,SERPENT), bar=handle(stage,{x:X,z:0}), flash=bigLamp(stage,{x:X,z:0},"hither",bar);
  const introduce=penPals(stage,sky.theirs,POST,NEST), lamps=lightLamps(stage,"hither",bar), dots=greenDots(stage,"hither");
  const sleep=lateShift(stage,CURTAIN), over=ceiling(stage,STAIRS,SEA,GAZE), room=makesRoom(stage), look=lookPast(stage,{family:"family-stone"});
  const read=reading(stage,[
    {id:"complaints",at:[X+466.04,1.33,-.2],from:[X+466.04,1.42,1.7]},
    {id:"curtain",at:[CURTAIN.x-2.05,1.68,CURTAIN.z-.22],from:[CURTAIN.x-2.05,1.74,CURTAIN.z-1.8]},
  ]);
  return (now: Now)=>{
    sky.follow(now);
    drift(now.time);
    lagoon.flow(now.time);
    water.position.y=SEA+.06*Math.sin(now.time*.5);
    sown(now);
    flash(now);
    introduce(now);
    sleep(now);
    over(now);
    lamps(now);
    dots(now);
    bar.follow(now);
    room(now);
    look(now);
    read(now);
  };
}
