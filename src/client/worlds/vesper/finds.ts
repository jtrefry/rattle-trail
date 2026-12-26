// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Six small things from both sides of the evening, and one from the middle.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import { limb, lump, matte, painted, put } from "../props.ts";

const make=(fill: (group: THREE.Group) => void)=>()=>{ const group=new THREE.Group(); fill(group); return group; };
const clear=(color: number,more: THREE.MeshStandardMaterialParameters={})=>matte(color,{transparent:true,opacity:.3,roughness:.05,depthWrite:false,side:THREE.DoubleSide,...more});
type Point=[number,number,number];

/** A sheet that is `at(u,v)` everywhere, with u from 0 to 1 along it and v from -1 to 1 across, in the colors of `hue`. */
function sheet(long: number,wide: number,at: (u: number,v: number) => Point,hue: (u: number,v: number,out: THREE.Color) => void) {
  const spots: number[]=[], shades: number[]=[], faces: number[]=[], color=new THREE.Color(), row=wide+1;
  for (let i=0;i<=long;i++) for (let j=0;j<=wide;j++) {
    const u=i/long, v=2*j/wide-1;
    spots.push(...at(u,v));
    hue(u,v,color);
    shades.push(color.r,color.g,color.b);
    if (i<long && j<wide) { const a=i*row+j; faces.push(a,a+row,a+1,a+1,a+row,a+row+1); }
  }
  const shape=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(spots,3)).setAttribute("color",new THREE.Float32BufferAttribute(shades,3)).setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

export const finds: Record<string, () => THREE.Object3D>={
  // The hard one, that is a mirror, and the soft one that was folded up under it.
  mirrorwing:make(group=>{
    const half=(u: number)=>.088*Math.sin(Math.PI*Math.min(1,.10+.9*u)**.8)**.62, bright=new THREE.Color(0xfff0dc), rose=new THREE.Color(0xff9a6a), teal=new THREE.Color(0x5ac0c8), dark=new THREE.Color(0x5a2c1c);
    const shell=put(group,sheet(26,14,(u,v)=>[half(u)*v+.03*u*u,.17-.34*u,.06*(1-v*v)*Math.sin(Math.PI*(.12+.82*u))+.006*Math.sin(v*17)*(1-v*v)],(u,v,out)=>{
      out.copy(bright).lerp(v<0 ? rose : teal,.75*Math.abs(v)**1.4).lerp(rose,.35*rise(.6,1,u));
      out.lerp(dark,rise(.86,.98,Math.abs(v)));
    }),painted({metalness:.82,roughness:.12,side:THREE.DoubleSide,emissive:0x40231a,emissiveIntensity:.5}),0,0,.02);
    shell.rotation.set(.1,.25,.2);
    const under=new THREE.Group();
    put(under,sheet(16,6,(u,v)=>[(.1*Math.sin(Math.PI*Math.min(1,.06+.94*u))**.7)*v+.05*u,.15-.42*u,.01*Math.sin(u*9+v*3)],(u,v,out)=>out.set(0xffd8b0).lerp(teal,.4*u+.1*v)),painted({transparent:true,opacity:.42,roughness:.15,side:THREE.DoubleSide,depthWrite:false}));
    for (let i=0;i<5;i++) put(under,limb([[0,.14,.002],[(i-2)*.018+.02,-.02,.006],[(i-2)*.034+.05,-.2-.02*(2-Math.abs(i-2)),.002]],.0028,.0012,4,9),matte(0x7a4a34));
    under.rotation.set(0,-.2,-.32);
    under.position.set(.03,0,-.02);
    group.add(under);
  }),
  // It grew between two panes in one night, which was a very long one.
  frostfern:make(group=>{
    for (const z of [-.013,.013]) put(group,new THREE.BoxGeometry(.24,.32,.006),clear(0xcfe8f6,{opacity:.16}),0,0,z).renderOrder=2;
    const ice=matte(0xffffff,{emissive:0x8fc4ff,emissiveIntensity:.45,roughness:.4,side:THREE.DoubleSide}), stem=(t: number): Point=>[.035*Math.sin(t*2.3)-.012,-.14+.27*t,0];
    put(group,limb([0,.25,.5,.75,1].map(stem),.0045,.0012,5,16),ice);
    for (let i=0;i<11;i++) for (const s of [-1,1]) {
      const t=.06+.91*i/11, [x,y]=stem(t), long=.098*Math.sin(Math.PI*(.13+.85*t))**.8, up=.62+.25*t;
      const at=(p: number): Point=>[x+s*long*p*Math.cos(up*(1-.35*p)),y+long*p*Math.sin(up*(1-.35*p)),0];
      put(group,limb([at(0),at(.5),at(1)],.003,.0009,4,5),ice);
      for (let k=1;k<4;k++) for (const side of [-1,1]) {
        const [px,py]=at(k/3.9), small=.034*(1-k/5)*(.5+.5*long/.098), turn=s*(up*.8)+side*.95;
        const leaf=put(group,new THREE.ConeGeometry(.0052,small,3),ice,px+.5*small*s*Math.cos(turn*s),py+.5*small*Math.sin(turn*s),0);
        leaf.rotation.z=(s>0 ? 0 : Math.PI)+s*turn-Math.PI/2;
      }
    }
    // Four corners of copper, and a loop to hang it in a window.
    const copper=matte(0xb8703c,{metalness:.7,roughness:.3});
    for (const x of [-1,1]) for (const y of [-1,1]) { put(group,new THREE.BoxGeometry(.05,.012,.04),copper,x*.1,y*.158,0); put(group,new THREE.BoxGeometry(.012,.05,.04),copper,x*.118,y*.14,0); }
    put(group,new THREE.TorusGeometry(.02,.004,6,18),copper,0,.182,0);
  }),
  // It has packed its first sail, neatly, and is ready to go.
  sailseed:make(group=>{
    const nut=put(group,new THREE.LatheGeometry([[.001,-.085],[.022,-.07],[.044,-.035],[.05,0],[.04,.035],[.018,.058],[.006,.066]].map(([r,y])=>new THREE.Vector2(r,y)),18),matte(0x8a5a38,{roughness:.45}),0,-.08,0);
    nut.rotation.z=.12;
    for (let i=0;i<9;i++) { const turn=i*.698; put(nut,limb([[.024*Math.sin(turn),-.07,.024*Math.cos(turn)],[.051*Math.sin(turn+.1),0,.051*Math.cos(turn+.1)],[.02*Math.sin(turn+.2),.056,.02*Math.cos(turn+.2)]],.0026,.0016,4,8),matte(0x4a2c1c)); }
    const night=new THREE.Color(0x17121c), fire=new THREE.Color(0xff7a34);
    const half=(u: number)=>.088*Math.sin(Math.PI*Math.min(1,.04+.96*u)**.85)**.75;
    put(group,sheet(24,12,(u,v)=>[half(u)*v+.05*Math.sin(u*2.4),-.02+.27*u,.05*Math.sin(u*2.2)+.028*v*v*(1-.4*u)],(u,v,out)=>{
      const vein=Math.min(1,Math.abs(Math.sin((u*9-Math.abs(v)*2.6)*Math.PI))*3.2), rim=rise(.80,.97,Math.abs(v))+rise(.93,1,u);
      out.copy(night).lerp(fire,Math.min(1,.85*rim)+.22*(1-vein)*(1-rim));
    }),painted({side:THREE.DoubleSide,roughness:.35,emissive:0x2a0f08,emissiveIntensity:.8}));
    put(group,limb([[-.002,-.03,0],[.026,.08,.026],[.044,.18,.046],[.038,.25,.045]],.0065,.0015,6,14),matte(0xb7b1a8));
  }),
  // The sand was in the wrong place when the sun flared. It has been this ever since.
  flareglass:make(group=>{
    const glass=new THREE.MeshPhysicalMaterial({vertexColors:true,transparent:true,opacity:.82,roughness:.06,clearcoat:1,side:THREE.DoubleSide,emissive:0x146a3a,emissiveIntensity:.5}), gold=new THREE.Color(0xffc860), green=new THREE.Color(0x4cc47e), pale=new THREE.Color(0xc4ffd8), POINTS=9;
    /** How far the wall goes up on this side, in shares of the highest. */
    const wall=(turn: number)=>{ const at=turn/(2*Math.PI)*POINTS, which=Math.round(at)%POINTS, near=1-2*Math.abs(at-Math.round(at)); return (.52+.48*speck(which,1))*(.42+.58*Math.max(0,near)**2.2); };
    const spot=(turn: number,up: number): Point=>{ const high=up*wall(turn), out=.05+.055*high+.05*high**3; return [out*Math.sin(turn),-.055+.2*high,.86*out*Math.cos(turn)]; };
    put(group,sheet(90,9,(u,v)=>spot(u*2*Math.PI,(v+1)/2),(u,v,out)=>out.copy(gold).lerp(green,rise(-1,-.45,v)).lerp(pale,rise(.45,1,v))),glass);
    // The drops had just let go.
    for (let i=0;i<POINTS;i++) { const turn=i/POINTS*2*Math.PI, [x,y,z]=spot(turn,1), one=put(group,new THREE.SphereGeometry(.0085+.005*speck(i,4),12,9),matte(0xc4ffd8,{roughness:.05,emissive:0x2a8a52,emissiveIntensity:.5}),x*1.04,y+.006,z*1.04); one.scale.y=1.25; if (speck(i,5)>.55) put(group,new THREE.SphereGeometry(.0065,10,8),matte(0xc4ffd8,{roughness:.05,emissive:0x2a8a52,emissiveIntensity:.5}),x*1.22,y+.034,z*1.22); }
    put(group,lump(.062,71,.2,3),matte(0xffd070,{roughness:.1,emissive:0xff9a30,emissiveIntensity:.7}),0,-.052,0).scale.set(1,.3,.86);
    // It is still standing in some of the sand that it was.
    for (let i=0;i<34;i++) put(group,new THREE.OctahedronGeometry(.005+.006*speck(i,5)),matte(i%3 ? 0xe0a878 : 0xffdcb0),(.05+.05*speck(i,6))*Math.sin(i*2.4),-.062+.012*speck(i,7),(.045+.045*speck(i,6))*Math.cos(i*2.4));
  }),
  // Somebody breathed out, a million years ago, and here it is.
  icelens:make(group=>{
    const lens=put(group,new THREE.SphereGeometry(.135,40,26),new THREE.MeshPhysicalMaterial({color:0xbfe6ff,transparent:true,opacity:.42,roughness:.03,clearcoat:1,emissive:0x1f5a90,emissiveIntensity:.5,depthWrite:false}));
    lens.scale.z=.42;
    lens.renderOrder=2;
    const breath=matte(0xffffff,{emissive:0xbfe0ff,emissiveIntensity:.7,roughness:.2});
    // Bubbles one over the other, each a little flatter than the last, as they freeze in a lake.
    for (let i=0;i<9;i++) for (const [x,k] of [[-.035,1],[.03,.75],[.065,.45]] as const) if (i<9*k+1) { const one=put(group,new THREE.SphereGeometry((.021-.0014*i)*(.6+.4*k),12,8),breath,x+.008*Math.sin(i*2.1+k*7),-.075+.019*i,.004*Math.cos(i+k)); one.scale.y=.3; one.castShadow=false; }
    // Rime round its edge, where it was held.
    for (let i=0;i<30;i++) { const turn=-.5+.052*i+.02*speck(i,6), one=put(group,new THREE.ConeGeometry(.0045,.012+.02*speck(i,3)*Math.sin(Math.PI*i/29),4),matte(0xf4faff,{emissive:0x7fa8d8,emissiveIntensity:.25}),.137*Math.sin(turn),.137*Math.cos(turn),.012*(speck(i,4)-.5)); one.rotation.z=-turn+.6*(speck(i,5)-.5); one.castShadow=false; }
  }),
  // The lid is on tight. One has to be the first.
  firststar:make(group=>{
    const lathe=(line: [number,number][])=>new THREE.LatheGeometry(line.map(([r,y])=>new THREE.Vector2(r,y)),28);
    put(group,lathe([[.001,-.13],[.085,-.13],[.098,-.115],[.1,.05],[.09,.078],[.062,.095],[.062,.12],[.07,.124]]),clear(0xd6e8ff,{opacity:.24})).renderOrder=3;
    put(group,lathe([[.001,.108],[.056,.108],[.062,.15],[.001,.152]]),matte(0x9a6a42));
    put(group,new THREE.TorusGeometry(.069,.006,6,26).rotateX(Math.PI/2),matte(0xd8b98a),0,.104,0);
    for (const s of [-1,1]) put(group,limb([[0,.104,.07],[s*.03,.122,.085],[s*.045,.1,.09],[s*.004,.102,.074]],.004,.004,5,10),matte(0xd8b98a));
    const light=new THREE.MeshBasicMaterial({color:0xffffff}), faint=new THREE.MeshBasicMaterial({color:0xa8c8ff,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false});
    put(group,new THREE.OctahedronGeometry(.017,1),light,0,-.015,0).castShadow=false;
    // Four long rays and four short ones, seen from every side.
    for (let i=0;i<7;i++) { const ray=put(group,new THREE.OctahedronGeometry(1),i<3 ? light : faint,0,-.015,0); ray.scale.set(.0035,i<3 ? .06 : .036,.0035); ray.rotation.set(i===1 ? Math.PI/2 : i>2 ? .9 : 0,i>2 ? i*1.57 : 0,i===2 ? Math.PI/2 : i>2 ? .7 : 0); ray.castShadow=false; }
    for (const [size,much] of [[.034,.4],[.056,.2],[.082,.1]] as const) { const halo=put(group,new THREE.SphereGeometry(size,16,12),new THREE.MeshBasicMaterial({color:0x7fb0ff,transparent:true,opacity:much,blending:THREE.AdditiveBlending,depthWrite:false}),0,-.015,0); halo.castShadow=false; }
    // What fell off it on the way in.
    for (let i=0;i<22;i++) { const turn=i*2.4, out=.075*Math.sqrt(speck(i,2)), one=put(group,new THREE.OctahedronGeometry(.0026+.0024*speck(i,3)),light,out*Math.sin(turn),-.122+.05*speck(i,4)**3,out*Math.cos(turn)); one.castShadow=false; }
  }),
};
