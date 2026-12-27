// SPDX-License-Identifier: MIT

// Base Camp, where everybody waits for the light to come back. A tent of two
// black sails with a lamp inside, a kettle over the fire, a bell on a crooked
// pole for a lantern, and a line of smaller ones that swing in the wind.
// `camps.rt` has the same places, and nobody walks through them.
import * as THREE from "three";
import { partLeaves } from "../../part.ts";
import { rework } from "../../rework.ts";
import { crate } from "../camp.ts";
import { dots } from "../dots.ts";
import { picture } from "../ink.ts";
import { noise, phone, rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { limb, matte, painted, put, weld } from "../props.ts";
import { clad, surface } from "../surfaces.ts";
import { letThrough, starlit } from "../thin.ts";
import { gustAt } from "../wind.ts";
import { onFloor } from "./hollow.ts";
import { waited, X } from "./river.ts";
import { seated } from "./seats.ts";
import { side } from "./sounds.ts";
import { theatre } from "./theatre.ts";

/** The middle of the tent, how it is turned, how long it is, how high, and how wide on each side. As in `camps.rt`. */
const TENT={x:-4.9,z:-2.5,turn:-.5,long:4.6,high:2.45,wide:1.75};
/** Where the fire burns, from the middle of the camp, as in `camps.rt`. The rug lies round it. */
export const FIRE={x:1.7,z:-1.05};
const RUG=1.9;
/** The pole stands right behind the crate, also as in `camps.rt`, and the large lantern hangs from its end. */
const POLE={x:4.72,z:-2.72}, LANTERN={x:POLE.x+.5,y:2.92,z:POLE.z+.28};
/** Somewhere to sit: flat cushions of old sail, which have seen a great deal of sitting. */
const SEATS=[[.42,-1.5,.4],[2.4,.32,0],[3.1,-1.3,-.5]] as const;
/** How many seconds the kettle takes to boil, and how long the tea is hot, as in `kettle.rt`. */
const BOILS=40, HOT=150;

/** How dark it is at the camp, whoever looks: the sun is as far from it as it is. */
const night=({there}: Now)=>1-rise(-45,25,there.dials[0] ?? 0);
const flickers=(time: number)=>1+.05*Math.sin(time*11)*Math.sin(time*3.7)+.03*Math.sin(time*23);
/** The light that the fire and the large lantern throw together, from between them. */
export const campLamp=(now: Now)=>({at:[X+3.5,2,-1.8] as const,strength:15*night(now)*flickers(now.time),color:0xffa656,share:night(now)*(1-rise(11,19,Math.hypot(now.focus.x-X,now.focus.z)))});

/** From 0 out in the wild to 1 where everybody sits and walks: at the camp, in the rows, in the middle of the Hollow, and in line at the last pool. Little grows there. */
export function trodden(x: number,z: number) {
  const east=x-X, rough=.9*noise(x*.4,z*.4)+.5*noise(x*1.3,z*1.3), tent=Math.hypot(east-TENT.x,z-TENT.z)-3.1, middle=Math.hypot((east-.9)*.86,z+1.4)-5;
  return Math.max(seated(x,z),onFloor(x,z),.8*waited(x,z),1-rise(-.5,1.1,Math.min(tent,middle)+rough));
}

/** How much light there is inside, from 0 to 1, and the shadow on the cloth. */
const lit={inner:{value:0},play:{value:null as THREE.Texture | null}};

/** The cloth: leaves of the sail tree, sewn side by side. By day the sun comes through, and at night the lamp does. */
function cloth(shadows: boolean) {
  return clad("vesper-sail-cut",shadows ? "tent-play" : "tent",map=>{
    const look=new THREE.MeshStandardMaterial({map,roughness:.55});
    look.side=THREE.DoubleSide;
    letThrough(look,{color:0xff5a22,much:.9,both:.05,round:.4,share:"vesper-sail-share"});
    starlit(look,.3,"vesper-sail-share");
    // It hangs by an attribute of its own, so nobody may sew it to anything else.
    look.userData.alone=true;
    // Whoever walks round it has the camera in it now and then, and wants to see where they go.
    return partLeaves(rework(look,"lit"+(shadows ? "-play" : ""),shader=>{
      Object.assign(shader.uniforms,{inner:lit.inner,play:lit.play,share:{value:surface("vesper-sail-share")}});
      shader.vertexShader="attribute vec2 hangs;varying vec2 onCloth;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nonCloth=hangs;");
      shader.fragmentShader="uniform float inner;uniform sampler2D play,share;varying vec2 onCloth;\n"+shader.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        {
          // Brightest at the height of the lamp, and dark along the seams.
          float veins=texture2D(share,vMapUv).r,round=exp(-3.2*dot((onCloth-vec2(.5,.52))*vec2(1.5,1.1),(onCloth-vec2(.5,.52))*vec2(1.5,1.1)));
          float shade=1.;
          ${shadows ? `
          vec2 at=vec2(onCloth.x,onCloth.y),wide=vec2(.006,.010);
          shade=.36*texture2D(play,at).r;
          shade+=.16*(texture2D(play,at+wide).r+texture2D(play,at-wide).r+texture2D(play,at+wide*vec2(1.,-1.)).r+texture2D(play,at+wide*vec2(-1.,1.)).r);
          shade=mix(.07,1.,shade);` : ""}
          totalEmissiveRadiance+=inner*shade*(.18+.82*round)*(.45+.75*veins)*vec3(1.5,.47,.10);
        }`);
    }),"built");
  });
}

/** A sheet between two lines, with a sag in it. `at(u,v)` is where it hangs, with v from the hem up. */
function hung(at: (u: number,v: number)=>readonly [number, number, number],across: number,up: number,leaves: number) {
  const spots: number[]=[], uv: number[]=[], hangs: number[]=[], faces: number[]=[];
  for (let j=0;j<=up;j++) for (let i=0;i<=across;i++) {
    const u=i/across, v=j/up, part=u*leaves%1 || (i ? 1 : 0);
    spots.push(...at(u,v));
    // The middle of a leaf, out of the picture that has three.
    uv.push((Math.min(leaves-1,Math.floor(u*leaves-1e-6))%3+.22+.56*part)/3,.12+.7*v);
    hangs.push(u,v);
    if (i<across && j<up) { const n=j*(across+1)+i, over=n+across+1; faces.push(n,n+1,over, n+1,over+1,over); }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute("position",new THREE.Float32BufferAttribute(spots,3));
  shape.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  shape.setAttribute("hangs",new THREE.Float32BufferAttribute(hangs,2));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/** The ridge runs along z, and the way in is at +z. */
function tent() {
  const one=new THREE.Group(), {long,high,wide}=TENT, wood=matte(0x5b4238), rope=matte(0xd8c9a4), half=long/2;
  const top=(u: number)=>high-.16*Math.sin(Math.PI*u), hem=(u: number)=>.05+.10*(1+Math.cos(6*Math.PI*u))/2;
  const slope=(way: number)=>(u: number,v: number)=>{
    const down=1-v, belly=.16*Math.sin(Math.PI*v)*(.65+.35*Math.sin(3*Math.PI*u)**2);
    return [way*(wide*down-belly*.7),top(u)*v+hem(u)*down-belly*.35,long*(way>0 ? .5-u : u-.5)] as const;
  };
  const across=phone ? 14 : 24, up=phone ? 6 : 10;
  put(one,hung(slope(1),across,up,4),cloth(true));
  put(one,hung(slope(-1),across,up,4),cloth(false));
  // The back is closed. In front, one half is tied back.
  put(one,hung((u,v)=>[wide*(2*u-1)*(1-v),(high-.02)*v+.04,-half-.14*Math.sin(Math.PI*u)*(1-v)],10,6,2),cloth(false));
  put(one,hung((u,v)=>[-wide*(1-v)*(1-.72*u*(.35+.65*(1-v)**.5)),(high-.02)*v+.04,half+.22*Math.sin(Math.PI*u)*(1-v)],8,8,1),cloth(false));
  for (const z of [-half,half]) put(one,limb([[.02,-.2,z],[-.03,high*.5,z],[.03,high+.34,z*1.02]],.05,.032,7,9),wood);
  put(one,limb([[0,top(0)-.03,-half-.1],[0,top(.5)-.04,0],[0,top(1)-.03,half+.1]],.036,.036,6,10),wood);
  const line=(a: [number, number, number],b: [number, number, number])=>put(one,limb([a,[(a[0]+b[0])/2,(a[1]+b[1])/2-.05,(a[2]+b[2])/2],b],.011,.011,3,5),rope).castShadow=false;
  for (const z of [-2/3,0,2/3]) for (const way of [-1,1]) {
    line([way*wide,.17,z*half],[way*(wide+.8),.02,z*half*1.15]);
    put(one,limb([[way*(wide+.72),.24,z*half*1.13],[way*(wide+.84),-.08,z*half*1.16]],.022,.016,5,3),wood);
  }
  for (const way of [-1,1]) line([0,high+.1,way*half],[0,.02,way*(half+1.5)]);
  // Inside: a mat, a bed for a hiker, and beside it a round basket, for somebody without legs.
  const mat=rug(1,[0x7d2f2a,0xd8b27a,0x2f4a4e]);
  mat.position.set(-.1,.03,0);
  mat.scale.set(1.1,1,1.75);
  one.add(mat);
  put(one,new THREE.CapsuleGeometry(.3,1.35,5,12).scale(1,.42,1),matte(0x35606a),-.72,.16,-.7).rotation.x=Math.PI/2;
  put(one,new THREE.CapsuleGeometry(.14,.4,5,10),matte(0xe4dcc8),-.72,.2,-1.75).rotation.z=Math.PI/2;
  for (let k=0;k<5;k++) put(one,new THREE.TorusGeometry(.42+.03*k,.045,6,22),matte(k%2 ? 0xa97c4c : 0xc29a62),.72,.06+.07*k,-1.1).rotation.x=Math.PI/2;
  put(one,new THREE.SphereGeometry(.42,14,8,0,7,0,1.4).scale(1,.3,1),matte(0xc23b2e),.72,.24,-1.1);
  // The lamp that throws the shadows.
  put(one,new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({color:0xffd9a0}),0,1.2,-.2).castShadow=false;
  put(one,new THREE.CylinderGeometry(.004,.004,1,3),rope,0,1.75,-.2).castShadow=false;
  one.position.set(TENT.x,0,TENT.z);
  one.rotation.y=TENT.turn;
  return one;
}

/** How far from its middle the rug begins. */
const HOLE=.7;
/** A round rug that somebody wove in rings, because rings are what there is to look at here. */
function rug(wide: number,colors: readonly number[]) {
  const flat=new THREE.Group(), css=colors.map(one=>"#"+one.toString(16).padStart(6,"0"));
  const top=new THREE.MeshStandardMaterial({roughness:1,map:picture(256,256,pen=>{
    pen.clearRect(0,0,256,256);
    for (let ring=15;ring>=0;ring--) {
      pen.fillStyle=css[(ring%5===0 ? 1 : ring%5<3 ? 0 : 2)%css.length]!;
      pen.beginPath(); pen.arc(128,128,8+8*ring,0,7); pen.fill();
      if (ring%5===0) for (let k=0;k<4+3*ring;k++) { const a=2*Math.PI*k/(4+3*ring); pen.fillStyle=css[0]!; pen.beginPath(); pen.arc(128+(4+8*ring)*Math.cos(a),128+(4+8*ring)*Math.sin(a),2.2,0,7); pen.fill(); }
    }
    // Wool, seen from near.
    for (let k=0;k<5200;k++) { const a=2*Math.PI*speck(k,1), r=128*Math.sqrt(speck(k,2)); pen.strokeStyle=k%2 ? "#0000001c" : "#ffffff16"; pen.beginPath(); pen.arc(128,128,r,a,a+6/Math.max(8,r)); pen.stroke(); }
    // It is dark under whoever sits here, and nobody has cut the hole in the middle: it was a small rug, once, that lay too near.
    const shade=(x: number,z: number,from: number,to: number,much: number)=>{ const soft=pen.createRadialGradient(x,z,from,x,z,to); soft.addColorStop(0,`rgba(16,8,10,${much})`); soft.addColorStop(1,"rgba(16,8,10,0)"); pen.fillStyle=soft; pen.fillRect(0,0,256,256); };
    for (const [x,z] of SEATS) shade(128+128*(x-FIRE.x)/wide,128+128*(z-FIRE.z)/wide,.26/wide*128,.5/wide*128,.8);
    shade(128,128,HOLE/wide*128,(HOLE+.24)/wide*128,.85);
  }),transparent:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  put(flat,new THREE.RingGeometry(HOLE,wide,phone ? 24 : 44).rotateX(-Math.PI/2),top,0,.012,0);
  put(flat,new THREE.CylinderGeometry(wide,wide*1.01,.024,phone ? 24 : 44,1,true),matte(colors[1]!));
  const fringe=matte(colors[1]!);
  for (let k=0;k<(phone ? 14 : 30);k++) { const a=2*Math.PI*k/(phone ? 14 : 30); put(flat,new THREE.BoxGeometry(.022,.012,.09),fringe,(wide+.03)*Math.sin(a),-.003,(wide+.03)*Math.cos(a)).rotation.y=a+.3*(speck(k,3)-.5); }
  return flat;
}

/** Thin glass with a light in it: a bell that was picked up after it fell, and still has some evening inside. */
function lanternBell(radius: number) {
  const profile=[[.06,-1.02],[.34,-.98],[.72,-.76],[.98,-.38],[1,.02],[.8,.42],[.5,.72],[.26,.9],[.2,1.02]].map(([r,y])=>new THREE.Vector2(r!*radius,y!*radius));
  return new THREE.LatheGeometry(profile,phone ? 9 : 16);
}
/** It shines from the middle out. `much` is how strong. */
const glass=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{much:{value:1}},
  vertexShader:`varying vec3 out_,eye;void main(){
    vec4 at=vec4(position,1.);vec3 way=normal;
    #ifdef USE_INSTANCING
      at=instanceMatrix*at;way=mat3(instanceMatrix)*way;
    #endif
    out_=normalMatrix*way;vec4 view=modelViewMatrix*at;eye=-view.xyz;gl_Position=projectionMatrix*view;}`,
  fragmentShader:`uniform float much;varying vec3 out_,eye;void main(){
    float facing=abs(dot(normalize(out_),normalize(eye))),core=pow(facing,3.);
    vec3 color=mix(vec3(.95,.24,.05),vec3(1.7,1.05,.42),core)*(.35+.65*core)*much;
    gl_FragColor=vec4(color,.35+.45*core+.3*pow(1.-facing,3.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`});

/** Blue enamel with white specks, and a dent that everybody says was there before. */
function kettle() {
  const one=new THREE.Group(), blue=new THREE.MeshStandardMaterial({roughness:.28,metalness:.1,map:picture(128,64,pen=>{
    pen.fillStyle="#2c4f6e"; pen.fillRect(0,0,128,64);
    for (let k=0;k<420;k++) { pen.fillStyle=k%7 ? "#dfe8ee" : "#8fb0c6"; pen.beginPath(); pen.arc(128*speck(k,1),64*speck(k,2),.35+.75*speck(k,3)**3,0,7); pen.fill(); }
    const soot=pen.createLinearGradient(0,64,0,30); soot.addColorStop(0,"#0b0908f0"); soot.addColorStop(1,"#0b090800"); pen.fillStyle=soot; pen.fillRect(0,0,128,64);
  })}), iron=matte(0x2a2624,{roughness:.5,metalness:.4});
  const body=new THREE.LatheGeometry([[0,0],[.15,0],[.185,.03],[.195,.09],[.17,.16],[.12,.2],[.09,.215]].map(([r,y])=>new THREE.Vector2(r!,y!)),phone ? 14 : 26), at=body.attributes.position!;
  for (let i=0;i<at.count;i++) { const dent=.03*Math.exp(-(((at.getX(i)-.15)/.06)**2+((at.getY(i)-.1)/.05)**2)); at.setX(i,at.getX(i)-dent); }
  body.computeVertexNormals();
  put(one,body,blue);
  put(one,limb([[0,.08,.16],[0,.12,.25],[0,.2,.29],[0,.215,.315]],.038,.016,8,9),blue);
  const lid=new THREE.Group();
  put(lid,new THREE.LatheGeometry([[0,.045],[.06,.035],[.098,.004],[.1,-.006]].map(([r,y])=>new THREE.Vector2(r!,y!)),phone ? 12 : 22),blue);
  put(lid,new THREE.SphereGeometry(.018,8,6),iron,0,.058,0);
  put(one,limb([[-.14,.17,0],[-.15,.3,0],[0,.41,0],[.15,.3,0],[.14,.17,0]],.011,.011,6,16),iron);
  const whole=weld(one), top=weld(lid);
  top.position.y=.215;
  top.name="lid";
  return whole.add(top);
}

/** Three sticks over the fire, and a chain with the kettle on it. */
function hearth() {
  const one=new THREE.Group(), wood=matte(0x4c372e), iron=matte(0x2a2624,{roughness:.5,metalness:.4}), stone=matte(0x5d4b4a);
  for (let k=0;k<3;k++) { const a=2.2+k*2.094; put(one,limb([[.92*Math.sin(a),-.1,.92*Math.cos(a)],[.4*Math.sin(a)+.03,.95,.4*Math.cos(a)],[-.1*Math.sin(a),1.86,-.1*Math.cos(a)]],.03,.02,6,7),wood); }
  put(one,new THREE.TorusGeometry(.06,.016,5,14),matte(0xc9b688),0,1.7,0).rotation.x=1.3;
  for (let k=0;k<7;k++) put(one,new THREE.TorusGeometry(.021,.005,4,8),iron,0,1.62-.062*k,0).rotation.y=k%2*Math.PI/2;
  for (let k=0;k<9;k++) { const a=2*Math.PI*k/9; put(one,new THREE.DodecahedronGeometry(.11+.05*speck(k,2)),stone,.44*Math.sin(a),.04,.44*Math.cos(a)).rotation.set(k,k*2,0); }
  // What burns, and what will.
  for (let k=0;k<4;k++) put(one,limb([[-.32*Math.cos(k*.8),.05+.03*k,-.32*Math.sin(k*.8)],[.3*Math.cos(k*.8),.1+.03*k,.3*Math.sin(k*.8)]],.045,.038,6,3),matte(0x1c1412));
  one.position.set(FIRE.x,0,FIRE.z);
  return one;
}

/** The pole that grew like this, with the large lantern on it. */
function pole() {
  const one=new THREE.Group(), wood=matte(0x5b4238);
  put(one,limb([[0,-.2,0],[-.03,.9,.02],[.04,1.9,-.02],[-.04,2.75,0],[.12,3.12,.08],[.4,3.12,.22],[.5,2.94,.28]],.068,.026,8,30),wood);
  for (const [up,turn] of [[1.1,.6],[1.75,3.4],[2.4,1.9]] as const) put(one,limb([[0,up,0],[.11*Math.sin(turn),up+.05,.11*Math.cos(turn)],[.16*Math.sin(turn),up+.12,.16*Math.cos(turn)]],.022,.012,5,4),wood);
  // Which way it is to everywhere, by somebody who had been.
  const signs: [string, number, number][]=[["SUN",2.05,-1.62],["STARS",1.76,1.5],["TEA",1.48,-1.9]];
  const words=new THREE.MeshStandardMaterial({roughness:.9,map:picture(256,216,pen=>signs.forEach(([word],n)=>{
    pen.save(); pen.beginPath(); pen.rect(0,72*n,256,72); pen.clip(); pen.translate(0,72*n);
    pen.fillStyle="#7a5a44"; pen.fillRect(0,0,256,72);
    for (let k=0;k<26;k++) { pen.strokeStyle=k%3 ? "#3a271c40" : "#c8a07a30"; pen.beginPath(); pen.moveTo(0,72*speck(k,1+n)); pen.lineTo(256,72*speck(k,1+n)+6*(speck(k,2)-.5)); pen.stroke(); }
    pen.fillStyle="#f1e2c4"; pen.font="bold 44px serif"; pen.textAlign="center"; pen.textBaseline="middle"; pen.fillText(word,128,39); pen.restore();
  }))});
  signs.forEach(([word,up,turn],n)=>{
    const plank=new THREE.BoxGeometry(.62,.17,.025), uv=plank.attributes.uv!;
    for (let i=0;i<uv.count;i++) uv.setY(i,1-(n+1-uv.getY(i))/signs.length);
    const board=put(one,plank,words,.3*Math.sin(turn),up,.3*Math.cos(turn));
    board.rotation.y=turn-Math.PI/2;
    board.rotation.z=.05*(speck(word.length,3)-.5);
  });
  one.position.set(POLE.x,0,POLE.z);
  return one;
}

export function campOf(): THREE.Object3D {
  const still=new THREE.Group(), box=crate();
  box.position.set(4.2,0,-2.3);
  box.rotation.y=-.6;
  still.add(hearth(),pole(),box);
  for (const [x,z,turn] of SEATS) {
    const shape=new THREE.SphereGeometry(.36,phone ? 12 : 18,8), at=shape.attributes.position!;
    for (let i=0;i<at.count;i++) { const y=at.getY(i), out=Math.hypot(at.getX(i),at.getZ(i)); at.setY(i,.075+.2*y-.05*Math.exp(-((out/.14)**2))*Number(y>0)); }
    shape.computeVertexNormals();
    put(still,shape,matte([0x7a3440,0x3d5560,0x8a6a3a][Math.round(x)%3]!),x,0,z).rotation.y=turn;
  }
  const mat=rug(RUG,[0x5a2a34,0xd0a870,0x274049]);
  mat.position.set(FIRE.x,.012,FIRE.z);
  still.add(mat);
  // Wool dries here: one mitten of each pair, and something very long with no arms.
  const from=new THREE.Vector3(-6.9,2.02,-4.2), to=new THREE.Vector3(-9.6,1.9,-1.4), rope=matte(0xd8c9a4), hang=(t: number)=>from.clone().lerp(to,t).setY(2-.42*Math.sin(Math.PI*t)-.06*t);
  put(still,limb([0,.25,.5,.75,1].map(t=>hang(t).toArray() as [number, number, number]),.009,.009,3,12),rope).castShadow=false;
  put(still,limb([[to.x,-.2,to.z],[to.x-.04,1,to.z+.03],[to.x,2.02,to.z]],.045,.034,6,7),matte(0x5b4238));
  [0xc23b2e,0x35608a,0x4f7a41,0xc99a35].forEach((color,i)=>{
    const {x,y,z}=hang(.12+.13*i), wool=matte(color);
    put(still,new THREE.SphereGeometry(.1,10,8).scale(.8,1.25,.45),wool,x,y-.15,z).rotation.y=.8;
    put(still,new THREE.SphereGeometry(.045,8,6).scale(1.2,.8,.7),wool,x+.06,y-.13,z-.06);
    put(still,new THREE.CylinderGeometry(.075,.07,.07,10),matte(0xe8dcc8),x,y-.02,z).scale.z=.55;
  });
  const long=[.66,.74,.84,.93].map(t=>hang(t)), sweater=new THREE.CatmullRomCurve3([long[0]!.clone().setY(.72),long[0]!.clone().setY(1.3),long[0]!,long[1]!.clone().add(new THREE.Vector3(0,.03,0)),long[2]!,long[2]!.clone().setY(1.2),long[2]!.clone().setY(.5)]);
  const knit=new THREE.TubeGeometry(sweater,phone ? 24 : 50,.085,phone ? 7 : 11,false), k=knit.attributes.position!, shades=new Float32Array(3*k.count), stripes=[0xc23b2e,0xe9dfc4,0x35606a].map(one=>new THREE.Color(one));
  for (let i=0;i<k.count;i++) { const one=stripes[Math.floor(i/(phone ? 8 : 12)/(phone ? 2 : 3))%3]!; shades.set([one.r,one.g,one.b],3*i); }
  knit.setAttribute("color",new THREE.BufferAttribute(shades,3));
  put(still,knit,painted({side:THREE.DoubleSide}));
  still.add(tent());
  return weld(still);
}

// ---- What moves ----

/** The line of small lanterns: from the pole, over the fire, to the tent. */
const STRING={from:new THREE.Vector3(POLE.x+.1,3.02,POLE.z+.06),to:new THREE.Vector3(-3.78,2.72,-.5),sag:.62,count:phone ? 7 : 9};
const MOTHS=phone ? 7 : 12;

/** Everything at the camp that is not still. It is drawn beside `campOf`. */
export function campLife({group,height,sound}: Stage) {
  const whole=new THREE.Group(), middle=new THREE.Vector3(X,height(X,0),0), play=typeof document==="undefined" ? null : theatre();
  whole.position.copy(middle);
  group.add(whole);
  lit.play.value=play?.map ?? null;
  // A world gives back every picture that hangs somewhere in it. The cloth has this one only in its shader.
  if (play) put(whole,new THREE.PlaneGeometry(.01,.01),new THREE.MeshBasicMaterial({map:play.map})).visible=false;

  const large=glass(), small=glass(), big=put(whole,lanternBell(.2).translate(0,-.26,0),large,LANTERN.x,LANTERN.y,LANTERN.z);
  big.castShadow=false;
  const core=put(whole,new THREE.SphereGeometry(.065,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffd890).multiplyScalar(5)}),LANTERN.x,LANTERN.y-.3,LANTERN.z);
  core.castShadow=false;
  const cord=put(whole,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:9},(_,i)=>onString(i/8))),phone ? 16 : 32,.008,3),matte(0x2a2226));
  cord.castShadow=false;
  const row=new THREE.InstancedMesh(lanternBell(.085).translate(0,-.09,0),small,STRING.count);
  row.frustumCulled=false;
  whole.add(row);
  // The air round each of them shines too.
  const glows=new THREE.BufferAttribute(new Float32Array(3*STRING.count),3), halos=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",glows),dots({size:.95,color:0xff9a48,blending:THREE.AdditiveBlending}));
  const halo=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute([LANTERN.x,LANTERN.y-.28,LANTERN.z],3)),dots({size:2.6,color:0xff9a48,blending:THREE.AdditiveBlending}));
  halos.frustumCulled=false;
  whole.add(halos,halo);
  function onString(t: number) { return STRING.from.clone().lerp(STRING.to,t).setY(THREE.MathUtils.lerp(STRING.from.y,STRING.to.y,t)-STRING.sag*4*t*(1-t)); }

  // Light on the ground, where a lamp and a doorway throw it. Nothing here costs a light of its own.
  const pools=[[LANTERN.x,LANTERN.z+.3,3.4],[TENT.x+2.6*Math.sin(TENT.turn),TENT.z+3.3*Math.cos(TENT.turn),2.7],[FIRE.x,FIRE.z,3.1]].map(([x,z,wide])=>{
    const shape=new THREE.CircleGeometry(wide,28).rotateX(-Math.PI/2), at=shape.attributes.position!, one=new THREE.Mesh(shape,new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{much:{value:0},wide:{value:wide}},
      vertexShader:"varying vec2 at;void main(){at=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:"uniform float much,wide;varying vec2 at;void main(){float out_=length(at)/wide;gl_FragColor=vec4(vec3(1.,.5,.2)*much*pow(max(0.,1.-out_),2.2),1.);\n#include <colorspace_fragment>\n}",
    }));
    for (let i=0;i<at.count;i++) at.setY(i,height(X+x!+at.getX(i),z!+at.getZ(i))-middle.y+.03);
    one.position.set(x!,0,z!);
    one.renderOrder=2;
    whole.add(one);
    return one.material as THREE.ShaderMaterial;
  });

  const pot=kettle(), lid=pot.getObjectByName("lid")!, HANGS=new THREE.Vector3(FIRE.x,.8,FIRE.z);
  pot.position.copy(HANGS);
  whole.add(pot);
  const PUFFS=phone ? 22 : 44, puffs=new THREE.BufferAttribute(new Float32Array(3*PUFFS),3), steam=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",puffs),dots({size:.5,color:0xe8dcd4,opacity:.13}));
  steam.frustumCulled=false;
  whole.add(steam);

  const wing=new THREE.PlaneGeometry(.045,.05,2,1), at=wing.attributes.position!;
  for (let i=0;i<at.count;i++) at.setZ(i,.02*Math.abs(at.getX(i))/.025);
  const moths=new THREE.InstancedMesh(wing.rotateX(-Math.PI/2),matte(0xcdb49a,{side:THREE.DoubleSide,emissive:0x8a5a34,emissiveIntensity:.5}),MOTHS);
  moths.frustumCulled=false;
  whole.add(moths);

  const matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), way=new THREE.Euler(), spot=new THREE.Vector3(), one=new THREE.Vector3(1,1,1);
  let drawn=-9, hummed=0, sang=0, chimed=0;
  return (now: Now)=>{
    const {time,focus,there,dt,still}=now, away=Math.hypot(focus.x-X,focus.z);
    whole.visible=away<150;
    if (!whole.visible) return;
    const dark=night(now), flicker=flickers(time);
    const pot_=there.marks.find(mark=>mark.kind==="kettle"), age=pot_ ? pot_.value : -1, boils=age<0 ? 0 : rise(.35*BOILS,BOILS,age)*(1-rise(HOT-40,HOT,age)), whistles=age>BOILS && age<BOILS+9 ? rise(BOILS,BOILS+1.4,age)*(1-rise(BOILS+7,BOILS+9,age)) : 0;
    lit.inner.value=(.10+1.15*dark)*flicker;
    large.uniforms.much!.value=(.6+.9*dark)*flicker;
    small.uniforms.much!.value=(.5+.8*dark)*(1+.06*Math.sin(time*2.1));
    (halos.material as THREE.PointsMaterial).opacity=.08+.34*dark;
    (halo.material as THREE.PointsMaterial).opacity=(.10+.42*dark)*flicker;
    pools[0]!.uniforms.much!.value=.34*dark*flicker;
    pools[1]!.uniforms.much!.value=.42*dark*flicker;
    pools[2]!.uniforms.much!.value=.30*dark*(1+.2*Math.sin(time*9)*Math.sin(time*4.3));
    if (play && dark>.05 && away<46 && Math.abs(there.phase*1500-drawn)>(still ? 2 : .07)) { drawn=there.phase*1500; play.show(there.phase*1500+1500*(Math.floor(performance.timeOrigin/1.5e6)%7),whistles); }

    const gust=gustAt(X,0);
    for (let i=0;i<STRING.count;i++) {
      onString((i+.7)/(STRING.count+.4)).toArray(tmp);
      spot.fromArray(tmp);
      way.set(.10*Math.sin(time*1.7+i),0,-(.12+.34*gust)-.10*Math.sin(time*2.3+i*1.9)*(.4+gust));
      glows.setXYZ(i,spot.x,spot.y-.1,spot.z);
      row.setMatrixAt(i,matrix.compose(spot,turn.setFromEuler(way),one));
    }
    row.instanceMatrix.needsUpdate=glows.needsUpdate=true;
    big.rotation.z=-.05-.12*gust-.03*Math.sin(time*1.3);

    // It hangs still until it is hot, and then it trembles, and its lid talks.
    pot.rotation.z=.02*Math.sin(time*1.1)+.012*boils*Math.sin(time*31);
    pot.rotation.y=.5+.12*Math.sin(time*.31);
    lid.position.y=.215+(still ? 0 : .022*Math.max(0,Math.sin(time*23))*Math.max(whistles,.5*rise(.6,1,boils)));
    lid.rotation.z=still ? 0 : .12*Math.sin(time*19)*whistles;
    const mouth=.32;
    for (let i=0;i<PUFFS;i++) {
      const own=(i/PUFFS+time*(.16+.05*speck(i,2)))%1, fast=1+1.6*whistles;
      puffs.setXYZ(i,FIRE.x+mouth*Math.sin(pot.rotation.y)-.9*own*own*(.6+gust)+.12*own*Math.sin(i*2.4+time),boils>.02 && i<PUFFS*(.25+.75*boils) ? HANGS.y+.22+1.5*own*fast : -9,FIRE.z+mouth*Math.cos(pot.rotation.y)+.14*own*Math.cos(i*1.7+time));
    }
    puffs.needsUpdate=true;
    if (boils>.05 && away<30) { sound.keep("simmer",.018*boils*(1-away/30),640,1.4,side(now,X+FIRE.x,FIRE.z)); if ((hummed-=dt)<0 && boils>.5) { hummed=.1+.18*speck(Math.floor(time*9),1); sound.tone(2300+500*speck(Math.floor(time*9),2),.03,.012*boils*(1-away/30),"triangle",1700); } }
    if (whistles>0 && away<130) {
      // Two notes, a little apart, that climb and give up together.
      const loud=.03*whistles*(1-away/130);
      sound.keep("whistle",loud*1.6,2050+170*whistles+20*Math.sin(time*31),14,side(now,X+FIRE.x,FIRE.z));
      if ((sang-=dt)<0) { sang=.16; sound.tone(1568+90*whistles,.24,loud,"sine",1575+90*whistles); sound.tone(1976+90*whistles,.24,loud*.6,"sine",1970+90*whistles); }
    }
    // The lanterns touch when it blows.
    if (away<28 && gust>.75 && (chimed-=dt)<0) { chimed=.5+2.2*speck(Math.floor(time*3),7); const n=[1047,1175,1319,1568,1760][Math.floor(5*speck(Math.floor(time*3),8))]!; sound.tone(n,1.3,.012*(1-away/28),"sine",n*.998); sound.tone(n*2.76,.5,.004*(1-away/28),"sine",n*2.75); }

    // Each goes round the large lantern on a way of its own, and hits it now and then.
    for (let i=0;i<MOTHS;i++) {
      const own=time*(.9+.7*speck(i,2))+i*2.4, out=(.24+.55*speck(i,3))*(1+.45*Math.sin(own*1.31)), show=dark*Number(!still || i<4);
      spot.set(LANTERN.x+out*Math.sin(own),LANTERN.y-.3+.34*Math.sin(own*1.7+i)-.1*speck(i,4),LANTERN.z+out*Math.cos(own*.93));
      way.set(.5*Math.sin(own*2),own+Math.PI/2,1.1*Math.sin(time*(26+5*speck(i,5))+i));
      moths.setMatrixAt(i,matrix.compose(spot,turn.setFromEuler(way),scale.setScalar(show>.1 ? show : 0)));
    }
    moths.instanceMatrix.needsUpdate=true;
  };
}
const tmp: [number, number, number]=[0,0,0], scale=new THREE.Vector3();
