// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What stands and grows on Hither. All of it is wet. The towers were reefs
// once, and the tide cut them off at the foot before it stopped.
import * as THREE from "three";
import { blades, frond, leaves } from "../cover.ts";
import { hills, noise, rise, speck } from "../painter.ts";
import type { Cover, Model } from "../painter.ts";
import { foliage, limb, matte, painted, put, rock, swarm } from "../props.ts";
import type { Stage } from "../painter.ts";

const X=18000;
const leafy=painted({side:THREE.DoubleSide});
const model=(fill: (group: THREE.Group)=>void): Model=>()=>{ const group=new THREE.Group(); fill(group); return group; };

// ---- The lagoon ----

/** The stone by the ring where two of them lie one day. Nothing grows over it. */
export const NEST={x:18455.2,z:4.2};
/** The middle of the curtain. The beds behind it are kept clear, by the same eight snakes, every night. */
export const CURTAIN={x:18038,z:19};
const swept=(x: number,z: number)=>rise(.9,1.5,Math.hypot(x-NEST.x,z-NEST.z))*rise(.85,1.15,Math.hypot((x-CURTAIN.x)/3.6,(z-CURTAIN.z-1.7)/1.75));
/** What the sea left behind, between the ring and the other world. */
export const LAGOON={x:X+28,z:-17.5,level:-.2};
/** How far out in it a point is: 0 in the middle, 1 at the shore. */
export const lagoonward=(x: number,z: number)=>Math.hypot((x-LAGOON.x)/22,(z-LAGOON.z)/11.5)+.15*noise(x/5,z/5);

/** What stands round it, as on the server: where, how wide, and how high. The water has them in it, too. */
const STANDS=[[110,-46,4.4,22],[100,27,4.8,24],[72,-52,4.8,26],[41,-31.5,3.8,18.5],[30,-13.5,1.9,5]] as const;
export const stands={stands:{value:STANDS.map(([x,z,wide,high])=>new THREE.Vector4(X+x,z,wide,high))}};
/** In GLSL: the color of a line of sight, once whatever stands in its way is in it. */
export const STOOD=`
  uniform vec4 stands[${STANDS.length}];
  vec3 stood(vec3 from,vec3 way,vec3 color){
    float flatly=length(way.xz);
    for (int i=0;i<${STANDS.length};i++) {
      vec2 to=stands[i].xy-from.xz;
      float ahead=dot(to,way.xz)/flatly,miss=abs(way.z*to.x-way.x*to.y)/flatly,up=way.y/flatly*ahead/stands[i].w;
      if (ahead<=0. || up>1.) continue;
      float wide=stands[i].z*(1.-.4*up*up),edge=1.-smoothstep(wide*.9,wide*1.08,miss);
      vec3 stone=mix(vec3(.42,.5,.52),vec3(.14,.34,.32),smoothstep(.55,.9,up))*(.75*low+.3*top);
      color=mix(color,mix(stone,low,smoothstep(haze.x,haze.y,ahead)),edge*smoothstep(1.,.96,up));
    }
    return color;
  }`;

/** Pads that lie on the water, and a flower wherever one has had enough light. */
export function lilies({group,height}: Stage) {
  const pad=new THREE.CircleGeometry(.34,13,.25,5.8).rotateX(-Math.PI/2), at=pad.attributes.position!, shades: number[]=[];
  for (let i=0;i<at.count;i++) { const edge=Math.hypot(at.getX(i),at.getZ(i))/.34; at.setY(i,.035*edge**4*(1+Math.sin(i*2.1))); shades.push(.18+.12*edge,.42+.2*edge,.36+.1*edge); }
  pad.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  pad.computeVertexNormals();
  const bloom=leaves({count:9,long:.2,wide:.09,rise:.5,belly:.6,root:0xf7d27a,tip:0xf4f0ff,seed:3});
  const pads=swarm(group,pad,leafy,150), blooms=swarm(group,bloom,leafy,26);
  let laid=0, open=0;
  for (let i=0;laid<150 && i<2000;i++) {
    const x=LAGOON.x+44*(speck(i,1)-.5), z=LAGOON.z+24*(speck(i,2)-.5), deep=LAGOON.level-height(x,z);
    // They keep together, near the edge, and leave the middle to the sky.
    if (deep<.12 || deep>.62 || noise(x/3.5,z/3.5)<.05) continue;
    pads.place(laid++,x,LAGOON.level+.015+.006*speck(i,3),z,.6+.9*speck(i,4),6.28*speck(i,5));
    if (laid%6===0 && open<26) blooms.place(open++,x+.2,LAGOON.level+.03,z+.1,.8+.7*speck(i,6),i);
  }
  pads.mesh.count=laid;
  blooms.mesh.count=open;
  pads.mesh.receiveShadow=true;
}

// ---- What stands ----

/** All of them blue, each in its own way: slate, summer sky, and nearly violet. */
const LEAF=[[0x1f4f7c,0x4f94cc,0xa8d8f6],[0x24467a,0x5a86d0,0xb8d0fa],[0x34407e,0x7a84d4,0xd0ccfa]] as const;
// No picture on the website yet: hither-willow. See NOT_YET in tools/pictures/shots.mjs.
/** Everything on it hangs, as if it were listening. */
function willow(parent: THREE.Object3D,seed: number,size=1) {
  const tree=new THREE.Group(), bark=matte([0x59626a,0x655c5c,0x50606a][seed%3]!), [dark,middle,bright]=LEAF[seed%3]!, high=3.3+.35*seed, bend=.55*(seed-2);
  const trunk=(up: number): [number, number, number]=>[bend*Math.sin(up*.8),up,.22*Math.sin(up*1.3+seed)];
  put(tree,limb([trunk(-.3),trunk(high*.3),trunk(high*.65),trunk(high)],.33,.13,8),bark);
  for (let i=0;i<4;i++) put(tree,limb([[0,.35,0],[.45*Math.sin(i*1.6+seed),.06,.45*Math.cos(i*1.6+seed)],[1.05*Math.sin(i*1.6+seed+.3),-.14,1.05*Math.cos(i*1.6+seed+.3)]],.15,.04,5,4),bark).castShadow=false;
  for (let i=0;i<7;i++) {
    const turn=i*2.4+seed, out=i ? .9+.6*speck(i,seed) : .2, from=trunk(high*(.62+.05*i)), top=high+.45*speck(i,seed+1)+(i ? 0 : .7);
    const on=(t: number): [number, number, number]=>[from[0]+out*t*Math.sin(turn),from[1]+(top-from[1])*Math.sin(Math.min(1.9,t*1.75))*1.05,from[2]+out*t*Math.cos(turn)];
    put(tree,limb([on(0),on(.45),on(.9),on(1.3)],.09,.03,5,5),bark).castShadow=false;
    const [x,y,z]=on(.85);
    put(tree,foliage(.8-.03*i,seed*9+i,dark,middle,{flat:.6,cards:30,long:.36,detail:0}),leafy,x,y+.02,z);
    for (let k=0;k<5;k++) {
      const [a,b,c]=on(.45+.23*k), long=(1.5+1.5*speck(i*4+k,seed+3))*(1-.07*k);
      put(tree,blades({count:6,tall:Math.min(long,b-.25),wide:.1,spread:.42,lean:.08,root:middle,tip:bright,seed:i*4+k}).rotateX(Math.PI),leafy,a,b+.05,c).castShadow=false;
    }
  }
  tree.scale.setScalar(size);
  parent.add(tree);
  return tree;
}

/** A tower of old reef, thin at the foot where the tide used to cut it, with a wood on its head. */
function tower(parent: THREE.Object3D,seed: number,high: number) {
  const around=30, up=30, wide=3.7, shape=new THREE.CylinderGeometry(1,1,high,around,up), at=shape.attributes.position!, shades=new Float32Array(3*at.count);
  const chalk=new THREE.Color(0x9fb4b8), stain=new THREE.Color(0x3f535c), moss=new THREE.Color(0x3a7c68), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const v=at.getY(i)/high+.5, turn=Math.atan2(at.getX(i),at.getZ(i)), inner=Math.min(1,Math.hypot(at.getX(i),at.getZ(i))), sx=Math.sin(turn), sz=Math.cos(turn), y=v*high-1.3;
    const cut=.34*Math.exp(-(((y-.7)/.75)**2)), ledge=.07*Math.sign(Math.sin(y*1.05+2.4*noise(sx*2+seed,sz*2)))*Math.abs(Math.sin(y*1.05+2.4*noise(sx*2+seed,sz*2)))**.4, gully=-.2*Math.max(0,1-3.2*Math.abs(noise(3.2*sx+seed,3.2*sz+y*.03)));
    const out=wide*inner*(1.06-cut+ledge+gully+.22*noise(1.6*sx+seed*4,1.6*sz+y*.14)+.05*speck(i,seed)-.42*rise(.35,1,v));
    at.setXYZ(i,out*sx+.6*noise(y*.12,seed),y+(v>.99 ? .8*(1-inner) : 0),out*sz+.6*noise(y*.12,seed+7));
    // Rain leaves dark lines down the face, and moss keeps the ledges.
    shade.copy(chalk).lerp(stain,Math.min(1,.75*rise(-.1,.5,noise(6*sx+seed,6*sz+y*.09))-3*gully)).lerp(moss,Math.max(rise(.86,.97,v),.85*rise(.03,.07,ledge)*rise(-.25,.2,noise(y*.5+seed,sx*2+sz))));
    shade.multiplyScalar(y<.9 ? .5 : 1);
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  put(parent,shape,painted());
  const top=high-1.2;
  for (let i=0;i<9;i++) {
    const turn=i*2.4+seed, out=i ? 1.1+1.3*speck(i,seed) : 0;
    put(parent,foliage(1.4-.06*i,seed*7+i,0x215a56,i%2 ? 0x6ab49a : 0x9ccc98,{flat:.66,cards:34,long:.3}),leafy,out*Math.sin(turn),top+.5-.18*out,out*Math.cos(turn));
  }
  willow(parent,seed%3+1,.85).position.set(.5,top+.4,.3);
  for (let i=0;i<14;i++) {
    // Vines, as far down as they could reach.
    const turn=i*2.4+seed*2, out=wide*.68;
    put(parent,blades({count:4,tall:2+4.5*speck(i,seed+2),wide:.16,spread:.5,lean:.03,root:0x2f7064,tip:0xa4d8ac,seed:i}).rotateX(Math.PI),leafy,out*Math.sin(turn),top-.5,out*Math.cos(turn)).castShadow=false;
  }
  for (let i=0;i<11;i++) {
    // Whatever found a ledge has made the most of it.
    const turn=i*2.4+seed, y=2.6+high*.066*i, out=wide*(1.04-.42*rise(.35,1,y/high));
    put(parent,foliage(.5+.45*speck(i,seed+6),seed*5+i,0x215a54,i%3 ? 0x74b896 : 0xb0cc84,{flat:.5,cards:18,long:.42,detail:0}),leafy,out*Math.sin(turn),y,out*Math.cos(turn)).castShadow=false;
    if (i%2) put(parent,blades({count:4,tall:.8+1.4*speck(i,seed+7),wide:.1,spread:.35,lean:.05,root:0x2f7064,tip:0xa4d8ac,seed:i}).rotateX(Math.PI),leafy,out*1.02*Math.sin(turn),y,out*1.02*Math.cos(turn)).castShadow=false;
  }
  for (let i=0;i<7;i++) put(parent,rock(.4+.6*speck(i,seed+5),seed*3+i,{color:0x55666c,top:0x6a9a88,cut:.5,detail:2}),painted(),(3.4+1.6*speck(i,2))*Math.sin(i*2.4+seed),.05,(3.4+1.6*speck(i,2))*Math.cos(i*2.4+seed));
}

/** None is much wider than the server says that it is (.7), or a snake beside one would have its head in it, and the view with it. */
const stone=(seed: number): Model=>model(one=>{
  put(one,rock(.85,seed*5+2,{color:0x5c6c74,top:0x5f9484,cut:.55,detail:3}),painted(),0,.26,0).scale.set([.95,1.02,.75][seed-1]!,[.75,.55,1.15][seed-1]!,[.95,.8,.95][seed-1]!);
  put(one,rock(.26,seed+30,{color:0x52626a,top:0x9ab0ac,detail:2}),painted(),-.72,.06,.3);
  for (let i=0;i<3;i++) put(one,foliage(.24-.04*i,seed*4+i,0x1c4a44,0x86bc8c,{flat:.45,cards:14,long:.3}),leafy,.75*Math.sin(i*2+seed),.12,.75*Math.cos(i*2+seed)).castShadow=false;
});

/** A round of rain that has not gone anywhere yet, with the sky in it. */
const puddle=(seed: number): Model=>model(one=>{
  const water=new THREE.CircleGeometry(1,26).rotateX(-Math.PI/2), at=water.attributes.position!, shades: number[]=[];
  for (let i=0;i<at.count;i++) {
    const turn=Math.atan2(at.getX(i),at.getZ(i)), inner=Math.hypot(at.getX(i),at.getZ(i)), k=1+.16*Math.sin(turn*3+seed)+.08*Math.sin(turn*5+seed*2);
    at.setX(i,at.getX(i)*k*1.25); at.setZ(i,at.getZ(i)*k*.85);
    shades.push(inner<.5 ? .22 : .45,inner<.5 ? .5 : .68,inner<.5 ? .62 : .72);
  }
  water.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  put(one,water,painted({roughness:.05,metalness:.45}),0,.09,0).castShadow=false;
  for (let i=0;i<13;i++) {
    const turn=i*.483, k=1+.16*Math.sin(turn*3+seed)+.08*Math.sin(turn*5+seed*2);
    put(one,rock(.1+.12*speck(i,seed),i+seed,{color:0x55666c,top:0x7fa294,detail:1}),painted(),1.33*k*Math.sin(turn),.04,.93*k*Math.cos(turn));
    if (i%3===seed%3) put(one,blades({count:7,tall:.55,wide:.035,spread:.12,lean:.25,root:0x1f5a58,tip:0x9ad8b4,seed:i}),leafy,1.45*k*Math.sin(turn+.2),0,1.02*k*Math.cos(turn+.2)).castShadow=false;
  }
});

export const plants: Record<string, Model | Model[]>={
  willow:[1,2,3].map(seed=>model(one=>{ willow(one,seed); })),
  stone:[stone(1),stone(2),stone(3)],
  pool:[puddle(1),puddle(4)],
  tower:[model(one=>tower(one,1,20)),model(one=>tower(one,2,15)),model(one=>tower(one,3,25))],
  "lagoon-tower":model(one=>tower(one,5,20)),
  // One tree got there first, and has had it to itself.
  islet:model(one=>{
    put(one,rock(1.9,61,{color:0x5c6c74,top:0x4f8c78,cut:.4,detail:3}),painted(),0,.35,0).scale.set(1.15,.62,1);
    for (let i=0;i<6;i++) put(one,rock(.35+.3*speck(i,9),i+90,{color:0x55666c,top:0x7fa294,detail:2}),painted(),1.9*Math.sin(i*1.1),.5,1.7*Math.cos(i*1.1));
    for (let i=0;i<7;i++) put(one,blades({count:9,tall:.7,wide:.04,spread:.2,lean:.3,root:0x1f5a58,tip:0x9ad8b4,seed:i}),leafy,1.3*Math.sin(i*.9),1.1,1.1*Math.cos(i*.9)).castShadow=false;
    willow(one,2,1.02).position.y=1.2;
  }),
};

// ---- What grows on the ground ----

type Share=(x: number,z: number)=>number;
export function cover(slate: Share): Cover[] {
  const many=(fill: (add: (shape: THREE.BufferGeometry,color?: number)=>void)=>void): Model=>()=>{ const one=new THREE.Group(); fill((shape,color)=>one.add(new THREE.Mesh(shape,color===undefined ? painted() : matte(color)))); return one; };
  const land=(x: number,z: number)=>swept(x,z)*rise(.94,1.06,lagoonward(x,z))*(1-rise(.05,.4,slate(x,z)))*(1-rise(84,90,z)), shore=(x: number,z: number)=>swept(x,z)*rise(.9,1,lagoonward(x,z))*(1-rise(1.12,1.5,lagoonward(x,z)));
  const grass=(seed: number,tall: number,root: number,tip: number): Model=>many(add=>add(blades({count:11,tall,wide:.036,spread:.2,lean:.34,droop:.7,root,tip,seed})));
  const rush=(seed: number): Model=>many(add=>{
    add(blades({count:9,tall:.95,wide:.03,spread:.14,lean:.14,droop:.4,root:0x1f5a58,tip:0x9ad8b4,seed}));
    // Brown heads, soft as a cat.
    for (let i=0;i<3;i++) { const turn=i*2.1+seed, x=.1*Math.sin(turn), z=.1*Math.cos(turn), tall=.75+.2*speck(i,seed); add(blades({count:1,tall,wide:.014,spread:0,lean:.02,root:0x1f5a58,tip:0x6a9a78}).translate(x,0,z)); add(new THREE.CylinderGeometry(.012,.014,.13,5).translate(x,tall*.86,z),0x5f4636); }
  });
  const fern=(seed: number): Model=>many(add=>{ for (let i=0;i<6;i++) add(frond(.5+.14*speck(i,seed),.34,.11,6,0x1c4c48,0x7cc49c).rotateY(i*1.05+seed)); });
  /** From Yon, on the wind. They still turn that way. */
  const gold=(seed: number): Model=>many(add=>{
    for (let i=0;i<3;i++) {
      const x=.16*Math.sin(i*2.2+seed), z=.16*Math.cos(i*2.2+seed), tall=.22+.09*i;
      add(blades({count:1,tall,wide:.016,spread:0,lean:0,root:0x2f6a50,tip:0x7cb878}).translate(x,0,z));
      add(leaves({count:7,long:.085,wide:.045,rise:.25,root:0xfff0b8,tip:0xf0a62c,seed:i}).translate(x,tall*.97,z));
    }
    add(leaves({count:5,long:.15,wide:.05,rise:.35,root:0x1f5a4c,tip:0x7cbc88,seed}));
  });
  const bell=(seed: number,root: number,tip: number): Model=>many(add=>{
    for (let i=0;i<4;i++) {
      const x=.12*Math.sin(i*1.7+seed), z=.12*Math.cos(i*1.7+seed), tall=.2+.16*speck(i,seed);
      add(blades({count:1,tall,wide:.013,spread:0,lean:.12,root:0x2c5f60,tip:0x6fb0a0,seed:i+1}).translate(x,0,z));
      for (let k=0;k<2;k++) add(leaves({count:4,long:.075,wide:.06,rise:-.62,belly:.6,root,tip,seed:i+k}).translate(x+.04*k,tall*(1-.25*k),z));
    }
  });
  const moss=(seed: number,dark: number,bright: number): Model=>many(add=>add(foliage(.2,seed,dark,bright,{flat:.5,cards:14,long:.3,detail:0}).translate(0,.03,0)));
  const clover=(seed: number): Model=>many(add=>{ for (let i=0;i<5;i++) add(leaves({count:4,long:.075,wide:.075,rise:.12,belly:.72,root:0x1f5a50,tip:i%2 ? 0x7ccca8 : 0x5cb0a0,seed:i}).translate(.15*Math.sin(i*2.4+seed),.06+.04*speck(i,seed),.15*Math.cos(i*2.4+seed))); });
  const pebble=(seed: number): Model=>many(add=>{ for (let i=0;i<3;i++) add(rock(.11-.024*i,seed+i,{color:0x5c6c74,top:0xa4b8b8,detail:i ? 0 : 1}).translate(.18*Math.sin(i*2.1+seed),.02,.18*Math.cos(i*2.1+seed))); });
  // Whatever lived in these walked home without them.
  const shells: Model=many(add=>{ for (let i=0;i<4;i++) for (let k=0;k<4;k++) add(new THREE.OctahedronGeometry(.045-.009*k).translate(.2*Math.sin(i*2.4)+.03*k,.03,.2*Math.cos(i*2.4)),k%2 ? 0xc98a78 : 0xf4e6da); });
  // The first things that ever grow on bare rock, and in no hurry.
  const crust=(seed: number,dark: number,bright: number): Model=>many(add=>add(leaves({count:8,long:.17,wide:.14,rise:.04,belly:.7,root:dark,tip:bright,seed})));
  const patch=(x: number,z: number,wide: number,shift: number)=>noise(x/wide+shift,z/wide);
  return [
    {is:"grass",models:[grass(1,.42,0x1b524e,0x86cfae),grass(2,.56,0x1f5a5c,0x9adcc8),grass(3,.32,0x24584a,0xb0dc9c)],apart:.46,reach:30,sway:.3,sizes:[.6,1.5],where:(x,z,trail)=>land(x,z)*rise(.8,2.2,trail)*rise(-.6,.25,patch(x,z,9,0)+.35*patch(x,z,2.3,9))},
    {is:"rush",models:[rush(1),rush(5)],apart:.75,reach:34,sway:.3,sizes:[.7,1.5],where:(x,z,trail)=>rise(1.4,3,trail)*(.85*shore(x,z)*rise(-.1,.35,patch(x,z,4,70))+.6*land(x,z)*rise(.25,.5,patch(x,z,11,40)))},
    {is:"fern",models:[fern(1),fern(3)],apart:1.4,reach:28,sway:.12,sizes:[.7,1.6],where:(x,z,trail)=>.75*land(x,z)*rise(1.6,3,trail)*rise(.02,.4,patch(x,z,8,-30))},
    {is:"gold",models:[gold(1),gold(3)],apart:.75,reach:26,sway:.22,sizes:[.8,1.5],where:(x,z,trail)=>.9*land(x,z)*rise(.9,1.9,trail)*rise(.16,.5,patch(x,z,6,30))},
    {is:"bell",models:[bell(1,0x3b56c8,0xc4d4ff),bell(4,0x8a5ad0,0xecd4ff),bell(7,0x2c8cc0,0xd4fbff)],apart:.8,reach:26,sway:.2,sizes:[.8,1.7],where:(x,z,trail)=>.85*land(x,z)*rise(.9,2,trail)*rise(.16,.5,patch(x,z,6,-60))},
    {is:"clover",models:[clover(1),clover(4),moss(3,0x1f5048,0x74b090),moss(7,0x2a5548,0x90b888)],apart:.85,reach:22,sizes:[.5,1.4],where:(x,z,trail)=>.7*land(x,z)*rise(.7,1.6,trail)},
    {is:"pebbles",models:[pebble(1),pebble(6)],apart:1.2,reach:22,sizes:[.5,1.8],where:(x,z,trail)=>.5*rise(.94,1.06,lagoonward(x,z))*rise(.6,1.3,trail)*(1-.6*rise(.4,.8,slate(x,z)))},
    {is:"shells",models:[shells,pebble(9)],apart:.9,reach:24,sizes:[.6,1.4],where:(x,z)=>.7*rise(78,86,z+4*noise(x/8,z/8))},
    {is:"crust",models:[crust(1,0x4a6a70,0xa8ccc0),crust(5,0x6a6448,0xd8c888),crust(8,0x35506a,0x88b0d0)],apart:.8,reach:26,sizes:[.5,1.8],where:(x,z,trail)=>rise(.6,1.4,trail)*rise(.5,.9,slate(x,z))*rise(-.1,.45,hills(x/6,z/6))},
  ];
}
