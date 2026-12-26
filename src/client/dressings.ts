// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The four medicines, as they look on somebody and in somebody's hand: a
// bandage, a tin of white salve, a red cloth, and a pouch of leaves.
import * as THREE from "three";
import type { Limbs } from "./limbs.ts";
import { hang, pinned } from "./limbs.ts";
import { biteSpot } from "./marks.ts";
import { drawOn } from "./draw-on.ts";

/** A picture made here, once. */
function woven(wide: number,high: number,draw: (pen: CanvasRenderingContext2D) => void) {
  let made: THREE.CanvasTexture | null=null;
  return ()=>{
    if (made) return made;
    const canvas=document.createElement("canvas");
    canvas.width=wide; canvas.height=high;
    draw(drawOn(canvas));
    made=new THREE.CanvasTexture(canvas);
    made.colorSpace=THREE.SRGBColorSpace;
    made.wrapS=made.wrapT=THREE.RepeatWrapping;
    made.anisotropy=4;
    return made;
  };
}
/** Threads over and under each other. */
const threads=(pen: CanvasRenderingContext2D,size: number,step: number,light: string,dark: string)=>{
  for (let y=0;y<size;y+=step) for (let x=0;x<size;x+=step) {
    pen.fillStyle=(x/step+y/step)%2 ? light : dark;
    pen.fillRect(x,y,step-1,step-1);
  }
};
const gauze=woven(128,128,pen=>{ pen.fillStyle="#cbbf9f"; pen.fillRect(0,0,128,128); threads(pen,128,8,"#f3ead2","#e2d6b8"); });
const wool=woven(128,128,pen=>{
  pen.fillStyle="#5d1410"; pen.fillRect(0,0,128,128);
  // Knitted: each stitch is a small V.
  pen.lineWidth=6; pen.lineCap="round";
  for (let y=-8;y<136;y+=11) for (let x=0;x<136;x+=16) {
    pen.strokeStyle=(x/16+Math.round(y/11))%5 ? "#a3261c" : "#b8431f";
    pen.beginPath(); pen.moveTo(x-6,y); pen.lineTo(x,y+9); pen.lineTo(x+6,y); pen.stroke();
  }
});
const cloth=(map: THREE.Texture,more: THREE.MeshStandardMaterialParameters={})=>new THREE.MeshStandardMaterial({map,roughness:.95,side:THREE.DoubleSide,...more});
let looks: { gauze: THREE.Material; wool: THREE.Material; leather: THREE.Material; leaf: THREE.Material; tin: THREE.Material; salve: THREE.Material } | null=null;
const look=()=>looks??={
  gauze:cloth(gauze()),
  // It stays warm, so it is never quite dark.
  wool:cloth(wool(),{emissive:0xff4a18,emissiveMap:wool(),emissiveIntensity:.15}),
  leather:new THREE.MeshStandardMaterial({color:0x6d4a2c,roughness:.8}),
  leaf:new THREE.MeshStandardMaterial({color:0x6fae52,roughness:.6,side:THREE.DoubleSide}),
  tin:new THREE.MeshStandardMaterial({color:0xc9a44c,roughness:.35,metalness:.7}),
  salve:new THREE.MeshStandardMaterial({color:0xf4f3ea,roughness:.5}),
};

function part(to: THREE.Object3D,shape: THREE.BufferGeometry,material: THREE.Material,x=0,y=0,z=0) {
  const mesh=new THREE.Mesh(shape,material);
  mesh.position.set(x,y,z);
  mesh.castShadow=mesh.receiveShadow=true;
  to.add(mesh);
  return mesh;
}

/** A band around the y axis: `at` gives how far out it is, for a turn from 0 to 1 and a height from 0 to 1. */
function band(high: number,turns: number,at: (turn: number,up: number) => [x: number, y: number, z: number],across=1,rows=4,around=40) {
  const shape=new THREE.PlaneGeometry(1,1,Math.round(around*turns),rows), spot=shape.attributes.position!, uv=shape.attributes.uv!;
  for (let i=0;i<spot.count;i++) {
    const t=uv.getX(i), up=uv.getY(i);
    spot.setXYZ(i,...at(t*turns,up));
    uv.setXY(i,t*turns*5*across,up*high*28*across);
  }
  shape.computeVertexNormals();
  return shape;
}

/** Three turns around the calf, and a knot. */
function bandage() {
  const object=new THREE.Group();
  const wide=(up: number)=>.0625+.006*Math.sin(up*Math.PI);
  part(object,band(.13,3,(turn,up)=>{
    const a=turn*2*Math.PI, y=-.06+.042*turn+.05*(up-.5), out=wide(.5+y*3)+.0025*turn+.0025*Math.sin(a*3+turn);
    return [Math.sin(a)*out,y,Math.cos(a)*out*1.08];
  }),look().gauze);
  const knot=part(object,new THREE.SphereGeometry(.016,10,8),look().gauze,-.071,.012,.012);
  knot.scale.set(.7,1,1);
  for (const [turn,long] of [[.5,.075],[-.35,.06]] as const) {
    const end=part(object,new THREE.PlaneGeometry(.02,long,1,3),look().gauze,-.077,.01-long*.42,.014+turn*.045);
    end.rotation.set(turn*.9,-Math.PI/2,0,"YXZ");
  }
  return object;
}

/** A thick red scarf, with its ends down the chest. */
function scarf(neck: number) {
  const object=new THREE.Group();
  for (const [y,out,fat,tip] of [[-.008,.082,.036,.30],[.026,.074,.031,.22]] as const) {
    const shape=new THREE.TorusGeometry(out,fat,12,40), spot=shape.attributes.position!, uv=shape.attributes.uv!;
    for (let i=0;i<spot.count;i++) {
      const a=Math.atan2(spot.getY(i),spot.getX(i));
      const fold=1+.09*Math.sin(a*5+y*90)+.05*Math.sin(a*11);
      spot.setXYZ(i,spot.getX(i)*fold,spot.getY(i)*fold*1.04,spot.getZ(i)*(1+.12*Math.sin(a*4)));
      uv.setXY(i,uv.getX(i)*7,uv.getY(i)*3);
    }
    shape.computeVertexNormals();
    const ring=part(object,shape,look().wool,0,y+neck,0);
    ring.rotation.set(Math.PI/2+tip,0,0);
  }
  for (const [x,long,turn] of [[.034,.20,.08],[-.03,.15,-.10]] as const) {
    const end=new THREE.Group();
    end.position.set(x,neck-.03,.106);
    end.rotation.set(-.12,0,turn);
    const shape=new THREE.PlaneGeometry(.075,long,4,8), spot=shape.attributes.position!, uv=shape.attributes.uv!;
    for (let i=0;i<spot.count;i++) {
      const down=.5-spot.getY(i)/long;
      spot.setXYZ(i,spot.getX(i)*(1+.12*down),spot.getY(i)-long/2,.022*Math.cos(spot.getX(i)*52)+.052*Math.sin(down*2.2));
      uv.setXY(i,uv.getX(i)*1.6,uv.getY(i)*long*22);
    }
    shape.computeVertexNormals();
    part(end,shape,look().wool);
    for (let i=0;i<6;i++) part(end,new THREE.CylinderGeometry(.0035,.002,.035,5),look().wool,-.036+i*.0145,-long-.014,.02+.004*(i%2));
    object.add(end);
  }
  return object;
}

const blade=()=>{
  const shape=new THREE.PlaneGeometry(.028,.085,2,6), spot=shape.attributes.position!;
  for (let i=0;i<spot.count;i++) {
    const up=spot.getY(i)/.085+.5;
    spot.setXYZ(i,spot.getX(i)*Math.sin(Math.PI*Math.min(1,up*.86+.12)),spot.getY(i)+.0425,.018*up*up-Math.abs(spot.getX(i))*.3);
  }
  shape.computeVertexNormals();
  return shape;
};
/** A leather bag with leaves out of the top. */
function pouch(size=1) {
  const object=new THREE.Group();
  const bag=part(object,new THREE.LatheGeometry([[0,-.055],[.028,-.053],[.042,-.032],[.041,-.008],[.024,.012],[.031,.026]].map(([x,y])=>new THREE.Vector2(x,y)),18),look().leather);
  bag.scale.z=.72;
  const cord=part(object,new THREE.TorusGeometry(.0245,.0035,6,20),look().gauze,0,.012,0);
  cord.rotation.x=Math.PI/2; cord.scale.y=.74;
  for (let i=0;i<7;i++) {
    const leaf=part(object,blade(),look().leaf,Math.sin(i*2.4)*.013,.012,Math.cos(i*2.4)*.009);
    leaf.rotation.set(.35*Math.cos(i*2.4),i*2.4,-.5*Math.sin(i*2.4));
    leaf.scale.setScalar(.8+.09*(i%4));
  }
  object.scale.setScalar(size);
  return object;
}

/** The pouch hangs on a cord, just below the mouth, where every breath goes past it. */
function worn(neck: THREE.Vector3,chest: THREE.Vector3) {
  const object=new THREE.Group(), bag=pouch(1.15);
  bag.position.copy(chest);
  object.add(bag);
  const path=new THREE.CatmullRomCurve3([[0,.012,-.075],[.072,.0,-.03],[.07,-.035,.04],[0,NaN,NaN],[-.07,-.035,.04],[-.072,0,-.03]].map(([x,y,z])=>
    Number.isNaN(y!) ? chest.clone().add(new THREE.Vector3(0,.02,-.002)) : new THREE.Vector3(x,neck.y+y!,neck.z+z!)),true);
  part(object,new THREE.TubeGeometry(path,48,.0032,5,true),look().leather);
  return object;
}

/** A flat tin with its lid off. */
function tin() {
  const object=new THREE.Group();
  part(object,new THREE.CylinderGeometry(.036,.036,.017,28,1,true),look().tin);
  part(object,new THREE.CylinderGeometry(.036,.036,.003,28),look().tin,0,-.008,0);
  part(object,new THREE.CylinderGeometry(.034,.034,.004,28),look().salve,0,.004,0);
  return object;
}
/** A roll of bandage, with a loose end. */
function roll() {
  const object=new THREE.Group();
  part(object,new THREE.CylinderGeometry(.03,.03,.055,22),look().gauze).rotation.z=Math.PI/2;
  part(object,new THREE.PlaneGeometry(.055,.12,1,3),look().gauze,0,-.065,.029).rotation.x=.08;
  return object;
}
/** The red cloth, folded. */
function folded() {
  const object=new THREE.Group();
  for (let i=0;i<4;i++) {
    const fold=part(object,new THREE.CapsuleGeometry(.014,.075,4,10),look().wool,0,-.02+i*.019,.004*(i%2));
    fold.rotation.set(0,0,Math.PI/2); fold.scale.z=2.3;
  }
  return object;
}

/** What somebody has in their hand while they treat a hiker. The palm looks along +y. */
export const inHand=(what: string)=>what==="salve" ? tin() : what==="wrap" ? folded() : what==="breath" ? pouch() : roll();

/** Put a medicine on a body, to stay there for a while. `left` is for a second bite. */
export function putOn(body: Limbs,what: string): THREE.Object3D | null {
  const neck=pinned(body,"Neck"), object=what==="antivenom" ? bandage() : what==="wrap" ? scarf(0) : what==="breath" ? null : undefined;
  if (object===undefined) return null;
  if (what==="antivenom") {
    const spot=biteSpot(body), calf=pinned(body,"R_Calf"), foot=pinned(body,"R_Foot");
    const t=(calf.y-spot.y)/(calf.y-foot.y);
    object!.position.copy(calf.lerp(foot,t)).add(new THREE.Vector3(-.002,0,-.012));
    return hang(body,"R_Calf",object!) ? object : null;
  }
  if (what==="wrap") {
    object!.position.copy(neck).add(new THREE.Vector3(0,.012,.012));
    return hang(body,"Spine2",object!) ? object : null;
  }
  const chest=new THREE.Vector3(0,neck.y-.115,neck.z+.155), whole=worn(neck,chest);
  return hang(body,"Spine2",whole) ? whole : null;
}
