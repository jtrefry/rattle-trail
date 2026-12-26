// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A coat that fits. It is the hiker's own shape, a little larger, cut off at the
// neck, the wrists and the hips, with a skirt sewn on below the belt. Every
// corner follows the same bones as the body under it, so it bends where they do.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Pins } from "../limbs.ts";
import { at, LEATHER, made, METAL } from "./stuff.ts";
import { COATS, bent } from "./things.ts";

const V=THREE.Vector3;
const {smoothstep,clamp}=THREE.MathUtils;

/** Which bones pull at a corner, and how hard: four of each. */
export interface Pull { bones: number[]; shares: number[] }
/** One corner of the body, as it stood when it was made. */
interface Corner extends Pull { at: THREE.Vector3; out: THREE.Vector3 }
export interface Body {
  corners: Corner[];
  /** Three corners to a face. */
  faces: number[];
  pins: Pins;
  /** The names of the bones, in the order that `Pull` counts them. */
  names: string[];
  /** The faces of the head and the hair, three corners each. */
  head: THREE.Vector3[];
  female: boolean;
}

/** Read the body of a new hiker, before it has moved. Corners in one place count as one, so that it has no seams. */
export function measure(model: THREE.Object3D,pins: Pins,female: boolean): Body | null {
  let skin: THREE.SkinnedMesh | undefined;
  const head: THREE.Vector3[]=[], up=model.matrixWorld.clone().invert();
  model.traverse(one=>{
    const mesh=one as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh) return;
    if (/body/i.test((mesh.material as THREE.Material).name)) skin=mesh;
    else {
      const spots=Array.from({length:mesh.geometry.attributes.position!.count},(_,i)=>mesh.getVertexPosition(i,new V()).applyMatrix4(mesh.matrixWorld).applyMatrix4(up));
      for (const i of mesh.geometry.index!.array) head.push(spots[i]!);
    }
  });
  if (!skin) return null;
  const names=[...pins.keys()], known=skin.skeleton.bones.map(bone=>Math.max(0,names.indexOf(bone.name.replace(/^Bip01[ _]/,"").replace(/ /g,"_"))));
  const {position,skinIndex,skinWeight}=skin.geometry.attributes, index=skin.geometry.index!, corners: Corner[]=[], places=new Map<string, number>(), which: number[]=[];
  const home=model.matrixWorld.clone().invert().multiply(skin.matrixWorld);
  for (let i=0;i<position!.count;i++) {
    const spot=skin.getVertexPosition(i,new V()).applyMatrix4(home), key=spot.toArray().map(n=>Math.round(n*2000)).join();
    let n=places.get(key);
    if (n===undefined) {
      n=corners.length;
      places.set(key,n);
      corners.push({at:spot,out:new V(),bones:[0,1,2,3].map(k=>known[skinIndex!.getComponent(i,k)]!),shares:[0,1,2,3].map(k=>skinWeight!.getComponent(i,k))});
    }
    which.push(n);
  }
  const faces=Array.from(index.array,i=>which[i]!), a=new V(), b=new V();
  for (let i=0;i<faces.length;i+=3) {
    const [p,q,r]=[0,1,2].map(k=>corners[faces[i+k]!]!) as [Corner, Corner, Corner];
    a.subVectors(q.at,p.at).cross(b.subVectors(r.at,p.at));
    for (const one of [p,q,r]) one.out.add(a);
  }
  for (const one of corners) one.out.normalize();
  return {corners,faces,pins,names,head,female};
}

/** Everything that follows one bone. */
export const follows=(body: Body,...bones: [name: string, share: number][]): Pull=>({bones:[0,1,2,3].map(k=>Math.max(0,body.names.indexOf(bones[k]?.[0] ?? ""))),shares:[0,1,2,3].map(k=>bones[k]?.[1] ?? 0)});
/** Tie every corner of a shape to bones. */
export function tied(shape: THREE.BufferGeometry,pull: (spot: THREE.Vector3) => Pull) {
  const spot=shape.attributes.position!, bones=new Uint16Array(4*spot.count), shares=new Float32Array(4*spot.count), p=new V();
  for (let i=0;i<spot.count;i++) { const one=pull(p.fromBufferAttribute(spot,i)); bones.set(one.bones,4*i); shares.set(one.shares,4*i); }
  shape.setAttribute("skinIndex",new THREE.BufferAttribute(bones,4));
  shape.setAttribute("skinWeight",new THREE.BufferAttribute(shares,4));
  return shape;
}

const HEM=.945;
/** Where its collar and its belt are. */
export const cutOf=({female}: Body)=>({neck:female ? 1.468 : 1.532,back:female ? -.066 : -.018,low:female ? .775 : .765});

export function coat(body: Body,look: string): THREE.BufferGeometry {
  const {of,color,size,trim,trimOf,button}=COATS[look] ?? COATS[""]!, {neck,back,low}=cutOf(body), pin=(name: string)=>new V().setFromMatrixPosition(body.pins.get(name)!);
  const arms=(["L","R"] as const).map(side=>{ const from=pin(side+"_Forearm"), way=pin(side+"_Hand").sub(from), long=way.length(); return {side,from,way:way.normalize(),long}; });
  /** How far along the lower arm a point is, in meters, and which arm it is. */
  const arm=(spot: THREE.Vector3)=>{ const one=arms[spot.x>0 ? 0 : 1]!, by=new V().subVectors(spot,one.from); return {...one,along:Math.abs(spot.x)>Math.abs(one.from.x)-.03 ? by.dot(one.way) : -1}; };
  /** How far inside the coat a point of the body is. Below 0 it stays bare. */
  const inside=(spot: THREE.Vector3)=>{ const {along,long}=arm(spot); return along>0 ? long*.93-along : Math.min(spot.y-HEM,neck-spot.y); };

  const spots: number[]=[], pulls: Pull[]=[];
  const limbs=(["L","R"] as const).map(side=>["_UpperArm","_Forearm","_Hand"].map(name=>pin(side+name))), armed=body.names.map(name=>/Arm|Forearm|Hand/.test(name)), by=new V(), axis=new V();
  const [shoulderWide,elbowWide]=body.female ? [.084,.076] as const : [.104,.09] as const;
  /** A sleeve is wide and even, whatever is under it. */
  const sleeve=(one: Corner)=>{
    const much=one.shares.reduce((sum,share,k)=>sum+(armed[one.bones[k]!] ? share : 0),0), [top,elbow,wrist]=limbs[one.at.x>0 ? 0 : 1]! as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
    if (much<.3) return one;
    const low=Math.abs(one.at.x)>Math.abs(elbow.x), from=low ? elbow : top;
    axis.subVectors(low ? wrist : elbow,from);
    const part=clamp(by.subVectors(one.at,from).dot(axis)/axis.lengthSq(),0,1), wide=low ? elbowWide+(.051-elbowWide)*part : shoulderWide+(elbowWide-shoulderWide)*part;
    by.addScaledVector(axis,-part);
    const far=by.length();
    const even=Math.max(wide,Math.min(far-.006,wide+.004));
    return {...one,at:one.at.clone().addScaledVector(by,(even/far-1)*smoothstep(much,.3,.95))};
  };
  const shell: Corner[]=body.corners.map(one=>sleeve({...one,at:one.at.clone().addScaledVector(one.out,.013+.006*smoothstep(1.12-one.at.y,0,.12))}));
  const push=(one: Corner)=>{ spots.push(...one.at.toArray()); pulls.push(one); };
  for (let i=0;i<body.faces.length;i+=3) {
    // Cut each face where the cloth ends, so that no edge is ragged.
    const ring: Corner[]=[], three=[0,1,2].map(k=>body.faces[i+k]!), deep=three.map(n=>inside(body.corners[n]!.at));
    if (deep.every(n=>n<=0)) continue;
    for (let k=0;k<3;k++) {
      const a=shell[three[k]!]!, b=shell[three[(k+1)%3]!]!, da=deep[k]!, db=deep[(k+1)%3]!;
      if (da>0) ring.push(a);
      if (da>0!==db>0) { const t=da/(da-db); ring.push({...(t<.5 ? a : b),at:a.at.clone().lerp(b.at,t)}); }
    }
    for (let k=1;k<ring.length-1;k++) for (const one of [ring[0]!,ring[k]!,ring[k+1]!]) push(one);
  }
  const cloth=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  cloth.setAttribute("normal",new THREE.Float32BufferAttribute(smoothed(spots),3));
  const top=tied(made([{shape:cloth,of,color,size}]),(()=>{ let n=0; return ()=>pulls[n++]!; })());

  // How far out the body is below the belt, all the way round and all the way down.
  const AROUND=36, ROWS=4, low2=low-.02, torso=shell.filter(one=>arm(one.at).along<0), out=Array.from({length:ROWS+1},()=>new Float32Array(AROUND));
  const measured=(spot: THREE.Vector3)=>{
    const down=(HEM+.012-spot.y)/(HEM+.012-low)*ROWS, n=Math.floor((Math.atan2(spot.x,spot.z)/(2*Math.PI)+1)*AROUND)%AROUND;
    if (spot.y>low2) for (let row=0;row<=ROWS;row++) if (Math.abs(down-row)<1.05) out[row]![n]=Math.max(out[row]![n]!,Math.hypot(spot.x,spot.z));
  };
  const outer=body.corners.map(one=>one.at.clone().multiply(new V(1.06,1,1.06))), between=new V();
  // Along every edge, and not only at its ends, which can be far apart.
  for (let i=0;i<body.faces.length;i++) {
    const a=body.faces[i]!, b=body.faces[i%3===2 ? i-2 : i+1]!;
    if (body.corners[a]!.at.y<low2-.1 || body.corners[a]!.at.y>HEM+.2 || arm(body.corners[a]!.at).along>=0) continue;
    for (const part of [0,.25,.5,.75]) for (const [from,to] of [[shell[a]!.at,shell[b]!.at],[outer[a]!,outer[b]!]] as const) measured(between.lerpVectors(from,to,part));
  }
  // Cloth falls straight, so it is never nearer than it was farther up, and it has no dents.
  for (const [row,ring] of out.entries()) {
    const wide=Array.from(ring,(_,n)=>Math.max(ring[n]!,ring[(n+1)%AROUND]!,ring[(n+AROUND-1)%AROUND]!));
    for (let n=0;n<AROUND;n++) ring[n]=Math.max((wide[n]!*2+wide[(n+1)%AROUND]!+wide[(n+AROUND-1)%AROUND]!)/4,row ? out[row-1]![n]!*1.03 : .12);
  }
  /** How far out the coat is there. `down` is from the belt, at 0, to the hem, at 1. */
  const edge=(turn: number,down: number)=>{
    const n=((turn/(2*Math.PI)+2)*AROUND-.5)%AROUND, i=Math.floor(n), f=n-i, row=Math.min(ROWS-1,Math.floor(down*ROWS)), g=down*ROWS-row;
    const on=(ring: Float32Array)=>ring[i%AROUND]!*(1-f)+ring[(i+1)%AROUND]!*f;
    return on(out[row]!)*(1-g)+on(out[row+1]!)*g+.004+down*(.012+.006*Math.sin(turn*9)+.004*Math.sin(turn*5+1));
  };
  /** The skirt goes with the hips, and lower down with the legs under it. */
  const swings=(spot: THREE.Vector3)=>{ const down=smoothstep(HEM-spot.y,0,HEM-low), left=smoothstep(spot.x,-.07,.07), much=.62*down; return follows(body,["Pelvis",1-much],["L_Thigh",much*left],["R_Thigh",much*(1-left)]); };
  const skirt=(inner: number)=>{
    const rows=ROWS, round=72, at3: number[]=[], faces: number[]=[];
    for (let row=0;row<=rows;row++) for (let i=0;i<=round;i++) {
      const down=row/rows, turn=2*Math.PI*i/round, r=edge(turn,down)-inner;
      at3.push(r*Math.sin(turn),HEM+.012-(HEM+.012-low)*down,r*Math.cos(turn));
      if (row<rows && i<round) { const p=row*(round+1)+i; faces.push(...(inner ? [p,p+1,p+round+1, p+1,p+round+2,p+round+1] : [p,p+round+1,p+1, p+1,p+round+1,p+round+2])); }
    }
    const shape=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(at3,3));
    shape.setIndex(faces);
    shape.computeVertexNormals();
    return shape;
  };
  const rim=(down: number,more: number,thick: number,steps: number,round: number)=>bent(Array.from({length:steps/2},(_,i)=>{ const turn=4*Math.PI*i/steps, r=edge(turn,down)+more; return [r*Math.sin(turn),HEM+.012-(HEM+.012-low)*down,r*Math.cos(turn)]; }),thick,{steps,round,closed:true});
  const belt=rim(0,.004,.0085,48,5), wide=belt.attributes.position!, waist=HEM+.012;
  for (let i=0;i<wide.count;i++) wide.setY(i,waist+(wide.getY(i)-waist)*2.1);
  const front=(y: number,x=0)=>{ let near=shell[0]!, most=-Infinity; for (const one of torso) { const by=one.at.z-6*Math.abs(one.at.y-y)-4*Math.abs(one.at.x-x); if (by>most) { most=by; near=one; } } return near; };
  const below=tied(made([
    {shape:skirt(0),of,color,size},{shape:skirt(.012),of:trimOf,color:new THREE.Color(trim).multiplyScalar(.55),size:.12},{shape:rim(1,-.004,.0075,72,5),of:trimOf,color:trim,size:.07},
    {shape:belt,of:LEATHER,color:0x553524,size:.11},{shape:at(new THREE.TorusGeometry(.021,.0042,4,4),0,waist,edge(0,0)+.013,[0,0,Math.PI/4],[1.15,.95,1]),of:METAL,color:0xd2a55c},
  ]),swings);

  // The collar stands up round the neck, over whatever collar is there, and is open in front.
  const ruff=Array.from({length:13},(_,i)=>{
    const turn=(i/6-1)*2.72, x=-Math.sin(turn), z=-Math.cos(turn);
    let far=.06;
    for (const {at:spot} of shell) if (Math.abs(spot.y-neck)<.03 && Math.abs(spot.x)<.16) { const deep=spot.z-back, out=spot.x*x+deep*z; if (out>far && out<.13 && Math.abs(spot.x*z-deep*x)<.035) far=out; }
    return {x,z,far,low:Math.abs(turn)};
  });
  const collar=bent(ruff.map(({x,z,low},i)=>{ const far=(ruff[Math.max(0,i-1)]!.far+ruff[i]!.far+ruff[Math.min(12,i+1)]!.far)/3; return [x*(far+.004),neck+.03-.05*smoothstep(low,.6,2.72),back+z*(far+.004)]; }),.0135,{steps:30,round:8});
  // Taller than it is thick, and leaning out.
  const stands=collar.attributes.position!, mid=new V();
  for (let i=0;i<stands.count;i++) {
    const ringAt=Math.floor(i/9)*9;
    mid.set(0,0,0);
    for (let k=0;k<8;k++) mid.add(by.fromBufferAttribute(stands,ringAt+k));
    mid.divideScalar(8);
    const tall=stands.getY(i)-mid.y;
    stands.setXYZ(i,stands.getX(i)+(mid.x)*tall*4,mid.y+tall*2.1,stands.getZ(i)+(mid.z-back)*tall*4);
  }
  collar.computeVertexNormals();
  const high=tied(made([{shape:collar,of:trimOf,color:trim,size:.09}]),()=>follows(body,["Neck",.4],["Spine2",.6]));

  const cuffs=arms.map(({side,from,way,long})=>{
    const cuff=new THREE.TorusGeometry(.04,.0125,6,14);
    cuff.applyMatrix4(new THREE.Matrix4().compose(from.clone().addScaledVector(way,long*.915),new THREE.Quaternion().setFromUnitVectors(new V(0,0,1),way),new V(1,1,1.5)));
    return tied(made([{shape:cuff,of:trimOf,color:trim,size:.09}]),()=>follows(body,[side+"_Forearm",1]));
  });

  // It is buttoned down the front, on a band of the same cloth.
  const TALL=.022, last=Math.floor((neck-.075-HEM)/TALL), closed: THREE.BufferGeometry[]=[];
  const rise=Array.from({length:last+1},(_,i)=>Math.max(...torso.filter(({at:spot})=>Math.abs(spot.x-.01)<.045 && Math.abs(spot.y-HEM-.01-TALL*i)<.075).map(one=>one.at.z)));
  const ahead=(y: number)=>{ const n=clamp((y-HEM-.01)/TALL,0,last), i=Math.min(last-1,Math.floor(n)); return rise[i]!+(rise[i+1]!-rise[i]!)*(n-i); };
  const band=bent(rise.map((z,i)=>[.012,HEM+.01+TALL*i,z+.004]),.0045,{steps:22,round:6}), flat=band.attributes.position!;
  for (let i=0;i<flat.count;i++) flat.setX(i,.012+(flat.getX(i)-.012)*4.2);
  closed.push(tied(made([{shape:band,of,color:new THREE.Color(color).multiplyScalar(.82),size}]),spot=>front(spot.y)));
  for (let i=0;i<5;i++) {
    const y=HEM+.055+(neck-.15-HEM)*i/4, one=front(y);
    closed.push(tied(made([{shape:at(new THREE.CylinderGeometry(.0095,.0105,.005,10),.012,y,ahead(y)+.0105,[Math.PI/2,0,0]),of:LEATHER,color:button,size:.06}]),()=>one));
  }
  return mergeGeometries([top,below,high,...cuffs,...closed]);
}

/** Which way each corner of loose faces looks, if those in one place are the same corner. */
function smoothed(spots: number[]): number[] {
  const sums=new Map<string, THREE.Vector3>(), key=(i: number)=>[0,1,2].map(k=>Math.round(spots[i+k]!*4000)).join(), a=new V(), b=new V(), c=new V();
  for (let i=0;i<spots.length;i+=9) {
    a.fromArray(spots,i); b.fromArray(spots,i+3).sub(a); c.fromArray(spots,i+6).sub(a); b.cross(c);
    for (const k of [0,3,6]) { const name=key(i+k), sum=sums.get(name); if (sum) sum.add(b); else sums.set(name,b.clone()); }
  }
  return Array.from({length:spots.length/3},(_,i)=>sums.get(key(3*i))!.clone().normalize().toArray()).flat();
}
