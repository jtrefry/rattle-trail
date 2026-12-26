// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The post on Yon: a box that answers, letters that were never sent, and the
// two silver lines that the slow post leaves along the trail.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { limb, lump, matte, put } from "../props.ts";
import { oneSided } from "../ink.ts";
import { playing } from "../scene.ts";
import { nearestTo } from "../hither/faraway.ts";
import { arrow, at, heart, INK, lines, paper, picture, planet, scrawl, snake } from "../hither/paper.ts";
import type { Pen } from "../hither/paper.ts";

const RED=0xa8323a;

/** What the box stands on. The box itself moves, so `mail` draws it. */
export function boxPost() {
  const one=new THREE.Group(), wood=matte(0x5f4a38);
  put(one,limb([[0,-.1,0],[.015,.55,.01],[0,1.06,0]],.085,.07,8),wood);
  for (let i=0;i<6;i++) put(one,lump(.13,i+4,.25,1),matte([0x9a7048,0xb58a5c][i%2]!),.2*Math.sin(i*1.05),.02,.2*Math.cos(i*1.05));
  return one;
}

/** This way for one world, and that way for the other. It is all one slot. */
function plate(pen: Pen) {
  pen.fillStyle="#d9c27a"; pen.fillRect(0,0,256,128);
  pen.strokeStyle="#5a4622"; pen.lineWidth=6; pen.strokeRect(6,6,244,116);
  at(pen,62,64,.66,0,()=>planet(pen,INK.hither)); at(pen,194,64,.66,0,()=>planet(pen,INK.yon));
  at(pen,104,50,.62,Math.PI/2,()=>arrow(pen,72,"#5a4622",9)); at(pen,152,80,.62,-Math.PI/2,()=>arrow(pen,72,"#5a4622",9));
}

/** Your own letter. Somebody has written underneath. */
function letter(pen: Pen) {
  paper(pen,0,0,512,720);
  scrawl(pen,"Dear me,",44,78,40,"#2d3c66");
  lines(pen,44,128,420,5,34,"#2d3c66",7);
}
function reply(pen: Pen) {
  pen.clearRect(0,0,512,360);
  scrawl(pen,"you are doing better than you think. drink some water",36,58,40,INK.red,440,5);
  at(pen,150,322,1.35,0,()=>snake(pen,INK.yon));
  // A glass of it, and a heart.
  pen.strokeStyle="#2b2932"; pen.lineWidth=5; pen.fillStyle="#7fc4e8";
  pen.beginPath(); pen.moveTo(282,258); pen.lineTo(292,326); pen.lineTo(336,326); pen.lineTo(346,258); pen.closePath(); pen.fill();
  pen.beginPath(); pen.moveTo(278,232); pen.lineTo(292,326); pen.lineTo(336,326); pen.lineTo(350,232); pen.stroke();
  heart(pen,424,284,40);
}

/** Post something to yourself. It does not have far to go. */
export function mail({group,height,sound,glance}: Stage,where: { x: number; z: number }) {
  const y=height(where.x,where.z), box=new THREE.Group(), body=new THREE.Group(), red=matte(RED,{roughness:.42}), dark=matte(0x1f1512), iron=matte(0xd9c27a,{metalness:.4,roughness:.4});
  put(body,new THREE.BoxGeometry(.56,.44,.62),red,0,.22,0);
  put(body,new THREE.CylinderGeometry(.28,.28,.62,22,1,false,-Math.PI/2,Math.PI),red,0,.44,0).rotation.x=-Math.PI/2;
  put(body,new THREE.BoxGeometry(.62,.05,.68),matte(0x7d2229,{roughness:.5}),0,.02,0);
  put(body,new THREE.BoxGeometry(.38,.05,.02),dark,0,.47,-.312);
  // A flap over the slot, on a hinge.
  const flap=new THREE.Group();
  put(flap,new THREE.BoxGeometry(.42,.08,.015),iron,0,-.035,-.006);
  flap.position.set(0,.51,-.325);
  body.add(flap);
  const sign=put(body,new THREE.PlaneGeometry(.4,.2),new THREE.MeshStandardMaterial({map:picture(256,128,plate),roughness:.5,metalness:.2}),0,.24,-.313);
  sign.rotation.y=Math.PI; sign.castShadow=false;
  // The flag is up. There is always something.
  put(body,new THREE.BoxGeometry(.02,.3,.03),iron,.295,.42,.06); put(body,new THREE.BoxGeometry(.02,.1,.16),iron,.295,.53,-.02);
  box.position.set(where.x,y+1.04,where.z);
  box.add(body);
  group.add(box);

  // An envelope on its way in, and the letter on its way out.
  const cream=matte(0xf3ead2,{side:THREE.DoubleSide}), envelope=new THREE.Group();
  put(envelope,new THREE.BoxGeometry(.24,.15,.008),cream); put(envelope,new THREE.BoxGeometry(.05,.05,.012),matte(RED),.08,.04,0);
  const side=(draw: (pen: Pen) => void,high: number)=>{
    const map=picture(512,high,draw);
    return new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.42,roughness:.9,transparent:true});
  };
  let page: { sheet: THREE.Group; low: THREE.Group; ink: THREE.Mesh; shown: { value: number } } | null=null;
  /** The pictures are drawn once somebody comes near, and never before. */
  function unfold() {
    const sheet=new THREE.Group(), low=new THREE.Group(), front=oneSided(side(letter,720)), shown={value:0}, answer=side(reply,360);
    const half=(top: boolean)=>{ const shape=new THREE.PlaneGeometry(.72,.506,1,1), uv=shape.attributes.uv!; for (let i=0;i<uv.count;i++) uv.setY(i,.5*uv.getY(i)+(top ? .5 : 0)); return shape.translate(0,top ? .253 : -.253,0); };
    const upper=new THREE.Mesh(half(true),front), lower=new THREE.Mesh(half(false),front);
    // It is written in rows, from the left to the right, while somebody looks.
    answer.onBeforeCompile=shader=>{
      shader.uniforms.shown=shown;
      shader.fragmentShader="uniform float shown;\n"+shader.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\n float row=floor((1.-vMapUv.y)*6.);if((row+vMapUv.x)/6.>shown||diffuseColor.a<.05)discard;");
    };
    const ink=new THREE.Mesh(new THREE.PlaneGeometry(.72,.506).translate(0,-.253,.004),answer);
    low.add(lower,ink);
    sheet.add(upper,low);
    sheet.visible=false;
    group.add(sheet);
    return {sheet,low,ink,shown};
  }
  envelope.visible=false;
  group.add(envelope);
  const slot=new THREE.Vector3(where.x,y+1.51,where.z-.33), hand=new THREE.Vector3(), high=new THREE.Vector3(), eye=new THREE.Vector3();
  let before=-1;
  return (now: Now)=>{
    const away=Math.hypot(now.focus.x-where.x,now.focus.z-where.z);
    if (away<30) page??=unfold();
    const play=away<60 ? playing(now,"to-yourself") : null;
    envelope.visible=false;
    if (page) page.sheet.visible=false;
    body.rotation.set(0,0,0); body.position.set(0,0,0); body.scale.set(1,1,1); flap.rotation.x=0;
    if (!play || !page) { before=-1; return; }
    if (before<0 || play.age<before-1) {
      before=play.age<1 ? 0 : play.age;
      // A little to one side, so that nobody has to look through their own head.
      if (play.mine && !before) glance(Math.atan2(now.you.x-where.x,now.you.z-where.z),.13,.5);
    }
    const {still}=now, posts=play.since("post"), shakes=play.since("shakes"), out=play.since("arrives"), step=play.age-before, at=(since: number,after: number)=>since>=after && since-step<after;
    before=Math.max(before,play.age);
    if (at(posts,.05)) sound.rustle(.25,.04,1800);
    if (at(posts,1)) { sound.rustle(.06,.09,1100); sound.tone(150,.1,.05,"triangle",90); }
    // It has something in it that is thinking.
    for (let i=0;i<7;i++) if (at(shakes,.1+.24*i)) { sound.tone(96+22*(i%3),.13,.06,"triangle",70); sound.rustle(.07,.05,600+90*i); }
    if (at(out,.02)) { sound.tone(520,.16,.04,"sine",980); sound.rustle(.3,.05,2000); }
    if (at(out,1.3)) sound.rustle(.5,.04,1500);
    for (let i=0;i<12;i++) if (at(out,2.6+.27*i)) sound.rustle(.09,.018,2600+200*(i%3));

    // In it goes.
    if (posts<1.05) {
      const by=nearestTo(now,where,8), go=rise(.05,1,posts);
      hand.set(by?.x ?? where.x,y+1.15,by?.z ?? where.z-1.2).lerp(slot,.18);
      envelope.visible=true;
      envelope.position.lerpVectors(hand,slot,go).setY(hand.y+(slot.y-hand.y)*go+.3*Math.sin(Math.PI*go));
      envelope.rotation.set(-1.45*go,Math.atan2(hand.x-slot.x,hand.z-slot.z)*(1-go),(still ? 0 : .5*Math.sin(posts*9))*(1-go));
    }
    flap.rotation.x=1.2*Math.max(rise(.75,.95,posts)*(1-rise(1.05,1.3,posts)),rise(-.1,.1,out)*(1-rise(.6,.9,out)));
    const busy=still ? 0 : rise(0,.2,shakes)*(1-rise(1.75,2,shakes)), hum=Math.sin(shakes*39);
    body.rotation.z=.07*busy*hum; body.position.y=.035*busy*Math.abs(Math.sin(shakes*21));
    body.scale.set(1+.07*busy*Math.sin(shakes*21),1-.07*busy*Math.sin(shakes*21),1);
    if (out>0 && !still) { const kick=Math.exp(-6*out)*Math.sin(out*26); body.scale.y+=.12*kick; body.rotation.x=.12*kick; }

    // And out again. It comes up over the box, and opens toward whoever looks at it.
    if (out>.02) {
      const go=rise(0,1.15,out), gone=1-play.ending(1.6), far=now.camera.getWorldPosition(eye).distanceTo(slot);
      const size=Math.max(.75,Math.min(2.1,far*.36));
      high.set(where.x,y+1.72+.56*size,where.z-.1);
      page.sheet.visible=gone<1;
      page.sheet.position.lerpVectors(slot,high,go);
      if (!still) page.sheet.position.y+=.02*Math.sin(now.time*1.3)*go;
      page.sheet.scale.setScalar(Math.max(.01,(.24+(size-.24)*rise(.3,1.4,out))*(1-gone)));
      page.sheet.lookAt(eye);
      page.sheet.rotateX(1.1*(1-go));
      page.sheet.rotateZ(.05+(still ? 0 : .03*Math.sin(now.time*.8)));
      // Folded once, as a letter is.
      page.low.rotation.x=-3.05*(1-rise(1.1,1.9,out));
      page.shown.value=still ? 1 : rise(0,1,(out-2.5)/3.4)*1.02;
    }
  };
}

/** What it sounds like to be served by a snail. It draws itself, in `slowPost`. */
export function counter({sound,glance}: Stage) {
  let before=-1;
  return (now: Now)=>{
    const play=playing(now,"post-3");
    if (!play || Math.hypot(now.you.x-play.x,now.you.z-play.z)>25) { before=-1; return; }
    if (before<0 || play.age<before-1) {
      before=play.age<1 ? 0 : play.age;
      // It does not stop for this, so whoever gave it the seed looks a little ahead of it.
      if (play.mine && !before) glance(Math.atan2(now.you.x-play.x,now.you.z-play.z),-.1,.6);
    }
    const step=play.age-before, at=(name: string,after: number)=>play.since(name)>=after && play.since(name)-step<after;
    before=Math.max(before,play.age);
    if (at("takes",.9)) sound.tone(620,.2,.03,"sine",780);
    if (at("takes",2.5)) { sound.rustle(.08,.05,900); sound.tone(210,.1,.03,"triangle",160); }
    for (let i=0;i<22;i++) if (at("receipt",.09*i+.03)) sound.rustle(.035,.045,i%2 ? 3000 : 2500);
    if (at("receipt",2.45)) { sound.rustle(.16,.07,3600); sound.tone(1568,.7,.03,"sine",1568,.12); }
  };
}

// ---- What was never sent ----

/** Three that were started, and the one that was not. */
function drafts(pen: Pen) {
  const strike=(x1: number,y1: number,x2: number,y2: number)=>{ pen.strokeStyle=INK.red; pen.lineWidth=7; for (const off of [0,11]) { pen.beginPath(); pen.moveTo(x1,y1+off); pen.quadraticCurveTo((x1+x2)/2,y1+off-14,x2,y2+off); pen.stroke(); } };
  paper(pen,0,0,512,512,"#ece2c8"); scrawl(pen,"DEAR SIR OR MADAM",34,92,50,INK.plain); strike(24,74,492,70); lines(pen,40,190,420,3,48,INK.plain,4);
  paper(pen,512,0,512,512,"#e2e6e0"); scrawl(pen,"DEAR NEIGHBOR",552,96,56,INK.plain); strike(540,78,994,74); lines(pen,552,190,420,2,48,INK.plain,6);
  // The last one is the one that is meant. Somebody small looks up at a light.
  paper(pen,0,512,1024,512,"#f8f0da");
  scrawl(pen,"Dear You.",50,598,70,"#5a4a2a");
  scrawl(pen,"It is so bright here when you are up. I have stopped minding. I look for your light first thing.",52,672,42,"#5a4a2a",530);
  at(pen,800,650,1.5,0,()=>planet(pen,INK.hither,true));
  at(pen,640,982,1.25,0,()=>snake(pen,INK.yon));
  heart(pen,720,868,30); heart(pen,752,806,20); heart(pen,766,762,13);
}

/** A hollow stump, open on this side, with a great many second thoughts in it. */
export function stump() {
  const one=new THREE.Group(), bark=matte(0x7a5638,{side:THREE.DoubleSide}), inside=matte(0x4a3222,{side:THREE.BackSide});
  const wall=new THREE.CylinderGeometry(.66,.86,1.25,26,5,true,.62,2*Math.PI-1.24), spots=wall.attributes.position!;
  for (let i=0;i<spots.count;i++) {
    const x=spots.getX(i), z=spots.getZ(i), turn=Math.atan2(x,z), out=1+.06*Math.sin(turn*9)+.05*Math.sin(turn*4+spots.getY(i)*2);
    spots.setXYZ(i,x*out,spots.getY(i)*(1+(spots.getY(i)>.5 ? .22*Math.sin(turn*5+1) : 0)),z*out);
  }
  wall.computeVertexNormals();
  put(one,wall,bark,0,.58,0);
  put(one,wall.clone().scale(.93,1,.93),inside,0,.58,0).castShadow=false;
  for (let i=0;i<5;i++) { const turn=1+i*1.1; put(one,limb([[.6*Math.sin(turn),.2,.6*Math.cos(turn)],[.95*Math.sin(turn),.09,.95*Math.cos(turn)],[1.35*Math.sin(turn+.2),-.06,1.35*Math.cos(turn+.2)]],.13,.04,7),bark); }
  // Two that did not work, and between them the one that did.
  const map=picture(1024,1024,drafts), ink=oneSided(new THREE.MeshStandardMaterial({map,roughness:.9})), sheets: THREE.BufferGeometry[]=[];
  const sheet=(wide: number,high: number,[u,v,w,h]: number[],turn: number,lean: number,x: number,y: number,z: number)=>{
    const shape=new THREE.PlaneGeometry(wide,high,5,4), uv=shape.attributes.uv!, spot=shape.attributes.position!;
    for (let i=0;i<uv.count;i++) { spot.setZ(i,.05*Math.sin(3*spot.getX(i)/wide+x*9)); uv.setXY(i,u!+w!*uv.getX(i),v!+h!*uv.getY(i)); }
    shape.computeVertexNormals();
    sheets.push(shape.rotateZ(turn).rotateX(lean).translate(x,y,z));
  };
  sheet(.4,.4,[0,.5,.5,.5],.32,-.5,-.36,.55,.02); sheet(.4,.4,[.5,.5,.5,.5],-.38,-.45,.37,.52,.04); sheet(.92,.46,[0,0,1,.5],.05,-.62,.01,.42,.42);
  put(one,mergeGeometries(sheets),ink).castShadow=false;
  // The rest of them, rolled up small.
  const wad=[0xf3ead2,0xe6dcc2,0xdfe8ea].map(color=>matte(color));
  for (let i=0;i<19;i++) {
    const out=i>11, turn=i*2.4, far=out ? .95+.5*speck(i,1) : .42*Math.sqrt(speck(i,1)), ahead=out ? (speck(i,2)-.5)*1.5 : turn;
    put(one,new THREE.IcosahedronGeometry(.075+.035*speck(i,3),0),wad[i%3]!,far*Math.sin(ahead),out ? .06 : .1+.03*(i%4),far*Math.cos(ahead)).rotation.set(i,i*2,i*3);
  }
  return one;
}

// ---- Two silver lines ----

/** Where the snail goes, as `creature` in `server/src/game/worlds/yon.rt` says: along the trail to the ring and back, once a day. */
const FROM=12, LONG=450, ASIDE=2.6, APART=.35;

/** It leaves one going, and one coming back, and they join where it turns round. */
export function silver({group,height,realm}: Stage) {
  const along=(meters: number): [x: number, z: number]=>{
    let left=meters, end: [number, number]=[realm.camp.x,realm.camp.z];
    for (const [x1,z1,x2,z2] of realm.trails) {
      const long=Math.max(1,Math.hypot(x2-x1,z2-z1));
      end=[x2,z2];
      if (left<long) return [x1+(x2-x1)*left/long,z1+(z2-z1)*left/long];
      left-=long;
    }
    return end;
  };
  const steps=1400, spots: number[]=[], uvs: number[]=[], faces: number[]=[], points: [number, number][]=[];
  for (let i=0;i<=steps;i++) {
    const day=i/steps, [x,z]=along(FROM+(1-Math.abs(2*day-1))*LONG);
    points.push([x,z+ASIDE-APART*Math.max(-1,Math.min(1,12*Math.sin(2*Math.PI*day)))]);
  }
  points.forEach(([x,z],i)=>{
    const [ax,az]=points[Math.max(0,i-1)]!, [bx,bz]=points[Math.min(steps,i+1)]!, long=Math.hypot(bx-ax,bz-az)||1, wide=.11+.05*speck(i,3);
    for (const side of [-1,1]) { const px=x-side*wide*(bz-az)/long, pz=z+side*wide*(bx-ax)/long; spots.push(px,height(px,pz)+.035,pz); uvs.push(side*.5+.5,i*.65); }
    if (i) { const a=2*i-2; faces.push(a,a+1,a+2, a+1,a+3,a+2); }
  });
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  const shine=new THREE.MeshStandardMaterial({color:0xe9f2f6,metalness:.55,roughness:.12,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
  // Thin in places, and never quite dry.
  shine.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec2 along;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n along=uv;");
    shader.fragmentShader="varying vec2 along;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float edge=1.-abs(2.*along.x-1.),wet=.62+.25*sin(along.y*1.7)*sin(along.y*.63+2.)+.13*sin(along.y*5.1);
      diffuseColor.a*=smoothstep(0.,.5,edge)*clamp(wet,.18,.9);`);
  };
  const line=new THREE.Mesh(shape,shine);
  line.receiveShadow=true;
  group.add(line);
}
