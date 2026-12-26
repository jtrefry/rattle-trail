// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What stands and grows on Yon. All of it was once the bottom of a sea: the
// spires are its layers, and there are shells in the grass.
import * as THREE from "three";
import { blades, leaves } from "../cover.ts";
import { faceWest, noise, rise, speck } from "../painter.ts";
import type { Cover, Model } from "../painter.ts";
import { foliage, layered, limb, matte, painted, put, rock } from "../props.ts";
import { TWIN } from "../hither/sky.ts";

/** The layers of the old sea, from chalk to iron. */
export const STRATA=[0xc4763f,0xe2b374,0x9c4f2c,0xd99a55,0xf0d5a2,0x84402a,0xcb8547];
const HOMEWARD=Math.atan2(TWIN.x,TWIN.z);
const leafy=painted({side:THREE.DoubleSide});

const model=(fill: (group: THREE.Group)=>void): Model=>()=>{ const group=new THREE.Group(); fill(group); return group; };
const small=(shape: THREE.BufferGeometry): Model=>()=>new THREE.Group().add(new THREE.Mesh(shape,painted()));

// No picture on the website yet: yon-lean-tree. See NOT_YET in tools/pictures/shots.mjs.
/** Every tree leans toward the other world, for its light. Each has trays of leaves, and seeds on strings. */
export const leanTree=(seed: number): Model=>()=>{
  const tree=new THREE.Group(), lean=new THREE.Group(), bark=matte(0x7a5638), high=3.6+.7*seed, over=1.3+.35*seed;
  // Up first, and then out, as if it had changed its mind.
  put(lean,limb([[0,-.3,0],[.12,high*.35,.1],[-.1,high*.7,over*.45],[.1,high,over]],.3,.11,7),bark);
  for (let i=0;i<3;i++) put(lean,limb([[0,-.05,0],[.5*Math.sin(i*2.1),.06,.5*Math.cos(i*2.1)],[1.1*Math.sin(i*2.1+.4),-.12,1.1*Math.cos(i*2.1+.4)]],.16,.03,5,4),bark);
  for (let i=0;i<5;i++) {
    const turn=i*2.4+seed, out=i ? .9+.5*speck(i,seed) : 0, up=high*(.72+.07*i)+.25*speck(i,seed+4), x=out*Math.sin(turn), z=over*(.55+.1*i)+out*Math.cos(turn);
    if (i) put(lean,limb([[0,up-.75,over*.5],[x*.5,up-.35,(over*.5+z)/2],[x,up-.05,z]],.07,.03,5,4),bark).castShadow=false;
    put(lean,foliage(1.05-.06*i,seed*11+i,0x94611c,i%2 ? 0xf2c85a : 0xe0a93c,{flat:.34,cards:16}),leafy,x,up+.1,z);
    if (i%2) for (let k=0;k<2;k++) {
      put(lean,new THREE.CylinderGeometry(.008,.008,.6,3,1,true),bark,x+.3*(k-.5),up-.35,z+.2).castShadow=false;
      put(lean,new THREE.OctahedronGeometry(.06),matte(0x8f3f2a),x+.3*(k-.5),up-.67,z+.2).castShadow=false;
    }
  }
  lean.rotation.y=HOMEWARD;
  tree.add(lean);
  return faceWest(tree);
};

/** A pillar that the wind left. The hard layer on top kept the rain off the soft ones. */
export const spire=(seed: number,high: number): Model=>model(one=>{
  const around=13, up=24, shape=new THREE.CylinderGeometry(1,1,high,around,up,false), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const y=at.getY(i)/high+.5, turn=Math.atan2(at.getX(i),at.getZ(i)), inner=Math.hypot(at.getX(i),at.getZ(i));
    const waist=1.35-.95*rise(0,.62,y)+.5*rise(.66,.8,y)*(1-.5*rise(.9,1,y)), worn=1+.1*Math.sin(y*high*3.1+seed)+.24*noise(2*Math.sin(turn)+seed*4,2*Math.cos(turn)+y*3);
    at.setXYZ(i,inner*waist*worn*Math.sin(turn)+.35*noise(y*2.2,seed),y*high-.3,inner*waist*worn*Math.cos(turn)+.35*noise(y*2.2,seed+8));
  }
  shape.computeVertexNormals();
  put(one,layered(shape,STRATA,.52,seed),painted());
  for (let i=0;i<4;i++) put(one,rock(.28+.3*speck(i,seed),seed*5+i,{color:0x9c5a34,top:0xd9b25e,detail:1}),painted(),1.7*Math.sin(i*2.1+seed),.1,1.7*Math.cos(i*2.1+seed));
});

/** A broken stone, and in some of them something that swam. */
export const stone=(seed: number): Model=>model(one=>{
  put(one,rock(.85,seed*3+15,{color:0xa8643a,top:0xe0b56c,layers:[0xb8713f,0xd79b58,0x94502f],thick:.3,cut:.7,detail:3}),painted(),0,.3,0).scale.y=.62+.2*speck(seed,2);
  put(one,rock(.34,seed+40,{color:0x8f5030,top:0xd9a85a,detail:2}),painted(),.95,.1,.35);
  if (seed===2) shell(one,.42,.32,.45,.62);
});

function shell(parent: THREE.Object3D,wide: number,x: number,y: number,z: number) {
  const coil=new THREE.Group(), pale=matte(0xf1e2c4,{roughness:.6}), dark=matte(0xc79a6a);
  for (let i=0;i<13;i++) {
    const turn=i*.56, out=wide*(1-i/15);
    put(coil,new THREE.OctahedronGeometry(wide*.36*(1-i/16),1),i%2 ? pale : dark,out*.62*Math.cos(turn),out*.62*Math.sin(turn),0).scale.z=.6;
  }
  coil.position.set(x,y,z);
  coil.rotation.x=-.35;
  parent.add(coil);
}

export const archFoot: Model=model(one=>{
  for (let i=0;i<9;i++) {
    const turn=i*2.4, out=3.4+1.9*speck(i,7);
    put(one,rock(.5+.9*speck(i,8),i+70,{color:0x9c5a34,top:0xd9b25e,layers:STRATA,thick:.4,cut:.6,detail:3}),painted(),out*Math.sin(turn),.2,out*Math.cos(turn));
  }
});

/** Thin where people walk, and thinner the nearer the trail. */
const aside=(trail: number)=>rise(.8,2.4,trail);

type Share=(x: number,z: number)=>number;
/** Somebody sweeps the sundial, so that every shadow on it can be read. */
const DIAL={x:21146,z:22};
const swept=(x: number,z: number)=>rise(3.4,4.6,Math.hypot(x-DIAL.x,z-DIAL.z));

export function cover(salt: Share,wet: Share,edge: Share): Cover[] {
  const dry=(x: number,z: number)=>(1-rise(.05,.5,salt(x,z)))*(1-rise(.01,.2,wet(x,z)));
  const grass=(seed: number,tall: number): Model=>small(blades({count:10,tall,wide:.045,spread:.2,lean:.32,droop:.7,root:0x94632a,tip:0xf6d67c,seed}));
  const ear: Model=model(one=>{
    one.add(new THREE.Mesh(blades({count:8,tall:.8,wide:.026,spread:.16,lean:.16,droop:.5,root:0x8a6a30,tip:0xf2dc9a,seed:5}),painted()));
    // Heavy heads, nearly ripe.
    for (let i=0;i<4;i++) {
      const turn=i*1.7, head=new THREE.Mesh(new THREE.OctahedronGeometry(.024).scale(1,4,1),matte(0xe8a94a));
      head.position.set(.21*Math.sin(turn),.6+.07*i,.21*Math.cos(turn));
      head.rotation.set(.45*Math.cos(turn),0,-.45*Math.sin(turn));
      one.add(head);
    }
  });
  const star: Model=model(one=>{
    // They came from Hither on the wind, and they still turn that way.
    for (let i=0;i<3;i++) {
      const x=.17*Math.sin(i*2.2), z=.17*Math.cos(i*2.2), tall=.2+.08*i;
      one.add(new THREE.Mesh(new THREE.CylinderGeometry(.006,.009,tall,3,1,true).translate(x,tall/2,z),matte(0x7d8a4a)));
      one.add(new THREE.Mesh(leaves({count:5,long:.09,wide:.055,rise:.2,root:0xd9efff,tip:0x1f74dc,seed:i}).translate(x,tall,z),painted()));
      one.add(new THREE.Mesh(new THREE.OctahedronGeometry(.02).translate(x,tall+.012,z),matte(0xffd45a)));
    }
    one.add(new THREE.Mesh(leaves({count:4,long:.17,wide:.05,rise:.35,root:0x5f6a34,tip:0x9aa650}),painted()));
  });
  const cushion=(seed: number,dark: number,bright: number): Model=>small(foliage(.2,seed,dark,bright,{flat:.6,cards:12,long:.36}).translate(0,.05,0));
  const pebble=(seed: number): Model=>model(one=>{
    for (let i=0;i<3;i++) one.add(new THREE.Mesh(rock(.1-.022*i,seed+i,{color:0xa8643a,top:0xe6bd7c,detail:i ? 0 : 1}).translate(.17*Math.sin(i*2.1+seed),.02,.17*Math.cos(i*2.1+seed)),painted()));
  });
  // Coiled things that swam here once, turned to stone.
  const fossil: Model=model(one=>{
    for (let i=0;i<11;i++) {
      const turn=i*.62, out=.1*(1-i/13);
      one.add(new THREE.Mesh(new THREE.OctahedronGeometry(.056*(1-i/14)).scale(1,.6,1).translate(out*Math.cos(turn),.035,out*Math.sin(turn)),matte(i%2 ? 0xf1e2c4 : 0xc79a6a)));
    }
  });
  const crystal: Model=model(one=>{
    for (let i=0;i<6;i++) {
      const side=.05+.1*speck(i,3), cube=new THREE.Mesh(new THREE.BoxGeometry(side,side*(1+speck(i,4)),side),matte(i%3 ? 0xf4fbff : 0xd3e8f0));
      cube.position.set(.17*Math.sin(i*2.4),side*.35,.17*Math.cos(i*2.4));
      cube.rotation.set(speck(i,5)-.5,i,speck(i,6)-.5);
      one.add(cube);
    }
  });
  // Salt that has crept up out of the cracks.
  const crust=(seed: number): Model=>small(rock(.24,seed,{color:0xdfe6ea,top:0xffffff,cut:.8,detail:1}).scale(1.5,.42,.8));
  return [
    {is:"crust",models:[crust(3),crust(8)],apart:.62,reach:34,sizes:[.6,1.3],where:(x,z,trail)=>swept(x,z)*rise(1,2,trail)*rise(.6,1,salt(x,z))*rise(.45,.8,edge(x,z))},
    {is:"grass",models:[grass(1,.5),grass(2,.62),grass(3,.38),ear],apart:.5,reach:32,sway:.32,sizes:[.6,1.5],where:(x,z,trail)=>dry(x,z)*aside(trail)*rise(-.55,.3,noise(x/9,z/9)+.35*noise(x/2.3,z/2.3))},
    {is:"cushion",models:[cushion(1,0x6f6a3a,0xc9bd6c),cushion(4,0x74603a,0xd0a860),cushion(8,0x5a6b58,0xa9c09a)],apart:1.9,reach:34,sizes:[.6,2],where:(x,z,trail)=>.42*dry(x,z)*rise(1.2,3,trail)},
    {is:"star",models:[star],apart:.8,reach:24,sway:.25,sizes:[.7,1.4],where:(x,z,trail)=>dry(x,z)*rise(.9,1.8,trail)*rise(.12,.5,noise(x/6+30,z/6))},
    {is:"pebble",models:[pebble(1),pebble(5),pebble(9),fossil],apart:1.1,reach:22,sizes:[.5,1.7],where:(x,z,trail)=>.5*swept(x,z)*(1-rise(.2,.7,salt(x,z)))*rise(.7,1.3,trail)},
    {is:"crystal",models:[crystal],apart:1.4,reach:28,sizes:[.5,1.8],where:(x,z,trail)=>swept(x,z)*rise(1.2,2.4,trail)*Math.max(.4*rise(.6,1,salt(x,z)),rise(.04,.12,wet(x,z))*(1-rise(.2,.4,wet(x,z))))},
  ];
}
