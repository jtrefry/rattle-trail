// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { fissures } from "../passages.ts";
import { heights } from "./high-country.ts";
import { CELL, tunnelOpen, cavePoint, mineBlocked, mineFloor } from "../mines.ts";
import { makeFlame } from "./flame.ts";
import { mulberry32 } from "./maps.ts";
import type { WorldMaps } from "./maps.ts";
import { weld } from "./worlds/props.ts";
import { stillWater } from "./worlds/valley/stillwater.ts";
import type { Lamp } from "./high-country.ts";
import type { Cell, Mine } from "../mines.ts";

export type BuiltMine = ReturnType<typeof buildMine>;

export function torchModel() {
  const parts = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.033,0.021,0.65,18),
    new THREE.MeshStandardMaterial({color:0x2b160c,roughness:0.94}));
  parts.add(handle);
  const cold = [0x190f08,0x120a06].map(color=>new THREE.MeshStandardMaterial({color,roughness:1}));
  for (let i=0;i<14;i++) {
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.037+i*0.0015,0.011,7,22), i<10 ? cold[i%2]! :
      new THREE.MeshStandardMaterial({color:i%2 ? 0x120a06 : 0x190f08,roughness:1,emissive:0xff4606,emissiveIntensity:(i-9)*0.22}));
    cord.position.y = 0.195+0.014*i;
    cord.rotation.set(Math.PI/2+0.065*Math.sin(i*2),0,0);
    parts.add(cord);
  }
  const torch = weld(parts);
  torch.add(makeFlame());
  return torch;
}

const colors = [0x40c8ba,0x9958d7,0xff9a36,0x55c884,0x4387ff,0xe88fa9];

// Rounded mineral caps, ribbed sides and flared bases share one footprint.
// Only surface detail varies. The server owns every formation's location.
function stalagmites(mine: Mine,group: THREE.Object3D,stone: THREE.MeshStandardMaterial) {
  const calcite=stone.clone();
  calcite.color.setHex(0xb8a78a);
  calcite.roughness=.63;
  calcite.bumpScale=.085;
  for (const island of mine.stalagmites) {
    const {x,z,radius,height}=island;
    const shapes: THREE.BufferGeometry[]=[];
    const seed=x*.27+z*.81;
    function tower(dx: number,dz: number,r: number,h: number,phase: number) {
      const profile=[];
      for(let k=0;k<=26;k++) {
        const t=k/26;
        const girth=.29+.41*(1-t)+.3*Math.exp(-12*t);
        const crown=Math.sqrt(1-Math.max(0,(t-.91)/.09)**2);
        profile.push(new THREE.Vector2(r*girth*crown,h*t-.08));
      }
      const shape=new THREE.LatheGeometry(profile,28);
      const {position:p,uv}=shape.attributes as Record<"position" | "uv", THREE.BufferAttribute>;
      for(let k=0;k<p.count;k++) {
        const a=uv.getX(k)*Math.PI*2,t=uv.getY(k);
        const rib=1+.065*Math.cos(7*a+phase+t)+.047*Math.sin(13*a-2*t)+.037*Math.sin(34*t+phase);
        const shift=r*t*(.12*Math.sin(phase)+.066*Math.sin(5*t));
        p.setXYZ(k,p.getX(k)*rib+dx+shift,p.getY(k),p.getZ(k)*rib+dz+.11*r*t*Math.cos(phase));
        uv.setXY(k,uv.getX(k)*2+phase,p.getY(k)*.47);
      }
      shape.computeVertexNormals();
      shapes.push(shape);
    }
    tower(0,0,radius*.94,height,seed);
    for(let n=0;n<10;n++) {
      const angle=n*2.4+seed, d=radius*(.52+.2*(n%3)/2);
      tower(d*Math.cos(angle),d*Math.sin(angle),radius*(.46-.022*n),
        height*(.77-.069*n),seed+n);
    }
    const mesh=new THREE.Mesh(mergeGeometries(shapes),calcite);
    mesh.position.set(x,mineFloor(mine,x,z),z);
    mesh.name="stalagmite";
    group.add(mesh);
  }
}

/** How far a wall comes into its passage, with a little to spare. */
const ROUGH=.62;
/** The walls are rougher than the rules know, so somebody close to one could have their eyes behind it. This moves the eyes, and not the body. */
export function outOfTheRock(mine: Mine,eye: THREE.Vector3) {
  const {x,z}=eye;
  if (!mineBlocked(mine,x,z,ROUGH)) return;
  for (const far of [.12,.24,.36,.5]) for (let i=0;i<12;i++) {
    const a=i/12*2*Math.PI, nx=x+far*Math.sin(a), nz=z+far*Math.cos(a);
    if (!mineBlocked(mine,nx,nz,ROUGH)) { eye.x=nx; eye.z=nz; return; }
  }
}

/** A whole mine at once. */
export function buildMine(...plan: Parameters<typeof digMine>) {
  const work = digMine(...plan);
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
}

/** The same in steps, one for each part of the mine, so that the page can go on in between. */
export function* digMine(mine: Mine,maps: WorldMaps,makeVein: (maps: WorldMaps, color: number) => THREE.Object3D) {
  const group = new THREE.Group();
  group.userData.cameraBlock = true;
  const rng = mulberry32(-mine.origin);
  const flows: { value: number }[] = [], calm = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const pale = mine.origin < -600;
  const stone = new THREE.MeshStandardMaterial({map:maps.rock.map,bumpMap:maps.rock.map,
    bumpScale:0.18,roughness:0.92,color:pale ? 0xadc1ca : 0xbca391,side:THREE.DoubleSide});
  const ground = new THREE.MeshStandardMaterial({map:maps.dirt.map,color:0x887666,roughness:1});
  const wood = new THREE.MeshStandardMaterial({map:maps.bark.map,color:0x97684b});
  const iron = new THREE.MeshStandardMaterial({color:0x594c42,metalness:0.58,roughness:0.58});
  const lamp = new THREE.MeshBasicMaterial({color:0xffcc78,toneMapped:false});
  // The way out shows in the dark too.
  const daylight = lamp.clone();
  const quartz = new THREE.MeshPhysicalMaterial({color:pale ? 0xc6b3d8 : 0x77b9c5,
    map:maps.rock.map,emissive:pale ? 0x291d37 : 0x0b2d3a,roughness:0.28,clearcoat:0.82,
    metalness:0.23,flatShading:true});
  const lamps: Lamp[] = [];
  const deposits = [];
  const half = CELL/2;

  const boards=new THREE.MeshStandardMaterial({map:maps.bark.map,bumpMap:maps.bark.map,
    bumpScale:.045,color:0x897e6d,roughness:.9});
  const high=heights(mine,group,lamps,rng,{wood:boards,stone,iron,lamp,quartz,pale});

  // Merge each block by material so the camera only draws nearby galleries.
  for (const cell of mine.cells) {
    yield;
    const {i,j,x,z,symbol} = cell;
    const slit=fissures.find(f=>f.mine===mine && f.i===i && f.j===j);
    const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const add = (shape: THREE.BufferGeometry,mat: THREE.Material,px: number,py: number,pz: number) => {
      // Cut each tread from a different patch, mapping by physical size.
      if(mat===boards && shape.type==="BoxGeometry") {
        const {width:w,height:h,depth:d}=(shape as THREE.BoxGeometry).parameters;
        const uv=shape.attributes.uv!;
        const sx=rng(),sy=rng(),flip=rng()<.5 ? -1 : 1;
        for(let i=0;i<uv.count;i++) {
          const face=Math.floor(i/8);
          const u=uv.getX(i)*(face===0 ? d : w),v=uv.getY(i)*(face===1 ? d : h);
          uv.setXY(i,sx+flip*(w>d ? v : u)*.52,sy+(w>d ? u : v)*.065);
        }
      }
      shape.translate(px,py,pz);
      if (!parts.has(mat)) parts.set(mat,[]);
      parts.get(mat)!.push(shape.index ? shape.toNonIndexed() : shape);
    };
    const bar = (w: number,h: number,d: number,mat: THREE.Material,px: number,py: number,pz: number,angle=0) =>
      add(new THREE.BoxGeometry(w,h,d).rotateZ(angle),mat,px,py,pz);
    const opening = (a: number,b: number) => tunnelOpen(mine,i+a,j+b);
    const cross = opening(1,0) || opening(-1,0);
    const along = opening(0,1) || opening(0,-1);
    const room = cell.chamber || (along && cross);
    const floor=mineFloor(mine,x,z);
    if(cell.high) high.detail(cell,add,bar);
    const height = cell.high ? (cell.j===-6 ? 18 : floor+9) : cell.chamber ? (cell.chamber === "C" ? 13 : 9.6) : room ? 7.4 : cell.narrow ? 3.8 : 5.2;
    const slab = new THREE.PlaneGeometry(CELL,CELL,12,12).rotateX(-Math.PI/2);
    if (!cell.bridge) {
      if(cell.stairs) slab.rotateX(Math.atan(.4)).scale(1,1.077,1.077);
      add(slab,cell.high ? stone : ground,0,floor-(cell.stairs ? .23 : 0),0);
    }
    // Only close the height difference across an opening. A full-height lintel
    // on every cell used to slice a single open vault into small boxes.
    const roof = new THREE.PlaneGeometry(CELL,CELL,12,12).rotateX(Math.PI/2);
    if (cell.cave) {
      const pos = roof.attributes.position;
      for (let n=0;n<pos.count;n++) {
        const rx = pos.getX(n), rz = pos.getZ(n);
        const ridge = Math.sin((rx+x)*1.32)*Math.sin((rz+z)*1.1);
        pos.setY(n,(rng()*0.72+ridge*0.64)*(1-Math.max(Math.abs(rx),Math.abs(rz))/half));
      }
      roof.computeVertexNormals();
    }
    if(!cell.bridge) add(roof,stone,0,height,0);
    for (const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]) {
      if (cell.bridge) break;
      const open = opening(dx,dz);
      const next = (open && mine.cells.find(c=>c.i===i+dx && c.j===j+dz)) as Cell;
      const nextRoom = open && (tunnelOpen(mine,next.i+1,next.j) || tunnelOpen(mine,next.i-1,next.j))
        && (tunnelOpen(mine,next.i,next.j+1) || tunnelOpen(mine,next.i,next.j-1));
      const low = !open ? floor-(cell.stairs ? 1.5 : 0)
        : next.high ? (next.j===-6 ? 18 : mineFloor(mine,next.x,next.z)+9) : next.chamber ? (next.chamber === "C" ? 13 : 9.6) : nextRoom ? 7.4 : next.narrow ? 3.8 : 5.2;
      if (!open || height>low) {
        const wallHeight = height-low+0.2;
        const wall = new THREE.PlaneGeometry(CELL,wallHeight,12,12);
        const pos = wall.attributes.position;
        for (let n=0;n<pos.count;n++) {
          const u = pos.getX(n);
          const v = pos.getY(n);
          const edge = Math.abs(u)>3.49 || Math.abs(v)>wallHeight/2-0.01;
          const inset = edge ? 0 : rng()*0.36 + Math.max(0,v-0.15)*0.18;
          const taper = !open && cell.narrow ? 1.55*(1-(u/half)**2) : 0;
          pos.setZ(n,inset+taper);
        }
        wall.computeVertexNormals();
        wall.rotateY(Math.atan2(-dx,-dz));
        add(wall,stone,dx*half,(height+low)/2,dz*half);
      }
      if (open) continue;
      for (let n=0;n<6;n++) {
        let offset = rng()*6-3;
        if (slit?.dx===dx && slit.dz===dz && Math.abs(offset)<1.25) offset+=offset<0 ? -1.3 : 1.3;
        const rock = new THREE.DodecahedronGeometry(0.2+rng()*0.5,0).scale(1,0.62,1);
        add(rock,stone,dx*3.14+dz*offset,floor+0.1-(cell.stairs ? dx*offset*.4 : 0),dz*3.14+dx*offset);
      }
    }

    if (!cell.cave) {
      for (const side of [-1,1]) {
        if (along) bar(0.085,0.11,CELL,iron,side*0.68,0.092,0);
        if (cross) bar(CELL,0.11,0.085,iron,0,0.093,side*0.68);
      }
      for (let t=-3;t<=3;t++) {
        if (along) bar(2,0.09,0.2,wood,0,0.04,t);
        if (cross && (!along || Math.abs(t)>1)) bar(0.2,0.09,2,wood,t,0.04,0);
      }
      if (!room && !cell.narrow) {
        const arch = (w: number,h: number,d: number,px: number,py: number,angle: number) => {
          const shape = new THREE.BoxGeometry(w,h,d).rotateZ(angle).translate(px,py,0);
          if (!along) shape.rotateY(Math.PI/2);
          add(shape,wood,0,0,0);
        };
        for (const side of [-1,1]) {
          // Split the post around a low opening, retaining the overhead brace.
          if (slit && (along ? slit.dx : -slit.dz)===side) {
            for (const shift of [-1.13,1.13]) bar(.32,4.68,.32,wood,along ? 2.85*side : shift,2.3,along ? shift : -2.85*side);
            bar(along ? .4 : 2.58,.22,along ? 2.58 : .4,wood,along ? 2.85*side : 0,1.02,along ? 0 : -2.85*side);
          } else arch(0.32,4.68,0.36,2.85*side,2.3,0);
          arch(0.25,1.93,0.29,side*2.24,3.82,side*0.82);
        }
        arch(6.65,0.37,0.43,0,4.55,0);
      }
      if (!cell.narrow && ((i+j)%2===0 || cell.name)) {
        const px = along ? 2.04 : 0;
        const pz = along ? 0 : 2.04;
        lamps.push(new THREE.Vector3(x+px,3.1,z+pz));
        bar(0.025,height-3.5,0.025,iron,px,(height+3.5)/2,pz);
        add(new THREE.CylinderGeometry(0.16,0.28,0.15,10),iron,px,3.49,pz);
        add(new THREE.CylinderGeometry(0.12,0.12,0.31,10),lamp,px,3.28,pz);
        bar(0.31,0.06,0.31,iron,px,3.1,pz);
      }
    } else if (cell.name && !cell.high) {
      // Soft reflected light in the larger natural chambers.
      lamps.push(new THREE.Vector3(cell.point.x,3.5,cell.point.z));
    }
    // Broken shale screens the sides of the first junction and cave mouth.
    // Leave a small gap ahead of the stones so a coiled snake can be spotted.
    if (i===10 && (j===14 || j===8) || j===-6 && (i===7 || i===13)) {
      for (const s of [-1,1]) for (let k=0;k<7;k++) {
        const r=.15+rng()*.28;
        const outcrop=new THREE.DodecahedronGeometry(r,1).scale(1.35,.76,1).rotateY(k*.92);
        const edge=j===-6;
        const u=edge ? rng()*1.24-.62 : s*(2.27+rng()*.59);
        const v=edge ? s*(2.18+rng()*.56) : (j===14 ? 1.84 : 0)+rng()*1.23-.6;
        add(outcrop,stone,u,floor+r*.21,v);
      }
    }
    if (symbol === "E") {
      bar(3.3,4,0.08,daylight,0,2,3.26);
      for (const side of [-1,1]) bar(0.25,4.5,0.26,wood,side*1.76,2.25,3.1);
    }
    if (cell.chamber || (cell.high && !cell.bridge)) {
      for (let k=0;k<12;k++) {
        const length = 0.45 + rng()*3.2;
        const spike = new THREE.ConeGeometry(0.32+rng()*0.85,length,7).rotateX(Math.PI);
        add(spike,stone,rng()*CELL-half,height-length/2-0.08,rng()*CELL-half);
      }
    }
    if (symbol === "P") {
      const {water,flow} = stillWater(6,maps.rock.map!);
      water.position.set(cell.point.x,0.18,cell.point.z);
      group.add(water);
      flows.push(flow);
    }
    if (symbol === "P" || symbol === "C") {
      for (let n=0;n<68;n++) {
        const a = rng()*Math.PI*2;
        const r = 4.5 + rng()*4;
        const h = 0.45 + rng()*3;
        if (Math.min(Math.abs(Math.sin(a)*r),Math.abs(Math.cos(a)*r)) < 1.4) continue;
        const cx = Math.cos(a)*r;
        const cz = Math.sin(a)*r;
        const at=cavePoint(mine,x+cx,z+cz);
        if(mine.stalagmites.some(p=>Math.hypot(at.x-p.x,at.z-p.z)<p.radius+3.1)) continue;
        const boulder = new THREE.DodecahedronGeometry(0.46+rng()*0.64,1).scale(1.25,0.77,1);
        add(boulder,stone,cx,0,cz);
        if (symbol==="P") continue;
        // Striated hexagonal prisms radiate out from the rock in uneven clusters.
        for (let k=0;k<6;k++) {
          const size = k===0 ? h : h*(0.25+rng()*0.49);
          const w = 0.08+size*0.11;
          const tilt = k===0 ? 0.18 : 0.36+rng()*0.54;
          const angle = k*2.4 + a;
          const body = new THREE.CylinderGeometry(w*0.87,w,size,6,1,true);
          const tip = new THREE.ConeGeometry(w*0.87,w*1.75,6,1,true);
          for (const [part,y] of [[body,size/2],[tip,size+w*0.875]] as [THREE.BufferGeometry, number][]) {
            part.translate(0,y,0).rotateZ(tilt).rotateY(angle);
            add(part,quartz,cx,0.08,cz);
          }
        }
      }
    }
    if (symbol === "H") {
      for (const side of [-1,1]) {
        const offset = side*3;
        bar(1.65,1.06,2.5,iron,offset,0.94,3);
        for (const t of [-1,1]) {
          bar(1.79,0.09,2.64,wood,offset,0.99+0.46*t,3);
          for (const k of [-1,1]) add(new THREE.CylinderGeometry(0.37,0.37,0.2,16).rotateZ(Math.PI/2),
            iron,offset+0.79*t,0.4,3+k*0.72);
        }
        for (let n=0;n<18;n++) add(new THREE.DodecahedronGeometry(0.28),stone,offset+rng()-0.5,1.48+rng()*0.18,2+2*rng());
      }
    }
    if (symbol === "L" || symbol === "W") {
      for (const side of [-1,1]) {
        bar(0.42,6,0.44,wood,3*side,3,-3);
        bar(0.28,5,0.29,wood,side*1.45,3.5,-3,side*0.65);
        const wheel = new THREE.TorusGeometry(1.38,0.13,8,32);
        add(wheel,iron,side*3,2.5,-2.66);
        for (let k=0;k<5;k++) bar(2.77,0.09,0.12,iron,side*3,2.5,-2.66,k*Math.PI/5);
        bar(0.06,5.6,0.06,iron,side*1.66,2.8,-2.64);
      }
      bar(7,0.4,0.47,wood,0,5.9,-3);
    }
    for (const [material,geometries] of parts) {
      const geometry = mergeGeometries(geometries,false);
      if (cell.cave) {
        const pos = geometry.attributes.position;
        for (let n=0;n<pos.count;n++) {
          const point = cavePoint(mine,x+pos.getX(n),z+pos.getZ(n));
          pos.setXYZ(n,point.x-x,pos.getY(n),point.z-z);
        }
        geometry.computeVertexNormals();
      }
      if(cell.high && material===stone) {
        // Break up tiled floors and stretched cliff walls with continuous,
        // world-scaled rock grain.
        const {position:p,normal:n,uv}=geometry.attributes;
        for(let k=0;k<p.count;k++) {
          const wx=x+p.getX(k),wz=z+p.getZ(k),wy=p.getY(k);
          const flat=Math.abs(n.getY(k))>.63;
          uv.setXY(k,(flat || Math.abs(n.getZ(k))>.65 ? wx : wz)*.2,(flat ? wz : wy)*.2);
        }
      }
      const mesh = new THREE.Mesh(geometry,material);
      mesh.position.set(x,0,z);
      group.add(mesh);
    }
  }
  stalagmites(mine,group,stone);
  for (const vein of mine.veins) {
    const deposit = makeVein(maps,colors[Number(vein.id.slice(4))-1]);
    deposit.position.set(vein.x,0,vein.z+1.22);
    deposits.push({vein,deposit});
    group.add(deposit);
  }
  const mouths=[];
  const dark=new THREE.MeshBasicMaterial({color:0x090909});
  const gravel=stone.clone();
  gravel.emissive.set(0x483624);
  for (const f of fissures.filter(f=>f.mine===mine)) {
    const center=cavePoint(mine,mine.origin+CELL*f.i+f.dx*2.95,CELL*f.j+f.dz*2.95);
    const mouth=new THREE.Group();
    mouth.position.set(center.x,.04,center.z);
    mouth.rotation.y=Math.atan2(f.x-center.x,f.z-center.z);
    const hole=new THREE.Mesh(new THREE.SphereGeometry(1,15,8),dark);
    hole.scale.set(.61,.57,.22);
    mouth.add(hole);
    const stones=[];
    for(let i=0;i<22;i++) {
      const arch=i<=10;
      const a=i*Math.PI/10;
      const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(arch ? .23 : .073),gravel);
      rock.scale.set(1.22,.75+.5*rng(),.96);
      rock.rotation.set(rng(),rng(),rng());
      rock.position.set(arch ? .72*Math.cos(a) : rng()*1.5-.75,arch ? .63*Math.sin(a) : .015,arch ? .04 : .23+rng()*.65);
      rock.userData.rest=rock.position.y;
      if (!arch) stones.push(rock);
      mouth.add(rock);
    }
    mouths.push({id:f.id,stones});
    group.add(mouth);
  }
  return {group,lamps,lamp,deposits,mouths,animate(time: number) {
    high.animate(time);
    for (const flow of flows) flow.value=calm ? 0 : time;
  }};
}
