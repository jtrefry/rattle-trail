// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What stands and grows on Vesper. The sun never moves, so everything alive
// has made up its mind which way to face.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { stony } from "../clad.ts";
import { blades, cut, leaves } from "../cover.ts";
import { faceWest, noise, rise, speck } from "../painter.ts";
import type { Cover, Model } from "../painter.ts";
import { crystal, foliage, limb, lump, matte, painted, put, rock } from "../props.ts";
import type { Cut, Through } from "../thin.ts";

const model=(fill: (group: THREE.Group)=>void): Model=>()=>{ const group=new THREE.Group(); fill(group); return group; };
const small=(shape: THREE.BufferGeometry): Model=>()=>new THREE.Group().add(new THREE.Mesh(shape,painted()));

/** One black leaf as large as a sail, cupped to hold the light, and thin enough at the edges to let some through. */
export function sail(wide: number,high: number,seed: number): THREE.BufferGeometry {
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

const skin=()=>stony("vesper-rock",{size:2.2,deep:1.2});
/** Stones wear a picture, so what they bring themselves is only a tint. */
export const stone=(seed: number): Model=>model(one=>{
  put(one,rock(.9,seed*4,{color:0xe8dcd8,top:0xffffff,cut:.65,detail:4}),skin(),0,.25,0).scale.y=.6+.12*seed;
  put(one,rock(.3,seed+30,{color:0xc8bcb8,top:0xffffff,detail:2}),skin(),-.95,.08,.4);
  put(one,rock(.17,seed+44,{color:0xb8aca8,top:0xffffff,detail:1}),skin(),.72,.03,-.75);
  one.userData.far=new THREE.Group().add(new THREE.Mesh(rock(.9,seed*4,{color:0xe8dcd8,top:0xffffff,cut:.65,detail:2}).scale(1,.6+.12*seed,1).translate(0,.25,0),skin()));
});

/** Somebody cut it square, stood it on end, and then could not think of anything to write. */
export const blankStone: Model=model(one=>{
  const shape=new THREE.BoxGeometry(.55,2.9,1.5,4,14,9), at=shape.attributes.position!, shades=new Float32Array(3*at.count);
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), worn=.05*noise(y*2.1+x*3,z*2.3)+.025*noise(y*6,z*6+x*9);
    // The edges went first, as edges do.
    const edge=1-.07*rise(.6,1,Math.max(Math.abs(z)/.75,Math.abs(y)/1.45))*Math.abs(x)/.275;
    at.setXYZ(i,(x+Math.sign(x)*worn)*edge,y*(1-.03*z*z),z*(1-.05*rise(.7,1.4,y)));
    shades.fill(.62+.55*rise(-1.4,-.3,y),3*i,3*i+3);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  shape.computeVertexNormals();
  put(one,shape,stony("vesper-rock",{size:1.9,color:0xd8d0cc,deep:.8}),0,1.25,0);
  for (let i=0;i<5;i++) put(one,rock(.16+.05*speck(i,2),i+70,{color:0xb8aca8,top:0xffffff,detail:2}),skin(),.55*(speck(i,3)-.5)+(i%2 ? .42 : -.42),.03,1.7*(speck(i,4)-.5));
});

const BEDS=[0xffb090,0xc88068,0xffd0a8,0xd89078,0xffe0c0];
export const redRock=(seed: number): Model=>model(one=>{
  // Fins, tables, and one that is nearly an arch.
  const [wide,high,deep]=([[1,1.5,.85],[1.5,.75,1.1],[.6,2.3,.9],[1.1,1.2,1.3]] as const)[seed-1]!, look=()=>stony("vesper-rock",{size:2.6,color:0xffb48c,deep:1.3});
  const body=(detail: number)=>rock(1.1,seed*5+1,{color:0xffc0a0,top:0xffe8d0,layers:BEDS,thick:.3,cut:.75,detail}).scale(wide,high,deep).translate(0,.55*high,0);
  put(one,body(4),look());
  put(one,rock(.5,seed*5+2,{color:0xe0a890,top:0xffe0c8,cut:.7,detail:2}),look(),1.05*wide,.15,.4);
  put(one,rock(.26,seed*5+3,{color:0xd8a088,top:0xffd8c0,detail:1}),look(),-.9*wide,.06,-.7);
  one.userData.far=new THREE.Group().add(new THREE.Mesh(body(2),look()));
});

const frozen=()=>painted({roughness:.14,emissive:0x16324e,emissiveIntensity:.6});

export const ice=(seed: number): Model=>model(one=>{
  for (let i=0;i<7;i++) {
    const turn=i*2.4+seed, tall=(i ? .5 : 1.4)+1.1*speck(i,seed+2), out=i ? .5+.25*speck(i,seed) : 0;
    put(one,crystal(.13+.12*speck(i,seed+3),tall,0x3f6fa8,0xeaf8ff),frozen(),out*Math.sin(turn),0,out*Math.cos(turn)).rotation.set(.5*Math.cos(turn)*Number(i>0),i,-.5*Math.sin(turn)*Number(i>0));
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

// ---- What covers the ground ----

/** Where each plant is in `vesper-plants-cut`: four in a row, and two rows. */
const PLANTS={
  fern:[.004,.5,.236,.31], frond:[.254,.5,.246,.3], paddle:[.504,.5,.246,.3], hood:[.752,.5,.246,.41],
  bush:[.004,0,.236,.385], flower:[.254,0,.242,.285], straw:[.504,0,.242,.49], button:[.754,0,.242,.26],
} satisfies Record<string, Cut["at"]>;
/** One of them, `tall` meters high and as wide as it is in the picture, which is twice as wide as high. */
const plant=(which: keyof typeof PLANTS,tall: number,more: Partial<Cut>={}): Model=>{
  const at=PLANTS[which];
  return cut({at,tall,wide:2*tall*at[2]/at[3],...more});
};
const PICTURE="vesper-plants-cut";
const EMBER: Through={color:0xff5a30,much:.35};

/** A sail that lies on the ground for long enough goes brown, and then gray. It has nothing left to be black for. */
const FADED=new THREE.Color(3.4,2.7,2.5);
/** Small stones are worn pale. */
const PALE=new THREE.Color(2.9,2.6,2.5), COLD=new THREE.Color(2.2,2.7,3.5);
/** A small sail that has fallen, and curled up as it dried. */
const fallen=(seed: number,long: number): Model=>()=>{
  const shape=new THREE.PlaneGeometry(1,1,3,3), at=shape.attributes.position!, uv=shape.attributes.uv!, turn=6.28*speck(seed,3), curl=.45+.6*speck(seed,7);
  for (let i=0;i<at.count;i++) {
    const s=at.getX(i), t=at.getY(i), a=long*s*.62, b=long*t;
    at.setXYZ(i,a*Math.cos(turn)+b*Math.sin(turn),.012+long*curl*(.9*s*s+.6*t*t*(1+1.4*t)+.12*Math.sin(9*t+seed)*s),b*Math.cos(turn)-a*Math.sin(turn));
    uv.setXY(i,(seed%3+uv.getX(i))/3,uv.getY(i));
  }
  shape.computeVertexNormals();
  return new THREE.Group().add(new THREE.Mesh(shape,new THREE.MeshBasicMaterial()));
};

type Share=(x: number,z: number)=>number;
export function cover(middle: number,wet: Share,glassy: Share,wood: Share): Cover[] {
  const dry=(x: number,z: number)=>(1-rise(.03,.2,wet(x,z)))*(1-rise(.1,.6,glassy(x,z)));
  /** How much a point belongs to the line, to the heat in the west, and to the cold in the east. They add up to about 1. */
  const mild=(x: number,z: number)=>{ const east=x-middle+20*noise(x/30,z/30); return rise(-250,-150,east)*(1-rise(130,230,east)); };
  const hot=(x: number,z: number)=>1-rise(-230,-130,x-middle+20*noise(x/30,z/30));
  const cold=(x: number,z: number)=>rise(110,210,x-middle+20*noise(x/30,z/30));
  const walked=(trail: number)=>rise(.9,2.3,trail);
  const moss=(seed: number,dark: number,bright: number,flat=.5): Model=>small(foliage(.22,seed,dark,bright,{flat,cards:8,long:.24}));
  // Each lies somewhere else in the picture of the rock that it broke off from.
  const pebbles=(seed: number): Model=>()=>{
    const all=mergeGeometries([0,1,2,3].map(i=>{
      const wide=i ? .035+.05*speck(i,seed) : .11, out=i ? .13+.12*speck(i,seed+2) : 0, one=rock(wide,seed*3+i,{color:0xffffff,top:0xffffff,cut:.55,detail:i ? 1 : 2}).scale(1,.62,.85+.3*speck(i,seed+4)).translate(out*Math.sin(i*2.1+seed),.12*wide,out*Math.cos(i*2.1+seed));
      const at=one.attributes.position!, uv=new Float32Array(2*at.count);
      for (let k=0;k<at.count;k++) uv.set([(at.getX(k)+.5*at.getY(k))*1.6+.37*seed+.2*i,(at.getZ(k)-.8*at.getY(k))*1.6+.61*seed],2*k);
      one.setAttribute("uv",new THREE.BufferAttribute(uv,2));
      return one;
    }));
    return new THREE.Group().add(new THREE.Mesh(all,new THREE.MeshBasicMaterial()));
  };
  // Thick leaves that hold on to their water, and a flower that nobody has to wait for.
  const succulent=(seed: number,flower: boolean): Model=>model(one=>{
    one.add(new THREE.Mesh(leaves({count:9,long:.17,wide:.07,rise:.5,belly:.6,root:0x5a2f2a,tip:0xf08a58,seed}),painted()),new THREE.Mesh(leaves({count:5,long:.12,wide:.06,rise:.8,belly:.6,root:0x7a3a30,tip:0xffb884,seed:seed+4}),painted()));
    if (flower) one.add(new THREE.Mesh(leaves({count:6,long:.07,wide:.035,rise:.3,from:.2,root:0xfff0c0,tip:0xffd05a}),painted()));
  });
  // Frost grows into the wind, a feather at a time.
  const feather=(seed: number): Model=>small(blades({count:12,tall:.32,wide:.06,spread:.12,lean:.4,droop:.2,root:0x6f8fc0,tip:0xf4fbff,seed}));
  // Small caps that shine a little, in families, and all lean away from the wind.
  const lamp=(seed: number): Model=>model(one=>{
    for (let i=0;i<5;i++) {
      const turn=i*2.4+seed, out=i ? .05+.05*i : 0, x=out*Math.sin(turn), z=out*Math.cos(turn), tall=(i ? .06+.13*speck(i,seed) : .24), lean=-.25*tall, wide=.02+.022*speck(i,seed+7);
      one.add(new THREE.Mesh(limb([[x,-.02,z],[x+.1*lean,tall*.55,z],[x+lean,tall,z]],.008,.005,3,3),matte(0x4a7a74)));
      const cap=new THREE.LatheGeometry([[.0,1],[.55,.78],[1,.1],[.82,-.02],[.15,.12]].map(([r,h])=>new THREE.Vector2(r!*wide,h!*wide*1.05)),7).rotateZ(.25).translate(x+lean,tall-.1*wide,z);
      const at=cap.attributes.position!, shades=new Float32Array(3*at.count), shade=new THREE.Color();
      for (let k=0;k<at.count;k++) { shade.set(0x2f8a80).lerp(new THREE.Color(0xc8fff0),k%5===2 || k%5===3 ? 1 : k%5===4 ? .7 : .12*(k%5)); shades.set([shade.r,shade.g,shade.b],3*k); }
      cap.setAttribute("color",new THREE.BufferAttribute(shades,3));
      one.add(new THREE.Mesh(cap,painted()));
    }
  });
  /** From 0 to 1, in patches about this many meters wide. */
  const patch=(x: number,z: number,wide: number,which: number,from=-.1,to=.4)=>rise(from,to,noise(x/wide+which*31,z/wide-which*17)+.4*noise(x/wide*3.1-which*7,z/wide*3.1));
  const under=(x: number,z: number)=>.35+.65*wood(x,z);
  return [
    // Straw, which is all that is left of the last time the line stood still.
    {picture:PICTURE,through:{color:0xffa060,much:.5},models:[plant("straw",.74,{sheets:3}),plant("straw",.5,{sheets:3})],apart:.42,reach:36,sway:.3,sizes:[.55,1.5],where:(x,z,trail)=>.9*mild(x,z)*(1-rise(.25,.5,wet(x,z)))*walked(trail)*Math.max(.12,patch(x,z,7,1))},
    {picture:PICTURE,through:EMBER,models:[plant("fern",.5),plant("frond",.46)],apart:.95,reach:30,sway:.16,shade:.55,sizes:[.6,1.7],where:(x,z,trail)=>.85*mild(x,z)*dry(x,z)*walked(trail)*Math.max(.09,patch(x,z,9,2))*under(x,z)},
    {picture:PICTURE,through:EMBER,models:[plant("paddle",.6),plant("hood",.85)],apart:1.7,reach:34,sway:.1,shade:.6,sizes:[.55,1.5],where:(x,z,trail)=>.75*mild(x,z)*dry(x,z)*rise(1.2,2.8,trail)*patch(x,z,8,3)*under(x,z)},
    {picture:PICTURE,through:{color:0xd06a40,much:.3},models:[plant("bush",.95,{sheets:3})],apart:2.2,reach:52,sway:.05,shade:.75,sizes:[.6,1.6],where:(x,z,trail)=>.6*mild(x,z)*dry(x,z)*rise(1.6,3.4,trail)*patch(x,z,12,4)},
    {picture:PICTURE,through:{color:0xffd8b0,much:.3},models:[plant("flower",.42),plant("button",.34)],apart:1.05,reach:26,sway:.25,sizes:[.6,1.4],where:(x,z,trail)=>.6*mild(x,z)*dry(x,z)*walked(trail)*Math.max(.12,patch(x,z,6,5,.05,.5))},
    {picture:"vesper-sail-cut",tint:FADED,through:{color:0xff5a28,much:.25,share:"vesper-sail-share"},models:[fallen(1,.42),fallen(5,.3),fallen(9,.6)],apart:.62,reach:26,shade:.3,sizes:[.5,1.5],where:(x,z,trail)=>.55*wood(x,z)*rise(.5,1.6,trail)*dry(x,z)},
    {models:[lamp(1),lamp(5)],apart:1.5,reach:36,glow:.55,sizes:[.7,1.7],where:(x,z,trail)=>.45*mild(x,z)*dry(x,z)*rise(1,2,trail)*rise(.2,.55,noise(x/8-30,z/8)+.5*noise(x/2.2,z/2.2))},
    {models:[succulent(1,false),succulent(3,true),succulent(6,false)],apart:1.2,reach:28,sizes:[.6,1.7],where:(x,z,trail)=>.7*hot(x,z)*walked(trail)*rise(-.1,.45,noise(x/9,z/9))},
    {picture:PICTURE,tint:0xffe0b0,through:{color:0xffd090,much:.8},models:[plant("straw",.5),plant("bush",.5)],apart:.8,reach:28,sway:.3,sizes:[.6,1.4],where:(x,z,trail)=>.9*hot(x,z)*walked(trail)*patch(x,z,8,6)},
    {models:[feather(1),feather(4),feather(8)],apart:.72,reach:28,sizes:[.6,1.8],where:(x,z,trail)=>cold(x,z)*dry(x,z)*walked(trail)*rise(-.4,.4,noise(x/8,z/8))},
    {models:[moss(12,0x7f97bf,0xf4f9ff,.35)],apart:1.6,reach:32,sizes:[.8,3],where:(x,z,trail)=>.6*cold(x,z)*dry(x,z)*rise(1.2,3,trail)},
    {picture:"vesper-rock",tint:PALE,models:[pebbles(1),pebbles(6)],apart:1,reach:20,shade:.24,sizes:[.4,1.7],where:(x,z,trail)=>.55*(1-cold(x,z))*(1-rise(.4,.8,wet(x,z)))*rise(.6,1.2,trail)},
    {picture:"vesper-rock",tint:COLD,models:[pebbles(3)],apart:1.4,reach:22,shade:.24,sizes:[.5,1.8],where:(x,z,trail)=>.5*cold(x,z)*dry(x,z)*rise(.6,1.2,trail)},
  ];
}
