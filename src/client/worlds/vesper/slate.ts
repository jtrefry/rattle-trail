// SPDX-License-Identifier: MIT

// A slate that leans on the board at Base Camp, where somebody writes down
// what this evening brings, and where to go and see it. Every evening is
// another one, so whoever comes back finds something else on it.
import * as THREE from "three";
import { drawOn } from "../../draw-on.ts";
import { speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { matte, put } from "../props.ts";
import { evening, swing } from "./evenings.ts";
import type { Evening } from "./evenings.ts";
import { crossing } from "./regatta.ts";

type Line=[x: number, y: number][];
const star=(x: number,y: number,size: number): Line=>Array.from({length:6},(_,i)=>{ const turn=i*4*Math.PI/5-Math.PI/2; return [x+size*Math.cos(turn),y+size*Math.sin(turn)]; });
const coil=(x: number,y: number,wide: number,seed: number): Line=>Array.from({length:46},(_,i)=>{ const turn=i*.62, r=wide*(.35+.65*speck(i>>3,seed))*(i<4 ? .6 : 1); return [x+r*Math.cos(turn),y+r*Math.sin(turn+.4*Math.sin(i))]; });
/** Each in a square from -1 to 1, with y down. */
const DRAWN: Record<Evening, Line[]>={
  sails:[-.62,.02,.66].flatMap((x,i)=>[[[x-.02,.42],[x-.1,-.35-.1*i],[x+.3,.05],[x+.24,.4],[x-.02,.42]],[[x-.16,.5],[x+.26,.5]],[[x-.12,.5],[x-.2,.66]],[[x+.04,.5],[x+.04,.68]],[[x+.2,.5],[x+.3,.66]]] as Line[]),
  stars:[star(-.55,.35,.2),[[-.38,.18],[.1,-.35]],[[-.48,.1],[-.1,-.32]],star(.35,.5,.14),[[.46,.37],[.78,.02]],star(.62,-.62,.09),star(-.72,-.6,.07)],
  straw:[coil(-.4,.2,.42,3),coil(.5,.36,.27,8),[[-1,.66],[1,.66]],[[.05,-.5],[.85,-.5]],[[.3,-.28],[.95,-.28]]],
  sparks:[[[-1,.55],[-.5,.48],[0,.56],[.5,.5],[1,.56]],...[-.75,-.45,-.1,.25,.6].flatMap((x,i)=>[[[x,.4],[x-.1,-.1-.16*(i%3)]],star(x-.12,-.24-.16*(i%3),.08)] as Line[])],
};
const words=(): Record<Evening, [what: string, where: string]>=>{
  const east=crossing();
  return {
    sails:["the leaf cutters are out",`on the trail, ${Math.abs(east)} m ${east<0 ? "west" : "east"}`],
    stars:["stars are falling","look east, where it is dark"],
    straw:["the straw is going home","stand still, and hold your hat"],
    sparks:["the snow is jumping","on the trail, from 200 m east"],
  };
};

const WIDE=.62, HIGH=.8;
export function slate({realm,group,height}: Stage) {
  const place=realm.things.find(one=>one.kind==="board")?.at[0];
  if (!place) return ()=>{};
  const [x,z,,,turn]=place, one=new THREE.Group(), frame=matte(0x6f665e);
  // At the foot of the right post, where nobody writes.
  const right=1.62, front=.2, px=x+right*Math.cos(turn)+front*Math.sin(turn), pz=z-right*Math.sin(turn)+front*Math.cos(turn);
  one.position.set(px,height(px,pz)+.02,pz);
  one.rotation.set(-.2,turn-.12,0,"YXZ");
  put(one,new THREE.BoxGeometry(WIDE,HIGH,.024),matte(0x26272b),0,HIGH/2,0);
  for (const side of [-1,1]) {
    put(one,new THREE.BoxGeometry(.045,HIGH+.06,.04),frame,side*WIDE/2,HIGH/2,0);
    put(one,new THREE.BoxGeometry(WIDE+.05,.045,.04),frame,0,HIGH/2+side*HIGH/2,0);
  }
  const canvas=document.createElement("canvas"), across=496, up=640, ink=drawOn(canvas), map=new THREE.CanvasTexture(canvas);
  canvas.width=across; canvas.height=up;
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(WIDE-.05,HIGH-.05),new THREE.MeshStandardMaterial({map,transparent:true,roughness:1,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.34,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  face.position.set(0,HIGH/2,.014);
  one.add(face);
  group.add(one);
  let shown=NaN;
  return (_now: Now)=>{
    const now=swing();
    if (now===shown) return;
    shown=now;
    const tonight=evening(), [what,where]=words()[tonight], write=(text: string,y: number,size: number,color: string)=>{
      ink.font=`${size}px "Segoe Print","Bradley Hand","Comic Sans MS",cursive`;
      ink.fillStyle=color;
      ink.textAlign="center";
      ink.fillText(text,across/2,y,across-40);
    };
    ink.clearRect(0,0,across,up);
    write("this evening",78,54,"#f3dca6");
    ink.save();
    ink.translate(across/2,286);
    ink.lineCap=ink.lineJoin="round";
    ink.strokeStyle="#f4f0e6";
    for (const [i,line] of DRAWN[tonight].entries()) for (let pass=0;pass<3;pass++) {
      ink.globalAlpha=pass ? .3 : .85;
      ink.lineWidth=pass ? 13 : 8;
      ink.setLineDash(pass ? [8,8*(1+pass)] : []);
      ink.beginPath();
      line.forEach(([px_,py],k)=>{ const wx=165*(px_+.03*(speck(now%97+i,k*3+pass)-.5)), wy=165*(py+.03*(speck(now%89+k,i*5+pass)-.5)); if (k) ink.lineTo(wx,wy); else ink.moveTo(wx,wy); });
      ink.stroke();
    }
    ink.restore();
    write(what,506,42,"#f4f0e6");
    write(where,574,38,"#b9d3dd");
    map.needsUpdate=true;
  };
}
