// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mulberry32 } from "./maps.ts";

type Spot = [x: number, y: number, z: number];
type Station = [x: number, y: number, z: number, rx: number, ry: number];

const { sin, cos, abs, PI } = Math;
const tau = 2*PI;
const { smoothstep, lerp } = THREE.MathUtils;

// A single sheet of overlapping scales wraps from belly to back to belly.
// The bands follow the spine even when the tail curls away from the torso.
function hide() {
  const w=512, h=1024, pixels=new Uint8ClampedArray(4*w*h);
  const rand=mulberry32(72);
  const grain=Float32Array.from({length:4096},()=>rand()-.5);
  for (let j=0;j<h;j++) {
    const v=j/h;
    for (let i=0;i<w;i++) {
      const a=abs(i/w-.5)*tau;
      const arc=a*96/tau+1.4*sin(29*v+2*a)+.34*sin(16*a-52*v);
      const band=j/7+.9*sin(a*3+v*18)+.23*sin(a*12+v*46);
      const row=Math.floor(band), col=arc+(row&1)*.5;
      const tint=grain[(row*64+Math.floor(col))&4095]!;
      const dx=(col-Math.floor(col))*2-1, dy=(band-row)*2-1;
      const edge=smoothstep(dx*dx+(dy+.33*dx*dx)**2,.65,1.45);
      const ridge=1-smoothstep(abs(dx),0,.48);
      const arch=sin(v*72+2.8*a+sin(v*37)+.5*sin(17*a)+tint*.9);
      const bar=smoothstep(arch,.04,.74)*smoothstep(v,.10,.22);
      const stripe=1-smoothstep(abs(a-1.09-.065*sin(43*v)),.055,.18);
      const flank=smoothstep(a,1.17,1.42)*(1-smoothstep(a,1.63,1.86));
      const belly=smoothstep(a,1.65,2.56);
      const value=22*sin(3*a+v*12)+tint*54+33*(rand()-.5)-32*edge+13*ridge-47*bar;
      const l=value+stripe*53-flank*35;
      const p=(j*w+i)*4;
      pixels[p]=lerp(134+l,210+value*.3,belly);
      pixels[p+1]=lerp(112+l*.94,192+value*.3,belly);
      pixels[p+2]=lerp(74+l*.78+flank*22,152+value*.4,belly);
      pixels[p+3]=255;
    }
  }
  const map=new THREE.DataTexture(new Uint8Array(pixels.buffer),w,h);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.00035,roughness:.72});
}

// Stations in millimeters, ordered from nose to tail. Sweep the cross
// sections normal to the curved centerline so the tip tapers continuously.
function loft(stations: Station[],start: number,end: number) {
  const curve=new THREE.CatmullRomCurve3(stations.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
  const widths=new THREE.CatmullRomCurve3(stations.map(([,,,rx,ry],i)=>new THREE.Vector3(rx,ry,i)),false,"catmullrom");
  const rows=(stations.length-1)*6, cols=48;
  const shape=new THREE.PlaneGeometry(1,1,cols,rows);
  const {position,uv}=shape.attributes as Record<"position" | "uv", THREE.BufferAttribute>;
  for (let j=0;j<=rows;j++) {
    const t=j/rows, p=curve.getPoint(t), tangent=curve.getTangent(t);
    const r=widths.getPoint(t);
    const side=new THREE.Vector3(-tangent.z,0,tangent.x).normalize();
    const up=side.clone().cross(tangent);
    for (let i=0;i<=cols;i++) {
      const k=j*(cols+1)+i, angle=(i/cols-.5)*tau;
      const v=p.clone().addScaledVector(side,r.x*sin(angle)).addScaledVector(up,r.y*cos(angle));
      position.setXYZ(k,v.x,v.y,v.z);
      uv.setXY(k,i/cols,lerp(start,end,t));
    }
  }
  // The rows run toward -Z, reversing the flat grid winding.
  shape.index!.array.reverse();
  shape.computeVertexNormals();
  return shape;
}

function limb(points: Spot[],radii: number[],segments=16) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const geometry=new THREE.TubeGeometry(curve,segments,1,9,false);
  const {position,uv}=geometry.attributes as Record<"position" | "uv", THREE.BufferAttribute>;
  for (let i=0;i<=segments;i++) {
    const t=i/segments, center=curve.getPointAt(t), f=t*(radii.length-1);
    const a=Math.min(radii.length-2,Math.floor(f));
    const radius=lerp(radii[a]!,radii[a+1]!,f-a);
    for (let j=0;j<=9;j++) {
      const k=i*10+j;
      const point=new THREE.Vector3().fromBufferAttribute(position,k).sub(center).multiplyScalar(radius).add(center);
      position.setXYZ(k,point.x,point.y,point.z);
      uv.setXY(k,.32+j*.038,.2+.19*t);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

function sculpt() {
  const skin=hide();
  const root=new THREE.Group();
  root.name="fence-lizard";
  root.scale.setScalar(.001);
  const dark=new THREE.MeshStandardMaterial({color:0x21180f,roughness:.65});
  const pupil=new THREE.MeshStandardMaterial({color:0x0d0907,roughness:.09});
  const amber=new THREE.MeshStandardMaterial({color:0xb78a42,roughness:.24});
  const glint=new THREE.MeshBasicMaterial({color:0xffeed5});
  function add(group: THREE.Object3D,geometry: THREE.BufferGeometry,material: THREE.Material,name: string) {
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=name;
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
    return mesh;
  }
  const shadow=add(root,new THREE.PlaneGeometry(118,182),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:"varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 st; void main(){gl_FragColor=vec4(.025,.016,.009,.79*(1.-smoothstep(.04,.5,length(st-.5))));}"
  }),"contact");
  shadow.rotation.x=-Math.PI/2;
  shadow.castShadow=false;
  shadow.position.z=-4;
  const torso=loft([
    [0,21,41,9,8],[0,20,33,13,11],[-1,17,21,17,14],[-2,16,8,19,14],
    [-2,15,-12,20,13],[1,14,-30,17,12],[4,13,-43,14,11],[7,12,-52,10,9]
  ],.14,.52);
  add(root,torso,skin,"body");
  const tail=loft([[0,0,3,10.8,9.7],[4,-1,-10,9,8],[9,-3,-26,7.4,7],
    [10,-5,-48,6.3,6],[-1,-7,-71,5,4.8],[-21,-8,-91,4,3.8],[-47,-9,-105,3,2.8],
    [-65,-10,-120,2,1.8],[-68,-11,-138,1.1,1],[-63,-11.7,-150,.15,.15]],.51,1);
  add(root,tail,skin,"tail").position.set(7,12,-52);
  const head=new THREE.Group();
  head.name="head";
  root.add(head);
  head.position.set(0,21,34);
  add(head,loft([[0,7,36,.45,.6],[0,7,35,4,3],[0,7,31,8,5.5],[0,8,24,12,8],
    [0,8,17,15,10.8],[0,6,9,16,11.6],[0,2,3,13,10],[0,0,-3,11,8]],0,.159),skin,"skull");
  const legs: THREE.BufferGeometry[]=[], claws: THREE.BufferGeometry[]=[];
  for (const side of [-1,1]) {
    const oval=(material: THREE.Material,x: number,y: number,z: number,rx: number,ry: number,rz: number,name: string)=>{
      const mesh=add(head,new THREE.SphereGeometry(1,18,12),material,name);
      mesh.position.set(x*side,y,z);
      mesh.scale.set(rx,ry,rz);
      mesh.rotation.y=-side*.26;
      return mesh;
    };
    oval(dark,14.5,10,18,2.4,3.9,4.7,"socket");
    oval(amber,15.7,10,18,1.7,3.1,3.2,"iris");
    oval(pupil,16.9,10,18,.96,2.23,2.28,"pupil");
    oval(glint,17.7,11,18.5,.21,.53,.52,"reflection");
    oval(dark,15.65,6,8,.64,2.5,1.8,"ear");
    oval(dark,7.7,9,31,.64,.85,1.1,"nostril");
    const mirror=(points: Spot[])=>points.map(([x,y,z]): Spot=>[side*x,y,z]);
    add(head,limb(mirror([[.1,6,35.9],[6,5.5,33.5],[11,4.5,26],[14.2,4,18],[15.7,3.7,10]]),
      [.24,.48,.53,.5,.08]),dark,"jaw");
    add(head,limb(mirror([[11,12,24],[14.9,13.5,19],[15.3,13,15],[13.4,11,10]]),
      [1,1.6,1.4,.35]),skin,"brow");
    for (const hind of [false,true]) {
      const dz=side*(hind ? 5 : -4);
      const z=(hind ? -45 : 22)+dz;
      const foot=hind ? 44 : 33;
      const chain: Spot[]=hind ? [[8,13,-39],[24,15,-33],[35,14,-25],[39,8,-36],[foot,3,-45]]
        : [[10,19,26],[20,16,18],[26,13,10],[30,7,15],[foot,3,22]];
      legs.push(limb(mirror(chain.map(([x,y,v]): Spot=>[x,y,v+dz])),hind ? [7,9,6.5,5.3,3.2] : [5,6,4.4,3.9,2.8]));
      legs.push(limb(mirror([[foot,3,z],[foot+2,2.4,z+3],[foot+3,2,z+6]]),[3,3.8,2.4],8));
      for (let toe=0;toe<5;toe++) {
        const angle=(toe-2)*.52+(hind ? .84 : .24);
        const len=(hind ? [7,11,15,18,9] : [5,9,12,11,7])[toe]!;
        const tip=(r: number,y: number): Spot=>[foot+2+sin(angle)*r,y,z+4+cos(angle)*r];
        legs.push(limb(mirror([tip(1,2),tip(len*.54,1.35),tip(len*.78,1.6),tip(len,1.05)]),[1.22,.88,.85,.55],8));
        claws.push(limb(mirror([tip(len-.2,1),tip(len+.8,.9),tip(len+1.8,.22)]),[.6,.42,.04],4));
      }
    }
  }
  add(root,mergeGeometries(legs),skin,"legs");
  add(root,mergeGeometries(claws),dark,"claws");
  return root;
}

let model: THREE.Group | undefined;
export function makeLizard() {
  model ||= sculpt();
  const group=model.clone();
  const body=group.getObjectByName("body")!, head=group.getObjectByName("head")!, tail=group.getObjectByName("tail")!;
  group.userData.pose = (time: number)=>{
    body.scale.y=1+.018*sin(time*3.3);
    head.rotation.y=.24*Math.tanh(4*sin(.84*time))+.055*sin(5*time);
    head.rotation.x=-.055+.05*sin(time*1.6);
    tail.rotation.y=.038*sin(time*1.9);
  };
  return group;
}
