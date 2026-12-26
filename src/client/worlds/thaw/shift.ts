// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What the night shift left lying about: the straws they drew, a sign, a card
// on a pillow, and a card on a bell. And the Regular, who is on a break.
import * as THREE from "three";
import { faceWest, noise, rise, speck } from "../painter.ts";
import type { Model, Now, Stage } from "../painter.ts";
import { overland } from "../parade.ts";
import { limb, lump, matte, painted, put, weld } from "../props.ts";
import { star } from "../star.ts";
import type { Star } from "../star.ts";
import { writing } from "../writing.ts";
import { mossy } from "./land.ts";
import { frog } from "./life.ts";
import { phone, season, SPRING } from "./seasons.ts";

const WOOD=0x6b4e38, STONE=0x7b8088, SNOW=0xf0f6fd;

/** Moss on the upper edge of a board, and a little way down its sides. It sits on the wood, thick at the corners, and hangs over the front in two places. The board looks at +z, and its middle is at 0. */
function overgrown(wide: number,high: number,thick: number,seed: number) {
  const parts=new THREE.Group(), many=Math.round(wide/.085), pad=(x: number,y: number,size: number,flat: number,i: number)=>{ const one=put(parts,mossy(lump(size,seed+i,.22,2)),painted({roughness:1}),x,y,0); one.scale.set(1.35,flat,(thick*.5+.028)/size); return one; };
  for (let i=0;i<=many;i++) { const along=2*i/many-1; pad(along*wide*.5,high/2+.004,.055+.03*Math.abs(along)**3+.02*speck(i,seed),.55+.25*speck(i,seed+1),i); }
  for (const side of [-1,1]) for (let k=0;k<3+(side>0 ? 1 : 0);k++) pad(side*wide*.5,high*(.4-.13*k),.05-.007*k,1.25,20+k+side);
  for (const at of [-.31,.17]) for (let k=0;k<2;k++) pad(at*wide,high*(.47-.07*k),.05-.012*k,1.1,30+k);
  return weld(parts);
}

// ---- The straws ----

/** Who drew which straw. Each has left its prints in the frost in front of its own, and the last one has left something else. */
const DREW=["hare","fox","bird","marmot","mouse","hare","snake","frog","fox"] as const;
const SLAB={wide:3.5,deep:1.5,high:.62};

function prints(pen: CanvasRenderingContext2D,who: typeof DREW[number],x: number,y: number,s: number) {
  const dot=(dx: number,dy: number,w: number,h=w,turn=0)=>{ pen.beginPath(); pen.ellipse(x+dx*s,y+dy*s,w*s,h*s,turn,0,7); pen.fill(); };
  const line=(...at: number[])=>{ pen.beginPath(); pen.moveTo(x+at[0]!*s,y+at[1]!*s); for (let i=2;i<at.length;i+=2) pen.lineTo(x+at[i]!*s,y+at[i+1]!*s); pen.stroke(); };
  pen.lineWidth=.02*s; pen.lineCap="round";
  if (who==="hare") { dot(-.05,-.08,.028,.07,.1); dot(.05,-.08,.028,.07,-.1); dot(-.02,.08,.022,.03); dot(.03,.14,.022,.03); }
  else if (who==="fox") for (const [ox,oy] of [[-.05,-.08],[.05,.09]] as const) { dot(ox,oy+.02,.03,.026); for (const t of [-.036,-.013,.013,.036]) dot(ox+t,oy-.03+.35*Math.abs(t),.0105,.017); }
  else if (who==="marmot") for (const [ox,oy] of [[-.055,-.05],[.055,.07]] as const) { dot(ox,oy+.02,.034,.03); for (const t of [-.045,-.022,0,.022,.045]) line(ox+t*.7,oy-.012,ox+t,oy-.05); }
  else if (who==="bird") for (const [ox,oy] of [[-.05,-.06],[.045,.08]] as const) for (const t of [-.045,0,.045]) line(ox,oy+.035,ox+t,oy-.045);
  else if (who==="mouse") for (let i=0;i<4;i++) { dot(-.03+.02*(i%2),-.12+.075*i,.012); dot(.02+.02*(i%2),-.12+.075*i,.012); }
  else if (who==="frog") for (const side of [-1,1]) { dot(side*.04,.02,.02,.05,side*.4); for (const t of [-.03,0,.03]) line(side*.055,-.02,side*.06+t,-.075); }
}

/** Nine straws on a flat stone. Eight are long. */
export const straws: Model=()=>{
  const {wide,deep,high}=SLAB, one=new THREE.Group(), loose=new THREE.Group();
  const slab=new THREE.CylinderGeometry(1,1.06,high,40,5), at=slab.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), z=at.getZ(i), out=Math.hypot(x,z), edge=out>.5 ? 1+.07*noise(3*x/out+9,3*z/out)+.05*noise(x*4,at.getY(i)*5+z*4) : 1;
    at.setXYZ(i,x*edge*wide/2,at.getY(i),z*edge*deep/2);
  }
  slab.computeVertexNormals();
  put(loose,slab,matte(STONE),0,high/2-.02,0);
  // Somebody has swept the snow off, and it lies all round.
  for (let i=0;i<13;i++) {
    const turn=i*.483+.2;
    put(loose,lump(.34+.16*speck(i,2),i+30,.25,2),matte(SNOW),(wide/2+.16)*Math.sin(turn),.02,(deep/2+.2)*Math.cos(turn)).scale.set(1.3,.55,.9);
  }
  const place=(i: number)=>(i-4)*.355;
  // It is read from the north, where everybody comes from.
  const top=writing([],{wide:wide*.95,high:deep*.92,also(pen,scale) {
    const x=(i: number)=>(wide*.95/2+place(i))*scale, frost="rgba(214,232,247,.92)", press="rgba(70,86,104,.85)";
    pen.save();
    pen.beginPath(); pen.ellipse(wide*.95/2*scale,deep*.46*scale,wide*.46*scale,deep*.44*scale,0,0,7); pen.clip();
    pen.fillStyle=frost; pen.fillRect(0,0,9999,9999);
    for (let i=0;i<900;i++) { pen.fillStyle=i%3 ? "rgba(255,255,255,.5)" : "rgba(150,180,208,.35)"; pen.beginPath(); pen.arc(wide*scale*speck(i,1),deep*scale*speck(i,2),1+3*speck(i,3),0,7); pen.fill(); }
    pen.fillStyle=pen.strokeStyle=press;
    DREW.forEach((who,i)=>{
      if (who!=="snake") { prints(pen,who,x(i),deep*.72*scale,scale*1.35); return; }
      // This one came a long way round, looked at its straw, and went home to bed.
      pen.lineWidth=.075*scale; pen.lineCap="round";
      pen.beginPath();
      for (let k=0;k<=60;k++) { const t=k/60, px=x(i)+.075*Math.sin(t*15)*scale, py=(deep*(.52+.44*t))*scale; if (k) pen.lineTo(px,py); else pen.moveTo(px,py); }
      pen.stroke();
    });
    pen.restore();
  }});
  top.rotation.set(-Math.PI/2,0,Math.PI);
  top.position.y=high-.008;
  // Straws, with a knot in each. The frost has never been brushed off the short one.
  DREW.forEach((who,i)=>{
    const short=who==="snake", long=short ? .15 : .52, x=-place(i);
    const straw=put(loose,limb([[0,0,0],[.006,0,-long*.5],[0,0,-long]],.021,.017,6,4),matte(i%2 ? 0xe9c465 : 0xd9ac4c),x,high+.012,.42);
    straw.rotation.y=.12*(speck(i,5)-.5);
    // It is dark inside a straw.
    for (const [end,wide] of [[.004,.019],[-long-.004,.0155]] as const) straw.add(new THREE.Mesh(new THREE.CylinderGeometry(wide,wide,.01,6).rotateX(Math.PI/2).translate(0,0,end),matte(0x4a3413)));
    if (short) put(loose,lump(.05,3,.3,1),matte(SNOW),x,high+.02,.36).scale.set(1,.5,1.6);
    else put(loose,new THREE.TorusGeometry(.024,.01,5,9),matte([0xc8452e,0x3f78b8,0x58923e,0xb06ab8][i%4]!),x,high+.014,.42-long*.24);
  });
  one.add(weld(loose),top);
  // A small, polite puddle. It has run over the edge, and frozen on the way down.
  const drool=matte(0x9fd4ea,{roughness:.04,emissive:0x164a62,emissiveIntensity:.35}), wet=new THREE.Group(), x=-place(6);
  put(wet,new THREE.CylinderGeometry(.17,.19,.016,22),drool,x+.05,high+.006,.6).scale.z=.75;
  put(wet,new THREE.CylinderGeometry(.05,.05,.014,10),drool,x+.03,high+.006,.72).scale.z=1.6;
  put(wet,new THREE.ConeGeometry(.045,.42,8).rotateX(Math.PI),drool,x+.02,high-.2,.79);
  one.add(weld(wet));
  return faceWest(one);
};

// ---- The bed ----

/** Fifteen meters, and nobody in it. */
export const longBed: Model=()=>{
  const one=new THREE.Group(), parts=new THREE.Group(), LONG=15;
  // Moss, tucked in all round, and pressed flat in the middle by somebody long who winds.
  const across=phone ? 12 : 20, along=phone ? 84 : 190, bed=new THREE.PlaneGeometry(LONG+1.5,3.1,along,across).rotateX(-Math.PI/2), at=bed.attributes.position!;
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), z=at.getZ(i), end=1-rise(LONG/2-.5,LONG/2+.75,Math.abs(x)), out=Math.abs(z)/1.55;
    const rim=rise(.5,.74,out)*(1-rise(.8,1,out)), tuft=noise(x*2.1,z*2.1)+.45*noise(x*6,z*6), lies=1-rise(.16,.44,Math.abs(z-.36*Math.sin(x*1.35)));
    at.setXYZ(i,x+.05*tuft,(.24+.24*rim*(1+.22*tuft)+.025*tuft-.12*lies)*(.25+.75*end)-.3*rise(.92,1,out)-.3*rise(LONG/2+.4,LONG/2+.75,Math.abs(x)),z+.06*noise(z*3,x*3));
  }
  bed.computeVertexNormals();
  put(parts,mossy(bed),painted({roughness:1}));
  // One small stone for each meter.
  for (let i=0;i<=LONG;i++) put(parts,lump(i%5 ? .07 : .13,i+4,.2,1),matte(0xdfe3e6),i-LONG/2,.1,-1.72).scale.y=.7;
  // The pillow still has a dent in it, and the blanket was folded by somebody without hands.
  const pillow=lump(.72,71,.06,4).scale(.8,.36,1.12), soft=pillow.attributes.position!;
  for (let i=0;i<soft.count;i++) { const x=soft.getX(i), z=soft.getZ(i); soft.setY(i,soft.getY(i)-(soft.getY(i)>0 ? .15*Math.exp(-(x*x+z*z)*5) : 0)); }
  pillow.computeVertexNormals();
  put(parts,pillow,matte(0xf6efe0,{roughness:1}),-LONG/2+.7,.52,0);
  for (let i=0;i<5;i++) put(parts,lump(.62,80+i,.05,3).scale(.62,.13,1.1),matte([0xb4452f,0xe9dcc0][i%2]!,{roughness:1}),LONG/2-.9+.03*i,.4+.13*i,.05*Math.sin(i*2)).rotation.y=.12*Math.sin(i*2.2);
  one.add(weld(parts));
  const card=writing(["GONE TO WAKE","EVERYBODY"],{wide:1.05,high:.52,paper:"#f4ead0",seed:4});
  card.position.set(-LONG/2+.72,1,-.2);
  card.rotation.set(.28,Math.PI,.05);
  one.add(card);
  // The card has been there for so long that moss grows on it.
  const old=overgrown(1.05,.52,.01,90);
  old.position.copy(card.position);
  old.rotation.copy(card.rotation);
  one.add(old);
  return faceWest(one);
};

// ---- The bell ----

/** The frame, and a card that one can read. The bell itself swings, so it is in `ending.ts`. */
export const alarm: Model=()=>{
  const one=new THREE.Group(), wood=matte(WOOD), frame=new THREE.Group();
  for (const x of [-1.15,1.15]) {
    put(frame,limb([[x*1.04,-.2,.02],[x,1,0],[x*.99,2.14,.01]],.1,.075,8,6),wood);
    put(frame,limb([[x*1.42,0,.05],[x*1.02,.95,0]],.05,.04,6,3),wood);
  }
  put(frame,limb([[-1.42,1.96,0],[0,2.01,.01],[1.42,1.97,0]],.085,.075,8,6),wood);
  // Both ends of the beam are sawn off, and pale.
  for (const [x,y,r] of [[-1.42,1.96,.088],[1.42,1.97,.078]] as const) put(frame,new THREE.CylinderGeometry(r,r,.02,9).rotateZ(Math.PI/2),matte(0xb08a5c),x,y,0);
  for (const x of [-1.12,1.12]) for (let k=0;k<3;k++) put(frame,new THREE.TorusGeometry(.105,.018,5,12).rotateY(Math.PI/2),matte(0xcbb88e),x+.05*(k-1),1.98,0);
  for (const x of [1.36,2.08]) put(frame,limb([[x*.68+.44,1.94,.04],[x,1.42,.18]],.009,.009,4,2),matte(0xcbb88e));
  one.add(weld(frame));
  const card=writing(["IF I OVERSLEEP,","RING THIS.","LAST MINUTE OF WINTER.","NOT BEFORE.","BRING ENOUGH AIR.","I AM NOT GOOD","IN THE MORNING."],{wide:1.05,high:.96,paper:"#f4ead0",seed:9});
  card.position.set(1.72,1.02,.2);
  card.rotation.set(-.06,.1,.045);
  one.add(card);
  return faceWest(one);
};

// ---- The Warm Spring ----

const POOL=5, WATER=.12;

/** Hot water in a ring of colors, stones to climb in by, and a sign. */
export const spring: Model=()=>{
  const one=new THREE.Group(), parts=new THREE.Group();
  const water=put(one,new THREE.CircleGeometry(POOL,48).rotateX(-Math.PI/2),matte(0x37a7a0,{roughness:.08,emissive:0x0d4f4c,emissiveIntensity:.6}),0,WATER,0);
  water.castShadow=false;
  [0xe2a24a,0xd2773a].forEach((color,i)=>{ put(parts,new THREE.RingGeometry(POOL-.4+.5*i,POOL+.5+.5*i,48).rotateX(-Math.PI/2),matte(color),0,WATER-.005-.02*i,0).castShadow=false; });
  // The side toward the trail is open, for coming and going.
  for (let i=0;i<15;i++) if (i!==7 && i!==8) put(parts,lump(.45+.3*speck(i,2),i+80,.25,3),matte(STONE),5.7*Math.sin(i*.42),.12,5.7*Math.cos(i*.42));
  // The sign is very old.
  const [x,z]=[-2.7,-5.5];
  for (const side of [-.55,.55]) put(parts,limb([[x+side,-.2,z],[x+side*1.03,1.75,z+.03]],.06,.05,7,4),matte(WOOD));
  put(parts,new THREE.BoxGeometry(1.62,1.02,.07),matte(0x9c7650),x,1.3,z);
  one.add(weld(parts));
  const old=overgrown(1.62,1.02,.07,60);
  old.position.set(x,1.3,z);
  old.rotation.y=Math.PI;
  one.add(old);
  const words=writing(["NIGHT SHIFT","BACK IN","FIVE MINUTES"],{wide:1.5,high:.92,paper:"#c9a273",ink:"#2e2016",seed:3});
  words.position.set(x,1.3,z-.045);
  words.rotation.y=Math.PI;
  one.add(words);
  return faceWest(one);
};

/** A white towel, folded in three, with a red stripe. */
export function towel(size: number) {
  const parts=new THREE.Group();
  for (let i=0;i<3;i++) put(parts,lump(1,7+i,.05,3).scale(.95-.03*i,.2,.72-.02*i),matte(0xfbf8f0,{roughness:1}),.02*i,.16+.24*i,0);
  for (const x of [-.45,.45]) put(parts,new THREE.BoxGeometry(.13,.66,1.24),matte(0xc8392b,{roughness:1}),x,.42,0);
  const one=weld(parts);
  one.scale.setScalar(size);
  return one;
}

/** What the Regular looks like, for whoever has ever seen all of it at once. */
export const REGULAR={palette:"amber",pattern:"diamond",contrast:"high",belly:"cream",build:"stout",headMark:"stripe",markSeed:5,rattleCount:9} as const;
/** The Regular: most of it in the water, with its eyes on whoever comes, and its rattle on the bank, off duty. Three frogs are waiting for their turn. */
export function regular(stage: Stage) {
  const {group,height,sound}=stage, level=height(SPRING.x,SPRING.z)+WATER, at={x:SPRING.x+1.1,z:SPRING.z-2.7}, LONG=5.6;
  // All of it is under water, but for its two ends.
  const floor=(x: number,z: number)=>level-.4+.5*rise(4.3,5.1,Math.hypot(x-SPRING.x,z-SPRING.z));
  const way=overland(floor,[[at.x+3.4,SPRING.z-6],[at.x+2.2,SPRING.z-5.3],[at.x+1.7,at.z-1.1],[at.x,at.z,"coil"]],LONG), rest=way.rests[0]!;
  const hat=towel(.3), eyes=new THREE.Vector3(), bank=new THREE.Vector3(at.x,level+.4,at.z-6);
  const guests=[0,1,2].map(i=>{
    const one=frog(), turn=2.32+.33*i, cloth=towel(.12);
    cloth.position.set(0,.36,.09);
    one.group.add(cloth);
    one.group.scale.setScalar(1.25);
    one.group.position.set(SPRING.x+4.75*Math.sin(turn),level-.13,SPRING.z+4.75*Math.cos(turn));
    one.group.rotation.y=turn+Math.PI;
    one.freeze(0);
    group.add(one.group);
    return one.group;
  });
  const rings=Array.from({length:3},()=>{ const one=put(group,new THREE.RingGeometry(.94,1,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xd8fbf4,transparent:true,depthWrite:false}),at.x,level+.012,at.z); one.castShadow=one.receiveShadow=false; return one; });
  let snake: Star | null=null, next=6;
  return (now: Now)=>{
    const {focus,time,dt}=now, away=Math.hypot(focus.x-SPRING.x,focus.z-SPRING.z), here=season.snow.value>.5 && away<70;
    if (here && !snake) {
      snake=star(stage,REGULAR,LONG);
      snake.wear(hat);
    }
    if (snake) snake.object.visible=here;
    for (const one of guests) one.visible=here;
    rings.forEach((ring,i)=>{ const t=(time*.22+i/3)%1; ring.visible=here; ring.scale.setScalar(.25+1.5*t); (ring.material as THREE.MeshBasicMaterial).opacity=.38*(1-t)*rise(0,.15,t); });
    if (!snake || !here) return;
    // It looks at whoever comes, and then at the water again. One does not stare in a bath.
    const greets=1-rise(8,13,away), glance=greets*rise(-.55,-.1,Math.sin(time*.37));
    eyes.set(focus.x,level+1.1,focus.z);
    eyes.lerp(bank,1-glance);
    snake.play({way,at:rest,neck:.36+.035*Math.sin(time*.7),tail:.14,looks:eyes,winds:.4},now);
    next-=dt;
    if (next<0) { next=7+6*speck(Math.round(time),3); if (away<30) { sound.tone(310,.12,.03*(1-away/30),"sine",520); sound.rustle(1.2,.03*(1-away/30),700,.1); } }
  };
}
