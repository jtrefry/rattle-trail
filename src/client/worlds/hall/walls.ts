// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What hangs on the racks of the hallway, or stands where a rack should be,
// and is another thing the next time round.
import * as THREE from "three";
import { trailTime } from "../../clock.ts";
import { picture, write } from "../ink.ts";
import { rise, speck } from "../painter.ts";
import type { Sound } from "../painter.ts";
import { limb, lump, matte, put, weld } from "../props.ts";
import type { Shown } from "./globes.ts";
import { HIGH, panel, paper } from "./racks.ts";
import { WIDE } from "./wave.ts";

type Pen=CanvasRenderingContext2D;
const HAND="'Segoe Print','Comic Sans MS',cursive,sans-serif", PRINT="system-ui,sans-serif", BOOK="Georgia,serif";
const still=(object: THREE.Object3D): Shown=>({object:weld(object)});
/** A plate over a whole rack, for something else to be on. */
function cover(object: THREE.Object3D,color: number,wide=.8) { const back=put(object,new THREE.PlaneGeometry(wide,HIGH),matte(color,{roughness:.5}),0,HIGH/2,.004); back.castShadow=false; return back; }
/** A picture in a frame. */
function framed(object: THREE.Object3D,map: THREE.Texture,wide: number,high: number,x: number,y: number,frame=0x2c2a28) {
  put(object,new THREE.BoxGeometry(wide+.05,high+.05,.026),matte(frame,{roughness:.5}),x,y,.016);
  return panel(object,map,wide,high,x,y,.031);
}
const lined=(pen: Pen,words: string,x: number,y: number,wide: number,line: number,font: string,color="#26221c")=>{ pen.fillStyle=color; pen.font=font; pen.textBaseline="top"; return write(pen,words,x,y,wide,line); };
/** A small rattlesnake with a pen line, from a tail at `x`, `y`. */
function drawn(pen: Pen,x: number,y: number,size: number,color: string) {
  pen.save(); pen.translate(x,y); pen.scale(size,size); pen.strokeStyle=pen.fillStyle=color; pen.lineCap="round"; pen.lineWidth=.13;
  pen.beginPath(); pen.moveTo(0,0); pen.bezierCurveTo(.5,-.6,.8,.6,1.3,0); pen.bezierCurveTo(1.7,-.5,2,.35,2.4,-.1); pen.bezierCurveTo(2.6,-.4,2.5,-.7,2.75,-.8); pen.stroke();
  pen.beginPath(); pen.ellipse(2.86,-.83,.19,.12,-.1,0,7); pen.fill(); for (let i=0;i<4;i++) { pen.beginPath(); pen.arc(-.12-.13*i,.02+.03*i,.085,0,7); pen.fill(); }
  pen.restore();
}

/** Ten thousand small drawers, and somebody would like one more. The second time, one of them is open. */
export function drawers(open: boolean): Shown {
  const object=new THREE.Group();
  cover(object,0x6b5a45);
  const map=picture(640,1500,pen=>{
    pen.fillStyle="#7a6549"; pen.fillRect(0,0,640,1500);
    for (let j=0;j<30;j++) for (let i=0;i<12;i++) {
      const x=10+52*i, y=8+50*j; pen.fillStyle=`hsl(${33+4*speck(i,j)},${26+6*speck(j,i)}%,${39+6*speck(i*7,j)}%)`; pen.fillRect(x,y,47,45);
      pen.fillStyle="#efe6cf"; pen.fillRect(x+9,y+7,29,12); pen.fillStyle="#3d3226"; pen.font=`9px ${PRINT}`; pen.textBaseline="top"; pen.fillText(String(1+j*12+i),x+13,y+9);
      pen.fillStyle="#c79a3e"; pen.beginPath(); pen.arc(x+23.5,y+31,4,0,7); pen.fill();
    }
  });
  const front=put(object,new THREE.PlaneGeometry(.76,1.78),new THREE.MeshStandardMaterial({map,roughness:.6}),0,1.02,.008); front.castShadow=false;
  panel(object,picture(720,260,pen=>{
    pen.fillStyle="#f3efe4"; pen.fillRect(0,0,720,260); pen.textAlign="center"; lined(pen,"SNAKES",360,24,700,60,`700 66px ${PRINT}`); lined(pen,"1 to 10,000",360,104,700,60,`700 58px ${PRINT}`);
    pen.textAlign="left"; lined(pen,"one more?",60,186,400,50,`38px ${HAND}`,"#4c6f8f"); lined(pen,"NO.",470,176,200,50,`700 50px ${PRINT}`,"#a63d2c");
  }),.7,.253,0,2.12,.02);
  if (open) {
    const wood=matte(0x6b5338,{roughness:.7}), x=.129, y=1.02+.89-.0445-1.0*.593;
    put(object,new THREE.BoxGeometry(.056,.006,.3),wood,x,y-.024,.155); for (const s of [-1,1]) put(object,new THREE.BoxGeometry(.005,.045,.3),wood,x+s*.027,y-.002,.155); put(object,new THREE.BoxGeometry(.058,.052,.006),matte(0x8b6d4a),x,y,.305);
    // Somebody has moved out, and left a skin behind.
    put(object,limb([[x,y-.01,.1],[x+.01,y+.01,.2],[x-.005,y+.03,.3],[x+.004,y-.05,.325],[x-.012,y-.2,.32],[x+.006,y-.33,.326]],.011,.004,7,30),matte(0xe3d8bd,{roughness:.5,transparent:true,opacity:.75}));
  }
  return still(object);
}

/** Two hooks, and the shape of what should hang there. */
export function hooks(): Shown {
  const object=new THREE.Group();
  cover(object,0x3b454b);
  panel(object,picture(400,900,pen=>{
    pen.clearRect(0,0,400,900); pen.strokeStyle="#c9d0d3"; pen.lineWidth=5; pen.setLineDash([22,14]);
    for (const x of [130,270]) { pen.beginPath(); pen.moveTo(x,40); pen.lineTo(x,760); pen.stroke(); }
    for (let y=90;y<760;y+=92) { pen.beginPath(); pen.moveTo(130,y); pen.lineTo(270,y); pen.stroke(); }
  }),.7,1.575,0,1.2,.01);
  for (const s of [-1,1]) put(object,new THREE.TorusGeometry(.035,.009,8,16,Math.PI).rotateX(Math.PI/2).rotateY(0),matte(0xc9d0d3,{roughness:.3,metalness:.5}),s*.12,1.93,.02);
  paper(object,"LADDER\n(out. somebody left it on Plume)",{y:2.2,wide:.44,high:.3,size:140,color:"#f3efe4"});
  const all=new THREE.Group();
  for (const child of [...object.children]) { const mesh=child as THREE.Mesh, look=mesh.material as THREE.MeshBasicMaterial; if (look.map) { look.transparent=true; all.add(mesh); } }
  const whole=weld(object); whole.add(...all.children);
  return {object:whole};
}

/** Thirteen hours, because that is how long it takes here. */
export function clock(note: string): Shown {
  const object=new THREE.Group(), R=.27;
  cover(object,0x3b454b);
  const face=new THREE.Mesh(new THREE.CircleGeometry(R,56),new THREE.MeshBasicMaterial({toneMapped:false,map:picture(640,640,pen=>{
    pen.fillStyle="#f7f5ee"; pen.fillRect(0,0,640,640); pen.fillStyle="#22272a"; pen.textAlign="center"; pen.textBaseline="middle"; pen.font=`600 58px ${PRINT}`;
    for (let i=1;i<=13;i++) { const a=i/13*2*Math.PI; pen.fillText(String(i),320+246*Math.sin(a),322-246*Math.cos(a)); }
    for (let i=0;i<65;i++) { const a=i/65*2*Math.PI, far=i%5 ? 300 : 292; pen.lineWidth=i%5 ? 3 : 7; pen.strokeStyle="#22272a"; pen.beginPath(); pen.moveTo(320+far*Math.sin(a),320-far*Math.cos(a)); pen.lineTo(320+312*Math.sin(a),320-312*Math.cos(a)); pen.stroke(); }
  })}));
  face.position.set(0,1.75,.03); object.add(face);
  const rim=put(object,new THREE.TorusGeometry(R,.022,12,56),matte(0x22272a,{roughness:.4}),0,1.75,.03);
  rim.castShadow=false;
  const hand=(long: number,wide: number,color: number,z: number)=>{ const pivot=new THREE.Group(); put(pivot,new THREE.BoxGeometry(wide,long,.004),matte(color),0,long/2-.03,0).castShadow=false; pivot.position.set(0,1.75,z); object.add(pivot); return pivot; };
  const hours=hand(.16,.016,0x22272a,.038), minutes=hand(.23,.011,0x22272a,.043), seconds=hand(.25,.005,0xc23b2e,.048);
  if (note) paper(object,note,{y:1.24,wide:.3,high:.26,size:140,lean:-.04});
  return {object,tick() {
    // One time round the clock is one time round the day of this place, and it is right.
    const t=trailTime()/1000%780/780;
    hours.rotation.z=-t*2*Math.PI; minutes.rotation.z=-t*13*2*Math.PI; seconds.rotation.z=-Math.floor(t*780)/60*2*Math.PI;
  }};
}

/** A box with a switch as long as an arm. It says who it is for. */
export function fuse(sound: Sound): Shown {
  const object=new THREE.Group(), gray=matte(0x7c878c,{roughness:.45,metalness:.2}), dark=matte(0x24292c), box=new THREE.Group();
  cover(box,0x2a3136);
  put(box,new THREE.BoxGeometry(.62,.9,.22),gray,0,1.35,.115);
  // A cable that is thicker than a hiker goes up from it, and along the wall.
  put(box,limb([[0,1.8,.14],[0,2.2,.18],[.02,2.62,.22],[.02,3.2,.24]],.13,.13,14,24),matte(0x1b1e20,{roughness:.7}));
  for (const y of [1.95,2.45]) put(box,new THREE.TorusGeometry(.14,.02,8,24).rotateX(Math.PI/2),gray,0,y,y>2 ? .2 : .155);
  put(box,new THREE.BoxGeometry(.05,.44,.03),dark,.2,1.36,.235);
  object.add(weld(box));
  const lever=put(object,new THREE.BoxGeometry(.05,.05,.18),matte(0xc23b2e,{roughness:.4}),.2,1.5,.3);
  panel(object,picture(512,420,pen=>{ pen.fillStyle="#f0c02c"; pen.fillRect(0,0,512,420); pen.textAlign="center"; lined(pen,"OLD THUNDER",256,30,500,60,`800 60px ${PRINT}`); lined(pen,"has a fuse of his own",256,106,480,46,`600 38px ${PRINT}`); drawn(pen,120,300,96,"#26221c"); }),.36,.295,-.08,1.4,.228);
  let hums=0;
  return {object,tick({dt,time},away) {
    lever.rotation.z=.02*Math.sin(time*61)*Math.max(0,1-away/7);
    if ((hums-=dt)<0 && away<9) { hums=.9; sound.tone(48,1.2,.075*(1-away/9)**1.5,"sine",47.2); sound.tone(96,1.1,.016*(1-away/9),"sawtooth",95); }
  }};
}

/** Twelve frames, and one robot. With `open`, there is a place for somebody else. */
export function bestOfTheMonth(open: boolean,name: string): Shown {
  const object=new THREE.Group();
  cover(object,0xcfc7b4);
  panel(object,picture(700,150,pen=>{ pen.fillStyle="#2c3a40"; pen.fillRect(0,0,700,150); pen.textAlign="center"; lined(pen,"EMPLOYEE OF THE MONTH",350,54,699,60,`700 43px ${PRINT}`,"#f3efe4"); }),.72,.154,0,2.38);
  const robot=(n: number)=>picture(160,190,pen=>{
    pen.fillStyle=["#8fb0bd","#bda58f","#9fbd8f","#b79fc0"][n%4]!; pen.fillRect(0,0,160,190);
    const tip=(speck(n,3)-.5)*.16; pen.translate(80,105); pen.rotate(tip);
    pen.fillStyle="#eef1f1"; pen.beginPath(); pen.roundRect(-40,-52,80,58,20); pen.fill(); pen.beginPath(); pen.roundRect(-46,16,92,90,24); pen.fill(); pen.fillStyle="#9aa4a9"; pen.fillRect(-10,4,20,14);
    pen.fillStyle="#1b2327"; pen.beginPath(); pen.roundRect(-30,-40,60,34,12); pen.fill();
    // In the last one it has seen the camera.
    pen.fillStyle="#7ff0e0"; const wide=n===11 ? 11 : 8; for (const s of [-1,1]) pen.fillRect(s*13-wide/2,n===7 ? -25 : -31,wide,n===7 ? 4 : 15);
    pen.fillStyle="#e5792b"; pen.fillRect(-26,-60,52,8);
  });
  for (let i=0;i<12;i++) {
    const x=-.24+.24*(i%3), y=2.08-.42*Math.floor(i/3), empty=open && i===11;
    framed(object,empty ? picture(160,190,pen=>{ pen.fillStyle="#efe6cf"; pen.fillRect(0,0,160,190); pen.textAlign="center"; lined(pen,name || "you?",80,70,150,40,`700 ${name.length>9 ? 24 : 34}px ${HAND}`); }) : robot(i),.17,.2,x,y,empty ? 0xc79a3e : 0x2c2a28);
  }
  return still(object);
}

/** Something to eat, for anybody who eats mice. The second time it is empty, except for somebody who got in. */
export function mice(soldOut: boolean,sound: Sound): Shown {
  const object=new THREE.Group(), body=new THREE.Group(), blue=matte(0x2f5f7f,{roughness:.35}), steel=matte(0xaab3b8,{roughness:.35,metalness:.35});
  put(body,new THREE.BoxGeometry(.98,2.05,.66),blue,0,1.05,.34); put(body,new THREE.BoxGeometry(.62,1.24,.02),matte(0x10181c),-.12,1.28,.672);
  put(body,new THREE.BoxGeometry(.62,.16,.02),matte(0x10181c),-.12,.4,.672); put(body,new THREE.BoxGeometry(.15,.5,.02),steel,.36,1.3,.672);
  for (let i=0;i<4;i++) put(body,new THREE.BoxGeometry(.62,.012,.03),steel,-.12,.76+.29*i,.69);
  for (let i=0;i<9;i++) put(body,new THREE.CylinderGeometry(.014,.014,.012,12).rotateX(Math.PI/2),matte(0xe9e4d6),.32+.04*(i%3),1.24+.05*Math.floor(i/3),.688);
  const mouse=(parent: THREE.Object3D,x: number,y: number,fur: number,asleep=false)=>{
    const one=new THREE.Group(), gray=matte(fur,{roughness:.9});
    put(one,lump(.055,Math.round(x*50+y*90),.06,2).scale(1.35,asleep ? .72 : .85,.95),gray,0,.045,0); put(one,lump(.034,3,.05,2).scale(1.2,.95,.9),gray,.07,asleep ? .035 : .062,.012);
    for (const s of [-1,1]) put(one,new THREE.SphereGeometry(.018,12,8).scale(.45,1,1),matte(0xd2aa9e),.056,asleep ? .058 : .09,.012+s*.022);
    if (!asleep) put(one,new THREE.SphereGeometry(.005,8,6),matte(0x120e0c,{roughness:.2}),.1,.068,.026);
    put(one,limb([[-.07,.03,0],[-.12,.02,.012],[-.15,.03,.02],[-.16,.06,.012]],.006,.002,6,14),matte(0xd2aa9e));
    one.position.set(x,y,.72); parent.add(one); return one;
  };
  let sleeps: THREE.Object3D | null=null;
  if (soldOut) sleeps=mouse(object,-.14,.766,0x9a8d82,true);
  else for (let j=0;j<4;j++) for (let i=0;i<3;i++) if (speck(i,j+20)<.8) mouse(body,-.32+.2*i,.766+.29*j,[0x8b7d72,0xb7a48f,0xd9d3c8,0x6e625a][j]!);
  object.add(weld(body));
  panel(object,picture(900,190,pen=>{ pen.fillStyle="#f3efe4"; pen.fillRect(0,0,900,190); pen.textAlign="center"; lined(pen,"FRESH MICE",450,46,880,90,`800 112px ${PRINT}`,"#2f5f7f"); }),.88,.186,0,1.975,.674);
  const names=["MOUSE","MOUSE, WARM","MOUSE, LIGHT","MOUSE, YESTERDAY'S"];
  for (let j=0;j<4;j++) panel(object,picture(360,44,pen=>{ pen.fillStyle="#f0c02c"; pen.fillRect(0,0,360,44); pen.textAlign="center"; lined(pen,names[3-j]!,180,8,350,30,`700 27px ${PRINT}`); }),.36,.036,-.12,.745+.29*j,.708);
  if (soldOut) paper(object,"SOLD OUT",{x:-.1,y:1.62,wide:.36,high:.2,size:140,lean:.08}).position.z=.72;
  let hums=0;
  return {object,tick({dt,time},away) {
    if (sleeps) sleeps.scale.y=1+.05*Math.sin(time*1.9);
    if ((hums-=dt)<0 && away<8) { hums=2.4; sound.tone(100,2.8,.012*(1-away/8),"triangle",100.6); if (!soldOut && speck(Math.floor(time),9)<.4) sound.tone(3100,.05,.012*(1-away/8),"sine",3700); }
  }};
}

/** A box with a slot, and what was in it. */
export function suggestions(papers: readonly [text: string,x: number,y: number,lean: number,color?: string][]): Shown {
  const object=new THREE.Group();
  cover(object,0x3b454b);
  put(object,new THREE.BoxGeometry(.4,.34,.2),matte(0x8b6d4a,{roughness:.6}),0,1.02,.1); put(object,new THREE.BoxGeometry(.24,.014,.05),matte(0x14100c),0,1.192,.1);
  panel(object,picture(400,110,pen=>{ pen.fillStyle="#f3efe4"; pen.fillRect(0,0,400,110); pen.textAlign="center"; lined(pen,"SUGGESTIONS",200,34,390,40,`700 46px ${PRINT}`); }),.34,.094,0,1.02,.203);
  papers.forEach(([text,x,y,lean,color="#f3efe4"])=>paper(object,text,{x,y,lean,color,wide:.34,high:.25,size:140}));
  return still(object);
}

/** What the robot thinks of somebody who comes round again. `days` is large, and has been crossed out. */
export function visitors(): Shown {
  const object=new THREE.Group();
  cover(object,0xd5dadb);
  panel(object,picture(720,960,pen=>{
    pen.fillStyle="#2f7a4f"; pen.fillRect(0,0,720,960); pen.fillStyle="#f7f5ee"; pen.fillRect(30,30,660,900); pen.textAlign="center";
    lined(pen,"THIS HALL HAS BEEN",360,80,640,60,`700 50px ${PRINT}`,"#2f7a4f");
    lined(pen,"1,000,000",360,220,640,90,`700 104px ${HAND}`,"#4b555b"); pen.strokeStyle="#c23b2e"; pen.lineWidth=16; pen.lineCap="round"; pen.beginPath(); pen.moveTo(90,300); pen.bezierCurveTo(250,240,450,330,640,250); pen.stroke();
    lined(pen,"0",360,390,640,180,`700 220px ${HAND}`,"#c23b2e");
    lined(pen,"DAYS WITHOUT A VISITOR",360,720,600,64,`700 54px ${PRINT}`,"#2f7a4f");
  }),.66,.88,0,1.62);
  return still(object);
}

/** Those who have done it, on plates of brass. The newest is at the top. */
export function plates(names: readonly string[]): Shown {
  const object=new THREE.Group();
  cover(object,0x4a3626,1.6);
  panel(object,picture(1000,130,pen=>{ pen.fillStyle="#4a3626"; pen.fillRect(0,0,1000,130); pen.textAlign="center"; lined(pen,"THEY WENT ALL THE WAY",500,34,990,60,`600 66px ${BOOK}`,"#e7c878"); }),1.4,.182,0,2.42);
  const brass=(name: string)=>picture(440,104,pen=>{ const shine=pen.createLinearGradient(0,0,440,104); shine.addColorStop(0,"#b8893a"); shine.addColorStop(.4,"#ecd08a"); shine.addColorStop(1,"#a5762c"); pen.fillStyle=shine; pen.fillRect(0,0,440,104); pen.textAlign="center"; pen.textBaseline="middle"; pen.fillStyle="#3a2712"; pen.font=`600 ${name.length>13 ? 36 : 48}px ${BOOK}`; pen.fillText(name,220,54,410); });
  const all=[...names,"The robot, daily","Somebody asleep"];
  for (let i=0;i<14;i++) { const name=all[i] ?? "", x=i%2 ? .37 : -.37, y=2.16-.2*Math.floor(i/2); put(object,new THREE.BoxGeometry(.64,.15,.014),matte(name ? 0x9c7433 : 0x5b4530,{roughness:.4,metalness:.3}),x,y,.012).castShadow=false; if (name) panel(object,brass(name),.61,.13,x,y,.021); }
  const whole=weld(object), holds=new THREE.Group(); holds.add(whole);
  return {object:holds};
}

/** The hall, very small, and very exact. Somebody walks in it. */
export function model(): Shown {
  const object=new THREE.Group(), box=new THREE.Group(), LONG=1.44, dark=matte(0x20262a), white=matte(0xe6ecee,{roughness:.4});
  put(box,new THREE.BoxGeometry(1.6,.84,.42),matte(0x59636a,{roughness:.45,metalness:.2}),0,.42,.21);
  put(box,new THREE.BoxGeometry(LONG,.012,.3),white,0,.85,.22);
  for (const z of [.075,.365]) for (let i=0;i<48;i++) put(box,new THREE.BoxGeometry(.026,.11,.02),dark,-LONG/2+.015+.03*i,.911,z);
  object.add(weld(box));
  panel(object,picture(900,110,pen=>{ pen.fillStyle="#f3efe4"; pen.fillRect(0,0,900,110); pen.textAlign="center"; lined(pen,"THE HALLWAY. Actual size, from very far away.",450,38,880,50,`600 33px ${PRINT}`); }),.9,.11,0,.66,.424);
  const robot=new THREE.Group(); put(robot,new THREE.CapsuleGeometry(.006,.008,4,8),matte(0xeef1f1),0,.012,0); put(robot,new THREE.SphereGeometry(.0062,10,8),matte(0xeef1f1),0,.027,0); put(robot,new THREE.BoxGeometry(.01,.0025,.01),matte(0xe5792b),0,.034,0); robot.position.set(.004,.857,.13); object.add(weld(robot));
  const you=new THREE.Group(); put(you,new THREE.CapsuleGeometry(.0052,.014,4,8),matte(0x3f6f9f),0,.014,0); put(you,new THREE.SphereGeometry(.0052,10,8),matte(0xe0b08c),0,.031,0); put(you,new THREE.BoxGeometry(.01,.013,.007),matte(0x5b4028),0,.02,-.007);
  const walker=new THREE.Group(); walker.add(weld(you)); object.add(walker);
  let was=0;
  return {object,tick({you: at,realm}) {
    // Where they are in the hall is where they are in this one.
    const long=realm.loops ?? 1, x=at.x-realm.camp.x, z=at.z, back=object.rotation.y>1;
    walker.position.set((back ? -1 : 1)*x/long*LONG,.857+.022*(at.up ?? 0),.22+(back ? -1 : 1)*z*.036);
    if (Math.abs(x-was)>.01) walker.rotation.y=(back ? -1 : 1)*(x>was ? Math.PI/2 : -Math.PI/2);
    was=x;
  }};
}

/** It is accurate. */
export function map(): Shown {
  const object=new THREE.Group();
  cover(object,0x3b454b);
  framed(object,picture(900,1100,pen=>{
    pen.fillStyle="#f7f5ee"; pen.fillRect(0,0,900,1100); pen.textAlign="center"; lined(pen,"MAP",450,60,800,90,`800 96px ${PRINT}`);
    pen.strokeStyle="#26221c"; pen.lineWidth=12; pen.lineCap="round"; pen.beginPath(); pen.moveTo(70,560); pen.lineTo(830,560); pen.stroke();
    pen.setLineDash([4,22]); pen.beginPath(); pen.moveTo(10,560); pen.lineTo(60,560); pen.moveTo(840,560); pen.lineTo(890,560); pen.stroke(); pen.setLineDash([]);
    pen.fillStyle="#c23b2e"; pen.beginPath(); pen.arc(450,560,26,0,7); pen.fill(); lined(pen,"YOU ARE HERE",450,430,800,60,`700 52px ${PRINT}`,"#c23b2e");
    lined(pen,"Scale: yes",450,900,800,60,`56px ${PRINT}`); lined(pen,"or here. or here",600,620,300,64,`58px ${HAND}`,"#4c6f8f");
  }),.62,.76,0,1.6);
  return still(object);
}

/** A door in a wall of racks. It is only shut. */
export function door(sound: Sound): Shown {
  const object=new THREE.Group(), leaf=new THREE.Group(), wood=matte(0x5f7f78,{roughness:.55}), brass=matte(0xc79a3e,{roughness:.3,metalness:.5});
  for (const s of [-1,1]) put(object,new THREE.BoxGeometry(.07,2.2,.1),matte(0xe9e4d6),s*.445,1.1,.05);
  put(object,new THREE.BoxGeometry(.96,.09,.1),matte(0xe9e4d6),0,2.2,.05);
  const panelled=new THREE.Group(); put(panelled,new THREE.BoxGeometry(.82,2.12,.045),wood,.41,1.07,0);
  for (const [y,h] of [[1.62,.78],[.6,.72]] as const) put(panelled,new THREE.BoxGeometry(.56,h,.012),matte(0x547169,{roughness:.6}),.41,y,.024);
  put(panelled,new THREE.SphereGeometry(.036,18,14),brass,.73,1.02,.07); put(panelled,new THREE.CylinderGeometry(.03,.03,.012,18).rotateX(Math.PI/2),brass,.73,1.02,.028);
  leaf.add(weld(panelled)); panel(leaf,picture(320,130,pen=>{ pen.fillStyle="#f3efe4"; pen.fillRect(0,0,320,130); pen.textAlign="center"; lined(pen,"WAY OUT",160,38,310,60,`800 58px ${PRINT}`); }),.32,.13,.41,1.64,.034);
  leaf.position.set(-.41,0,.05); object.add(leaf);
  let open=0, was=0;
  return {object,tick({dt,you},away) {
    // It opens by itself for anybody who comes close, and there is a rack behind it.
    const near=away<3.1 && Math.abs(you.x-object.position.x)<2 ? 1 : 0;
    open+=(near-open)*(1-Math.exp(-dt*2.2));
    if (open>.06 && was<=.06) for (let i=0;i<9;i++) sound.tone(300+34*i+30*speck(i,8),.1,.016,"sawtooth",330+40*i,.09*i);
    was=open;
    leaf.rotation.y=-1.9*open;
  }};
}

/** Somebody has drawn you, and it is not a snake that did. It is a robot. */
export function portrait(name: string): Shown {
  const object=new THREE.Group();
  cover(object,0x3b454b);
  framed(object,picture(640,820,pen=>{
    pen.fillStyle="#fbf8ef"; pen.fillRect(0,0,640,820); pen.strokeStyle="#3d5a80"; pen.lineWidth=9; pen.lineCap=pen.lineJoin="round";
    const line=(...spots: number[])=>{ pen.beginPath(); for (let i=0;i<spots.length;i+=2) pen.lineTo(spots[i]!,spots[i+1]!); pen.stroke(); };
    // It has measured everything, and has still not got the face right.
    pen.strokeRect(258,150,120,120); pen.fillStyle="#3d5a80"; pen.fillRect(286,196,14,14); pen.fillRect(336,196,14,14); line(290,240,346,240); line(318,270,318,460); line(318,310,210,400,196,360); line(318,310,430,390); line(318,460,250,640,220,640); line(318,460,390,640,424,640);
    pen.strokeStyle="#8b5a2b"; pen.strokeRect(330,296,96,130); line(338,284,418,284); line(200,250,200,650); line(176,216,200,250,224,216);
    pen.strokeStyle="#c23b2e"; pen.lineWidth=3; pen.setLineDash([9,8]); line(120,150,120,640); line(108,150,132,150); line(108,640,132,640); pen.setLineDash([]);
    pen.textAlign="center"; lined(pen,"1.7 m",82,380,140,40,`30px ${HAND}`,"#c23b2e"); lined(pen,name,320,690,600,60,`700 52px ${HAND}`,"#3d5a80");
  }),.5,.64,0,1.55,0xe9e4d6);
  return still(object);
}

/** Eight bars that everybody knows who has walked in the valley, one note for each rack that somebody passes. */
const TUNE=[349.23,440,523.25,440,587.33,523.25,440,349.23,392,466.16,587.33,466.16,523.25,440,392,349.23,349.23,440,523.25,698.46,659.26,587.33,523.25,440,466.16,587.33,523.25,392,440,392,349.23,349.23];
export const SINGS=TUNE.length*2*WIDE;
export function singing(sound: Sound): Shown {
  const object=new THREE.Group(), lamps: THREE.Mesh[]=[];
  for (let i=0;i<TUNE.length;i++) {
    const y=.9+1.1*Math.log2(TUNE[i]!/349.23), one=new THREE.Mesh(new THREE.PlaneGeometry(.3,.11),new THREE.MeshBasicMaterial({color:0x59f08f,toneMapped:false}));
    one.position.set((i-(TUNE.length-1)/2)*2*WIDE,.35+y,.014); object.add(one); lamps.push(one);
  }
  const here=new THREE.Vector3(), lit=TUNE.map(()=>0);
  let last=-1;
  return {object,tick({you,dt}) {
    here.set(you.x,0,you.z); object.worldToLocal(here);
    const at=Math.round(here.x/(2*WIDE)+(TUNE.length-1)/2);
    if (at!==last && at>=0 && at<TUNE.length && last>=-1) { lit[at]=1; const hz=TUNE[at]!; sound.tone(hz,.9,.085,"triangle"); sound.tone(hz*2,.5,.02,"sine"); if (at%4===0) sound.tone(hz/2,1.2,.05,"sine"); }
    last=at;
    lamps.forEach((lamp,i)=>{ lit[i]=Math.max(0,lit[i]!-dt*.8); (lamp.material as THREE.MeshBasicMaterial).color.setRGB(.1+.5*lit[i]!,.3+1.1*lit[i]!,.22+.6*lit[i]!); lamp.scale.setScalar(1+.35*rise(0,1,lit[i]!)); });
  }};
}

/** A cheerful poster. The snake has no hands, and is doing its best. */
export function poster(): Shown {
  const object=new THREE.Group();
  cover(object,0x3b454b);
  framed(object,picture(640,860,pen=>{
    const sky=pen.createLinearGradient(0,0,0,700); sky.addColorStop(0,"#7fb2cf"); sky.addColorStop(1,"#f2d9a8"); pen.fillStyle=sky; pen.fillRect(0,0,640,860);
    pen.strokeStyle="#5b4028"; pen.lineWidth=34; pen.lineCap="round"; pen.beginPath(); pen.moveTo(-20,190); pen.bezierCurveTo(200,150,420,210,680,140); pen.stroke();
    // Two loops round the branch, and the rest hangs.
    pen.strokeStyle="#b9854c"; pen.lineWidth=36; pen.beginPath(); pen.moveTo(300,205); pen.bezierCurveTo(260,110,330,110,322,214); pen.bezierCurveTo(330,300,250,380,316,470); pen.bezierCurveTo(360,530,330,560,322,586); pen.stroke();
    pen.strokeStyle="#6d4a28"; pen.lineWidth=12; pen.setLineDash([3,32]); pen.beginPath(); pen.moveTo(322,214); pen.bezierCurveTo(330,300,250,380,316,470); pen.stroke(); pen.setLineDash([]);
    pen.fillStyle="#b9854c"; pen.beginPath(); pen.ellipse(320,612,30,42,.1,0,7); pen.fill(); pen.fillStyle="#17130f"; for (const x of [308,334]) { pen.beginPath(); pen.arc(x,618,6,0,7); pen.fill(); }
    pen.fillStyle="#e8dcc0"; for (let i=0;i<5;i++) { pen.beginPath(); pen.ellipse(292-15*i,214+9*i,11,14-1.6*i,.5,0,7); pen.fill(); }
    pen.fillStyle="#22272a"; pen.fillRect(0,720,640,140); pen.textAlign="center"; lined(pen,"HANG IN THERE",320,758,630,70,`800 68px ${PRINT}`,"#f7f5ee");
  }),.54,.725,0,1.58);
  return still(object);
}

/** Somebody has slept here until a moment ago, or does again. */
export function warmPlace(left: boolean): Shown {
  const object=new THREE.Group(), steel=matte(0x8b959b,{roughness:.4,metalness:.3});
  put(object,new THREE.BoxGeometry(.7,.1,.6),steel,0,.95,.3);
  const glow=new THREE.Mesh(new THREE.CircleGeometry(.26,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xff9a4a,transparent:true,opacity:.35,depthWrite:false,toneMapped:false})); glow.position.set(0,1.003,.3); glow.scale.z=.85;
  const whole=weld(object); whole.add(glow);
  if (left) paper(whole,"back soon",{y:1.5,wide:.3,high:.2,size:140,color:"#efe6cf",lean:.05});
  return {object:whole,tick({time}) { (glow.material as THREE.MeshBasicMaterial).opacity=.28+.07*Math.sin(time*1.1); }};
}
