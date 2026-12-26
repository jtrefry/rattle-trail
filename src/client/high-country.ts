// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import * as THREE from "three";
import { CELL, deckHeight, mineFloor, SPAN } from "../mines.ts";
import type { Rand } from "./maps.ts";
import { dots } from "./worlds/dots.ts";
import type { Cell, Mine } from "../mines.ts";

/** Where a lamp hangs, and its color when it is not the usual one. */
export type Lamp = THREE.Vector3 & { glow?: number };

/** Puts a shape of one material in the block being built. */
export type Add = (shape: THREE.BufferGeometry, mat: THREE.Material, px: number, py: number, pz: number) => void;
export type Bar = (w: number, h: number, d: number, mat: THREE.Material, px: number, py: number, pz: number, angle?: number) => void;

interface Rocks extends Record<"wood" | "stone" | "iron" | "lamp" | "quartz", THREE.Material> {
  /** Whether this is the pale mine, in the far west. */
  pale: boolean;
}

// Each bank opens into the same continuous chamber. The rock drops away
// under the planks. The only walkable surface across it is the suspended deck.
export function heights(mine: Mine,group: THREE.Object3D,lamps: Lamp[],rng: Rand,{wood,stone,iron,lamp,quartz,pale}: Rocks) {
  const mist=new THREE.MeshBasicMaterial({color:pale ? 0x80fafa : 0xffbe62});
  const bronze=new THREE.MeshStandardMaterial({color:0xbb793b,metalness:.46,roughness:.4});
  const river=new THREE.MeshStandardMaterial({color:0x145566,emissive:0x093548,roughness:.24});
  const paper=new THREE.MeshStandardMaterial({color:0xdebd80,roughness:1});
  const ink=new THREE.MeshStandardMaterial({color:0x49351e});
  const particles: number[][]=[];
  const center=mine.exit.x;
  const height=(x: number,z: number)=>mineFloor(mine,x,z);
  const falls=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    uniforms:{time:{value:0}},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float time;
      varying vec2 st;
      float hash(vec2 p) { return fract(sin(dot(p,vec2(11.7,91.13)))*4189.7); }
      float noise(vec2 p) {
        vec2 a=floor(p), b=smoothstep(vec2(0.),vec2(1.),fract(p));
        return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
          mix(hash(a+vec2(0,1)),hash(a+vec2(1)),b.x),b.y);
      }
      void main(){
        vec2 p=vec2(st.x*16.,st.y*13.+time*5.);
        float n=noise(p)*.5+noise(p*vec2(3.7,1.8))*.32+noise(p*vec2(9.,3.))*.18;
        float veil=smoothstep(.0,.26,min(st.x,1.-st.x))*smoothstep(.26,.78,n);
        gl_FragColor=vec4(mix(vec3(.03,.12,.17),vec3(.42,.74,.83),n),veil*.6);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  function detail(cell: Cell,add: Add,bar: Bar) {
    const {x,z,symbol,stairs,bridge}=cell;
    const y=height(x,z);
    const beacon=(px: number,py: number,pz: number)=>{
      add(new THREE.CylinderGeometry(.074,.089,.23,12),lamp,px,py,pz);
      add(new THREE.CylinderGeometry(.042,.145,.105,12),iron,px,py+.16,pz);
      add(new THREE.CylinderGeometry(.12,.094,.067,12),iron,px,py-.147,pz);
      for(let j=0;j<6;j++) {
        const a=Math.PI*j/3;
        bar(.014,.26,.014,iron,px+.1*Math.cos(a),py,pz+.1*Math.sin(a));
      }
      for(const s of [-1,1]) add(new THREE.TorusGeometry(.096,.012,6,12).rotateX(Math.PI/2),bronze,px,py+s*.081,pz);
      add(new THREE.TorusGeometry(.064,.011,6,12),iron,px,py+.255,pz);
      lamps.push(new THREE.Vector3(x+px,py,z+pz));
    };
    if(stairs) {
      for(let n=0;n<16;n++) {
        const u=(n+.5)*CELL/16-CELL/2;
        const h=height(x,z+u);
        bar(4,.21,.45,wood,0,h-.097,u);
        for(const s of [-1,1]) {
          bar(.09,.012,.06,iron,s*1.75,h+.01,u);
          if(n%4===0) bar(.14,1.49,.14,wood,s*1.93,h+.37,u);
        }
      }
      for(const s of [-1,1]) for(const dy of [-.3,.99])
        add(new THREE.BoxGeometry(.16,.15,7.58).rotateX(Math.atan(.4)),wood,s*1.93,y+dy,0);
      beacon(-1.93,y+1.28,0);
    }
    if(bridge) {
      for(let k=0;k<24;k++) {
        const px=(k+.5)*CELL/24-CELL/2;
        const a=x-center+px;
        const h=deckHeight(a);
        const slope=Math.atan(10.8*a/(SPAN*SPAN));
        bar(.28,.16,3.13+rng()*.16,wood,px,h-.08,0,slope);
        for(const s of [-1,1]) {
          if(k%6===0) bar(.11,1.55,.11,wood,px,h+.47,s*1.5,slope);
          for(const dy of [-.2,.61,1.15]) bar(.32,.07,.07,iron,px,h+dy,s*1.5,slope);
          if(k===12) {
            bar(.055,18-h,.055,iron,px,(18+h)/2,s*1.5);
            if(cell.i%2===0) beacon(px,h+1.55,s*1.5);
          }
        }
      }
      bar(7,.15,20,river,0,-9,0);
      bar(7,.4,20,stone,0,18,0);
      for(const s of [-1,1]) {
        bar(7,28,.35,stone,0,4,s*9.7);
        if(Math.abs(x-center)===14) {
          bar(.3,15,20,stone,Math.sign(x-center)*3.5,-1.9,0);
          bar(.36,14,6.6,stone,Math.sign(x-center)*3.5,12,s*6.8);
        }
        for(let k=0;k<28;k++) {
          const r=1+rng()*2.1;
          add(new THREE.DodecahedronGeometry(r,1).scale(.92,1.7,1).rotateY(r),stone,
            rng()*7-3.5,rng()*26-9,s*(8.7+rng()));
        }
        for(let k=0;k<14;k++) {
          const h=1+rng()*6;
          add(new THREE.ConeGeometry(.25+rng()*.79,h,7).rotateX(Math.PI),stone,
            rng()*7-3.5,18-h/2,s*rng()*8);
          add(new THREE.ConeGeometry(.44,h*1.8,6).rotateZ(rng()-.5),quartz,
            rng()*7-3.5,-7,s*(3+rng()*4));
        }
      }
      // Mineral curtains run from fissures to the river below.
      const side=cell.i%2 ? 1 : -1;
      const curtain=new THREE.PlaneGeometry(3.3,27,18,16);
      const p=curtain.attributes.position;
      for(let n=0;n<p.count;n++) {
        const h=13.5-p.getY(n),u=p.getX(n);
        p.setX(n,u*(.64+h*.031));
        p.setZ(n,side*(.18*Math.sin(u*7)+1.7*Math.exp(-h*.33)));
      }
      add(curtain,falls,0,4.5,side*4.65);
      for(let k=0;k<60;k++) particles.push([x+rng()*2.6-1.3,17,z+side*(4.28+rng()*.71),rng()]);
      return;
    }
    const nearCover=(u: number,v: number)=>mine.stalagmites.some(p=>Math.hypot(x+u-p.x,z+v-p.z)<p.radius+2.7);
    if(!stairs && !(pale && cell.name) && !nearCover(-2,1.6) && (cell.name || cell.j===-1 || (cell.i+cell.j)%5===0)) {
      bar(.14,1.55,.14,wood,-2,y+.75,1.6);
      beacon(-2,y+1.7,1.6);
    }
    // Timber landings at the brink and diagonal bracing above the shaft.
    if(cell.j===-6 && Math.abs(cell.i-10)===3) {
      const side=Math.sign(10-cell.i);
      for(let k=0;k<18;k++) bar(.38,.14,6.96,wood,(k-8.5)*.39,y-.045,0);
      for(const s of [-1,1]) {
        bar(.41,9,.41,wood,side*3.2,y+4.5,s*1.77);
        bar(.24,4.7,.25,wood,side*2,y+6.5,s*1.77,-.59*side);
        bar(.16,1,.15,wood,side*3.38,y+.5,s*2.7);
        bar(.14,.14,2,wood,side*3.38,y+1,s*2.55);
      }
      bar(.52,.48,5,wood,side*3.2,y+8.7,0);
    }
    if(symbol==="D" && !pale) {
      for(const s of [-1,1]) bar(.32,6,.32,wood,1.55*s,y+3,-2.4);
      bar(3.7,.32,.38,wood,0,y+6,-2.4);
      const bell=new THREE.LatheGeometry([[0,2.9],[.42,2.8],[.61,2.5],[.73,1.5],[1.14,1.1],[1.2,.99],[1,.94],[.55,1.48],[.36,2.48],[0,2.55]].map(p=>new THREE.Vector2(...p)),32);
      // The bell hangs by itself, so that it can swing.
      const hung=new THREE.Group();
      hung.name="bell";
      hung.position.set(cell.x,y+5.65,cell.z-2.4);
      for (const [shape,look,down] of [[bell,bronze,2.9],[new THREE.SphereGeometry(.2,12,8),iron,2.15],[new THREE.BoxGeometry(.09,1.5,.09),iron,1.45],[new THREE.BoxGeometry(.047,2.65,.047),wood,3.4]] as const) {
        const part=new THREE.Mesh(shape,look);
        part.position.y=-down;
        part.castShadow=part.receiveShadow=true;
        hung.add(part);
      }
      group.add(hung);
    }
    if(symbol==="K" && !pale) {
      // A surveyor's plane table, brass telescope and paper chart.
      for(const s of [-1,1]) {
        for(const t of [-1,1]) bar(.11,.85,.11,wood,s*.9,y+.425,2.3+t*.43);
        bar(.075,1.65,.075,wood,2+s*.42,y+.8,-1.7,s*.53);
      }
      bar(2.2,.14,1.18,wood,0,y+.87,2.3);
      bar(1.56,.014,.86,paper,0,y+.95,2.3);
      for(const s of [-1,1]) add(new THREE.CylinderGeometry(.048,.048,.88,14).rotateX(Math.PI/2),paper,.75*s,y+1,2.3);
      for(let k=0;k<10;k++) {
        const contour=new THREE.TorusGeometry(.13+k*.021,.0026,4,32);
        contour.scale(1.43,.86,1).rotateX(Math.PI/2);
        add(contour,ink,-.17+k*.014,y+.96,2.3);
      }
      add(new THREE.CylinderGeometry(.095,.093,.023,20),bronze,.52,y+.977,2.57);
      add(new THREE.CylinderGeometry(.077,.077,.012,20),ink,.52,y+.994,2.57);
      bar(.021,.007,.142,paper,.52,y+1.003,2.57);
      bar(.08,1.6,.08,wood,2,y+.76,-1.3);
      for(const [d,r,len,mat] of [[0,.079,1.34,bronze],[.61,.125,.17,iron],[.7,.094,.018,ink],
        [-.68,.053,.18,iron],[-.32,.093,.038,iron],[.15,.093,.038,iron],[.66,.133,.024,bronze]] as [number, number, number, THREE.Material][]) {
        add(new THREE.CylinderGeometry(r,r,len,20).rotateX(1.42),mat,2,y+1.52+.15*d,-1.6+.989*d);
      }
    }
    if(pale && (symbol==="K" || symbol==="D" || symbol==="A")) {
      const star=symbol==="K";
      const lampPos: Lamp=new THREE.Vector3(x,y+3,z);
      lampPos.glow=star ? 0x62dfff : 0xc38aff;
      lamps.push(lampPos);
      for(let k=0;k<37;k++) {
        const a=k*2.4,r=3+rng()*3.25;
        const u=Math.cos(a)*r,v=Math.sin(a)*r;
        if(Math.min(Math.abs(u),Math.abs(v))<1.78 || nearCover(u,v)) continue;
        add(new THREE.DodecahedronGeometry(.62+rng()*.45,1).scale(1.25,.6,1),stone,u,y,v);
        for(let h=0;h<5;h++) {
          const length=(h===0 ? 1.7+rng()*2.6 : .3+rng()*1.4);
          const radius=.082+length*.079;
          const tilt=(h===0 ? .17 : .46+rng()*.65);
          const body=new THREE.CylinderGeometry(radius*.82,radius,length,6);
          const cap=new THREE.ConeGeometry(radius*.82,radius*1.35,6);
          for(const [part,dy] of [[body,length/2],[cap,length+radius*.675]] as [THREE.BufferGeometry, number][])
            add(part.translate(0,dy,0).rotateZ(tilt).rotateY(a+h*2.4),quartz,u,y+.14,v);
        }
      }
      for(let k=0;k<(star ? 530 : 90);k++) {
        const a=k*2.4,r=rng()*5.1;
        const dy=6.8-r*.76+rng()*.96;
        const u=r*Math.sin(a),v=r*Math.cos(a);
        add(new THREE.OctahedronGeometry(.009+rng()*.036),mist,u,y+dy,v);
        if(star && k%4===0)
          add(new THREE.ConeGeometry(.032,8.94-dy,4).rotateX(Math.PI),quartz,u,y+(8.94+dy)/2,v);
      }
    }
  }
  // The detail pass populates the particle list before the first frame.
  let spray: THREE.Float32BufferAttribute;
  function animate(t: number) {
    falls.uniforms.time.value=t;
    mist.color.setHSL(.51+.06*Math.sin(t*.54),.85,.58+.23*Math.sin(t*1.77));
    if(!spray) {
      spray=new THREE.Float32BufferAttribute(particles.flatMap(([x,y,z])=>[x!,y!,z!]),3);
      const g=new THREE.BufferGeometry().setAttribute("position",spray);
      g.boundingSphere=new THREE.Sphere(new THREE.Vector3(center,3,-42),27);
      group.add(new THREE.Points(g,dots({color:0xd3ffff,size:.12,opacity:.7})));
    }
    particles.forEach(([,top,,seed],i)=>spray.setY(i,top!-(top!+9)*((seed!+t*.61)%1)**2));
    spray.needsUpdate=true;
  }
  return {detail,animate};
}
