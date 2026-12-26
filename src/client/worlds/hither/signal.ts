// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The big lamp of each camp, for talking to another planet. Somebody beat a
// bowl out of old brass, built a fire box on the back of it, and tied three
// poles together to hold it up. Slats in front of it open when the cord is
// pulled, so the flame never has to go out.
import * as THREE from "three";
import { noise } from "../painter.ts";
import { limb, lump, matte, painted, put, weld } from "../props.ts";
import { LAMP } from "./places.ts";

const BRASS=0xc4924a, GREEN=0x4f8573, SOOT=0x2a2624, WOOD=0x7d634a, CORD=0xcdbb92;
/** The bowl, from the middle of its back to its rim: how wide, and how far forward. */
const BOWL=[[.17,-1.04],[.36,-.98],[.56,-.86],[.72,-.7],[.84,-.51],[.905,-.36],[.94,-.24]] as const;
/** Where the slats are, how wide the opening is there, and how many of them. */
const FRONT=-.2, WIDE=.87, SLATS=7;

/** Old metal: worn bright where hands and weather get at it, and green where water stays. */
function aged(shape: THREE.BufferGeometry,green: number,seed: number): THREE.BufferGeometry {
  const at=shape.attributes.position!, shades=new Float32Array(3*at.count), clean=new THREE.Color(BRASS), old=new THREE.Color(GREEN), dark=new THREE.Color(0x6b4526), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), spots=noise(4.2*x+seed,4.2*(y+z)), fine=noise(15*x-seed,15*(y-z));
    // Water runs down it, and stays at the bottom.
    const wet=THREE.MathUtils.smoothstep(spots+.35*fine-.45*y,.75-green,1.2-green);
    shade.copy(clean).lerp(dark,.5*fine).lerp(old,.85*wet);
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  shape.setAttribute("color",new THREE.BufferAttribute(shades,3));
  return shape;
}

/** Which way the head looks: a little up, at the neighbors. */
export function aim(head: THREE.Object3D,to: THREE.Vector3) {
  head.position.set(LAMP.x,LAMP.high,LAMP.z);
  head.lookAt(to.clone().multiplyScalar(50).add(head.position));
}

/** All of it but the slats, standing at `LAMP`. `cloth` is what somebody hung over the frame, and `green` is how old its brass looks, from 0 to 1. */
export function signalLamp(to: THREE.Vector3,cloth: number,green: number): THREE.Group {
  const all=new THREE.Group(), metal=painted({metalness:.28,roughness:.42}), iron=matte(0x3f4448,{metalness:.35,roughness:.5}), soot=matte(SOOT), cord=matte(CORD), wood=matte(WOOD);

  // ---- The head ----
  const head=new THREE.Group(), lathe=(line: readonly (readonly [number, number])[],around=36)=>new THREE.LatheGeometry(line.map(([wide,on])=>new THREE.Vector2(wide,on)),around).rotateX(Math.PI/2);
  aim(head,to);
  // Beaten out by hand, so it is nowhere quite round.
  const bowl=lathe(BOWL), at=bowl.attributes.position!;
  for (let i=0;i<at.count;i++) { const dent=1+.028*(noise(9*at.getX(i)+3,9*at.getY(i)+9*at.getZ(i))-.5); at.setXYZ(i,at.getX(i)*dent,at.getY(i)*dent,at.getZ(i)); }
  bowl.computeVertexNormals();
  put(head,aged(bowl,green,3),painted({metalness:.28,roughness:.42,side:THREE.DoubleSide}));
  // Bright inside, where somebody polishes it.
  put(head,lathe(BOWL.map(([wide,on])=>[wide-.03,on+.03] as const)),matte(0xf6dfa4,{side:THREE.DoubleSide,metalness:.15,roughness:.3,emissive:0xffb95a,emissiveIntensity:.16})).castShadow=false;
  // A rolled edge, a hoop where two pieces meet, and the rivets that hold them.
  put(head,aged(new THREE.TorusGeometry(.945,.032,8,40),green*.4,5),metal,0,0,-.235);
  put(head,aged(new THREE.TorusGeometry(.735,.022,6,36),green,6),metal,0,0,-.7);
  for (let i=0;i<20;i++) { const turn=i*Math.PI/10; put(head,new THREE.SphereGeometry(.019,6,5),iron,.955*Math.cos(turn),.955*Math.sin(turn),-.29).castShadow=false; }
  // Ribs, from the fire box to the rim.
  for (let i=0;i<8;i++) {
    const turn=(i+.5)*Math.PI/4;
    put(head,aged(limb(BOWL.map(([wide,on])=>[(wide+.014)*Math.cos(turn),(wide+.014)*Math.sin(turn),on-.012] as [number, number, number]),.019,.013,5,12),green,i),metal).castShadow=false;
  }
  // The fire box, with a door, a chimney with a hat, and a tank of oil under it.
  put(head,new THREE.CylinderGeometry(.2,.22,.42,16).rotateX(Math.PI/2),iron,0,0,-1.2);
  put(head,new THREE.CylinderGeometry(.13,.13,.03,14).rotateX(Math.PI/2),soot,0,0,-1.42);
  put(head,new THREE.TorusGeometry(.13,.014,5,16),iron,0,0,-1.43).castShadow=false;
  put(head,limb([[-.05,.02,-1.44],[0,.05,-1.49],[.05,.02,-1.44]],.011,.011,5,6),matte(0xb0452c)).castShadow=false;
  put(head,new THREE.CylinderGeometry(.075,.09,.36,12),soot,0,.34,-1.2);
  put(head,new THREE.ConeGeometry(.17,.12,14),soot,0,.62,-1.2);
  for (const turn of [0,2.1,4.2]) put(head,new THREE.CylinderGeometry(.008,.008,.09,4),iron,.07*Math.cos(turn),.54,-1.2+.07*Math.sin(turn)).castShadow=false;
  put(head,aged(new THREE.SphereGeometry(.17,16,12).scale(1.25,.85,1),green,9),metal,0,-.34,-1.2);
  put(head,limb([[0,-.2,-1.12],[.02,-.12,-1.02],[0,-.04,-.8],[0,0,-.62]],.014,.012,5,8),metal).castShadow=false;
  // The flame, which is never quite out.
  put(head,new THREE.CylinderGeometry(.05,.07,.12,10),iron,0,-.12,-.58).castShadow=false;
  put(head,new THREE.SphereGeometry(.17,14,12).scale(.72,1.35,.72),matte(0xffedc4,{emissive:0xffc766,emissiveIntensity:2.4}),0,.09,-.58).castShadow=false;
  // The frame of the slats, and the lever that the cord goes to.
  for (const side of [-1,1]) put(head,new THREE.BoxGeometry(.035,1.02,.05),iron,side*(WIDE-.02),0,FRONT).castShadow=false;
  put(head,limb([[WIDE,0,FRONT],[WIDE+.13,-.03,FRONT+.02],[WIDE+.2,-.12,FRONT+.02]],.018,.014,5,6),iron).castShadow=false;
  all.add(head);

  // ---- What holds it up ----
  const yaw=Math.atan2(to.x,to.z), stand=new THREE.Group();
  stand.position.set(LAMP.x,0,LAMP.z);
  stand.rotation.y=yaw;
  // A bent bough takes it by both sides, so that it can be tipped.
  const middle=-.52;
  put(stand,limb([[-1.03,LAMP.high+.06,middle],[-1.02,LAMP.high-.45,middle],[-.62,.52,middle],[0,.38,middle],[.62,.52,middle],[1.02,LAMP.high-.45,middle],[1.03,LAMP.high+.06,middle]],.052,.052,8,30),wood);
  for (const side of [-1,1]) {
    put(stand,new THREE.CylinderGeometry(.05,.05,.2,10).rotateZ(Math.PI/2),iron,side*.95,LAMP.high-.02,middle);
    put(stand,new THREE.TorusGeometry(.085,.02,6,14).rotateY(Math.PI/2),matte(0xb0452c),side*1.08,LAMP.high-.02,middle);
    for (let i=0;i<4;i++) put(stand,new THREE.TorusGeometry(.062,.011,5,12).rotateX(Math.PI/2+.1*side),cord,side*1.026,LAMP.high-.12-.024*i,middle).castShadow=false;
  }
  // Three poles, tied where they cross.
  for (let i=0;i<3;i++) {
    const turn=i*2*Math.PI/3+.35, x=Math.sin(turn), z=Math.cos(turn);
    put(stand,limb([[.78*x,-.12,middle+.78*z],[.36*x+.02,.2,middle+.36*z],[-.05*x,.52,middle-.05*z]],.062,.044,7,9),wood);
    put(stand,lump(.13,i+4,.3,1),matte(0x6d6a63),.72*x,.03,middle+.72*z).scale.y=.55;
  }
  for (let i=0;i<5;i++) put(stand,new THREE.TorusGeometry(.105+.012*(i%2),.013,5,14).rotateX(Math.PI/2+.22*(i%2 ? 1 : -1)),cord,0,.36+.022*i,middle).castShadow=false;
  // A stone on a string, so that the wind does not turn it to somebody else's planet.
  put(stand,limb([[0,.36,middle],[.01,.24,middle],[0,.17,middle]],.009,.009,4,4),cord).castShadow=false;
  put(stand,lump(.09,11,.25,1),matte(0x857f74),0,.1,middle);
  // Whoever polishes it leaves the cloth here.
  const rag=new THREE.PlaneGeometry(.3,.5,6,8), hangs=rag.attributes.position!;
  for (let i=0;i<hangs.count;i++) { const x=hangs.getX(i), y=hangs.getY(i); hangs.setXYZ(i,x*(1-.25*(.25-y)),y,.05*Math.sin(16*x+3*y)*(.6-y)+.03*Math.sin(5*y)); }
  rag.computeVertexNormals();
  put(stand,rag.rotateY(Math.PI/2),matte(cloth,{side:THREE.DoubleSide}),-1.1,LAMP.high-.36,middle).castShadow=false;
  all.add(stand);
  return weld(all);
}

/** Where the cord is tied to the lever, from the middle of the camp. */
export function lever(to: THREE.Vector3): THREE.Vector3 {
  const head=new THREE.Object3D();
  aim(head,to);
  head.updateMatrixWorld(true);
  return head.localToWorld(new THREE.Vector3(WIDE+.2,-.12,FRONT+.02));
}

/** The slats. Shut, they let a little out between them, and `open` turns them all at once. */
export function slats(to: THREE.Vector3) {
  const object=new THREE.Group(), high=2*WIDE/SLATS;
  aim(object,to);
  const shape=(wide: number)=>new THREE.BoxGeometry(wide,high*.94,.014), all=Array.from({length:SLATS},(_,i)=>{
    const y=(i-(SLATS-1)/2)*high, wide=2*Math.sqrt(Math.max(.05,WIDE*WIDE-(Math.abs(y)+high*.3)**2)), slat=put(object,aged(shape(wide),.25,i+20),painted({metalness:.28,roughness:.42}),0,y,FRONT);
    return slat;
  });
  return {object,open(much: number) { for (const slat of all) slat.rotation.x=-.2-1.28*much; }};
}
