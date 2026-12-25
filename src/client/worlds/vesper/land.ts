// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What stands and grows on Vesper. The sun never moves, so everything alive
// has made up its mind which way to face.
import * as THREE from "three";
import { blades, leaves } from "../cover.ts";
import { faceWest, noise, rise, speck } from "../painter.ts";
import type { Cover, Model } from "../painter.ts";
import { foliage, limb, lump, matte, painted, put, rock } from "../props.ts";

const model=(fill: (group: THREE.Group)=>void): Model=>()=>{ const group=new THREE.Group(); fill(group); return group; };
const small=(shape: THREE.BufferGeometry): Model=>()=>new THREE.Group().add(new THREE.Mesh(shape,painted()));

/** One black leaf as large as a sail, cupped to hold the light, and thin enough at the edges to let some through. */
function sail(wide: number,high: number,seed: number): THREE.BufferGeometry {
  const across=10, up=12, shape=new THREE.PlaneGeometry(1,1,across,up), at=shape.attributes.position!, shades=new Float32Array(3*at.count);
  const black=new THREE.Color(0x140d12), wine=new THREE.Color(0x8c2f28), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const u=2*at.getX(i), v=at.getY(i)+.5, half=wide*Math.sin(Math.PI*Math.min(1,v*.97+.03)**.72)*(1-.12*v)*(1+.07*noise(v*9,seed+Math.sign(u)*4));
    at.setXYZ(i,.42*wide*u*u*Math.sin(Math.PI*v)+.12*high*(v-.5)**2,high*v,u*half);
    const vein=Math.max(0,1-9*Math.abs(((v*7-Math.abs(u)*1.6)%1+1)%1-.5)), rib=Math.max(0,1-9*Math.abs(u));
    shade.copy(black).lerp(wine,Math.max(rise(.72,1,Math.abs(u)),.4*vein,.55*rib));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape;
}

/** Sails, always square to the sun in the west. */
export const sailTree=(seed: number): Model=>()=>{
  const tree=new THREE.Group(), bone=matte(0xb7b1a8,{roughness:.6}), leaf=painted({side:THREE.DoubleSide,roughness:.55});
  // [how high it begins, how wide, how tall, how far to the side]
  const sails=([[[2.2,2,5.2,0]],[[1.7,1.5,3.6,-1],[3.3,1.7,4.2,.8]],[[1.2,.9,2.2,.7],[1.9,1,2.6,-.8],[3,1.2,3.2,.1]],[[2.6,2.4,4.4,0],[1,.8,1.7,1.3]]] as [number, number, number, number][][])[seed-1]!;
  const top=Math.max(...sails.map(([from,,tall])=>from+tall*.72)), bow=.35*(seed%2 ? 1 : -1);
  put(tree,limb([[0,-.4,0],[.05,top*.3,bow*.6],[-.05,top*.65,bow],[0,top,0]],.25,.07,8),bone);
  for (let i=0;i<5;i++) put(tree,limb([[0,.5,0],[.35*Math.sin(i*1.3),.16,.35*Math.cos(i*1.3)],[1.05*Math.sin(i*1.3+.2),-.12,1.05*Math.cos(i*1.3+.2)]],.13,.03,5,5),bone).castShadow=false;
  sails.forEach(([from,wide,tall,aside],i)=>{
    if (aside) put(tree,limb([[0,from-.5,0],[-.1,from-.2,aside*.6],[-.25,from+.2,aside]],.08,.04,5,5),bone);
    put(tree,sail(wide*.8,tall,seed*3+i),leaf,-.3,from,aside);
  });
  // What fell off, and was too heavy to go far.
  for (let i=0;i<3;i++) put(tree,sail(.22,.7,seed+i+20),leaf,.5+.9*speck(i,seed),.05,1.4*(speck(i,seed+2)-.5)).rotation.set(0,i*2,-1.45);
  return faceWest(tree);
};

/** An animal like a sheet of paper, on a string that it made itself. */
export const kite: Model=()=>{
  const all=new THREE.Group(), skin=painted({side:THREE.DoubleSide,roughness:.5}), wing=new THREE.BufferGeometry(), spots: number[]=[], shades: number[]=[], faces: number[]=[];
  put(all,rock(.55,14,{color:0x6b4a42,top:0x9a7360,detail:3}),painted(),0,.2,0);
  put(all,new THREE.CylinderGeometry(.008,.008,6,3,1,true),matte(0xe8dcc8),0,3,0).castShadow=false;
  const body=new THREE.Color(0x7a3440), edge=new THREE.Color(0xf2a868), shade=new THREE.Color();
  for (let i=0;i<=12;i++) {
    const s=(i-6)/6, out=Math.abs(s);
    for (const back of [0,1]) {
      spots.push(1.9*s,.42*out**1.5-.06*back,back ? -1.05+.75*out+.12*Math.cos(i*Math.PI) : 1.1-1.2*out);
      shade.copy(body).lerp(edge,Math.min(1,out*1.1+.25*back));
      shades.push(shade.r,shade.g,shade.b);
    }
    if (i<12) faces.push(2*i,2*i+1,2*i+2, 2*i+1,2*i+3,2*i+2);
  }
  wing.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  wing.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  wing.setIndex(faces);
  wing.computeVertexNormals();
  put(all,wing,skin,0,6,0);
  put(all,lump(.16,3,.1,1).scale(.8,.55,2.2),matte(0x4f2430),0,6,.35);
  for (const x of [-.07,.07]) put(all,new THREE.OctahedronGeometry(.03),matte(0xffe2a8),x,6.05,.68);
  for (let i=0;i<7;i++) put(all,new THREE.OctahedronGeometry(.075-.008*i),matte(i%2 ? 0xf2a868 : 0x5a2f38),0,5.95-.14*i,-1.1-.27*i);
  return faceWest(all);
};

export const stone=(seed: number): Model=>model(one=>{
  put(one,rock(.9,seed*4,{color:0x6f5a55,top:0xa88472,cut:.65,detail:3}),painted(),0,.25,0).scale.y=.6+.12*seed;
  put(one,rock(.3,seed+30,{color:0x5d4a48,top:0x9a7a6a,detail:1}),painted(),-.95,.08,.4);
});

const BEDS=[0xa84f2e,0x7d3422,0xc9744a,0x91402a,0xd98f5c];
export const redRock=(seed: number): Model=>model(one=>{
  // Fins, tables, and one that is nearly an arch.
  const [wide,high,deep]=([[1,1.5,.85],[1.5,.75,1.1],[.6,2.3,.9],[1.1,1.2,1.3]] as const)[seed-1]!;
  put(one,rock(1.1,seed*5+1,{color:0x9c4a2c,top:0xe0986a,layers:BEDS,thick:.3,cut:.75,detail:4}),painted(),0,.55*high,0).scale.set(wide,high,deep);
  put(one,rock(.5,seed*5+2,{color:0x7d3a26,top:0xc97c50,cut:.7,detail:2}),painted(),1.05*wide,.15,.4);
  put(one,rock(.26,seed*5+3,{color:0x8a4029,top:0xd08a5c,detail:1}),painted(),-.9*wide,.06,-.7);
});

/** A six-sided crystal, clear at the tip and full of old air at the root. */
function crystal(wide: number,tall: number): THREE.BufferGeometry {
  const shape=new THREE.CylinderGeometry(wide*.82,wide,tall,6,3), at=shape.attributes.position!, shades=new Float32Array(3*at.count), root=new THREE.Color(0x3f6fa8), tip=new THREE.Color(0xeaf8ff), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const v=at.getY(i)/tall+.5;
    if (v>.98) at.setXYZ(i,at.getX(i)*.12+wide*.2,at.getY(i)+wide*.9,at.getZ(i)*.12);
    shade.copy(root).lerp(tip,v**1.4);
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  return shape.translate(0,tall*.42,0);
}
const frozen=()=>painted({roughness:.14,emissive:0x16324e,emissiveIntensity:.6});

export const ice=(seed: number): Model=>model(one=>{
  for (let i=0;i<7;i++) {
    const turn=i*2.4+seed, tall=(i ? .5 : 1.4)+1.1*speck(i,seed+2), out=i ? .5+.25*speck(i,seed) : 0;
    put(one,crystal(.13+.12*speck(i,seed+3),tall),frozen(),out*Math.sin(turn),0,out*Math.cos(turn)).rotation.set(.5*Math.cos(turn)*Number(i>0),i,-.5*Math.sin(turn)*Number(i>0));
  }
  put(one,rock(.62,seed+60,{color:0x8fb0d4,top:0xf2faff,cut:.4,detail:2}),painted(),.1,-.12,.1).scale.y=.5;
});

/** The wind grew them, so every branch leans to the west. */
export const iceTree=(seed: number): Model=>()=>{
  const tree=new THREE.Group(), look=frozen(), clear=matte(0xc4e4f6,{roughness:.1,emissive:0x2a4c66,emissiveIntensity:.5});
  put(tree,limb([[0,-.2,0],[-.1,1,.08],[-.35,2,-.06],[-.9,2.9,0]],.17,.05,6),clear);
  for (let i=0;i<9;i++) {
    const up=.8+.23*i, long=.6+.7*speck(i,seed+5), side=(i%2 ? 1 : -1)*(.35+.5*speck(i,seed)), x=-.1-.3*(up/2.4)**2;
    put(tree,limb([[x,up,0],[x-.35*long,up+.16,side*.5*long],[x-long,up+.12,side*long]],.05,.012,4,5),clear);
    // Blades of rime, all on the side the wind comes to.
    for (let k=0;k<3;k++) put(tree,new THREE.ConeGeometry(.05,.34,4).rotateZ(1.75).scale(1,1,.35),look,x-long*(.35+.3*k)-.12,up+.15,side*long*(.35+.3*k)).castShadow=false;
  }
  return faceWest(tree);
};

type Share=(x: number,z: number)=>number;
export function cover(middle: number,wet: Share,glassy: Share): Cover[] {
  const dry=(x: number,z: number)=>(1-rise(.03,.2,wet(x,z)))*(1-rise(.1,.6,glassy(x,z)));
  /** How much a point belongs to the line, to the heat in the west, and to the cold in the east. They add up to about 1. */
  const mild=(x: number,z: number)=>{ const east=x-middle+20*noise(x/30,z/30); return rise(-250,-150,east)*(1-rise(130,230,east)); };
  const hot=(x: number,z: number)=>1-rise(-230,-130,x-middle+20*noise(x/30,z/30));
  const cold=(x: number,z: number)=>rise(110,210,x-middle+20*noise(x/30,z/30));
  const walked=(trail: number)=>rise(.9,2.3,trail);
  // Little round sails, for little plants: black, with a red edge where the light comes through.
  const paddles=(seed: number,many: number,round: number): Model=>()=>{
    const spots: number[]=[], shades: number[]=[], ways: number[]=[], faces: number[]=[], shade=new THREE.Color();
    const black=new THREE.Color(0x0d080c), plum=new THREE.Color(0x24131a), wine=new THREE.Color(0x9a3a2c);
    const point=(x: number,y: number,z: number,color: THREE.Color,out: number)=>{ spots.push(x,y,z); ways.push(-.8,.5,out); shades.push(color.r,color.g,color.b); };
    for (let i=0;i<many;i++) {
      const x=.3*(speck(i,seed)-.5), z=.4*(speck(i,seed+1)-.5), tall=.07+.15*speck(i,seed+2), wide=tall*round*(.7+.5*speck(i,seed+3)), lean=.04*(speck(i,seed+4)-.5), first=spots.length/3;
      // A stalk, a dark middle, and a thin bright rim.
      point(x-.006,0,z-.006,black,0); point(x-.006,0,z+.006,black,0); point(x+lean,tall*1.1,z,black,0);
      shade.copy(plum).lerp(wine,.35+.65*speck(i,seed+5));
      for (const [size,color] of [[.86,plum],[1,shade]] as const) for (let k=0;k<7;k++) {
        const turn=k*2*Math.PI/7;
        point(x+lean+.1*wide*size*Math.cos(2*turn),tall*(1.15+.75*size*Math.cos(turn)),z+wide*size*Math.sin(turn),color,.5*Math.sin(turn));
      }
      faces.push(first,first+1,first+2);
      for (let k=0;k<7;k++) {
        const here=first+3+k, next=first+3+(k+1)%7;
        faces.push(first+2,here,next, here,here+7,next, next,here+7,next+7);
      }
    }
    const shape=new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
    shape.setAttribute("normal",new THREE.Float32BufferAttribute(ways,3));
    shape.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
    shape.setIndex(faces);
    return new THREE.Group().add(new THREE.Mesh(shape,painted({side:THREE.DoubleSide})));
  };
  const moss=(seed: number,dark: number,bright: number,flat=.5): Model=>small(foliage(.22,seed,dark,bright,{flat,cards:8,long:.24}));
  const grass=(seed: number,tall: number,root: number,tip: number): Model=>small(blades({count:10,tall,wide:.03,spread:.16,lean:.3,root,tip,seed}));
  const pebbles=(seed: number,color: number,top: number): Model=>model(one=>{
    for (let i=0;i<3;i++) one.add(new THREE.Mesh(rock(.1-.02*i,seed+i,{color,top,detail:i ? 0 : 1}).translate(.18*Math.sin(i*2.1+seed),.02,.18*Math.cos(i*2.1+seed)),painted()));
  });
  // Thick leaves that hold on to their water, and a flower that nobody has to wait for.
  const succulent=(seed: number,flower: boolean): Model=>model(one=>{
    one.add(new THREE.Mesh(leaves({count:9,long:.17,wide:.07,rise:.5,belly:.6,root:0x5a2f2a,tip:0xf08a58,seed}),painted()),new THREE.Mesh(leaves({count:5,long:.12,wide:.06,rise:.8,belly:.6,root:0x7a3a30,tip:0xffb884,seed:seed+4}),painted()));
    if (flower) one.add(new THREE.Mesh(leaves({count:6,long:.07,wide:.035,rise:.3,from:.2,root:0xfff0c0,tip:0xffd05a}),painted()));
  });
  // Frost grows into the wind, a feather at a time.
  const feather=(seed: number): Model=>small(blades({count:12,tall:.32,wide:.06,spread:.12,lean:.4,droop:.2,root:0x6f8fc0,tip:0xf4fbff,seed}));
  const lamp: Model=model(one=>{
    for (let i=0;i<4;i++) {
      const x=.12*Math.sin(i*2), z=.12*Math.cos(i*2), tall=.1+.07*i;
      one.add(new THREE.Mesh(blades({count:1,tall,wide:.012,spread:0,lean:.02,root:0x2a4a48,tip:0x7fd8c8}).translate(x,0,z),painted()),new THREE.Mesh(new THREE.OctahedronGeometry(.035,1).translate(x,tall+.01,z),matte(0x9ff0dc)));
    }
  });
  return [
    {models:[paddles(1,5,.7),paddles(5,3,1),paddles(9,7,.55),paddles(14,4,.85)],fixed:true,apart:.7,reach:26,sway:.12,sizes:[.6,1.7],where:(x,z,trail)=>.75*mild(x,z)*dry(x,z)*walked(trail)*rise(-.05,.6,noise(x/8,z/8)+.6*noise(x/2.2,z/2.2))},
    {models:[grass(1,.42,0x2a1820,0xb0524a),grass(2,.6,0x241a26,0x8c4a58),grass(3,.3,0x3a2024,0xd87a58)],apart:.6,reach:28,sway:.4,sizes:[.6,1.5],where:(x,z,trail)=>Math.max(mild(x,z)*dry(x,z)*walked(trail)*rise(.05,.5,noise(x/7+20,z/7)),rise(.015,.08,wet(x,z))*(1-rise(.25,.5,wet(x,z))))},
    {models:[moss(1,0x3a1822,0xb84a4c),moss(4,0x2b1a2a,0x7d4468),moss(7,0x4a2a24,0xc8744e)],apart:1.7,reach:32,sizes:[.6,2.2],where:(x,z,trail)=>.5*mild(x,z)*dry(x,z)*rise(1.2,3,trail)},
    {models:[lamp],apart:1.5,reach:36,glow:.9,sizes:[.7,1.7],where:(x,z,trail)=>.6*mild(x,z)*dry(x,z)*rise(1,2,trail)*rise(.1,.45,noise(x/10-30,z/10))},
    {models:[succulent(1,false),succulent(3,true),succulent(6,false)],apart:1.2,reach:28,sizes:[.6,1.7],where:(x,z,trail)=>.7*hot(x,z)*walked(trail)*rise(-.1,.45,noise(x/9,z/9))},
    {models:[grass(5,.34,0xa8683a,0xffd9a0),grass(6,.5,0x9c5a34,0xf6c080)],apart:.8,reach:28,sway:.35,sizes:[.6,1.4],where:(x,z,trail)=>hot(x,z)*walked(trail)*rise(.05,.5,noise(x/8+60,z/8))},
    {models:[feather(1),feather(4),feather(8)],apart:.72,reach:28,sizes:[.6,1.8],where:(x,z,trail)=>cold(x,z)*dry(x,z)*walked(trail)*rise(-.4,.4,noise(x/8,z/8))},
    {models:[moss(12,0x7f97bf,0xf4f9ff,.35)],apart:1.6,reach:32,sizes:[.8,3],where:(x,z,trail)=>.6*cold(x,z)*dry(x,z)*rise(1.2,3,trail)},
    {models:[pebbles(1,0x6b4038,0xb07a62),pebbles(6,0x7d3a26,0xe0986a)],apart:1.2,reach:22,sizes:[.5,1.8],where:(x,z,trail)=>.5*(1-cold(x,z))*(1-rise(.4,.8,wet(x,z)))*rise(.6,1.2,trail)},
    {models:[pebbles(3,0x5a6684,0xc8d8ee)],apart:1.4,reach:22,sizes:[.5,1.8],where:(x,z,trail)=>.5*cold(x,z)*dry(x,z)*rise(.6,1.2,trail)},
  ];
}
