// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What hangs in the Hollow Trunk. It goes up and down with the wind, and
// between two breaths all of it stands still, exactly halfway: hats, a boot,
// and a small, patient snake. There is a door at that height.
// `server/src/game/worlds/plume/door.rt` says who can go through it.
import * as THREE from "three";
import { balloon } from "../balloon.ts";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { parade, stranger, through } from "../parade.ts";
import { limb, matte, put, weld } from "../props.ts";
import { cues, playing } from "../scene.ts";
import { writing } from "../writing.ts";
import { HOLLOW, X, height } from "./ground.ts";

const V=THREE.Vector3;
/** Halfway up, in meters: the same as in `plume.rt`. */
const HALF=13;
/** Where the staff comes out: the foot of the ladder at Topmost, and how high its last rung is. */
const LADDER={x:X+430,z:-15.4}, RUNGS=4.6;

type Lost=[make: () => THREE.Object3D,out: number,turn: number,up: number];
const felt=(color: number)=>matte(color,{roughness:.95});

function hat(color: number,band: number,brim=.36,tall=.2) {
  const one=new THREE.Group(), cloth=felt(color);
  put(one,new THREE.CylinderGeometry(brim,brim*1.02,.022,28),cloth);
  put(one,new THREE.TorusGeometry(brim,.016,6,32),cloth).rotation.x=Math.PI/2;
  put(one,new THREE.CylinderGeometry(.15,.185,tall,22),cloth,0,tall/2,0);
  put(one,new THREE.SphereGeometry(.15,20,8,0,2*Math.PI,0,1.6),cloth,0,tall,0).scale.set(1,.42,1);
  put(one,new THREE.CylinderGeometry(.178,.19,.055,22),matte(band),0,.045,0);
  return weld(one);
}
function boot() {
  const one=new THREE.Group(), leather=matte(0x7a4a2a,{roughness:.6}), sole=matte(0x2c2018), lace=matte(0xe8dcc0);
  put(one,limb([[0,.44,-.02],[0,.3,-.03],[0,.14,-.02],[0,.09,.04]],.095,.092,14,10),leather);
  put(one,limb([[0,.09,-.06],[0,.09,.08],[0,.075,.22],[0,.06,.29]],.088,.062,14,12),leather);
  put(one,new THREE.TorusGeometry(.095,.018,8,20),matte(0x5a3520),0,.445,-.02).rotation.x=Math.PI/2;
  put(one,new THREE.BoxGeometry(.17,.035,.25),sole,0,.012,.15);
  put(one,new THREE.BoxGeometry(.16,.06,.14),sole,0,.005,-.06);
  for (let i=0;i<4;i++) put(one,new THREE.BoxGeometry(.11,.012,.012),lace,0,.17+.055*i,.075-.012*i).rotation.z=i%2 ? .3 : -.3;
  put(one,limb([[.03,.35,.06],[.13,.4,.12],[.2,.3,.16],[.24,.36,.2]],.006,.006,5,10),lace);
  return weld(one);
}
function umbrella() {
  const one=new THREE.Group(), cloth=matte(0xb84a3c,{side:THREE.DoubleSide});
  put(one,new THREE.ConeGeometry(.55,.26,8,1,true),cloth,0,.62,0);
  put(one,new THREE.CylinderGeometry(.012,.012,.95,8),matte(0x3a2a1c),0,.24,0);
  put(one,new THREE.TorusGeometry(.055,.014,6,14,Math.PI),matte(0x9a6a34),.055,-.24,0).rotation.z=Math.PI;
  for (let i=0;i<8;i++) put(one,new THREE.SphereGeometry(.015,6,5),matte(0xe8dcc0),.55*Math.sin(i*.785),.49,.55*Math.cos(i*.785));
  return weld(one);
}
function cupAndSaucer() {
  const one=new THREE.Group(), china=matte(0xf6f0e4,{roughness:.2,side:THREE.DoubleSide}), blue=matte(0x4a78a8);
  put(one,new THREE.CylinderGeometry(.12,.07,.025,22),china);
  put(one,new THREE.CylinderGeometry(.075,.045,.09,20,1,true),china,0,.13,0);
  put(one,new THREE.CircleGeometry(.068,20),matte(0x7a4a20),0,.155,0).rotation.x=-Math.PI/2;
  put(one,new THREE.TorusGeometry(.028,.008,6,14),china,.09,.135,0);
  put(one,new THREE.TorusGeometry(.076,.005,5,22),blue,0,.172,0).rotation.x=Math.PI/2;
  return weld(one);
}
function kite() {
  const one=new THREE.Group(), stick=matte(0x9a7146), face=new THREE.Shape([new THREE.Vector2(0,.55),new THREE.Vector2(.36,.12),new THREE.Vector2(0,-.6),new THREE.Vector2(-.36,.12)]);
  put(one,new THREE.ShapeGeometry(face),matte(0xf0b838,{side:THREE.DoubleSide}));
  put(one,new THREE.BoxGeometry(.018,1.15,.018),stick,0,-.02,.012);
  put(one,new THREE.BoxGeometry(.72,.018,.018),stick,0,.12,.012);
  put(one,limb([[0,-.6,0],[.12,-.8,.05],[-.06,-1,.1],[.1,-1.25,.02]],.008,.008,5,14),matte(0xe8dcc0));
  for (let i=0;i<3;i++) put(one,new THREE.OctahedronGeometry(.05),matte([0xb84a3c,0x4a78a8,0x7a9a4c][i]!),.06*(i%2 ? -1 : 1),-.78-.2*i,.06).scale.set(1.6,.6,.4);
  return weld(one);
}
function lamp() {
  const one=new THREE.Group(), tin=matte(0x5a646a,{metalness:.6,roughness:.4});
  put(one,new THREE.CylinderGeometry(.1,.12,.06,16),tin);
  put(one,new THREE.CylinderGeometry(.075,.085,.2,16),matte(0xffe0a0,{emissive:0xffb040,emissiveIntensity:.8}),0,.13,0);
  put(one,new THREE.ConeGeometry(.11,.1,16),tin,0,.28,0);
  put(one,new THREE.TorusGeometry(.09,.008,6,18),tin,0,.36,0);
  return weld(one);
}
const LOST: Lost[]=[
  [()=>hat(0xc98a4a,0x5a2f1c),2.5,.5,.9],[()=>hat(0x3c4650,0xc8a040,.27,.27),3.5,1.75,-.7],[()=>hat(0xe0cc94,0xb0503c,.46,.16),2.9,2.75,.35],[()=>hat(0x5f7f5a,0xf0e6c8,.31,.22),3.7,-2.4,1.6],[()=>hat(0xa05a6a,0x2c2430,.34,.18),2.2,-1.3,-1.1],
  [boot,1.75,1.15,.15],[umbrella,3.3,-.55,-.3],[cupAndSaucer,1.9,-2.0,.75],[kite,4.1,2.25,1.2],[lamp,3.9,-1.75,-.1],
];

/** A door in a wall of bark, with a sign, a lamp, and a mat. Its wall is behind it: it faces -z. */
function door() {
  const one=new THREE.Group(), frame=matte(0x5a646a,{metalness:.35,roughness:.5}), steel=matte(0xc8d0cc,{metalness:.25,roughness:.5}), WIDE=1.06, TALL=2.12;
  for (const side of [-1,1]) put(one,new THREE.BoxGeometry(.12,TALL+.2,.2),frame,side*(WIDE/2+.06),TALL/2+.03,0);
  put(one,new THREE.BoxGeometry(WIDE+.36,.13,.22),frame,0,TALL+.09,0);
  put(one,new THREE.BoxGeometry(WIDE+.5,.1,.85),matte(0x8a6a48),0,-.09,-.3);
  put(one,new THREE.BoxGeometry(.8,.035,.44),matte(0x6a4a30,{roughness:1}),0,-.025,-.42);
  const shade=put(one,new THREE.SphereGeometry(.13,16,8,0,2*Math.PI,0,1.57),frame,0,TALL+.34,-.22);
  shade.castShadow=false;
  const bulb=matte(0xfff0b8,{emissive:0xffc850,emissiveIntensity:1.2});
  put(one,new THREE.SphereGeometry(.07,12,9),bulb,0,TALL+.31,-.22);
  // Behind it is the sky over Topmost, and the top of a ladder.
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(WIDE,TALL,1,8),new THREE.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false,side:THREE.DoubleSide}));
  const at=sky.geometry.attributes.position!, shades: number[]=[], low=new THREE.Color(0xe6f2dc), high=new THREE.Color(0x4fa4d6), shade_=new THREE.Color();
  for (let i=0;i<at.count;i++) { shade_.copy(low).lerp(high,(at.getY(i)/TALL+.5)**.8); shades.push(shade_.r,shade_.g,shade_.b); }
  sky.geometry.setAttribute("color",new THREE.Float32BufferAttribute(shades,3));
  sky.position.set(0,TALL/2,.09);
  one.add(sky);
  const rungs=new THREE.Group();
  for (const side of [-1,1]) put(rungs,new THREE.BoxGeometry(.05,.9,.05),steel,side*.24,.3,.06);
  for (let i=0;i<2;i++) put(rungs,new THREE.BoxGeometry(.46,.05,.05),steel,0,.18+.36*i,.06);
  one.add(rungs);
  const leaf=new THREE.Group();
  put(leaf,new THREE.BoxGeometry(WIDE,TALL,.06),steel,WIDE/2,TALL/2,0);
  for (const [y,tall] of [[.55,.7],[1.62,.62]] as const) put(leaf,new THREE.BoxGeometry(WIDE-.28,tall,.02),matte(0xb4beb8,{metalness:.25,roughness:.6}),WIDE/2,y,-.035);
  put(leaf,new THREE.SphereGeometry(.05,14,10),matte(0xd8a840,{metalness:.7,roughness:.25}),WIDE-.13,1.05,-.075);
  put(leaf,new THREE.CylinderGeometry(.06,.06,.012,16),matte(0xd8a840,{metalness:.7,roughness:.25}),WIDE-.13,1.05,-.035).rotation.x=Math.PI/2;
  const sign=writing(["STAFF","ONLY"],{wide:.72,high:.4,ink:"#fff6e0",paper:"#8a2f24",crooked:.3,lit:.2});
  sign.position.set(WIDE/2,1.62,-.052);
  sign.rotation.y=Math.PI;
  leaf.add(sign);
  leaf.position.set(-WIDE/2,0,-.03);
  one.add(leaf);
  /** From shut to wide open, outward, into the wind. */
  return {object:one,open(share: number) { leaf.rotation.y=1.75*share; sky.visible=rungs.visible=share>.01; bulb.emissiveIntensity=.9+.9*share; }};
}

export function hollow(stage: Stage) {
  const {group,sound}=stage, base=height(HOLLOW.x,HOLLOW.z), all=new THREE.Group(), cue=cues();
  const lost=LOST.map(([make,out,turn,up],i)=>{ const object=make(); object.position.set(out*Math.sin(turn),up,out*Math.cos(turn)); object.rotation.set(.9*speck(i,1)-.3,6.28*speck(i,2),.9*speck(i,3)-.45); all.add(object); return {object,up,spin:.35+.5*speck(i,4)}; });
  all.position.set(HOLLOW.x,base+HALF,HOLLOW.z);
  group.add(all);
  const wall=door();
  wall.object.position.set(HOLLOW.x,base+HALF-.1,HOLLOW.z+5.7);
  group.add(wall.object);
  // The other side of it. It is only there while somebody comes out.
  const other=door(), top=height(LADDER.x,LADDER.z);
  other.object.position.set(LADDER.x,top+RUNGS+.1,LADDER.z-.35);
  other.object.rotation.y=Math.PI;
  other.object.visible=false;
  group.add(other.object);
  const snake=parade(stage,[stranger(77,"plume-glider")],{middle:HOLLOW,size:1.15}), says=balloon(group,"After you."), look=new V(), head=new V();
  let floats=0, turned=0, opens=0, out=0, creaked=false;
  return (now: Now)=>{
    const {you,view,dt,there}=now, away=Math.hypot(now.focus.x-HOLLOW.x,now.focus.z-HOLLOW.z), people=[you,...(view.hikers ?? [])];
    // Somebody comes down the ladder, and the sky shuts behind them.
    const comes=people.some(one=>(one.up ?? 0)>1.6 && (one.up ?? 0)<=RUNGS+.2 && Math.hypot(one.x-LADDER.x,one.z-LADDER.z)<1.5);
    out=Math.max(0,Math.min(1,out+dt*(comes ? 9 : -1.3)));
    other.object.visible=out>0;
    if (out>0) { other.object.scale.set(1,rise(0,.25,out),1); other.open(rise(.2,.75,out)); }
    all.visible=wall.object.visible=away<75;
    if (!all.visible) { snake.draw(now); says.hide(); return; }
    const scene=playing(now,"halfway"), still=scene ? 1-scene.through("down",3) : 0;
    const wind=playing(now,"wrong-breath") ? 1.4 : there.dials[1] ?? 0, blows=wind*(1-still);
    // Up while the forest breathes out, and down while it breathes in, and never quite out at either end.
    const to=6.5*blows;
    floats=now.still ? to : floats+(to-floats)*Math.min(1,dt*.7);
    turned+=now.still ? 0 : dt*Math.min(1,Math.abs(blows)*1.4);
    all.position.y=base+HALF+floats;
    lost.forEach(({object,up,spin},i)=>{
      object.position.y=up*(1+.8*Math.abs(blows))+.05*Math.sin(now.time*.8+i*2);
      object.rotation.y=turned*spin*(i%2 ? 1 : -1)+i;
      object.rotation.x=.45*Math.sin(turned*.7*spin+i*1.7);
    });

    const DOOR={x:HOLLOW.x,z:HOLLOW.z+4.6}, there_=people.some(one=>(one.up ?? 0)>9 && Math.hypot(one.x-DOOR.x,one.z-DOOR.z)<2.7);
    opens=Math.max(0,Math.min(1,opens+dt*(there_ ? 1.1 : -1.4)));
    wall.open(rise(0,1,opens));
    if (there_ && !creaked && away<30) { sound.tone(190,.9,.05,"sawtooth",260); sound.rustle(1,.05,1500); }
    if (!there_ && creaked && away<30) sound.tone(110,.18,.1,"triangle",70);
    creaked=there_;

    // It has been here since Tuesday. It knows where the door is, and it is not in a hurry.
    const cx=HOLLOW.x+2.1*Math.sin(2.55), cz=HOLLOW.z+2.1*Math.cos(2.55), up=all.position.y+.35+.06*Math.sin(now.time*.9), spin=.3*Math.sin(turned*.4);
    const path=through(Array.from({length:10},(_,k)=>{ const a=2.4+spin-k*.72, r=.42-.02*k; return new V(cx+r*Math.sin(a),up+.045*k-.1*Math.sin(k*.9),cz+r*Math.cos(a)); }),.25);
    const met=scene ? scene.since("door") : -1, points=met>1.6 && met<3.4 || met>5.4 && met<6.6;
    snake.put(0,{way:path,at:path.long,neck:.16,tail:.12,looks:points ? look.set(DOOR.x,base+HALF+1,DOOR.z+1) : away<14 ? look.copy(now.focus) : null,rattles:now.still ? 0 : met>0 && met<.9 ? .9 : Math.sin(now.time*.6)>.93 ? .5 : 0});
    snake.head(0,head);
    says.show(head,scene ? rise(3.6,3.8,met)*(1-rise(8.4,8.8,met)) : 0,now.camera);
    snake.draw(now);
    if (!scene) { cue(null,"",()=>{}); return; }
    // The wind has stopped. It is very quiet in here.
    cue(scene,"still",()=>{ sound.hush(12); sound.rustle(1.6,.06,300); });
    cue(scene,"hang",()=>[146.8,220,329.6].forEach((hz,i)=>sound.tone(hz,5-i,.035,"sine",hz,.7*i)));
    cue(scene,"door",()=>{ sound.shake(.5); if (scene.mine) stage.glance(Math.PI,-.04); });
    cue(scene,"down",()=>sound.rustle(4,.07,520));
  };
}
