// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Outfitter's stall by the ring: a counter, a striped awning, shelves with
// what goes in a pack, and a board with the last kits in chalk. The Outfitter
// looks at whoever comes near, and has never been through the ring.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RING, STALL } from "../../../layout.ts";
import type { Actor, Ground } from "../../actor.ts";
import type { Look, Outfit } from "../../api.ts";
import { glass, made, at, stuff } from "../../gear/stuff.ts";
import type { Piece } from "../../gear/stuff.ts";
import { canteen, coil, folded, jar, lamp, medicine, rolled, tank } from "../../gear/things.ts";
import type { Thing } from "../../gear/things.ts";
import { chalk } from "../../icons.ts";
import { hang, lean, pinned, reach, relax } from "../../limbs.ts";
import { within } from "../../names.ts";
import { partLeaves } from "../../part.ts";
import { sawnPine } from "../../timber.ts";
import { speck } from "../painter.ts";
import { matte, put, weld } from "../props.ts";
import { drawOn } from "../../draw-on.ts";

const V=THREE.Vector3;
/** The counter: how high its top is, and how far it reaches to each side. */
const TOP=.97, HALF=1.15;
/** Where the Outfitter stands, as seen from the middle of the counter. */
const PLACE=new V(.34,0,-.62);
const LANTERN=new V(-1.02,1.86,.36);
const LOOK: Partial<Look>={body:"Male_Adult_01",height:97,skin:"tan",hair:"gray",shirt:"sand",pants:"slate",boots:"clay"};

// ---- Wood, cloth, and chalk ----

let pine: THREE.MeshStandardMaterial | null=null, cut=0;
/** A sawn board. Its grain runs along its longest side, and no two are the same. */
function board(parent: THREE.Object3D,wide: number,high: number,deep: number,x: number,y: number,z: number,tone=.7) {
  if (!pine) { pine=sawnPine(0xffffff); pine.vertexColors=true; }
  const shape=new THREE.BoxGeometry(wide,high,deep), at=shape.attributes.position!, uv=shape.attributes.uv!, shades=new Float32Array(3*at.count);
  const seed=cut++, u=.05+.55*speck(seed,1), v=.05+.8*speck(seed,2), shade=tone*(.82+.36*speck(seed,3)), sides=[wide,high,deep], long=sides.indexOf(Math.max(...sides));
  for (let i=0;i<at.count;i++) {
    const p=[at.getX(i),at.getY(i),at.getZ(i)], across=p.reduce((sum,one,k)=>k===long ? sum : sum+one,0);
    uv.setXY(i,u+.14*p[long]!,v+.22*across);
    shades.set([shade,shade*.93,shade*.84],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  return put(parent,shape,pine,x,y,z);
}

function picture(wide: number,high: number,draw: (ink: CanvasRenderingContext2D) => void) {
  const canvas=document.createElement("canvas");
  canvas.width=wide;
  canvas.height=high;
  draw(drawOn(canvas));
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

const STRIPES=11;
/** Two colors of old canvas, with the weather still in it. */
function stripes() {
  return picture(1024,512,ink=>{
    for (let i=0;i<STRIPES;i++) {
      ink.fillStyle=i%2 ? "#e4d6b6" : "#7f3527";
      ink.fillRect(i*1024/STRIPES,0,1024/STRIPES+1,512);
    }
    for (let i=0;i<9000;i++) {
      ink.fillStyle=speck(i,1)>.5 ? "rgba(40,24,12,.07)" : "rgba(255,246,220,.07)";
      const x=1024*speck(i,2), y=512*speck(i,3);
      if (i%2) ink.fillRect(x,y,2+22*speck(i,4),1); else ink.fillRect(x,y,1,2+22*speck(i,4));
    }
    // Where the water stood, and where the needles lay.
    for (let i=0;i<16;i++) {
      const x=1024*speck(i,5), y=512*speck(i,6), wide=30+110*speck(i,7), spot=ink.createRadialGradient(x,y,wide*.2,x,y,wide);
      spot.addColorStop(0,"rgba(52,36,18,.13)"); spot.addColorStop(.85,"rgba(52,36,18,.2)"); spot.addColorStop(1,"rgba(52,36,18,0)");
      ink.fillStyle=spot;
      ink.fillRect(x-wide,y-wide,2*wide,2*wide);
    }
  });
}

/** The awning: high at the back, low at the front, hanging a little between its poles. */
function awning(cloth: THREE.Material) {
  const whole=new THREE.Group(), wide=2.74, far=-1.42, near=.62;
  const height=(x: number,t: number)=>2.62-.44*t-.055*Math.sin(Math.PI*t)*(1+.6*Math.cos(x*2.3))-.03*Math.cos(x*Math.PI/1.37)**2*t;
  const roof=new THREE.PlaneGeometry(wide,1,28,10), at=roof.attributes.position!;
  for (let i=0;i<at.count;i++) { const x=at.getX(i), t=.5-at.getY(i); at.setXYZ(i,x,height(x,t),far+(near-far)*t); }
  roof.computeVertexNormals();
  put(whole,roof,cloth);
  // The front hangs down, and ends in one round tongue for each stripe.
  const skirt=new THREE.PlaneGeometry(wide,.27,STRIPES*8,2), edge=skirt.attributes.position!, uv=skirt.attributes.uv!;
  for (let i=0;i<edge.count;i++) {
    const x=edge.getX(i), down=.5-edge.getY(i)/.27, part=(x/wide+.5)*STRIPES%1, round=.17+.10*Math.sqrt(Math.max(0,1-(2*part-1)**2));
    edge.setXYZ(i,x,-down*round,.012*Math.sin(x*9)*down);
    uv.setY(i,.12*(1-down));
  }
  skirt.computeVertexNormals();
  const front=new THREE.Group();
  front.position.set(0,2.18,near);
  put(front,skirt,cloth);
  whole.add(front);
  return {whole,front};
}

// ---- What is on the shelves ----

/** The same things that a hiker carries, all in one shape, and their glass in another. */
function goods() {
  const pieces: Piece[]=[], panes: Piece[]=[], size=new THREE.Box3();
  const place=(thing: Thing,x: number,y: number,z: number,turn: number)=>{
    for (const one of thing.pieces) at(one.shape,0,0,0,[0,turn,0]);
    for (const one of thing.glass ?? []) at(one.shape,0,0,0,[0,turn,0]);
    for (const one of [...thing.pieces,...thing.glass ?? []]) one.shape.translate(x,y,z);
    pieces.push(...thing.pieces); panes.push(...thing.glass ?? []);
  };
  return {
    /** Put it down at this height. */
    stand(thing: Thing,x: number,y: number,z: number,turn=0) {
      size.makeEmpty();
      for (const one of [...thing.pieces,...thing.glass ?? []]) { one.shape.computeBoundingBox(); size.union(one.shape.boundingBox!); }
      place(thing,x,y-size.min.y,z,turn);
    },
    /** Hang it from here, or hold it by its middle, as it was made. */
    hang(thing: Thing,x: number,y: number,z: number,turn=0) { place(thing,x,y,z,turn); },
    laid() {
      const all=new THREE.Group();
      put(all,made(pieces),stuff());
      put(all,made(panes),glass()).castShadow=false;
      return all;
    },
  };
}

// ---- The board ----

/** What the last hikers took, in chalk, and whether they walked home. */
function chalkboard() {
  const canvas=document.createElement("canvas");
  canvas.width=768;
  canvas.height=560;
  const ink=drawOn(canvas), map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  const say=(text: string,x: number,y: number,size: number,align: CanvasTextAlign="left")=>{
    ink.font=`600 ${size}px "Segoe Print","Bradley Hand","Comic Sans MS",cursive`;
    ink.textAlign=align;
    ink.fillText(text,x,y,720);
  };
  /** The page shows all of it. There is room here for four. */
  function write(outfit: Outfit | null) {
    ink.fillStyle="#242a27";
    ink.fillRect(0,0,768,560);
    // Yesterday's chalk never quite goes away.
    for (let i=0;i<90;i++) {
      ink.fillStyle=`rgba(226,232,220,${.012+.03*speck(i,1)})`;
      ink.save();
      ink.translate(768*speck(i,2),560*speck(i,3));
      ink.rotate(-.5+speck(i,4));
      ink.fillRect(-90,-14,180*speck(i,5),28);
      ink.restore();
    }
    ink.fillStyle=ink.strokeStyle="#f1ead6";
    ink.lineWidth=1.7;
    const others=outfit?.others.slice(0,4) ?? [];
    if (!outfit || !others.length) {
      say(outfit ? "First to "+within(outfit.name)+"?" : "Before you go",384,96,66,"center");
      ["tank","canteen","coat","home"].forEach((id,i)=>chalk(ink,id,70+168*i,170,124));
      say("Half of it is for",384,392,54,"center");
      say("the way back.",384,466,54,"center");
    } else {
      say("Last to "+within(outfit.name),384,84,60,"center");
      others.forEach(({pack,home},i)=>{
        const y=126+104*i, wide=Math.min(76,500/Math.max(1,pack.length));
        ink.strokeStyle="#f1ead6";
        if (pack.length) pack.forEach((id,k)=>chalk(ink,id,30+wide*k,y+(76-wide)/2,wide-6));
        else say("nothing",34,y+52,42);
        ink.beginPath();
        ink.lineWidth=5;
        ink.moveTo(566,y+38); ink.lineTo(606,y+38); ink.moveTo(594,y+26); ink.lineTo(607,y+38); ink.lineTo(594,y+50);
        ink.stroke();
        ink.lineWidth=1.7;
        ink.strokeStyle=home ? "#a9e6c8" : "#f3b08f";
        chalk(ink,home ? "home" : "lost",644,y-2,82);
      });
    }
    map.needsUpdate=true;
  }
  write(null);
  const slate=new THREE.MeshStandardMaterial({map,roughness:.95});
  return {slate,write};
}

const painted=(text: string)=>picture(1024,176,ink=>{
  ink.fillStyle="#2c3022"; ink.fillRect(0,0,1024,176);
  ink.strokeStyle="#ebc28b"; ink.lineWidth=6; ink.strokeRect(11,11,1002,154);
  ink.font="bold 98px system-ui"; ink.textAlign="center"; ink.fillStyle="#ffe2ad";
  ink.fillText(text,512,123,960);
});

// ---- The Outfitter ----

/** A green eyeshade, a pair of glasses, and an apron with a pencil in it. */
function dressUp(body: Actor) {
  const brow=pinned(body,"LEye").lerp(pinned(body,"REye"),.5), chest=pinned(body,"Spine2");
  const head=new THREE.Group();
  head.position.copy(brow);
  const felt=matte(0x2c5a41,{roughness:.55,side:THREE.DoubleSide}), wire=matte(0xb98a3b,{metalness:.8,roughness:.3});
  // The brim is half a plate, and tilts down over the eyes.
  const brim=new THREE.RingGeometry(.098,.168,26,3,.22,Math.PI-.44), at=brim.attributes.position!;
  for (let i=0;i<at.count;i++) { const x=at.getX(i), out=at.getY(i); at.setXYZ(i,x,-.42*Math.max(0,out-.05)-.9*x*x,out*.93); }
  brim.computeVertexNormals();
  put(head,brim,felt,0,.075,-.075);
  put(head,new THREE.CylinderGeometry(.101,.103,.034,28,1,true),felt,0,.068,-.075).scale.z=1.16;
  for (const side of [-1,1]) {
    put(head,new THREE.TorusGeometry(.0225,.0022,6,22),wire,side*.033,-.012,.036);
    const arm=put(head,new THREE.CylinderGeometry(.0018,.0018,.105,5),wire,side*.066,-.006,-.016);
    arm.rotation.x=Math.PI/2;
  }
  put(head,new THREE.TorusGeometry(.012,.002,5,10,Math.PI),wire,0,-.010,.038);
  hang(body,"Head",weld(head));

  const apron=new THREE.Group(), canvas=matte(0xb79a6b,{roughness:1,side:THREE.DoubleSide}), strap=matte(0x6b4a30,{roughness:.9});
  const bib=new THREE.PlaneGeometry(.27,.36,10,8), spot=bib.attributes.position!;
  for (let i=0;i<spot.count;i++) {
    const x=spot.getX(i), y=spot.getY(i)/.36+.5, wide=1.28-.38*y;
    spot.setXYZ(i,x*wide,.36*(y-1),.158-(1.5-.95*(1-y))*(x*wide)**2+.034*Math.sin(Math.PI*Math.min(1,.85*(1-y))));
  }
  bib.computeVertexNormals();
  put(apron,bib,canvas,0,chest.y+.085,0);
  put(apron,new RoundedBoxGeometry(.13,.10,.012,2,.005),canvas,.02,chest.y-.14,.190).rotation.x=-.04;
  put(apron,new THREE.CylinderGeometry(.0042,.0042,.13,6),matte(0xd9a13a),.055,chest.y-.075,.200).rotation.z=.16;
  for (const side of [-1,1]) put(apron,new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new V(side*.10,chest.y+.08,.136),new V(side*.092,chest.y+.17,.088),new V(side*.07,chest.y+.225,-.01),new V(side*.05,chest.y+.17,-.09)]),18,.0075,6),strap);
  hang(body,"Spine2",weld(apron));
}

interface Tools {
  parent: THREE.Object3D;
  ground: Ground;
  /** Whether the ring is open. Until then the stall is there, and nobody is in it. */
  open: boolean;
  still: boolean;
  /** Dress a hiker, or nothing while the models are on their way. */
  person(look: Partial<Look>): Actor | null;
  /** Hang the light of the lantern here. */
  light(at: THREE.Vector3): void;
}

export function buildStall({parent,ground,open,still,person,light}: Tools) {
  const stall=new THREE.Group(), fixed=new THREE.Group(), {slate,write}=chalkboard();
  stall.position.set(STALL.x,ground(STALL.x,STALL.z)-.02,STALL.z);
  stall.rotation.y=STALL.turn;
  parent.add(stall);

  // The counter, with boards that somebody nailed on by eye.
  for (let i=0;i<9;i++) board(fixed,.247,TOP-.05,.03,-1.012+.253*i,(TOP-.05)/2,.2+.004*(i%2),.62);
  for (const side of [-1,1]) for (let i=0;i<2;i++) board(fixed,.03,TOP-.05,.235,side*(HALF-.005),(TOP-.05)/2,.085-.24*i,.5);
  for (let i=0;i<2;i++) board(fixed,2.5,.045,.265,0,TOP-.022,.135-.27*i,.98).rotation.y=.004*(i ? 1 : -1);
  board(fixed,2.26,.09,.035,0,.78,.226,.8);
  board(fixed,2.26,.09,.035,0,.13,.226,.8);
  // Four poles, a back wall as high as a shelf, and the beams that the cloth lies on.
  for (const side of [-1,1]) {
    board(fixed,.085,2.32,.085,side*1.3,1.14,.52,.6);
    board(fixed,.085,2.76,.085,side*1.3,1.36,-1.36,.55);
    board(fixed,.06,.075,2.0,side*1.3,2.40,-.42,.55).rotation.x=.225;
  }
  board(fixed,2.7,.09,.06,0,2.17,.56,.62);
  board(fixed,2.7,.09,.06,0,2.58,-1.38,.6);
  for (let i=0;i<9;i++) board(fixed,.28,2.12+.03*speck(i,40),.026,-1.14+.285*i,1.08,-1.335-.005*(i%2),.42);
  for (const y of [.55,1.08]) board(fixed,2.44,.032,.3,0,y,-1.17,.75);
  board(fixed,1.04,.032,.28,.72,1.62,-1.18,.75);

  const shelf=goods();
  for (let i=0;i<4;i++) shelf.stand(tank("",i),.33+.21*i,1.636,-1.17+.02*(i%2),.4*i);
  for (let i=0;i<4;i++) shelf.stand(rolled(),i<3 ? -.92+.4*(i%2) : -.71,.566+(i<2 ? 0 : .118),-1.17+.02*(i%2),.05*(i-1));
  for (let i=0;i<4;i++) shelf.stand(tank("",i+4),.02+.2*i,.566,-1.17+.02*(i%2),i);
  shelf.stand(medicine(),.94,.566,-1.12,-.2); shelf.stand(medicine(),1.12,.566,-1.16,.1);
  for (let i=0;i<4;i++) shelf.stand(jar(),-1.10+.13*i,1.096,-1.13-.02*(i%2),i);
  shelf.stand(canteen(),.86,1.096,-1.13,-.25); shelf.stand(canteen(),1.08,1.096,-1.15,.2);
  // Ropes and a lamp hang from the shelf above.
  shelf.hang(coil(),.30,1.60,-1.05,1.4); shelf.hang(coil(),.50,1.60,-1.05,1.7);
  shelf.hang(lamp(),1.16,1.60,-1.02);
  shelf.hang(folded(),-1.17,1.55,.545); shelf.hang(folded(),1.17,1.55,.545);
  // On the counter: a bell, a tin, two rolls of bandage, and a book that is never shut.
  const brass=matte(0xc79a48,{metalness:.75,roughness:.3});
  put(fixed,new THREE.SphereGeometry(.052,18,9,0,2*Math.PI,0,Math.PI/2),brass,-.52,TOP+.014,.07);
  put(fixed,new THREE.CylinderGeometry(.06,.062,.014,18),matte(0x33302a),-.52,TOP+.007,.07);
  put(fixed,new THREE.SphereGeometry(.009,8,6),brass,-.52,TOP+.072,.07);
  put(fixed,new THREE.CylinderGeometry(.05,.05,.026,18),matte(0xb9bdb8,{metalness:.6,roughness:.4}),-.74,TOP+.013,.12);
  for (const [x,z] of [[-.86,.02],[-.79,-.03]] as const) put(fixed,new THREE.CylinderGeometry(.033,.033,.07,14),matte(0xeee4cf,{roughness:1}),x,TOP+.035,z);
  for (const side of [-1,1]) {
    const page=put(fixed,new THREE.BoxGeometry(.17,.016,.235),matte(0xe9dfc4),.86+side*.085,TOP+.012,.02);
    page.rotation.z=-side*.07;
    for (let i=0;i<6;i++) put(fixed,new THREE.BoxGeometry(.12-.03*(i%3),.001,.006),matte(0x4a4034),.86+side*.085,TOP+.0245,-.06+.028*i);
  }
  put(fixed,new THREE.BoxGeometry(.36,.01,.25),matte(0x5b3324),.86,TOP+.004,.02);
  // A crate and a barrel wait beside it.
  for (let i=0;i<4;i++) for (const z of [-.235,.235]) board(fixed,.56,.105,.022,1.72,.07+.125*i,-.35+z,.7);
  for (let i=0;i<4;i++) for (const x of [-.27,.27]) board(fixed,.022,.105,.46,1.72+x,.07+.125*i,-.35,.62);
  for (let i=0;i<3;i++) shelf.stand(tank("",i+8),1.56+.16*i,.13,-.42+.12*(i%2),i);
  shelf.hang(lamp("",true),LANTERN.x,LANTERN.y,LANTERN.z);
  // The board is on the wall, where it can be read over a shoulder.
  board(fixed,1.12,.05,.045,-.55,1.98,-1.29,.75); board(fixed,1.12,.05,.045,-.55,1.20,-1.29,.75);
  for (const x of [-1.09,-.01]) board(fixed,.05,.83,.045,x,1.59,-1.29,.75);
  put(fixed,new THREE.PlaneGeometry(1.06,.773),slate,-.55,1.59,-1.283);
  // And the name, over everything.
  board(fixed,1.92,.34,.04,0,2.60,.53,.7);
  for (const x of [-.7,.7]) board(fixed,.06,.34,.05,x,2.32,.5,.6);
  put(fixed,new THREE.PlaneGeometry(1.86,.30),new THREE.MeshStandardMaterial({map:painted("OUTFITTER"),roughness:.8}),0,2.60,.5525);

  stall.add(weld(fixed),shelf.laid());
  const {whole,front}=awning(new THREE.MeshStandardMaterial({map:stripes(),roughness:1,side:THREE.DoubleSide}));
  stall.add(whole);
  // Whoever turns their back on the counter has the camera behind the stall. It clears like a branch does.
  stall.traverse(one=>{
    const mesh=one as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    if (!mesh.isMesh) return;
    const own=mesh.material.clone();
    // A copy leaves behind what was done to its shader.
    if (mesh.material.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile) {
      own.onBeforeCompile=mesh.material.onBeforeCompile;
      own.userData.reworked=mesh.material.type+mesh.material.customProgramCacheKey();
    }
    mesh.material=partLeaves(own,"built");
  });

  // ---- And somebody in it ----

  let body: Actor | null=null, seen=new Set<string>(), waved=-9, met="", nodded=-9, clock=0;
  /** How far each thing that they do has come, from 0 to 1. */
  const share={turn:0,tilt:0,lean:0,wipe:0,wave:0};
  const ease=(name: keyof typeof share,to: number,dt: number,speed=4)=>{ share[name]+=(to-share[name])*Math.min(1,dt*speed); return share[name]; };

  function live(people: { id: string; x: number; z: number }[],time: number,dt: number) {
    if (!body) {
      body=person(LOOK);
      if (!body) return;
      body.group.position.copy(PLACE);
      dressUp(body);
      stall.add(body.group);
    }
    clock=time;
    relax(body);
    body.mixer?.update(still ? 0 : dt);
    body.group.updateMatrixWorld(true);
    // Whoever is nearest, as seen from behind the counter.
    const near=people.map(one=>({id:one.id,at:stall.worldToLocal(new V(one.x,stall.position.y,one.z)).sub(PLACE)})).filter(one=>one.at.length()<8.5 && one.at.z>.2)
      .sort((a,b)=>a.at.length()-b.at.length());
    const guest=near[0], close=Boolean(guest && guest.at.z<1.9 && Math.abs(guest.at.x)<1.7);
    if (close && guest!.id!==met) { met=guest!.id; nodded=time; }
    if (!guest) met="";
    // Somebody who stood in the ring is gone. A hand goes up, whether they see it or not.
    const inside=new Set(people.filter(one=>Math.hypot(one.x-RING.x,one.z-RING.z)<3.7).map(one=>one.id)), here=new Set(people.map(one=>one.id));
    if ([...seen].some(id=>!here.has(id))) waved=time;
    seen=inside;
    const waving=ease("wave",time-waved<2.6 ? 1 : 0,dt,5), nod=still ? 0 : Math.sin(Math.PI*Math.min(1,(time-nodded)/.9)), busy=!close && !still && time%23<11 && waving<.1;
    const turn=ease("turn",guest ? THREE.MathUtils.clamp(Math.atan2(guest.at.x,guest.at.z),-1.15,1.15) : waving>.2 ? 0 : -.25,dt);
    const tilt=ease("tilt",guest ? .04 : busy ? .42 : .1,dt), over=ease("lean",close ? 1 : busy ? .7 : 0,dt), wipe=ease("wipe",busy ? 1 : 0,dt,3);
    lean(body,"Spine1",.05+.16*over,turn*.12);
    lean(body,"Neck",tilt*.45+.12*nod,turn*.42);
    lean(body,"Head",tilt*.55-.10*over+.16*nod,turn*.42);
    // Both hands on the wood, or one that wipes what has been clean for years.
    const flat=(side: number,x: number,z: number)=>({at:new V(side*x,TOP+.035,z),hand:{along:[-side*.35,-.12,1] as [number, number, number],palm:[0,-1,0] as [number, number, number],curl:.12}});
    const left=flat(1,.27,.36), right=flat(-1,.27+.13*wipe*Math.sin(time*2.1),.36+.07*wipe*Math.cos(time*2.1));
    reach(body,"L",left.at,left.hand,Math.max(.35,over));
    if (waving>.02) reach(body,"R",new V(-.34-(still ? 0 : .07*Math.sin(time*8)*waving),1.62,.16),{along:[-.1-(still ? 0 : .3*Math.sin(time*8)),1,.05],palm:[0,.1,1],curl:.05,elbow:[-1,-.6,0]},waving);
    else reach(body,"R",right.at,right.hand,Math.max(.35,over,wipe));
  }

  return {
    /** Everybody in the valley who can be seen, and the player among them. */
    follow(at: { x: number; z: number },people: { id: string; x: number; z: number }[],time: number,dt: number) {
      const away=Math.hypot(at.x-STALL.x,at.z-STALL.z);
      stall.visible=away<75;
      if (!stall.visible) { seen.clear(); return; }
      if (away<40) light(stall.localToWorld(LANTERN.clone()));
      front.rotation.x=still ? 0 : .07*Math.sin(time*1.3)+.03*Math.sin(time*3.1);
      if (open && away<45) live(people,time,dt);
    },
    write,
    nod() { nodded=clock; },
  };
}
export type Stall=ReturnType<typeof buildStall>;
