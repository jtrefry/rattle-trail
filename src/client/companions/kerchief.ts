// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The kerchief around Noodle's neck. No snake of the wild wears one, so even
// from behind, and without any color, nobody takes this snake for one that bites.
import * as THREE from "three";
import type { SnakeRig } from "../animal.ts";

/** Where on the snake it sits, in lengths of the snake from its nose. */
const AT=.082;
const RED=new THREE.Color(0xc2302b), WHITE=new THREE.Color(0xf7efe0);
/** How thick the neck is under it, in the same measure as all of it: half of the snake's body where it is widest. */
const NECK=.4;

/** All of it is one piece of cloth: `x` to the side, `y` up from the middle of the neck, and `z` toward the head. */
function cloth() {
  const spots: number[]=[], paint: number[]=[], faces: number[]=[];
  const put=(x: number,y: number,z: number,color: THREE.Color)=>{ spots.push(x,y,z); paint.push(color.r,color.g,color.b); };
  function sheet(rows: readonly number[],across: readonly number[],color: THREE.Color,at: (u: number,v: number) => [number, number, number]) {
    const first=spots.length/3, wide=across.length;
    for (const u of rows) for (const v of across) put(...at(u,v),color);
    for (let i=1;i<rows.length;i++) for (let j=1;j<wide;j++) {
      const b=first+i*wide+j, a=b-wide;
      faces.push(a-1,b-1,a,a,b-1,b);
    }
  }
  const even=(many: number,from=0,to=1)=>Array.from({length:many+1},(_,i)=>from+(to-from)*i/many);
  // Rolled around the neck.
  sheet(even(6),even(18),RED,(u,v)=>{
    const turn=v*2*Math.PI, roll=(u-.5)*Math.PI, out=NECK+.05+.17*Math.cos(roll);
    return [out*Math.sin(turn),out*Math.cos(turn),.24*Math.sin(roll)];
  });
  /** The corner that lies on its back. `u` goes from the neck to the tip, and `v` from -1 to 1 across. `over` is for what is sewn on it. */
  const flap=(over: number)=>(u: number,v: number): [number, number, number]=>{
    const x=v*(.06+1.42*(1-u)), falls=.36*x*x;
    // It has two soft folds, and stands clear of the back behind it.
    return [x,NECK+.2+.3*u+.05*Math.sin(v*6.5)*(1-u)-falls*(1-.3*u)+over,-.1-2.35*u];
  };
  sheet(even(8),even(10,-1),RED,flap(0));
  // Its white hem.
  for (const side of [-1,1]) sheet(even(8),[side,side*.86],WHITE,(u,v)=>flap(.02)(u,side*Math.max(Math.abs(v)-(Math.abs(v)<1 ? .1*u : 0),.2)));
  const dot=(u: number,v: number)=>{
    const [x,,z]=flap(0)(u,v), first=spots.length/3;
    for (let i=0;i<=10;i++) {
      const turn=i*Math.PI/5, out=i ? .15 : 0, at=(-.1-(z+out*Math.cos(turn)))/2.35;
      put(...flap(.025)(at,(x+out*Math.sin(turn))/(.06+1.42*(1-at))),WHITE);
      if (i>1) faces.push(first,first+i-1,first+i);
    }
    faces.push(first,first+10,first+1);
  };
  for (const [u,v] of [[.17,0],[.2,-.55],[.2,.55],[.45,-.32],[.45,.32],[.68,0]] as const) dot(u,v);
  // The two ends of the knot under its chin, which show from the front.
  for (const side of [-1,1]) sheet(even(4),even(3,-1),RED,(u,v)=>[side*(.1+u*.8),-NECK-.12-.2*u+.06*Math.sin(u*5),.2+v*(.08+.24*u)]);
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("color",new THREE.Float32BufferAttribute(paint,3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

let shape: THREE.BufferGeometry | null=null;
const cotton=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.85});
const across=new THREE.Vector3(), up=new THREE.Vector3(), along=new THREE.Vector3(), basis=new THREE.Matrix4();

/** Tie one on. Call `follow` whenever the snake has moved. */
export function kerchief() {
  const object=new THREE.Mesh(shape??=cloth(),cotton);
  object.castShadow=true;
  return {object,follow({px,py,pz,nx,ny,nz,sig,TL,hwMax}: SnakeRig) {
    let i=1;
    while (i<sig.length-2 && sig[i]!<AT*TL) i++;
    along.set(px[i-1]!-px[i+1]!,py[i-1]!-py[i+1]!,pz[i-1]!-pz[i+1]!).normalize();
    across.set(nx[i]!,ny[i]!,nz[i]!).cross(along).normalize();
    up.crossVectors(along,across);
    object.quaternion.setFromRotationMatrix(basis.makeBasis(across,up,along));
    object.position.set(px[i]!,py[i]!,pz[i]!);
    object.scale.setScalar(hwMax);
  }};
}
