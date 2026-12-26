// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What grows on Thaw, and what lies there until it does. Half of this is only
// here in winter, and the other half has been waiting for it to end.
import * as THREE from "three";
import { blades, frond, leaves } from "../cover.ts";
import { hills, noise, rise, speck } from "../painter.ts";
import type { Cover, Model } from "../painter.ts";
import { foliage, limb, lump, matte, painted, put, rock, weld } from "../props.ts";
import { stairward } from "./crack.ts";
import { broken } from "./plates.ts";
import { early, grows, lakeward, phone, rillward, season, SPRING, SPRUNG, SUN, tarnward, X } from "./seasons.ts";

const TWO=THREE.DoubleSide;

const MOSSES=[0x4d6a2c,0x7c9a44,0xb4be62].map(hex=>new THREE.Color(hex)) as [THREE.Color, THREE.Color, THREE.Color];
/** Colors any shape as a cushion of moss, dark where it is low. It wants `painted`. */
export function mossy(shape: THREE.BufferGeometry): THREE.BufferGeometry {
  const at=shape.attributes.position!, shades=new Float32Array(3*at.count), tone=new THREE.Color();
  shape.computeBoundingBox();
  const {min,max}=shape.boundingBox!, tall=Math.max(.01,max.y-min.y);
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), tuft=noise(x*2.3+y,z*2.3-y)+.5*noise(x*8,z*8+y*3);
    tone.copy(MOSSES[0]).lerp(MOSSES[1],rise(-.4,.4,tuft)).lerp(MOSSES[2],.8*rise(.2,.9,tuft)).multiplyScalar(.7+.3*rise(0,.6,(y-min.y)/tall));
    shades.set([tone.r,tone.g,tone.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  return shape;
}
const snowy=grows(season.snow,{vertexColors:true,roughness:.8});
/** Needles and petals. In the Laying Down every one of them turns to gold: `seasons.ts` does the color. */
export const leafy=grows(season.bloom,{vertexColors:true,side:TWO},.3);

/** Each kind of plant costs a phone as much as a hundred more plants, so there it sees two of each kind. */
const kinds=(...all: Model[])=>phone ? all.slice(0,2) : all;
const model=(fill: (group: THREE.Group) => void,fixed=false): Model=>()=>{ const group=new THREE.Group(); fill(group); group.userData.fixed=fixed; return group; };
/** Many painted pieces as one, which comes and goes with the season. */
function seasonal(parent: THREE.Object3D,look: THREE.Material,fill: (group: THREE.Group) => void) {
  const parts=new THREE.Group();
  fill(parts);
  const one=put(parent,(weld(parts).children[0] as THREE.Mesh).geometry,look);
  one.castShadow=false;
  return one;
}

/** Which way flowers look, for something that looks up. */
const toSun=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),SUN.clone().add(new THREE.Vector3(0,.35,0)).normalize());

/** A crust of snow in the exact shape of whatever is under it. */
function crust(shape: THREE.BufferGeometry,thick: number): THREE.BufferGeometry {
  const snow=shape.clone(), at=snow.attributes.position!, way=snow.attributes.normal!, shades=new Float32Array(3*at.count);
  for (let i=0;i<at.count;i++) {
    const lies=rise(.15,.6,way.getY(i)), soft=.6+.4*noise(at.getX(i)*3,at.getZ(i)*3);
    at.setXYZ(i,at.getX(i)*(.94+.08*lies),at.getY(i)-.12*(1-lies)+thick*lies*soft,at.getZ(i)*(.94+.08*lies));
    shades.set([.9+.06*lies,.94+.04*lies,.99],3*i);
  }
  snow.setAttribute("color",new THREE.BufferAttribute(shades,3));
  snow.computeVertexNormals();
  return snow;
}

/** A larch: the one needle tree that lets go of its needles, so that the snow has less to hold. */
const larch=(seed: number): Model=>model(tree=>{
  grow(tree,seed,true);
  const far=new THREE.Group();
  grow(far,seed,false);
  tree.userData.far=far;
});
/** From far away nobody counts its twigs, so without `all` it has few. */
function grow(tree: THREE.Group,seed: number,all: boolean) {
  const tall=[6.6,8.2,5][seed-1]!, bow=.25*(speck(seed,3)-.5)*seed, bark=matte([0x6b4e3a,0x5c463a,0x7a5a42][seed-1]!);
  const trunk=(up: number): [number, number, number]=>[bow*Math.sin(up*.5),up,bow*.6*Math.cos(up*.4)];
  put(tree,limb([trunk(-.3),trunk(tall*.3),trunk(tall*.65),trunk(tall)],.26,.03,all ? 8 : 4,all ? 9 : 5),bark);
  if (all) for (let i=0;i<4;i++) put(tree,limb([[0,.5,0],[.3*Math.sin(i*1.6),.12,.3*Math.cos(i*1.6)],[.72*Math.sin(i*1.6+.2),-.1,.72*Math.cos(i*1.6+.2)]],.12,.03,5,4),bark).castShadow=false;
  const count=seed===3 ? 13 : 20, boughs=Array.from({length:count},(_,i)=>{
    const share=i/count, up=tall*(.2+.76*share), long=tall*(.33-.27*share)*(.75+.5*speck(i,seed)), turn=i*2.4+seed, [x,,z]=trunk(up);
    const way=(far: number,lift: number): [number, number, number]=>[x+far*long*Math.sin(turn),up+lift*long,z+far*long*Math.cos(turn)];
    return {long,turn,i,line:[way(0,0),way(.4,-.02),way(.78,-.14),way(1,-.07)],way};
  });
  for (const {line,long,way,i} of boughs) {
    put(tree,limb(all ? line : [way(0,0),way(.5,-.05),way(1,-.07)],.045,.012,all ? 4 : 2,all ? 5 : 3),bark).castShadow=i%2===0;
    if (!all) continue;
    // Twigs hang straight down, with small cones on them.
    for (let k=0;k<3;k++) {
      const [x,y,z]=way(.42+.24*k,-.05-.05*k);
      put(tree,new THREE.ConeGeometry(.014,.3+.25*long*speck(k,i),3).rotateX(Math.PI).translate(x,y-.18,z),bark).castShadow=false;
      if ((i+k)%4===0) put(tree,new THREE.OctahedronGeometry(.05).scale(1,1.4,1).translate(x,y+.03,z),matte(0x8a6242)).castShadow=false;
    }
  }
  seasonal(tree,leafy,parts=>{
    if (!all) for (const {long,way,i} of boughs) put(parts,foliage(long*.42,i*2+seed*40,0x3f6a2c,i%3 ? 0x9cc450 : 0xb8d468,{flat:.4,cards:4,long:.5,detail:0}).translate(...way(.62,-.07)),painted());
    else for (const {long,way,i} of boughs) for (let k=0;k<2;k++) put(parts,foliage(long*(.34-.06*k),i*2+k+seed*40,0x3f6a2c,i%3 ? 0x9cc450 : 0xb8d468,{flat:.42,cards:9,long:.42,detail:0}).translate(...way(.5+.36*k,-.07)),painted());
  });
  seasonal(tree,snowy,parts=>{
    for (const {long,way,i} of boughs) put(parts,limb([way(.12,.05),way(.45,.03),way(.78,-.08),way(.98,-.03)],.045+.03*long,.03,all ? 5 : 2,all ? 4 : 3),matte(i%2 ? 0xf2f7fd : 0xe4eefa));
  });
}

/** A young larch, all neck. It hides nothing. */
const thinLarch=model(tree=>{
  const bark=matte(0x6b4e3a), tall=6.4, trunk=(up: number): [number, number, number]=>[.07*Math.sin(up*.9),up,.05*Math.cos(up*.7)];
  put(tree,limb([trunk(-.3),trunk(tall*.35),trunk(tall*.7),trunk(tall)],.13,.02,8,9),bark);
  const boughs=Array.from({length:11},(_,i)=>{
    const up=tall*(.7+.27*i/11), long=1.05-.07*i, turn=i*2.4, [x,,z]=trunk(up);
    return (far: number,lift: number): [number, number, number]=>[x+far*long*Math.sin(turn),up+lift*long,z+far*long*Math.cos(turn)];
  });
  for (const way of boughs) put(tree,limb([way(0,0),way(.5,-.03),way(1,-.1)],.025,.008,4,4),bark).castShadow=false;
  // One dead twig, low down. Somebody has tried to pull it over themselves.
  put(tree,limb([[0,2.3,0],[.3,2.42,.2],[.52,2.36,.34]],.02,.006,4,4),bark);
  seasonal(tree,leafy,parts=>{ boughs.forEach((way,i)=>put(parts,foliage(.36-.012*i,i+7,0x3f6a2c,i%3 ? 0x9cc450 : 0xb8d468,{flat:.45,cards:9,long:.4,detail:0}).translate(...way(.7,-.05)),painted())); });
  seasonal(tree,snowy,parts=>{ for (const way of boughs) put(parts,limb([way(.15,.04),way(.6,.02),way(.97,-.06)],.05,.02,5,3),matte(0xf2f7fd)); });
},true);

const boulder=(seed: number): Model=>model(one=>{
  const [wide,high]=([[1.15,.95],[1.5,.6],[.8,1.4]] as const)[seed-1]!;
  const shape=rock(1,seed*6+5,{color:0x74767e,top:0xa8aaa6,layers:seed===2 ? [0x5c5e66,0x74767c,0x6a655f,0x888a8c] : undefined,thick:.24,cut:.6,detail:3}).scale(wide,high,1).translate(0,.35,0);
  shape.computeVertexNormals();
  put(one,shape,painted());
  const small=rock(.36,seed+40,{color:0x5c5e66,top:0x8c8e8c,cut:.6,detail:1}).translate(-wide-.1,.08,.5);
  put(one,small,painted());
  // Lichen, in rings. It has been here since the ice went the first time.
  for (let i=0;i<5;i++) {
    const turn=i*2.4+seed, y=.3+.5*speck(i,seed), far=.9*Math.sqrt(Math.max(.1,1-(y-.35)**2/high**2));
    put(one,new THREE.CircleGeometry(.1+.12*speck(i,seed+4),7).rotateY(turn).translate(wide*far*Math.sin(turn),y,far*Math.cos(turn)),matte(i%2 ? 0xd08a3c : 0xa8b06a,{side:TWO})).castShadow=false;
  }
  seasonal(one,snowy,parts=>{ put(parts,crust(shape,.2),painted()); put(parts,crust(small,.1),painted()); });
});

/** A head of petals that looks at the sun. `cup` is how far it closes, from 0 flat to 1. */
function head(parts: THREE.Group,x: number,y: number,z: number,wide: number,petals: number,root: number,tip: number,cup=.3,heart=0xf6c945) {
  const bloom=leaves({count:petals,long:wide,wide:wide*(petals>9 ? .32 : .72),rise:cup,belly:.62,root,tip,seed:petals+Math.round(x*7)}).applyQuaternion(toSun).translate(x,y,z);
  put(parts,bloom,painted());
  if (petals>4 && petals<10 && !phone) put(parts,leaves({count:petals,long:wide*.62,wide:wide*.45,rise:Math.min(1,cup+.25),belly:.6,root,tip,seed:petals+3}).applyQuaternion(toSun).translate(x,y,z),painted());
  put(parts,new THREE.IcosahedronGeometry(wide*.2,1).scale(1,.6,1).translate(0,wide*.1,0).applyQuaternion(toSun).translate(x,y,z),matte(heart));
}

const GIANTS: ((parts: THREE.Group) => void)[]=[
  // Poppies, as wide as a hat.
  parts=>([[0,0,2.7,.62,0xc8281c,0xff7a48],[.55,.35,2.1,.5,0xd84a20,0xffa04c],[-.5,.3,1.5,.4,0xc8281c,0xff8a5c]] as const).forEach(([x,z,tall,wide,root,tip],i)=>{
    put(parts,limb([[x*.3,0,z*.3],[x*.9,tall*.5,z],[x,tall,z]],.04,.025,4,5),matte(0x55843a));
    head(parts,x,tall,z,wide,6,root,tip,.42,0x2c2430);
    put(parts,leaves({count:5,long:.7,wide:.2,rise:.5,root:0x2f5a2a,tip:0x8cb850,seed:i}).translate(x*.3,0,z*.3),painted());
  }),
  // Bells on a tall stem, one over the other.
  parts=>{
    put(parts,limb([[0,0,0],[.12,1.3,.05],[.02,2.7,0]],.05,.02,5,6),matte(0x5f8a48));
    for (let i=0;i<11;i++) {
      const turn=i*2.4, up=1+.155*i, out=.26-.012*i;
      put(parts,leaves({count:5,long:.36-.014*i,wide:.17,rise:-.62,belly:.7,root:0x4a4ac0,tip:0xb0a8ff,seed:i}).translate(out*Math.sin(turn),up+.05,out*Math.cos(turn)),painted());
    }
    put(parts,leaves({count:8,long:.9,wide:.26,rise:.42,to:.5,root:0x2c5a34,tip:0x78b060,seed:4}),painted());
  },
  // Great daisies, with a heart as gold as the sun.
  parts=>([[0,0,2.2,.6],[-.6,.2,1.7,.48],[.45,-.35,1.3,.42]] as const).forEach(([x,z,tall,wide],i)=>{
    put(parts,limb([[x*.3,0,z*.3],[x,tall*.55,z],[x,tall,z]],.035,.022,4,5),matte(0x5f8a3c));
    head(parts,x,tall,z,wide,15,0xffe8f4,i===1 ? 0xf6b8dc : 0xffffff,.12,0xf0a820);
    put(parts,leaves({count:4,long:.6,wide:.22,rise:.4,to:tall*.5,root:0x35602c,tip:0x92bc58,seed:i+9}).translate(x*.4,.1,z*.4),painted());
  }),
];
const SMALL: [root: number, tip: number, petals: number, cup: number][][]=[
  [[0xf6f0ff,0xffffff,6,.3],[0xe2c0f0,0xf6e6ff,5,.5]],[[0xc03a78,0xf890c0,5,.35],[0xa82a60,0xf070a8,5,.5]],[[0xe8a020,0xffe060,8,.25],[0xf0c030,0xfff090,8,.3]],[[0x4a48b8,0x9c98f8,5,.4],[0x3a58c0,0x8cb0ff,5,.45]],
];
const flowers=(which: number): Model=>model(one=>{
  seasonal(one,leafy,parts=>{
    for (let i=0;i<5;i++) {
      const turn=i*2.4+which, out=.16+.32*speck(i,which), x=out*Math.sin(turn), z=out*Math.cos(turn), tall=.24+.24*speck(i,which+4), [root,tip,petals,cup]=SMALL[which]![i%2]!;
      put(parts,blades({count:1,tall,wide:.022,spread:0,lean:.05,root:0x3f6a2c,tip:0x8cb850}).translate(x,0,z),painted());
      put(parts,leaves({count:petals,long:.13,wide:.09,rise:cup,belly:.6,root,tip,seed:i}).applyQuaternion(toSun).translate(x,tall*.97,z),painted());
    }
    put(parts,leaves({count:7,long:.26,wide:.1,rise:.4,root:0x2f5a2a,tip:0x8cb850,seed:which}),painted());
  });
},true);

const fern=(seed: number): Model=>model(one=>{
  // The spring keeps these green all year.
  for (let i=0;i<9;i++) put(one,frond(.6+.5*speck(i,seed),.55+.3*speck(i,seed+3),.2,7,0x1f5a34,i%3 ? 0x6fc060 : 0xa8d870),painted({side:TWO})).rotation.y=i*2.4;
  for (const node of one.children) node.castShadow=false;
});

/** Last summer, dry, and still standing. */
const seedhead=(seed: number): Model=>model(one=>{
  for (let i=0;i<5;i++) {
    const turn=i*2.4+seed, out=.1+.16*speck(i,seed), x=out*Math.sin(turn), z=out*Math.cos(turn), tall=.6+.5*speck(i,seed+8), lean=.12*(speck(i,seed+2)-.3);
    put(one,limb([[x,0,z],[x+lean*.4,tall*.6,z],[x+lean,tall,z]],.014,.008,3,3),matte(0x9a7a4e));
    if (seed===1) put(one,leaves({count:9,long:.13,wide:.03,rise:.5,root:0x7a5a38,tip:0xd8c090,seed:i}).translate(x+lean,tall,z),painted({side:TWO}));
    else if (seed===2) put(one,new THREE.OctahedronGeometry(.07,1).scale(1,1.5,1).translate(x+lean,tall,z),matte(0x6e4a2c));
    else put(one,blades({count:5,tall:.34,wide:.03,spread:.02,lean:.35,root:0xa8844e,tip:0xe8d4a0,seed:i}).translate(x+lean,tall*.8,z),painted({side:TWO}));
  }
  for (const node of one.children) node.castShadow=false;
  // Each head wears a small hat of snow.
  seasonal(one,snowy,parts=>{ for (let i=0;i<5;i++) { const turn=i*2.4+seed, out=.1+.16*speck(i,seed), tall=.6+.5*speck(i,seed+8), lean=.12*(speck(i,seed+2)-.3); put(parts,new THREE.OctahedronGeometry(.055,1).scale(1.1,.6,1.1).translate(out*Math.sin(turn)+lean,tall+.07,out*Math.cos(turn)),matte(0xf4f9ff)); } });
});

/** Snow that the wind has cut: a long back, a sharp crest, and a hollow behind it. */
const drift=(seed: number): Model=>model(one=>{
  const long=26, across=12, shape=new THREE.PlaneGeometry(2,2,long,across).rotateX(-Math.PI/2), at=shape.attributes.position!, shades=new Float32Array(3*at.count);
  for (let i=0;i<at.count;i++) {
    const u=at.getX(i), v=at.getZ(i), body=Math.max(0,1-u*u)*Math.max(0,1-v*v), crest=v+.28*Math.sin(u*2.4+seed);
    const high=body*(crest<0 ? rise(-1,0,crest) : 1-.95*rise(0,.42,crest))*(1+.25*noise(u*4+seed,v*5));
    at.setXYZ(i,u*2.6,.62*high-.05,v*1.25+.3*body*Math.sin(u*2+seed));
    shades.set([.86+.14*high,.92+.08*high,1],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  put(one,shape,snowy).castShadow=false;
},true);

export const plants: Record<string, Model | Model[]>={
  // No picture on the website yet: thaw-larch. See NOT_YET in tools/pictures/shots.mjs.
  larch:kinds(larch(1),larch(3),larch(2)),
  "thin-larch":thinLarch,
  boulder:kinds(boulder(1),boulder(2),boulder(3)),
  // No picture on the website yet: thaw-giant-flower. See NOT_YET in tools/pictures/shots.mjs.
  "giant-flower":GIANTS.map(fill=>model(one=>{ seasonal(one,leafy,fill); },true)),
  flowers:[flowers(0),flowers(1),flowers(2),flowers(3)],
  fern:[fern(1),fern(5)],
  seedhead:kinds(seedhead(1),seedhead(3),seedhead(2)),
  drift:[drift(1),drift(3)],
  "blue-ice":[4,5,6].map(seed=>()=>broken(seed,1.15)),
};

/** Let a layer of cover grow or go by this rule, in place of only by the season. */
const soon=(shader: Parameters<NonNullable<Cover["also"]>>[0],now: string)=>{
  shader.uniforms.early=early;
  shader.vertexShader=`const vec2 MIDDLE=vec2(${X}.,0.);\n`+SPRUNG+shader.vertexShader.replace("transformed*=grown*",`transformed*=${now}*`);
};

/** The small things, by season: frost and dry grass, and then a meadow. */
export function cover(): Cover[] {
  const small=(shape: THREE.BufferGeometry): Model=>()=>new THREE.Group().add(new THREE.Mesh(shape,painted()));
  /** Of blades and petals, a phone draws two thirds. */
  const few=(count: number)=>phone ? Math.ceil(count*.62) : count;
  /** Nobody has let anything grow in a bed that they mean to come back to. The beds lie as in `sleepers` in `thaw.rt`. */
  const beds=(x: number,z: number)=>{
    if (Math.abs(x-284)<4.9 && Math.abs(z-50)<3) return 0;
    const out=Math.hypot(x-422,z+30), arc=THREE.MathUtils.clamp(Math.round((out-20)/7.5),0,7), gaps=5+2*arc;
    let turn=Math.atan2(-z-30,x-422)+Math.PI-.12;
    if (turn>Math.PI) turn-=2*Math.PI;
    const along=gaps*(turn/.62+1)/2, one=THREE.MathUtils.clamp(Math.round(along),0,gaps);
    return rise(.7,.85,Math.hypot(out-20-7.5*arc,out*1.24*(along-one)/gaps));
  };
  const land=(x: number,z: number)=>beds(x,z)*rise(1,1.06,lakeward(x,z))*rise(0,.8,rillward(x,z))*rise(.92,1.08,tarnward(x,z))*rise(3.4,5.4,stairward(x,z))*rise(5,7,Math.hypot(x-SPRING.x,z-SPRING.z));
  const walked=(trail: number)=>rise(.9,2.2,trail), shore=(x: number,z: number)=>1-rise(1.1,1.7,tarnward(x,z));
  const grass=(seed: number,tall: number,root: number,tip: number,count=11): Model=>small(blades({count:few(count),tall,wide:.028,spread:.16,lean:.32,root,tip,seed}));
  const bloom=(seed: number,root: number,tip: number,petals: number,tall: number): Model=>model(one=>{
    for (let i=0;i<few(4);i++) {
      const turn=i*2.4+seed, out=.05+.16*speck(i,seed), x=out*Math.sin(turn), z=out*Math.cos(turn), high=tall*(.6+.6*speck(i,seed+1));
      one.add(new THREE.Mesh(blades({count:1,tall:high,wide:.018,spread:0,lean:.05,root:0x3f6a2c,tip:0x8cb850}).translate(x,0,z),painted()),new THREE.Mesh(leaves({count:petals,long:.066,wide:.05,rise:.35,belly:.6,root,tip,seed:i}).applyQuaternion(toSun).translate(x,high*.96,z),painted()));
    }
    one.add(new THREE.Mesh(leaves({count:few(5),long:.18,wide:.07,rise:.35,root:0x2f5a2a,tip:0x8cb850,seed}),painted()));
  });
  /** Frost grows on everything that stands still, a feather at a time. */
  const feathers=(seed: number): Model=>small(blades({count:few(14),tall:.17,wide:.035,spread:.16,lean:.55,droop:.1,root:0x9cc0e4,tip:0xffffff,seed}));
  /** A whole tree, as high as the top of a boot. The wind has pushed its crown to one side. Its twigs are red all year, and `leafing` keeps the leaves in until it is warm. */
  const willow=(seed: number): Model=>model(one=>{
    const add=(shape: THREE.BufferGeometry,look: THREE.Material)=>one.add(new THREE.Mesh(shape,look)), top=[.05,.17,.01*(seed%3)] as const;
    add(limb([[-.03,-.04,.02],[.035,.05,-.02],[-.005,.11,.015],top as [number, number, number]],.036,.02,phone ? 4 : 6,phone ? 3 : 6),matte(0x54402f));
    for (let i=0;i<few(9);i++) {
      const turn=i*2.4+seed, long=.13+.08*speck(i,seed), x=top[0]+.05+long*(.55+Math.cos(turn)), z=top[2]+long*Math.sin(turn), y=top[1]+.08+.09*speck(i,seed+3);
      add(limb([[...top],[(top[0]+x)/2,top[1]+.6*(y-top[1])+.02,(top[2]+z)/2],[x,y,z]],.011,.005,3,3),matte(i%3 ? 0xb0432a : 0xc87838));
      for (const [far,size] of [[.62,.075],[1,.085]] as const) add(leaves({count:phone ? 2 : 3,long:size,wide:.6*size,rise:.45,belly:.5,root:0x3f7a2f,tip:i%4 ? 0x86ba4c : 0xb4d468,seed:i+seed}).translate(top[0]+(x-top[0])*far,top[1]+(y-top[1])*far,top[2]+(z-top[2])*far),painted());
    }
  });
  /** Whatever is greener than it is red is a leaf. In winter it is folded away in the foot of the trunk. */
  const leafing: Cover["also"]=shader=>{
    shader.uniforms.early=early;
    shader.uniforms.bloom=season.bloom;
    shader.vertexShader="uniform float bloom;\nconst vec2 MIDDLE=vec2("+X+".,0.);\n"+SPRUNG+shader.vertexShader.replace("transformed*=grown*","if (color.g>color.r) transformed*=max(bloom,sprung(root.xz-MIDDLE,10.));\n      transformed*=grown*");
  };
  const stones=(seed: number): Model=>model(one=>{ for (let i=0;i<3;i++) one.add(new THREE.Mesh(rock(.13-.03*i,seed+i,{color:0x74767e,top:0xb8bab8,detail:i ? 0 : 1}).translate(.2*Math.sin(i*2.1+seed),.03,.2*Math.cos(i*2.1+seed)),painted())); });
  const lichen=(seed: number,dark: number,bright: number): Model=>small(foliage(.2,seed,dark,bright,{flat:.45,cards:few(9),long:.25,detail:phone ? 0 : 1}));
  const hummock=(seed: number): Model=>small(lump(.3,seed,.2,phone ? 0 : 1).scale(1.5,.32,1)), white=(one: Model): Model=>()=>{ const made=one(); for (const node of made.children) (node as THREE.Mesh).material=matte(0xf2f8ff); return made; };
  const patch=(x: number,z: number,wide: number,shift: number)=>noise(x/wide+shift,z/wide);
  /** Where spring is early, the small things know it too. */
  const winter: Pick<Cover,"grown" | "also">={grown:season.snow,also:shader=>soon(shader,"min(grown,1.-sprung(root.xz-MIDDLE,0.))")}, summer: Pick<Cover,"grown" | "also">={grown:season.bloom,also:shader=>soon(shader,"max(grown,sprung(root.xz-MIDDLE,10.))")};
  return [
    // ---- All year ----
    {is:"hay",models:kinds(grass(1,.42,0x8a6a40,0xe0c890),grass(2,.6,0x7a5c3a,0xd0b070),grass(5,.3,0x94784e,0xf0dca8)),apart:.85,reach:32,sway:.35,sizes:[.6,1.6],where:(x,z,trail)=>land(x,z)*walked(trail)*Math.max(.75*rise(-.1,.5,patch(x,z,8,0)),.9*shore(x,z))},
    {is:"willow",models:[willow(1),willow(5)],fixed:true,also:leafing,apart:1.5,reach:26,sizes:[.85,1.15],where:(x,z,trail)=>.6*land(x,z)*walked(trail)*rise(0,.45,patch(x,z,10,40))},
    {is:"pebbles",models:[stones(1),stones(7)],apart:1.5,reach:24,sizes:[.6,2],where:(x,z,trail)=>.45*land(x,z)*rise(.6,1.3,trail)},
    // ---- Winter ----
    {is:"hoar",models:kinds(feathers(1),feathers(4),feathers(9)),apart:.62,reach:24,glow:.18,...winter,sizes:[.6,1.9],where:(x,z,trail)=>.8*rise(0,.8,rillward(x,z))*rise(3.4,5.4,stairward(x,z))*rise(5.6,6.6,Math.hypot(x-SPRING.x,z-SPRING.z))*rise(.7,1.8,trail)*rise(-.15,.5,patch(x,z,6,-30)+.3*noise(x*1.3,z*1.3))},
    {is:"hummock",models:[white(hummock(3)),white(hummock(8))],apart:2,reach:32,...winter,sizes:[.6,2.6],where:(x,z,trail)=>.6*land(x,z)*rise(1.4,3,trail)},
    // ---- Summer ----
    {is:"grass",models:kinds(grass(7,.38,0x35602c,0x9cc858),grass(8,.52,0x2f5a2a,0x7fb048,13),grass(9,.28,0x4a6f2c,0xc0d868)),apart:phone ? .64 : .55,reach:30,sway:.45,...summer,sizes:[.7,1.6],where:(x,z,trail)=>.9*land(x,z)*walked(trail)*rise(-.7,.1,patch(x,z,9,12))},
    {is:"daisies",models:[bloom(1,0xffffff,0xffffff,6,.34),bloom(3,0xf0c030,0xfff080,7,.28)],fixed:true,apart:.75,reach:30,sway:.35,...summer,sizes:[.9,1.9],where:(x,z,trail)=>.9*land(x,z)*walked(trail)*rise(0,.4,patch(x,z,11,70))},
    {is:"pinks",models:[bloom(5,0xc03a78,0xf890c0,5,.36),bloom(6,0x9a3ab0,0xe0a0f8,5,.3)],fixed:true,apart:.75,reach:30,sway:.35,...summer,sizes:[.9,1.9],where:(x,z,trail)=>.9*land(x,z)*walked(trail)*rise(0,.4,patch(x,z,11,-70))},
    {is:"bells",models:[bloom(8,0x3a48c0,0x90a0ff,5,.42),bloom(10,0xe05028,0xffa868,5,.38)],fixed:true,apart:.75,reach:30,sway:.35,...summer,sizes:[.9,2],where:(x,z,trail)=>.9*land(x,z)*walked(trail)*rise(.05,.45,hills(x/13+9,z/13-40))},
    {is:"lichen",models:kinds(lichen(2,0x5a6a38,0xb8c070),lichen(6,0x7a4a34,0xd89a58),lichen(9,0x4a6a50,0xa8d0a0)),apart:1.3,reach:26,...summer,sizes:[.6,2],where:(x,z,trail)=>.6*land(x,z)*rise(.8,2,trail)},
  ];
}
