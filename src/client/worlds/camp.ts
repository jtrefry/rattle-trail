// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What stands at a camp: a tent, a lantern on a crooked pole, and a crate. The
// crate has gaps between its boards, rope to carry it by, and a lid that
// somebody left a little askew. On it stand the jars that a hiker may take.
// Nobody walks through any of it: the server knows where it is from `camps.rt`.
import * as THREE from "three";
import { picture } from "./ink.ts";
import { speck } from "./painter.ts";
import { limb, matte, put, tent, weld } from "./props.ts";

const LONG=.95, HIGH=.5, DEEP=.6, THICK=.028, ROWS=6;
let boards: THREE.MeshStandardMaterial | undefined;
/** Six boards of weathered wood, one above the other, with their grain, their knots, and their nails. */
function timber() {
  return boards ??= new THREE.MeshStandardMaterial({roughness:.92,map:picture(512,384,pen=>{
    const high=384/ROWS;
    for (let row=0;row<ROWS;row++) {
      const top=row*high;
      pen.fillStyle=`hsl(${27+6*speck(row,1)} ${22+12*speck(row,2)}% ${31+11*speck(row,3)}%)`;
      pen.fillRect(0,top,512,high);
      const knot=90+330*speck(row,4), middle=top+high*(.35+.3*speck(row,5));
      for (let i=0;i<26;i++) {
        const y=top+(i+speck(i,row+9))*high/26, near=Math.sign(y-middle || 1)*13*Math.exp(-(((y-middle)/15)**2));
        pen.strokeStyle=i%4 ? `rgba(38,24,14,${.1+.22*speck(i,row+20)})` : `rgba(240,214,170,${.05+.1*speck(i,row+30)})`;
        pen.lineWidth=.6+1.5*speck(i,row+40);
        pen.beginPath(); pen.moveTo(0,y);
        // The grain goes round a knot, as water goes round a stone.
        pen.bezierCurveTo(knot-70,y,knot-34,y+near,knot,y+near); pen.bezierCurveTo(knot+34,y+near,knot+70,y,512,y+3*speck(i,row));
        pen.stroke();
      }
      const dark=pen.createRadialGradient(knot,middle,1,knot,middle,11);
      dark.addColorStop(0,"#241409"); dark.addColorStop(.6,"#4a2f1b"); dark.addColorStop(1,"#4a2f1b00");
      pen.fillStyle=dark; pen.beginPath(); pen.ellipse(knot,middle,13,8,0,0,7); pen.fill();
      // Its ends are split and gray, and rust runs down from the nails.
      for (const x of [0,512]) { const end=pen.createLinearGradient(x,0,Math.abs(x-46),0); end.addColorStop(0,"#1c140ecc"); end.addColorStop(1,"#1c140e00"); pen.fillStyle=end; pen.fillRect(0,top,512,high); }
      for (const x of [22,490]) for (const y of [.28,.72]) {
        pen.fillStyle="#6b3a1e66"; pen.fillRect(x-1.5,top+high*y,3,14);
        pen.fillStyle="#2a2624"; pen.beginPath(); pen.arc(x,top+high*y,3.2,0,7); pen.fill();
        pen.fillStyle="#8d8680"; pen.beginPath(); pen.arc(x-1,top+high*y-1,1.1,0,7); pen.fill();
      }
    }
  })});
}

/** One board, `long` along x and `wide` along y, with a row of the picture on it. */
function board(long: number,wide: number,row: number) {
  const shape=new THREE.BoxGeometry(long,wide,THICK), uv=shape.attributes.uv!;
  for (let i=0;i<uv.count;i++) {
    const edge=i<16;
    // On its four edges there is only bare wood.
    uv.setXY(i,edge ? .3+.4*uv.getX(i) : uv.getX(i),(row%ROWS+(edge ? .45+.1*uv.getY(i) : .02+.96*uv.getY(i)))/ROWS);
  }
  return shape;
}

/** A jar with a cork, from its foot up. */
function jar(parent: THREE.Object3D,x: number,y: number,z: number,size: number) {
  const glass=matte(0xcfe6dc,{roughness:.12,transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false});
  const line=[[0,.004],[.05,0],[.056,.012],[.057,.1],[.05,.118],[.038,.126],[.038,.142],[.043,.146]].map(([r,h])=>new THREE.Vector2(r!*size,h!*size));
  put(parent,new THREE.LatheGeometry(line,16),glass,x,y,z).castShadow=false;
  put(parent,new THREE.LatheGeometry([[0,.115],[.034,.116],[.036,.158],[.03,.164],[0,.165]].map(([r,h])=>new THREE.Vector2(r!*size,h!*size)),12),matte(0xa97c4c),x,y,z);
}

/** The whole crate. It stands on 0, with its front toward +z. */
export function crate(): THREE.Group {
  const one=new THREE.Group(), wood=timber(), rope=matte(0xc9b688), row=(HIGH-.05)/3;
  for (const side of [-1,1]) {
    for (let k=0;k<3;k++) {
      // Nobody measured twice.
      const up=.05+row*(k+.5), long=put(one,board(LONG,row-.016,k+(side>0 ? 0 : 3)),wood,.006*speck(k,side+3),up,side*(DEEP/2-THICK/2));
      long.rotation.z=.012*(speck(k,side+5)-.5);
      put(one,board(DEEP-2*THICK,row-.016,k+2+side),wood,side*(LONG/2-THICK*1.5),up,0).rotation.y=side*Math.PI/2;
    }
    // Two strips hold them, and rope goes through the ends.
    for (const x of [-1,1]) put(one,board(HIGH,.07,side+x+3),wood,x*(LONG/2-.045),HIGH/2+.02,side*(DEEP/2+THICK/2-.002)).rotation.z=Math.PI/2;
    const out=side*(LONG/2+.004);
    put(one,limb([[out-side*.03,.36,-.13],[out+side*.03,.35,-.12],[out+side*.055,.25,-.05],[out+side*.055,.25,.05],[out+side*.03,.35,.12],[out-side*.03,.36,.13]],.014,.014,6,16),rope);
  }
  // It is dark inside.
  put(one,new THREE.BoxGeometry(LONG-.12,HIGH-.09,DEEP-.12),matte(0x17110c),0,HIGH/2,0).castShadow=false;
  const lid=new THREE.Group();
  lid.position.set(.03,HIGH+.042,.02);
  lid.rotation.set(0,.07,.012);
  for (let k=0;k<4;k++) put(lid,board(LONG+.06,DEEP/4-.004,k+1),wood,.008*speck(k,8),0,(k-1.5)*(DEEP/4+.008)).rotation.x=-Math.PI/2;
  one.add(lid);
  for (const [x,z,size] of [[-.27,-.08,1.25],[-.12,.06,1],[-.31,.13,.9]] as const) jar(one,x+.03,HIGH+.056,z,size);
  return one;
}

/** A lantern that hangs from 0: a cap, a glass with a flame in it, and four wires round it. */
function lantern() {
  const one=new THREE.Group(), iron=matte(0x3a3c3a,{roughness:.55,metalness:.4}), turn=(points: readonly (readonly [number, number])[],around=14)=>new THREE.LatheGeometry(points.map(([r,h])=>new THREE.Vector2(r,h)),around);
  put(one,new THREE.TorusGeometry(.045,.007,5,14),iron,0,-.04,0);
  put(one,turn([[.1,-.19],[.115,-.17],[.075,-.12],[.03,-.1],[.018,-.08],[0,-.078]]),iron);
  put(one,turn([[0,-.47],[.1,-.47],[.105,-.455],[.085,-.43],[.06,-.425]]),iron);
  const glass=new THREE.MeshStandardMaterial({color:0xffdda0,emissive:0xffa94a,emissiveIntensity:1.5,roughness:.25,transparent:true,opacity:.72});
  put(one,turn([[.055,-.43],[.085,-.38],[.092,-.31],[.078,-.23],[.06,-.185]]),glass).castShadow=false;
  put(one,turn([[0,-.41],[.022,-.39],[.026,-.36],[.012,-.31],[0,-.27]],8),new THREE.MeshStandardMaterial({color:0xfff0c8,emissive:0xffd890,emissiveIntensity:3.2})).castShadow=false;
  for (let i=0;i<4;i++) {
    const a=i*Math.PI/2+.4, x=Math.sin(a), z=Math.cos(a);
    put(one,limb([[x*.098,-.45,z*.098],[x*.112,-.32,z*.112],[x*.104,-.18,z*.104]],.005,.005,4,6),iron).castShadow=false;
  }
  return one;
}

/** The crate, where it stands at every camp. Its front is to the ring, where hikers come from. */
export function stores(): THREE.Group {
  const one=crate();
  one.position.set(4.2,0,-2.3);
  one.rotation.y=-.6;
  return one;
}

/** What there is beside the tent: a lantern on its pole, and the crate. */
export function supplies(): THREE.Group {
  const camp=new THREE.Group(), lamp=lantern();
  // A pole that grew like this. Somebody was glad to find it.
  put(camp,limb([[3.4,-.2,-3.2],[3.37,.9,-3.18],[3.44,1.9,-3.22],[3.38,2.5,-3.2],[3.56,2.78,-3.1],[3.76,2.74,-2.98],[3.8,2.64,-2.96]],.062,.026,8,30),matte(0x6e5036));
  for (const [up,turn] of [[1.1,.6],[1.75,3.4]] as const) put(camp,limb([[3.4,up,-3.2],[3.4+.09*Math.sin(turn),up+.05,-3.2+.09*Math.cos(turn)],[3.4+.13*Math.sin(turn),up+.1,-3.2+.13*Math.cos(turn)]],.028,.016,6,5),matte(0x5e432c));
  lamp.position.set(3.8,2.67,-2.96);
  camp.add(lamp,stores());
  return weld(camp);
}

/** The whole camp. */
export function campTent(): THREE.Object3D {
  const camp=new THREE.Group(), home=tent(0xc9a468);
  home.position.set(-4.4,0,-2.4);
  home.rotation.y=.7;
  camp.add(home,supplies());
  return weld(camp);
}
