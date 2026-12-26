// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Somebody is always at home in the tent at Base Camp. As soon as it is dark
// outside there is a lamp on inside, and on the cloth is the shadow of whoever
// it is: a very long somebody with a rattle, who reads, tries on hats, and has a
// long talk with a moth. Whoever looks inside finds nobody.
import * as THREE from "three";
import { drawOn } from "../../draw-on.ts";
import { rise, speck } from "../painter.ts";

/** The cloth, in dots, and how long one act takes with the pause after it, in seconds. */
const WIDE=384, HIGH=208, ACT=26, REST=5;
type Spot=readonly [x: number,y: number];

/** From 0 to 1 and back, `edge` seconds at each end. */
const during=(t: number,from: number,to: number,edge=.8)=>rise(from,from+edge,t)*(1-rise(to-edge,to,t));
const wave=(t: number,often: number)=>Math.sin(t*often);

export interface Theatre {
  /** The shadow: white where the light comes through. */
  map: THREE.Texture;
  /** Draw what is on at this time, in seconds. `startled` is from 0 to 1, for when a kettle whistles. */
  show(time: number,startled: number): void;
}

export function theatre(): Theatre {
  const sheet=document.createElement("canvas"), pen=drawOn(sheet);
  sheet.width=WIDE; sheet.height=HIGH;
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.NoColorSpace;

  /** A smooth thick line through these, which gets thinner on the way. */
  function line(spots: readonly Spot[],from: number,to: number) {
    const curve=new THREE.CatmullRomCurve3(spots.map(([x,y])=>new THREE.Vector3(x,y,0)),false,"centripetal"), all=curve.getSpacedPoints(46);
    all.forEach(({x,y},i)=>{ pen.beginPath(); pen.arc(x,y,(from+(to-from)*i/46)/2,0,7); pen.fill(); });
    return all;
  }
  /** The rings of a rattle, from a place outward. */
  function rattle(x: number,y: number,turn: number,shake: number,time: number) {
    const at=turn+.22*shake*Math.sin(time*47);
    for (let i=0;i<8;i++) {
      const out=7*i+3, wide=9.5-.75*i;
      pen.beginPath(); pen.ellipse(x+out*Math.cos(at),y+out*Math.sin(at),3.1,wide,at,0,7); pen.fill();
    }
  }
  /** Its head, seen from the side. `way` is 1 for one that looks to the right, and `gape` is how far its mouth is open. */
  function head(x: number,y: number,way: number,tilt: number,gape=0,lids=0) {
    pen.save();
    pen.translate(x,y); pen.scale(way,1); pen.rotate(tilt);
    for (const [jaw,turn] of [[0,-.55*gape],[1,.75*gape]] as const) {
      pen.save(); pen.rotate(turn); pen.beginPath();
      if (jaw) { pen.moveTo(-9,2); pen.quadraticCurveTo(-7,11,8,9); pen.quadraticCurveTo(23,7,25,3.5); pen.lineTo(-5,1.5); }
      else { pen.moveTo(-10,5); pen.quadraticCurveTo(-15,-7,-3,-11); pen.quadraticCurveTo(13,-12,24,-3); pen.quadraticCurveTo(28,1,25,3.5); pen.lineTo(-5,4); }
      pen.closePath(); pen.fill();
      if (!jaw && gape>.3) for (const fang of [19,14]) { pen.beginPath(); pen.moveTo(fang,2); pen.lineTo(fang-3.6,2); pen.lineTo(fang-3,2+8*gape); pen.fill(); }
      pen.restore();
    }
    // One point of light for the eye, or it would be a glove.
    pen.fillStyle="#fff";
    pen.beginPath(); pen.ellipse(9,-4.4,2.1,2.1*(1-lids),0,0,7); pen.fill();
    pen.fillStyle="#000";
    pen.restore();
  }
  /** Coils on the floor, with the tail coming up out of them. */
  function coils(x: number,shake: number,time: number,tail=1) {
    for (let i=0;i<4;i++) { pen.beginPath(); pen.ellipse(x,HIGH-13-15*i,54-9.5*i,11,0,0,7); pen.fill(); }
    line([[x-44,HIGH-26],[x-62,HIGH-34],[x-66,HIGH-52-10*tail]],15,8);
    rattle(x-66,HIGH-54-10*tail,-Math.PI/2-.12,shake,time);
  }
  /** Somebody coiled at `x` who holds their head at a place. */
  function sitter(x: number,hx: number,hy: number,way: number,tilt: number,time: number,{shake=0,gape=0,lids=0,tail=1}={}) {
    coils(x,shake,time,tail);
    line([[x+10,HIGH-60],[x-way*13,HIGH-86],[x-way*4,HIGH-112],[(x+hx)/2-way*5,(hy+HIGH-120)/2],[hx-way*8,hy+3]],22,13);
    head(hx,hy,way,tilt,gape,lids);
  }
  function hat(x: number,y: number,tall: number,brim: number,tilt: number) {
    pen.save(); pen.translate(x,y); pen.rotate(tilt);
    pen.fillRect(-brim,-3,2*brim,4.5); pen.fillRect(-brim*.56,-tall,brim*1.12,tall);
    pen.restore();
  }

  const X=160, blink=(t: number)=>t%4.7<.16 ? 1 : 0;
  /** Each act, by the seconds since it began. */
  const ACTS: readonly ((t: number)=>void)[]=[
    // A book. It is a sad one, and then it is not.
    t=>{
      const page=Math.floor(t/4.4), turns=rise(3.7,4.3,t%4.4), laughs=during(t,17.6,21.4,.3), nod=.05*wave(t,.9), read=5*Math.sin((t%4.4)/3.7*Math.PI*3);
      sitter(X,X+44+read*.4,72+4*nod*20*.2-6*laughs+2*laughs*wave(t,14),1,.42+nod-.5*laughs,t,{shake:laughs,gape:.35*laughs,lids:blink(t)});
      pen.save(); pen.translate(X+104,122); pen.rotate(-.18);
      pen.lineWidth=4; pen.strokeStyle="#000";
      pen.beginPath(); pen.moveTo(-36,-17); pen.lineTo(0,3); pen.lineTo(36,-17); pen.stroke();
      // One leaf goes over.
      const a=Math.PI*(.16+.68*(page%5<4 ? turns : 0));
      pen.lineWidth=2; pen.beginPath(); pen.moveTo(0,2); pen.quadraticCurveTo(-18*Math.cos(a)*-1,-26*Math.sin(a),-34*Math.cos(Math.PI-a)*-1,-34*Math.sin(a)); pen.stroke();
      pen.fillRect(-2,2,4,60);
      pen.restore();
    },
    // A moth has something to say.
    t=>{
      const comes=rise(1,6,t), sits=during(t,8,17.5,1.2), goes=rise(17.5,23,t), hx=X+40, hy=74;
      const fx=THREE.MathUtils.lerp(330-150*comes+46*Math.sin(t*1.9)*(1-sits),hx+26,sits)+170*goes, fy=THREE.MathUtils.lerp(60+26*Math.sin(t*2.7)*(1-sits),hy-8,sits)-50*goes*goes;
      const look=Math.atan2(fy-hy,Math.abs(fx-hx)+30)*(1-sits), sneeze=during(t,16.6,17.6,.2);
      sitter(X,hx-7*sneeze,hy-3*sneeze,1,look-.12*sits-.3*sneeze,t,{gape:.7*sneeze,lids:Math.max(blink(t),.45*sits),shake:.25*sits+sneeze});
      const beat=Math.abs(Math.sin(t*(sits>.9 ? 1.4 : 19)));
      for (const side of [-1,1]) { pen.beginPath(); pen.ellipse(fx+side*(3+7*beat),fy-6,2+8*beat,8.5,side*.5,0,7); pen.fill(); }
      pen.beginPath(); pen.ellipse(fx,fy-4,2,7,0,0,7); pen.fill();
    },
    // Hats.
    t=>{
      const which=Math.min(2,Math.floor(t/7.4)), s=t-7.4*which, on=rise(.6,1.6,s)*(1-rise(6.2,7,s)), vain=during(s,2.4,6), way=vain>.5 && Math.sin(s*1.5)<0 ? -1 : 1;
      const [tall,brim]=([[26,30],[58,22],[13,50]] as const)[which]!, proud=which===2 ? during(s,3.4,6) : 0, hx=X+34*way, hy=78-8*proud;
      sitter(X,hx,hy,way,-.1-.16*proud,t,{lids:Math.max(blink(t),.8*proud),shake:proud});
      hat(hx+4*way,hy-9-(1-on)*120,tall,brim,.09*way*on);
    },
    // Tea, poured with the end that is not busy.
    t=>{
      const pours=during(t,2.5,8,1.2), drinks=during(t,10.5,19,1.4), hot=during(t,11.6,13,.25), sigh=during(t,19,23,1), hx=X+42+14*drinks, hy=80+16*drinks;
      sitter(X,hx-8*hot,hy-15*hot,1,.1+.42*drinks-.7*hot-.35*sigh,t,{lids:Math.max(blink(t),.9*sigh),shake:.8*hot+.3*sigh,gape:.5*hot,tail:1-pours});
      const cx=X+104, cy=132-14*drinks;
      pen.fillRect(cx-14,cy,28,19); pen.lineWidth=4; pen.strokeStyle="#000"; pen.beginPath(); pen.arc(cx+17,cy+9,7,-1.4,1.4); pen.stroke();
      pen.fillRect(cx-22,cy+20,44,4); pen.fillRect(cx-3,cy+24,6,HIGH-cy);
      pen.lineWidth=2.4;
      for (let k=0;k<3;k++) { pen.globalAlpha=.4*(1-sigh); pen.beginPath(); for (let j=0;j<9;j++) pen.lineTo(cx-9+9*k+4*Math.sin(j*.9+t*2.2+k),cy-5-4.6*j); pen.stroke(); }
      pen.globalAlpha=1;
      if (pours>.02) {
        pen.save(); pen.translate(cx-6,cy-52*pours-6); pen.rotate(.62*pours);
        pen.beginPath(); pen.ellipse(0,0,21,16,0,0,7); pen.fill(); pen.fillRect(-7,-22,14,8);
        pen.lineWidth=6; pen.beginPath(); pen.moveTo(17,-2); pen.lineTo(33,-15); pen.stroke();
        pen.lineWidth=3; pen.beginPath(); pen.arc(0,-13,17,Math.PI,2*Math.PI); pen.stroke();
        pen.restore();
        if (pours>.95) pen.fillRect(cx+13,cy-52,3,54);
        line([[X-50,HIGH-26],[X-70,HIGH-70],[X-30,48],[cx-6,cy-52*pours-24]],14,7);
      }
    },
    // It has been practicing this for a dance that nobody has announced yet.
    t=>{
      const sway=Math.sin(t*1.55), up=during(t,1.5,22.5,1.5), hx=X+46*sway*up+20, hy=64-9*Math.abs(Math.cos(t*1.55))*up;
      coils(X+8*sway*up,.55+.45*Math.sign(Math.sin(t*6.2)),t,1);
      line([[X+10,HIGH-60],[X-26*sway*up,HIGH-88],[X+30*sway*up,HIGH-112],[hx-8,hy+4]],22,13);
      head(hx,hy,sway>=0 ? 1 : -1,-.2,0,.7*up);
      // Its partner is an umbrella.
      pen.save(); pen.translate(X+112+30*sway*up,60); pen.rotate(.3*sway*up);
      pen.beginPath(); pen.arc(0,0,34,Math.PI,2*Math.PI); for (let k=0;k<4;k++) pen.arc(25.5-17*k,0,8.5,0,Math.PI,true); pen.fill();
      pen.fillRect(-1.8,-38,3.6,112); pen.lineWidth=3.6; pen.strokeStyle="#000"; pen.beginPath(); pen.arc(7,74,7,0,Math.PI); pen.stroke();
      pen.restore();
    },
    // Good night. It has never been anything else.
    t=>{
      const yawn=during(t,2,7,1.3)+.6*during(t,9,12,.8), sinks=rise(12.5,17.5,t), hx=X+44-6*sinks, hy=72+78*sinks;
      sitter(X,hx,hy-7*Math.min(1,yawn),1,-.42*Math.min(1,yawn)+.12*sinks,t,{gape:Math.min(1,yawn),lids:Math.max(blink(t),Math.min(1,yawn),rise(12,14,t)),shake:.25*during(t,5,7,.4),tail:1-sinks});
      pen.font="italic 26px serif";
      for (let k=0;k<3;k++) { const age=(t*.42+k/3)%1; pen.globalAlpha=sinks*(1-age)*.9; pen.fillText("z",hx+26+22*age+6*Math.sin(age*7),hy-14-54*age); }
      pen.globalAlpha=1;
    },
  ];

  return {map,show(time,startled) {
    const whole=ACT+REST, n=Math.floor(time/whole), t=time-n*whole, which=Math.floor(ACTS.length*speck(n%997,4));
    pen.globalAlpha=1;
    pen.fillStyle="#fff"; pen.fillRect(0,0,WIDE,HIGH);
    pen.fillStyle="#000";
    // Between two acts there is a while when nobody is there, and sometimes it is because they are behind the lamp.
    const there=startled>.05 ? 1 : during(t,.2,ACT,1.1);
    if (there>.01) {
      pen.save();
      pen.translate(0,(1-there)*170);
      // The lamp swings a little, and every shadow with it.
      pen.transform(1,0,.03*Math.sin(time*.7),1,-3*Math.sin(time*.7),0);
      if (startled>.05) sitter(X,X+44,62-10*startled,1,-.25,time,{shake:startled,gape:.4*during(startled*3,1,3,.5)});
      else ACTS[which]!(t);
      pen.restore();
    }
    map.needsUpdate=true;
  }};
}
