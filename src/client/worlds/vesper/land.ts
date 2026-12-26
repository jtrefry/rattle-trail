// SPDX-License-Identifier: MIT

// What stands and grows on Vesper. The sun never moves, so everything alive
// has made up its mind which way to face.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { stony } from "../clad.ts";
import { blades, cut, leaves } from "../cover.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Cover, Model } from "../painter.ts";
import { lain } from "./lair.ts";
import { FADED, FAINT, fallen } from "./litter.ts";
import { trodden } from "./camp.ts";
import { bloom } from "./flare.ts";
import { glass } from "./orchard.ts";
import { wakes } from "./flowers.ts";
import { crystal, foliage, limb, matte, painted, put, rock } from "../props.ts";
import { tidy } from "./seats.ts";
import type { Cut, Through } from "../thin.ts";

const model=(fill: (group: THREE.Group)=>void): Model=>()=>{ const group=new THREE.Group(); fill(group); return group; };
/** One that is simpler far away, but has the same parts there, so that nobody sees where the two trade places. */
const nearAndFar=(fill: (group: THREE.Group,fine: boolean)=>void): Model=>()=>{
  const one=new THREE.Group(), far=new THREE.Group();
  fill(one,true);
  fill(far,false);
  Object.assign(one.userData,{far},phone && {plainFrom:26});
  return one;
};
const small=(shape: THREE.BufferGeometry): Model=>()=>new THREE.Group().add(new THREE.Mesh(shape,painted()));

const skin=()=>stony("vesper-rock",{size:2.2,deep:1.2,black:.3});
/** Stones wear a picture, so what they bring themselves is only a tint. */
export const stone=(seed: number): Model=>nearAndFar((one,fine)=>{
  put(one,rock(.9,seed*4,{color:0xe8dcd8,top:0xffffff,cut:.65,detail:fine ? 4 : 2}),skin(),0,.25,0).scale.y=.6+.12*seed;
  put(one,rock(.3,seed+30,{color:0xc8bcb8,top:0xffffff,detail:fine ? 2 : 1}),skin(),-.95,.08,.4);
  put(one,rock(.17,seed+44,{color:0xb8aca8,top:0xffffff,detail:fine ? 1 : 0}),skin(),.72,.03,-.75);
});

const BEDS=[0xffb090,0xc88068,0xffd0a8,0xd89078,0xffe0c0];
export const redRock=(seed: number): Model=>nearAndFar((one,fine)=>{
  // Fins, tables, and one that is nearly an arch.
  const [wide,high,deep]=([[1,1.5,.85],[1.5,.75,1.1],[.6,2.3,.9],[1.1,1.2,1.3]] as const)[seed-1]!, look=()=>stony("vesper-rock",{size:2.6,color:0xffb48c,deep:1.3});
  put(one,rock(1.1,seed*5+1,{color:0xffc0a0,top:0xffe8d0,layers:BEDS,thick:.3,cut:.75,detail:fine ? 4 : 2}).scale(wide,high,deep).translate(0,.55*high,0),look());
  put(one,rock(.5,seed*5+2,{color:0xe0a890,top:0xffe0c8,cut:.7,detail:fine ? 2 : 1}),look(),1.05*wide,.15,.4);
  put(one,rock(.26,seed*5+3,{color:0xd8a088,top:0xffd8c0,detail:fine ? 1 : 0}),look(),-.9*wide,.06,-.7);
});

export const ice=(seed: number): Model=>model(one=>{
  for (let i=0;i<7;i++) {
    const turn=i*2.4+seed, tall=(i ? .5 : 1.4)+1.1*speck(i,seed+2), out=i ? .5+.25*speck(i,seed) : 0;
    put(one,crystal(.13+.12*speck(i,seed+3),tall,0x3f6fa8,0xeaf8ff),glass(),out*Math.sin(turn),0,out*Math.cos(turn)).rotation.set(.5*Math.cos(turn)*Number(i>0),i,-.5*Math.sin(turn)*Number(i>0));
  }
  put(one,rock(.62,seed+60,{color:0x8fb0d4,top:0xf2faff,cut:.4,detail:2}),painted(),.1,-.12,.1).scale.y=.5;
});

// ---- What covers the ground ----

/** Where each plant is in `vesper-plants-cut`: four in a row, and two rows. */
export const PLANTS={
  fern:[.004,.5,.236,.31], frond:[.254,.5,.246,.3], paddle:[.504,.5,.246,.3], hood:[.752,.5,.246,.41],
  bush:[.004,0,.236,.385], flower:[.254,0,.242,.285], straw:[.504,0,.242,.49], button:[.754,0,.242,.26],
} satisfies Record<string, Cut["at"]>;
/** One of them, `tall` meters high and as wide as it is in the picture, which is twice as wide as high. */
const plant=(which: keyof typeof PLANTS,tall: number,more: Partial<Cut>={}): Model=>{
  const at=PLANTS[which];
  return cut({at,tall,wide:2*tall*at[2]/at[3],...more});
};
const PICTURE="vesper-plants-cut";
export const EMBER: Through={color:0xff5a30,much:.35};

/** Small stones are worn pale. */
const PALE=new THREE.Color(2.9,2.6,2.5), COLD=new THREE.Color(2.2,2.7,3.5);
const leaf=(seed: number,long: number): Model=>()=>new THREE.Group().add(new THREE.Mesh(fallen(seed,long),new THREE.MeshBasicMaterial()));

/** Flowers that open while the sky is full of color, each in its own time, and shine a little. */
const opens: NonNullable<Cover["also"]>=shader=>{
  shader.uniforms.bloom=bloom;
  shader.vertexShader="uniform float bloom;varying float open_;\n"+shader.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
    open_=smoothstep(0.,1.,1.6*bloom-.6*fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.53));
    transformed.xz*=mix(.17,1.,open_);
    transformed.y*=mix(1.12,1.,open_);`);
  shader.fragmentShader="varying float open_;\n"+shader.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.42,.3,.26),vec3(1.),open_);")
    .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*open_*.55;");
};

type Share=(x: number,z: number)=>number;
export function cover(middle: number,wet: Share,glassy: Share,wood: Share): Cover[] {
  /** Neither in the water, nor on the ice, nor where somebody sits. */
  const dry=(x: number,z: number)=>(1-rise(.03,.2,wet(x,z)))*(1-rise(.1,.6,glassy(x,z)))*(1-trodden(x,z))*(1-lain(x,z));
  /** How much a point belongs to the line, to the heat in the west, and to the cold in the east. They add up to about 1. */
  const mild=(x: number,z: number)=>{ const east=x-middle+20*noise(x/30,z/30); return rise(-250,-150,east)*(1-rise(130,230,east)); };
  const hot=(x: number,z: number)=>1-rise(-230,-130,x-middle+20*noise(x/30,z/30));
  const cold=(x: number,z: number)=>rise(110,210,x-middle+20*noise(x/30,z/30));
  const walked=(trail: number)=>rise(.9,2.3,trail);
  const moss=(seed: number,dark: number,bright: number,flat=.5): Model=>small(foliage(.22,seed,dark,bright,{flat,cards:8,long:.24}));
  // Each lies somewhere else in the picture of the rock that it broke off from.
  const pebbles=(seed: number): Model=>()=>{
    const fine=phone ? 0 : 1, all=mergeGeometries((phone ? [0,1,2] : [0,1,2,3]).map(i=>{
      const wide=i ? .035+.05*speck(i,seed) : .11, out=i ? .13+.12*speck(i,seed+2) : 0, one=rock(wide,seed*3+i,{color:0xffffff,top:0xffffff,cut:.55,detail:i ? fine : 1+fine}).scale(1,.62,.85+.3*speck(i,seed+4)).translate(out*Math.sin(i*2.1+seed),.12*wide,out*Math.cos(i*2.1+seed));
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
  // A bud like the point of a spear, shut for as long as anybody waits for it. See `opens`.
  const bud=(seed: number): Model=>model(one=>{
    const tall=.07+.05*speck(seed,2);
    one.add(new THREE.Mesh(leaves({count:5,long:.13,wide:.035,rise:.25,root:0x4a2c26,tip:0x8a5a44,seed}),painted()),
      new THREE.Mesh(limb([[0,-.02,0],[.01,tall*.6,0],[0,tall,0]],.009,.006,4,3),matte(0x5a3a30)),
      new THREE.Mesh(leaves({count:phone ? 6 : 9,long:.17,wide:.07,rise:.42,belly:.4,root:0xb8ffd0,tip:0x12b46a,seed:seed+2}).translate(0,tall,0),painted()),
      new THREE.Mesh(leaves({count:phone ? 4 : 7,long:.1,wide:.045,rise:.95,belly:.5,root:0xffe9a0,tip:0x7a34e8,seed:seed+5}).translate(0,tall+.005,0),painted()));
  });
  // Frost grows into the wind, a feather at a time.
  const feather=(seed: number): Model=>small(blades({count:12,tall:.32,wide:.06,spread:.12,lean:.4,droop:.2,root:0x6f8fc0,tip:0xf4fbff,seed}));
  // Small caps that shine a little, in families, and all lean away from the wind.
  const lamp=(seed: number): Model=>model(one=>{
    for (let i=0;i<(phone ? 3 : 5);i++) {
      const turn=i*2.4+seed, out=i ? .05+.05*i : 0, x=out*Math.sin(turn), z=out*Math.cos(turn), tall=(i ? .06+.13*speck(i,seed) : .24), lean=-.25*tall, wide=.02+.022*speck(i,seed+7);
      one.add(new THREE.Mesh(limb([[x,-.02,z],[x+.1*lean,tall*.55,z],[x+lean,tall,z]],.008,.005,3,3),matte(0x4a7a74)));
      const cap=new THREE.LatheGeometry([[.0,1],[.55,.78],[1,.1],[.82,-.02],[.15,.12]].map(([r,h])=>new THREE.Vector2(r!*wide,h!*wide*1.05)),phone ? 5 : 7).rotateZ(.25).translate(x+lean,tall-.1*wide,z);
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
    {is:"straw",picture:PICTURE,through:{color:0xffa060,much:.5},models:[plant("straw",.74,{sheets:3}),plant("straw",.5,{sheets:3})],apart:.42,reach:36,sway:.3,sizes:[.55,1.5],where:(x,z,trail)=>(tidy(x,z) ? 0 : 1-trodden(x,z))*.9*mild(x,z)*(1-rise(.25,.5,wet(x,z)))*(1-.9*trodden(x,z))*walked(trail)*Math.max(.12,patch(x,z,7,1))},
    {is:"fern",picture:PICTURE,through:EMBER,black:.5,models:[plant("fern",.5),plant("frond",.46)],apart:.95,reach:30,sway:.16,shade:.55,sizes:[.6,1.7],where:(x,z,trail)=>.85*mild(x,z)*dry(x,z)*walked(trail)*Math.max(.09,patch(x,z,9,2))*under(x,z)},
    {is:"hood",picture:PICTURE,through:EMBER,black:.5,models:[plant("paddle",.6),plant("hood",.85)],apart:1.7,reach:34,sway:.1,shade:.6,sizes:[.55,1.5],where:(x,z,trail)=>.75*mild(x,z)*dry(x,z)*rise(1.2,2.8,trail)*patch(x,z,8,3)*under(x,z)},
    {is:"bush",picture:PICTURE,through:{color:0xd06a40,much:.3},black:.25,models:[plant("bush",.95,{sheets:3})],apart:2.2,reach:52,sway:.05,shade:.75,sizes:[.6,1.6],where:(x,z,trail)=>.6*mild(x,z)*dry(x,z)*rise(1.6,3.4,trail)*patch(x,z,12,4)},
    {is:"flower",picture:PICTURE,through:{color:0xffd8b0,much:.3},models:[plant("flower",.42),plant("button",.34)],apart:1.05,reach:26,sway:.25,sizes:[.6,1.4],where:(x,z,trail)=>.6*mild(x,z)*dry(x,z)*walked(trail)*Math.max(.12,patch(x,z,6,5,.05,.5))},
    {is:"fallen",picture:"vesper-sail-cut",tint:FADED,through:FAINT,black:.75,models:[leaf(1,.42),leaf(5,.3),leaf(9,.6)],apart:.62,reach:26,shade:.3,sizes:[.5,1.5],where:(x,z,trail)=>.55*wood(x,z)*rise(.5,1.6,trail)*dry(x,z)**4},
    {is:"lamp",models:[lamp(1),lamp(5)],apart:1.5,reach:36,glow:.55,also:wakes,sizes:[.7,1.7],where:(x,z,trail)=>.7*mild(x,z)*dry(x,z)*rise(1,2,trail)*rise(-.02,.5,noise(x/8-30,z/8)+.5*noise(x/2.2,z/2.2))},
    {is:"succulent",models:[succulent(1,false),succulent(3,true),succulent(6,false)],apart:1.2,reach:28,sizes:[.6,1.7],where:(x,z,trail)=>.7*hot(x,z)*walked(trail)*rise(-.1,.45,noise(x/9,z/9))},
    {is:"flare-flower",models:[bud(3),bud(8)],apart:1.15,reach:34,sway:.12,sizes:[.8,2.1],also:opens,where:(x,z,trail)=>.75*Math.max(hot(x,z),.3*mild(x,z))*dry(x,z)*walked(trail)*patch(x,z,10,8,-.25,.35)},
    {is:"straw",picture:PICTURE,tint:0xffe0b0,through:{color:0xffd090,much:.8},models:[plant("straw",.5),plant("bush",.5)],apart:.8,reach:28,sway:.3,sizes:[.6,1.4],where:(x,z,trail)=>.9*hot(x,z)*walked(trail)*patch(x,z,8,6)},
    {is:"frost",models:[feather(1),feather(4),feather(8)],apart:.72,reach:28,sizes:[.6,1.8],where:(x,z,trail)=>cold(x,z)*dry(x,z)*walked(trail)*rise(-.4,.4,noise(x/8,z/8))},
    {is:"rime",models:[moss(12,0x7f97bf,0xf4f9ff,.35)],apart:1.6,reach:32,sizes:[.8,3],where:(x,z,trail)=>.6*cold(x,z)*dry(x,z)*rise(1.2,3,trail)},
    {is:"pebbles",picture:"vesper-rock",tint:PALE,models:[pebbles(1),pebbles(6)],apart:1,reach:20,shade:.24,sizes:[.4,1.7],where:(x,z,trail)=>.55*(1-cold(x,z))*(1-rise(.4,.8,wet(x,z)))*(1-trodden(x,z))*rise(.6,1.2,trail)},
    {is:"pebbles",picture:"vesper-rock",tint:COLD,models:[pebbles(3)],apart:1.4,reach:22,shade:.24,sizes:[.5,1.8],where:(x,z,trail)=>.5*cold(x,z)*dry(x,z)*rise(.6,1.2,trail)},
  ];
}
