// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A board at a camp, where hikers leave marks for each other in chalk. The
// marks are a kind of thing that lasts, so `lasting.rt` keeps them. Each is
// drawn here from a few lines, with the name of who drew it.
import * as THREE from "three";
import { ageOf, lasting, READ, speaking } from "../lasting.ts";
import type { Left } from "../lasting.ts";
import { rise, speck } from "./painter.ts";
import type { Now, Stage } from "./painter.ts";
import { limb, matte, put } from "./props.ts";
import { drawOn } from "../draw-on.ts";

/** Meters across and up. The marks stand in rows of six. */
const WIDE=2.3, HIGH=1.5, MIDDLE=1.42, ROW=6, ROWS=4;

/** The board itself, facing +z: planks between two posts, a little roof, and a tin of chalk. */
export function board(): THREE.Object3D {
  const one=new THREE.Group(), post=matte(0x6f665e), slate=0x2b2a2c;
  for (const x of [-1,1]) put(one,limb([[x*1.26,-.3,-.03],[x*1.24,1,.02],[x*1.27,2.62,-.02]],.075,.055,7,10),post);
  for (let i=0;i<5;i++) {
    const tall=HIGH/5-.012, plank=put(one,new THREE.BoxGeometry(WIDE+.16+.05*speck(i,2),tall,.05),matte(new THREE.Color(slate).offsetHSL(0,.01,.03*speck(i,4)).getHex()),.02*(speck(i,1)-.5),MIDDLE-HIGH/2+HIGH*(i+.5)/5,0);
    plank.rotation.z=.008*(speck(i,3)-.5);
    for (const x of [-1.1,1.1]) put(one,new THREE.SphereGeometry(.014,6,5),matte(0x8a8d92,{metalness:.7,roughness:.4}),x,plank.position.y+.05*(speck(i,x+5)-.5),.03);
  }
  // Two slabs of bark keep the rain off, should there ever be any.
  for (const side of [-1,1]) {
    const roof=put(one,new THREE.BoxGeometry(WIDE+.75,.045,.46,14,1,3),matte(side>0 ? 0x57504b : 0x4b4541),0,2.52,side*.18), at=roof.geometry.attributes.position!;
    for (let i=0;i<at.count;i++) at.setY(i,at.getY(i)+.018*Math.sin(at.getX(i)*5+side)+.05*(at.getX(i)/1.5)**2);
    roof.geometry.computeVertexNormals();
    roof.rotation.x=side*.5;
  }
  const tin=matte(0xa84f35,{metalness:.35,roughness:.5});
  put(one,new THREE.BoxGeometry(WIDE*.5,.03,.11),post,.4,MIDDLE-HIGH/2-.05,.06);
  put(one,new THREE.CylinderGeometry(.04,.037,.08,14,1,true),tin,.72,MIDDLE-HIGH/2,.07);
  for (let i=0;i<4;i++) put(one,new THREE.CylinderGeometry(.008,.008,.1,7),matte([0xf3efe4,0xf0d9a0,0xe8a58c,0xf3efe4][i]!),.705+.012*i,MIDDLE-HIGH/2+.04+.008*i,.065+.008*(i%2)).rotation.z=.25-.14*i;
  return one;
}

// ---- Chalk ----

type Line=[x: number, y: number][];
const arc=(x: number,y: number,wide: number,from: number,to: number,high=wide): Line=>Array.from({length:15},(_,i)=>{ const t=from+(to-from)*i/14; return [x+wide*Math.cos(t),y+high*Math.sin(t)]; });
const TURN=2*Math.PI;
/** Each mark in a square from -1 to 1, with y down. */
const GLYPHS: Record<string, Line[]>={
  up:[[[0,.85],[0,-.35]],[[-.42,.05],[0,-.42],[.42,.05]],...[-.7,0,.7].map(x=>[[x-.09,-.8+.16*Math.abs(x)],[x+.09,-.8+.16*Math.abs(x)]] as Line),...[-.7,0,.7].map(x=>[[x,-.89+.16*Math.abs(x)],[x,-.71+.16*Math.abs(x)]] as Line)],
  kettle:[arc(0,.25,.55,0,TURN,.45),[[-.2,-.2],[.2,-.2]],[[0,-.2],[0,-.33]],[[.5,.1],[.86,-.2]],arc(0,-.12,.5,Math.PI*1.12,Math.PI*1.88,.5),[[-.3,-.75],[-.2,-.86],[-.3,-.97]],[[.62,-.4],[.72,-.52],[.62,-.64],[.72,-.78]]],
  bell:[[[-.6,.5],[-.44,.3],[-.38,-.2],[-.2,-.55],[0,-.62],[.2,-.55],[.38,-.2],[.44,.3],[.6,.5],[-.6,.5]],arc(0,.62,.13,0,TURN),[[-.85,-.3],[-.95,0],[-.85,.3]],[[.85,-.3],[.95,0],[.85,.3]]],
  back:[[[.45,.8],[.45,-.1],...arc(.02,-.1,.43,0,-Math.PI),[-.41,.55]],[[-.75,.22],[-.41,.6],[-.07,.22]]],
  feather:[[[-.7,.8],[-.2,.25],[.35,-.35],[.62,-.8]],[[-.42,.5],[-.55,.1],[-.2,-.4],[.3,-.8],[.62,-.8],[.72,-.42],[.45,.12],[0,.42],[-.42,.5]],[[-.05,.08],[-.22,-.18]],[[.2,-.18],[.08,-.46]],[[.05,0],[.34,.05]],[[.28,-.27],[.56,-.22]]],
  snake:[Array.from({length:26},(_,i)=>[-.8+1.3*i/25,.32*Math.sin(i*.52)+.1] as [number, number]),arc(.64,-.02,.17,0,TURN,.12),[[.8,-.02],[.95,-.08]],[[.8,-.02],[.95,.05]],...[0,1,2].map(i=>arc(-.84-.02*i,.02-.16*i,.075,0,TURN))],
  moth:[[[0,-.35],[0,.45]],[[0,-.15],[-.75,-.6],[-.85,-.05],[0,.12]],[[0,-.15],[.75,-.6],[.85,-.05],[0,.12]],[[0,.14],[-.52,.55],[-.12,.4]],[[0,.14],[.52,.55],[.12,.4]],[[0,-.35],[-.25,-.75]],[[0,-.35],[.25,-.75]]],
  friend:[-.36,.36].flatMap(x=>[arc(x,-.55,.17,0,TURN),[[x,-.36],[x,.25]],[[x-.24,.82],[x,.25],[x+.24,.82]]] as Line[]).concat([[[-.72,.12],[-.36,-.12],[0,.1],[.36,-.12],[.72,.12]]]),
  mitten:[[[-.4,.55],[-.44,-.1],[-.34,-.6],[0,-.8],[.34,-.6],[.42,-.1],[.42,0],[.72,-.28],[.86,-.1],[.62,.28],[.4,.55],[-.4,.55]],[[-.42,.72],[.42,.72]],[[-.42,.88],[.42,.88]]],
  sun:[arc(0,.3,.42,Math.PI,TURN),[[-.95,.3],[.95,.3]],...Array.from({length:5},(_,i)=>{ const t=Math.PI*(1.1+.2*i); return [[.56*Math.cos(t),.3+.56*Math.sin(t)],[.84*Math.cos(t),.3+.84*Math.sin(t)]] as Line; }),[[-.5,.55],[.5,.55]],[[-.25,.78],[.25,.78]]],
};

const CHALKS=["#f4f0e6","#f4f0e6","#f3dca6","#ecb09a","#b9d3dd"];

/** One mark and its name, a little crooked, as chalk is. */
function draw(ink: CanvasRenderingContext2D,left: Left,cell: number,tall: number,loud: boolean) {
  const seed=Math.floor(left.since/977)%9973, roll=(use: number)=>speck(seed+left.spot*7,use)-.5;
  const x=(left.spot%ROW+.5)*cell+roll(1)*cell*.14, y=(Math.floor(left.spot/ROW)+.42)*tall+roll(2)*tall*.08, size=cell*.33*(1+.2*roll(3));
  ink.save();
  ink.translate(x,y);
  ink.rotate(.16*roll(4));
  ink.strokeStyle=ink.fillStyle=CHALKS[Math.floor(speck(seed,9)*CHALKS.length)]!;
  ink.lineCap=ink.lineJoin="round";
  // Old chalk wears off, but never all the way.
  const strong=loud ? 1 : .92-.42*rise(0,14*86_400_000,ageOf(left));
  for (const [i,line] of (GLYPHS[left.what] ?? []).entries()) for (let pass=0;pass<3;pass++) {
    ink.globalAlpha=strong*(pass ? .34 : .8);
    ink.lineWidth=size*(pass ? .13 : .085);
    ink.setLineDash(pass ? [size*.05,size*.05*(1+pass)] : []);
    ink.beginPath();
    line.forEach(([px,py],k)=>{
      const wx=size*(px+.05*(speck(seed+i,k*3+pass)-.5)), wy=size*(py+.05*(speck(seed+k,i*5+pass)-.5));
      if (k) ink.lineTo(wx,wy); else ink.moveTo(wx,wy);
    });
    ink.stroke();
  }
  ink.setLineDash([]);
  ink.globalAlpha=strong*.9;
  ink.font=`${Math.round(tall*.15)}px "Segoe Print","Bradley Hand","Comic Sans MS",cursive`;
  ink.textAlign="center";
  ink.fillText(left.name.slice(0,14),0,tall*.47,cell*.9);
  if (loud) {
    ink.globalAlpha=.75; ink.lineWidth=size*.05;
    ink.beginPath(); ink.ellipse(0,size*.18,cell*.46,tall*.46,0,.2,TURN-.12); ink.stroke();
  }
  ink.restore();
}

/** Keep the marks of `kind` on the board of a world, which is a thing called `board`. What this returns runs for each frame. */
export function chalk({realm,group,height}: Stage,kind: string) {
  const place=realm.things.find(one=>one.kind==="board")?.at[0];
  if (!place) return ()=>{};
  const [x,z,,,turn]=place;
  const canvas=document.createElement("canvas"), across=1200, up=Math.round(across*HIGH/WIDE);
  canvas.width=across; canvas.height=up;
  const ink=drawOn(canvas), map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(WIDE,HIGH),new THREE.MeshStandardMaterial({map,transparent:true,roughness:1,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.3,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  face.position.set(x+.032*Math.sin(turn),height(x,z)+MIDDLE,z+.032*Math.cos(turn));
  face.rotation.y=turn;
  face.receiveShadow=true;
  group.add(face);
  let shown="";
  return ({you}: Now)=>{
    const marks=lasting.all.filter(one=>one.kind===kind), read=Math.hypot(you.x-x,you.z-z)<READ ? speaking(marks) : undefined;
    const key=marks.map(one=>[one.spot,one.since,one.what].join()).join(";")+"|"+read?.spot;
    if (key===shown) return;
    shown=key;
    ink.clearRect(0,0,across,up);
    for (const one of marks) draw(ink,one,across/ROW,up/ROWS,one===read);
    map.needsUpdate=true;
  };
}
