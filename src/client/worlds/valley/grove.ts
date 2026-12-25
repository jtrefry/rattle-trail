// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What players bring home and plant in the valley. A sail tree has few leaves,
// and each is as large as it can afford. On Vesper they face a sun that never
// moves. Here the sun is all over the place, so they face the ring.
import * as THREE from "three";
import { RING } from "../../../layout.ts";
import type { Hour, Keeper } from "../../lasting.ts";
import { noise, rise, speck } from "../painter.ts";
import { limb, lump, matte, put } from "../props.ts";

/** Black cloth with ribs. It is thin at the edge, where the sun comes through. */
let cloth: THREE.MeshStandardMaterial | null=null;
function sailcloth(): THREE.MeshStandardMaterial {
  if (cloth) return cloth;
  const side=512, face=document.createElement("canvas"), thin=document.createElement("canvas");
  face.width=face.height=thin.width=thin.height=side;
  const ink=face.getContext("2d")!, light=thin.getContext("2d")!;
  ink.fillStyle="#1d1822"; ink.fillRect(0,0,side,side);
  for (let i=0;i<5200;i++) {
    const x=side*speck(i,1), y=side*speck(i,2), shade=18+26*speck(i,3);
    ink.fillStyle=`rgba(${shade+12},${shade},${shade+14},.35)`;
    ink.fillRect(x,y,1+2*speck(i,4),4+16*speck(i,5));
  }
  light.fillStyle="#000"; light.fillRect(0,0,side,side);
  const edge=light.createRadialGradient(side/2,side*.52,side*.2,side/2,side*.52,side*.62);
  edge.addColorStop(0,"#000"); edge.addColorStop(.62,"#170603"); edge.addColorStop(1,"#8a3310");
  light.fillStyle=edge; light.fillRect(0,0,side,side);
  const rib=(ctx: CanvasRenderingContext2D,color: string,wide: number)=>{
    ctx.strokeStyle=color; ctx.lineCap="round";
    ctx.lineWidth=wide*2.2; ctx.beginPath(); ctx.moveTo(side/2,side); ctx.lineTo(side/2,0); ctx.stroke();
    for (let i=0;i<9;i++) for (const way of [-1,1]) {
      const y=side*(.95-.1*i), out=side*(.5+.1*speck(i,way+3));
      ctx.lineWidth=wide*(1.2-.07*i);
      ctx.beginPath(); ctx.moveTo(side/2,y); ctx.quadraticCurveTo(side/2+way*out*.5,y-side*.05,side/2+way*out,y-side*(.2+.05*speck(i,way+8))); ctx.stroke();
    }
  };
  rib(ink,"#4b3f4f",5); rib(ink,"#6c5b66",2); rib(light,"#000",7);
  const map=new THREE.CanvasTexture(face), glow=new THREE.CanvasTexture(thin);
  map.colorSpace=glow.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=glow.anisotropy=4;
  return cloth=new THREE.MeshStandardMaterial({map,emissiveMap:glow,emissive:0xffffff,emissiveIntensity:.55,roughness:.58,side:THREE.DoubleSide});
}

/** How wide a leaf is at this height, from its foot at 0 to its tip at 1. */
const broad=(v: number)=>Math.sin(Math.PI*Math.min(1,.05+.9*v))**.7*(1-.35*v*v);

/** A leaf one meter tall, cupped like a sail with the wind in it, facing +z. */
function sail(seed: number): THREE.BufferGeometry {
  const shape=new THREE.PlaneGeometry(1,1,14,18), at=shape.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const s=2*at.getX(i), v=at.getY(i)+.5, ragged=1-.05*Math.abs(s)*(1+noise(v*9+seed,s>0 ? 4 : 9));
    at.setXYZ(i,.36*s*broad(v)*ragged,v,.17*(s*broad(v))**2-.2*v*v+.02*noise(v*5+seed,s*3));
  }
  shape.computeVertexNormals();
  return shape;
}

/** Where each leaf is tied, how tall it is on a full grown tree, when it comes, and how far it leans to its side. */
const LEAVES=[
  {at:1.35,tall:3,from:0,side:0},
  {at:.95,tall:1.9,from:.12,side:1},
  {at:.7,tall:1.55,from:.35,side:-1},
];
const TALL=4.4;

/** A sail tree that somebody planted. It is as tall as a boot on the first evening, and a tree the day after. */
const sailTree: Keeper=left=>{
  const object=new THREE.Group(), tree=new THREE.Group(), bark=matte(0xa9a4a0,{roughness:.62});
  const seed=1+left.spot, bow=.16*(speck(seed,3)-.5);
  object.add(tree);
  put(tree,limb([[0,-.2,0],[bow*.5,TALL*.25,-.05],[bow,TALL*.6,-.12],[bow*.3,TALL,-.3]],.085,.014,7,14),bark);
  for (let i=0;i<5;i++) {
    const turn=i*1.26+speck(i,seed), x=Math.sin(turn), z=Math.cos(turn);
    put(tree,limb([[0,.22,0],[.12*x,.07,.12*z],[.34*x,-.06,.34*z]],.05,.015,5,5),bark);
  }
  // Bare twigs on the side that never saw a sun.
  for (let i=0;i<8;i++) {
    const y=TALL*(.32+.08*i), side=i%2 ? 1 : -1, long=.5-.03*i;
    put(tree,limb([[bow*.8,y,-.08],[side*long*.6,y+.16,-.22],[side*long,y+.46,-.26]],.018,.004,4,4),bark);
  }
  const leaves=LEAVES.map(({at,side},i)=>{
    const foot=new THREE.Group();
    foot.position.set(bow*.7+side*.12,at,.05);
    put(foot,sail(seed*3+i),sailcloth());
    put(foot,limb([[0,-.12,-.06],[0,.35,-.02],[0,.96,-.19]],.014,.003,4,6),bark);
    tree.add(foot);
    return foot;
  });
  // The earth it was planted in, with a few stones to say so.
  put(object,lump(.34,seed,.2,2),matte(0x3b2a1d,{roughness:1}),0,-.2,0).scale.y=.8;
  for (let i=0;i<7;i++) put(object,lump(.07+.03*speck(i,seed),i+seed*9),matte([0x7f7a70,0x9a9284,0x68645c][i%3]!),.44*Math.sin(i*.9),.02,.44*Math.cos(i*.9));

  const toRing=Math.atan2(RING.x-left.x,RING.z-left.z);
  let excited=0;
  return {object,follow({grown,age,time,dt,still,view}: Hour) {
    tree.scale.setScalar(.075+.925*Math.sqrt(grown));
    // It looks for the sun for a moment, and then finds something better.
    const found=still ? 1 : rise(3000,11000,age);
    tree.rotation.y=toRing+(1-found)*(1.9+.35*Math.sin(age/900));
    // While the ring listens to a rattle, so does the tree.
    const rattled=view.snakes?.some(snake=>snake.rattled && Math.hypot(snake.x-RING.x,snake.z-RING.z)<14);
    excited+=((rattled ? 1 : 0)-excited)*Math.min(1,dt*2);
    leaves.forEach((leaf,i)=>{
      const {tall,from,side}=LEAVES[i]!, open=i ? rise(from,Math.min(1,from+.5),grown) : 1, sway=time*(.9+.13*i)+seed*2;
      leaf.visible=open>0;
      // A young leaf is folded, like a hand that is about to wave.
      leaf.scale.set(tall*open*(.45+.55*rise(0,.1,grown)),tall*(.3+.7*open),tall*open);
      leaf.rotation.set(-.12+.03*Math.sin(sway)+.16*excited,side*.5+.05*Math.sin(sway*.7),-side*.3+.02*Math.sin(sway*1.3)+.03*excited*Math.sin(time*17+i));
    });
  }};
};

export const VALLEY_KEEPERS: Record<string, Keeper>={"sail-tree":sailTree};
