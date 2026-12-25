// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The third shadow. For a minute, twice a day, everybody here has only one. It
// comes then. It lies the way that the light says, like any shadow, and there
// is nobody at the end of it.
import * as THREE from "three";
import { rise } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { playing } from "../scene.ts";
import { nearestTo } from "../hither/faraway.ts";
import { finds } from "../hither/finds.ts";
import { sunward } from "../hither/sky.ts";

const LONG=3.1, JOINTS=46, RINGS=6;

export function thirdShadow({group,height,sound,glance}: Stage) {
  const ink=new THREE.MeshBasicMaterial({color:0x140f0c,transparent:true,opacity:0,depthWrite:true,depthFunc:THREE.LessDepth,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,side:THREE.DoubleSide});
  // One flat shape, so that no part of it is darker than another: a body, a head, a tongue, and a rattle.
  const shape=new THREE.BufferGeometry(), across=2*(JOINTS+1), round=18, count=across+round+3+RINGS*8, spots=new THREE.BufferAttribute(new Float32Array(3*count),3), faces: number[]=[];
  for (let i=0;i<JOINTS;i++) { const a=2*i; faces.push(a,a+1,a+2, a+1,a+3,a+2); }
  const HEAD=across, TONGUE=HEAD+round, TAIL=TONGUE+3;
  for (let i=1;i<round-1;i++) faces.push(HEAD,HEAD+i,HEAD+i+1);
  faces.push(TONGUE,TONGUE+1,TONGUE+2);
  for (let i=0;i<RINGS;i++) for (let k=1;k<7;k++) faces.push(TAIL+8*i,TAIL+8*i+k,TAIL+8*i+k+1);
  shape.setAttribute("position",spots);
  shape.setIndex(faces);
  const dark=new THREE.Mesh(shape,ink), sundial=finds.twodial!();
  dark.frustumCulled=false; dark.visible=sundial.visible=false;
  sundial.traverse(one=>{ one.castShadow=true; });
  group.add(dark,sundial);
  const sun=new THREE.Vector3(), way=new THREE.Vector2(), aside=new THREE.Vector2();
  let before=-1, foot={x:0,z:0};
  const lay=(i: number,x: number,z: number)=>spots.setXYZ(i,x,height(x,z)+.13,z);
  return (now: Now)=>{
    const play=playing(now,"third-shadow");
    dark.visible=sundial.visible=false;
    if (!play || Math.hypot(now.focus.x-play.x,now.focus.z-play.z)>60) { before=-1; return; }
    if (before<0 || play.age<before-1) { before=play.age<1 ? 0 : play.age; foot=nearestTo(now,play,8) ?? play; foot={x:foot.x,z:foot.z};
      // With the light behind them, everybody can see what lies in front of their feet.
      sunward(now,sun);
      if (play.mine && !before) glance(Math.atan2(sun.x,sun.z),-.42,-.2);
    }
    const third=play.since("third"), drops=play.since("drops"), step=play.age-before, at=(since: number,after: number)=>since>=after && since-step<after, {still}=now;
    before=Math.max(before,play.age);
    if (at(play.age,.05)) sound.tone(82,3.4,.05,"sine",78);
    if (at(third,.75)) sound.shake(.5,.3,.92);
    if (at(third,1.7)) sound.shake(.35,.3,.92);
    if (at(drops,.42)) { sound.tone(1320,.5,.045,"triangle",1290); sound.rustle(.07,.07,1500); }
    if (at(drops,.72)) sound.tone(1180,.3,.025,"triangle",1170);

    // It slides in from the edge of the light, stands beside the player's own, and is gone as the suns come apart.
    const comes=rise(0,.75,third), goes=rise(2.9,4.6,third);
    sunward(now,sun);
    way.set(-sun.x,-sun.z).normalize();
    aside.set(-way.y,way.x);
    const x0=foot.x+aside.x*(1.15+1.7*(1-comes)+.3*goes)+way.x*(.35+2.6*goes), z0=foot.z+aside.y*(1.15+1.7*(1-comes)+.3*goes)+way.y*(.35+2.6*goes);
    const shake=still ? 0 : rise(.6,.8,third)*(1-rise(2.5,2.9,third)), flow=still ? 0 : now.time*.9+goes*5;
    if (third>0 && goes<1) {
      dark.visible=true;
      ink.opacity=.62*comes*(1-goes);
      /** The middle of it, this share of the way from the rattle to the nose. It rears up at the end, so it is longest there. */
      const middle=(share: number): [number, number]=>{
        const sway=(.3*(1-rise(.45,.9,share))+.03)*Math.sin(share*9.4-flow)+.42*rise(.7,1,share)*.4, ahead=LONG*share;
        return [x0+way.x*ahead+aside.x*sway,z0+way.y*ahead+aside.y*sway];
      };
      for (let i=0;i<=JOINTS;i++) {
        const share=i/JOINTS, [x,z]=middle(share), [ax,az]=middle(Math.max(0,share-.02)), [bx,bz]=middle(Math.min(1,share+.02)), long=Math.hypot(bx-ax,bz-az)||1;
        const wide=(.035+.1*Math.sin(Math.PI*Math.min(1,share*1.12+.02))**.8)*(1-.35*rise(.72,.95,share));
        lay(2*i,x-wide*(bz-az)/long,z+wide*(bx-ax)/long); lay(2*i+1,x+wide*(bz-az)/long,z-wide*(bx-ax)/long);
      }
      const [nx,nz]=middle(1), [mx,mz]=middle(.93), far=Math.hypot(nx-mx,nz-mz)||1, hx=(nx-mx)/far, hz=(nz-mz)/far;
      // A head like a spade, as everybody here has.
      for (let i=0;i<round;i++) { const turn=2*Math.PI*i/round, along=.2*Math.cos(turn)+.13, out=.135*Math.sin(turn)*(1-.42*Math.cos(turn)); lay(HEAD+i,nx+hx*along-hz*out,nz+hz*along+hx*out); }
      const flick=still ? 1 : Math.max(0,Math.sin(now.time*7));
      lay(TONGUE,nx+hx*.3-hz*.012,nz+hz*.3+hx*.012); lay(TONGUE+1,nx+hx*.3+hz*.012,nz+hz*.3-hx*.012); lay(TONGUE+2,nx+hx*(.33+.16*flick),nz+hz*(.33+.16*flick));
      // The rattle stands up, off to the side, where nobody can miss it.
      const [tx,tz]=middle(0), turn=2.3+.24*shake*Math.sin(now.time*47), dx=way.x*Math.cos(turn)-way.y*Math.sin(turn), dz=way.x*Math.sin(turn)+way.y*Math.cos(turn);
      for (let i=0;i<RINGS;i++) for (let k=0;k<8;k++) {
        const round=2*Math.PI*k/8, along=.05+.098*i+.05*Math.cos(round), out=(.105-.011*i)*Math.sin(round);
        lay(TAIL+8*i+k,tx+dx*along-dz*out,tz+dz*along+dx*out);
      }
      spots.needsUpdate=true;
    }

    // It has dropped something, and that has a shadow like anything else.
    if (drops>0 && play.ending(1)>0) {
      const falls=Math.min(1,drops/.42), after=Math.max(0,drops-.42), hop=.16*Math.abs(Math.sin(after*9))*Math.exp(-5*after), x=foot.x+aside.x*.95+way.x*1.1, z=foot.z+aside.y*.95+way.y*1.1;
      sundial.visible=true;
      sundial.position.set(x,height(x,z)+.2+.95*(1-falls*falls)+hop,z);
      sundial.scale.setScalar(1.8*play.ending(1));
      sundial.rotation.set(-1.32+2.4*(1-falls)+.5*hop,still ? 0 : 1.7*(1-Math.exp(-2.2*drops)),3*(1-falls));
    }
  };
}
