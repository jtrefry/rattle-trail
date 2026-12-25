// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Hither looks: wet, mild, and blue, with a sea that never goes home.
// `server/src/game/worlds/hither.rt` says what is where.
import * as THREE from "three";
import { hills, noise, rise, speck } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { lump, matte, put } from "../props.ts";
import { finds } from "./finds.ts";
import { garden, looker, postSnail } from "./life.ts";
import { HOOP, SERPENT, ZIGZAG } from "./sign.ts";
import { camp, light, raise } from "./sky.ts";
import type { Face } from "./sky.ts";

/** The server's middle of Hither. */
const X=18000;
const SLATE={x:X+180,z:-14,wide:50}, STAIRS={x:X+372,z:84}, POST={x:X+460,z:8}, SERPENT_BED={x:X+196,z:-36};
/** How high the sea stands. The other world pulled it in once, and has not let go. */
const SEA=-2.3;

/** Hither as Yon sees it. */
export const HITHER: Face={land:0x4f8f6a,shore:0x8fb58a,sea:0x1f5f9c,air:0x7cc4ff};
/** Yon as Hither sees it. */
const YON: Face={land:0xc98a3a,shore:0xf2e6c4,sea:0xd9a94f,air:0xffc97a};

const MOSS=new THREE.Color(0x2f7068), BANK=new THREE.Color(0x4f9682), SAND=new THREE.Color(0x8fa3a0), BLACK=new THREE.Color(0x22384a);

/** From 0 beyond the edge of the Slate to 1 on it. */
const slate=(x: number,z: number)=>1-rise(SLATE.wide-7,SLATE.wide+1,Math.hypot(x-SLATE.x,z-SLATE.z)+5*noise(x/9,z/9));

function height(x: number,z: number) {
  const roll=1.5*hills(x/34,z/34)+.25*noise(x/6,z/6);
  const calm=rise(6,24,Math.hypot(x-X,z))*rise(8,22,Math.hypot(x-POST.x,z-POST.z))*rise(9,20,Math.hypot(x-STAIRS.x,z-STAIRS.z))*(1-slate(x,z));
  // The land goes down under the sea in the south. The stairs go with it.
  return roll*calm-.24*Math.max(0,z-STAIRS.z-1.2);
}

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
  light:now=>light(now,{
    day:0x4f94c8,dayEdge:0xa4d2e2, dusk:0x6a5a94,duskEdge:0xf0a383, night:0x0a1230,nightEdge:0x24365c,
    bounce:0x4a7a72,shine:0xffdca0,
  }),
  models:{
    willow() {
      const tree=new THREE.Group(), bark=matte(0x4d5a63);
      put(tree,new THREE.CylinderGeometry(.14,.3,3.4,8),bark,0,1.7,0);
      put(tree,lump(1.15,41,.3),matte(0x3d8c93,{roughness:.75}),0,3.9,0).scale.set(1.25,.62,1.25);
      // Everything hangs, as if it were listening.
      for (let i=0;i<14;i++) {
        const turn=i*2.4, out=.8+.65*speck(i,1), long=1.3+1.3*speck(i,2);
        const frond=put(tree,new THREE.ConeGeometry(.17,long,5),matte(i%3 ? 0x4aa3a0 : 0x76c4b4,{roughness:.7}),out*Math.sin(turn),3.75-long/2,out*Math.cos(turn));
        frond.rotation.x=Math.PI;
        frond.castShadow=i%2===0;
      }
      return tree;
    },
    stone() { const one=new THREE.Group(); put(one,lump(.85,5),matte(0x667681),0,.28,0); return one; },
    pool() {
      const one=new THREE.Group();
      const water=put(one,new THREE.CircleGeometry(1,22),matte(0x3f86ad,{roughness:.06,metalness:.35}),0,.09,0);
      water.rotation.x=-Math.PI/2;
      water.scale.set(1.3,.8,1);
      water.castShadow=false;
      for (let i=0;i<11;i++) put(one,lump(.15,i+3,.3,1),matte(0x5f6f74),1.32*Math.sin(i*.571),.05,.84*Math.cos(i*.571));
      return one;
    },
    reed() {
      const one=new THREE.Group();
      for (let i=0;i<5;i++) {
        const blade=put(one,new THREE.ConeGeometry(.03,.75+.4*speck(i,4),4),matte(i%2 ? 0x5fa79a : 0x86bfa4),.13*Math.sin(i*2.4),.38,.13*Math.cos(i*2.4));
        blade.rotation.set(.22*Math.cos(i*2.4),0,-.22*Math.sin(i*2.4));
        blade.castShadow=false;
      }
      return one;
    },
    notes:()=>noticeStone(0x5f6d7c),
    curtain,
    "family-stone"() {
      const one=new THREE.Group(), pale=matte(0xd4e2e6);
      put(one,new THREE.BoxGeometry(1.7,2.5,.4),matte(0x566370),0,1.2,0);
      // Half of the marks stop at one line.
      for (let i=0;i<9;i++) {
        const gone=i%2===1, tall=gone ? .75 : 1.85-.05*i;
        for (let k=0;k<tall/.16;k++) put(one,new THREE.BoxGeometry(.1,.022,.02),pale,-.68+.15*i,.2+.16*k,.21);
      }
      put(one,new THREE.BoxGeometry(.045,.5,.02),pale,.73,1.75,.21);
      put(one,new THREE.ConeGeometry(.11,.2,3),pale,.73,2.08,.21);
      return one;
    },
    stairs() {
      const one=new THREE.Group(), slab=matte(0x8fa2a8);
      for (let i=0;i<10;i++) put(one,new THREE.BoxGeometry(8-.2*(i%3),.5,1.55),slab,.1*(i%2),-.34-.36*i,1.7+1.5*i);
      for (const x of [-4.4,4.4]) put(one,new THREE.BoxGeometry(.7,1.5,.7),matte(0x6e8188),x,.6,1.2);
      return one;
    },
    "ring-bed":()=>bed(HOOP),
    "serpent-bed":()=>bed(SERPENT),
    "zigzag-bed":()=>bed(ZIGZAG),
  },
  camp:()=>camp(0x7fa9b8),
  source:()=>garden(0xf0b13c,0xfff0b8),
  creatures:{looker},
  companions:{postsnail:postSnail},
  finds,
  // Wet blue slate over whatever they were born with.
  finishes:{hither:{dark:0x123a66,light:0x8fd4ea,share:.65}},
  build,
};

/** A stone where anybody may leave a note, and everybody has. */
export function noticeStone(color: number) {
  const one=new THREE.Group();
  put(one,new THREE.BoxGeometry(2.6,1.9,.3),matte(color),0,1.05,0);
  put(one,new THREE.BoxGeometry(3,.22,.6),matte(color),0,.1,0);
  for (let i=0;i<17;i++) {
    const note=put(one,new THREE.BoxGeometry(.3+.1*speck(i,2),.24+.1*speck(i,3),.012),matte([0xf5ecd2,0xe7dcc0,0xdfe8ea][i%3]!),-1+.4*(i%6)+.1*speck(i,5),1.6-.42*Math.floor(i/6),.16+.006*(i%4));
    note.rotation.z=.3*(speck(i,6)-.5);
    for (let k=0;k<3;k++) put(one,new THREE.BoxGeometry(.18,.014,.004),matte(0x4a4a55),note.position.x,note.position.y+.06-.05*k,note.position.z+.01);
  }
  return one;
}

/** Two hundred shed skins, to keep the neighbors' light out. */
function curtain() {
  const one=new THREE.Group(), pole=matte(0x55483a);
  for (const x of [-3.2,0,3.2]) put(one,new THREE.CylinderGeometry(.06,.08,2.7,7),pole,x,1.35,0);
  put(one,new THREE.CylinderGeometry(.03,.03,6.6,6),pole,0,2.6,0).rotation.z=Math.PI/2;
  for (let i=0;i<30;i++) {
    const skin=put(one,new THREE.BoxGeometry(.21,2.2+.2*speck(i,2),.03),matte([0xcfd8cf,0xb9c9c9,0xe0dcc6,0xa9bcc2][i%4]!,{roughness:.6}),-3.1+.214*i,1.45,.07*Math.sin(i*1.3));
    skin.rotation.y=.35*Math.sin(i*1.3);
    for (let k=0;k<5;k++) put(one,new THREE.OctahedronGeometry(.055),matte(0x78908f),skin.position.x,.65+.4*k,skin.position.z+.02).scale.z=.35;
  }
  // The beds are on the dark side of it.
  for (let i=0;i<8;i++) {
    const nest=put(one,new THREE.TorusGeometry(.32,.09,6,18),matte(0x7d6a4e),-2.5+1.6*(i%4),.08,1.1+1.05*Math.floor(i/4));
    nest.rotation.x=Math.PI/2;
  }
  return one;
}

/** A bed for seeds, marked out in white stones. */
function bed(shape: typeof SERPENT) {
  const one=new THREE.Group(), white=matte(0xd6dde0);
  shape.forEach(([x,y],i)=>put(one,lump(.13,i%5+1,.25,1),white,3.6*x,.05,-3.6*y));
  return one;
}

function build(stage: Stage) {
  const {group}=stage, sky=raise(stage,YON);
  const water=new THREE.Mesh(new THREE.PlaneGeometry(1100,420),matte(0x2f7396,{roughness:.12,metalness:.3}));
  water.rotation.x=-Math.PI/2;
  water.position.set(X+200,SEA,STAIRS.z+215);
  water.receiveShadow=true;
  group.add(water);

  // What comes up in the right bed.
  const crop=new THREE.Group(), glow=matte(0x9dffcf,{emissive:0x4dffb0,emissiveIntensity:1.6});
  for (const [x,y] of SERPENT) {
    put(crop,new THREE.ConeGeometry(.07,.5,5),glow,3.6*x,.25,-3.6*y).castShadow=false;
    put(crop,new THREE.SphereGeometry(.1,8,6),glow,3.6*x,.55,-3.6*y).castShadow=false;
  }
  crop.position.set(SERPENT_BED.x,height(SERPENT_BED.x,SERPENT_BED.z),SERPENT_BED.z);

  // The two who were introduced. Neither has moved from the other's side.
  const pair=new THREE.Group();
  pair.add(coiled(0x2f6f9c,0x123a66,-1),coiled(0xd99a34,0x7a420c,1));
  pair.position.set(POST.x-4.6,height(POST.x-4.6,POST.z-3.4),POST.z-3.4);
  group.add(crop,pair);
  return (now: Now)=>{
    sky.follow(now);
    water.position.y=SEA+.06*Math.sin(now.time*.5);
    const {scenes}=now.there, sown=scenes.find(one=>one.id==="sown");
    crop.visible=Boolean(sown);
    if (sown) crop.scale.y=Math.max(.01,rise(0,5,sown.age)*(1-rise(sown.lasts-5,sown.lasts,sown.age)));
    pair.visible=scenes.some(one=>one.id==="introduced");
    // Still arguing.
    pair.children.forEach((one,i)=>{ one.rotation.z=.05*Math.sin(now.time*2.2+i*Math.PI); });
  };
}

/** One of the pair, turned toward the other, with its rattle up. */
function coiled(back: number,mark: number,side: number) {
  const one=new THREE.Group();
  for (let i=0;i<4;i++) {
    const wide=.38-.07*i, up=.1+.1*i;
    put(one,new THREE.TorusGeometry(wide,.1,10,28),matte(back),0,up,0).rotation.x=Math.PI/2;
    for (let k=0;k<11-2*i;k++) {
      const turn=2*Math.PI*k/(11-2*i)+i, spot=put(one,new THREE.SphereGeometry(.05,8,6),matte(mark),(wide+.06)*Math.sin(turn),up+.045,(wide+.05)*Math.cos(turn));
      spot.scale.y=.75;
    }
  }
  const neck=put(one,new THREE.CapsuleGeometry(.06,.35,5,9),matte(back),0,.55,0);
  neck.rotation.z=side*.35;
  put(one,new THREE.SphereGeometry(.11,12,9),matte(back),-side*.14,.78,0).scale.set(1.4,.65,1);
  for (const z of [-.06,.06]) put(one,new THREE.SphereGeometry(.02,7,6),matte(0x15130f),-side*.22,.81,z);
  for (let k=0;k<6;k++) put(one,new THREE.SphereGeometry(.05-.004*k,8,6),matte(0xe0c391),side*.36,.2+.06*k,.12).scale.y=.6;
  one.position.x=side*.42;
  return one;
}
