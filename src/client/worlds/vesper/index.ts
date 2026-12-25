// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Vesper looks: a huge red sun that never sets, black sails that face it,
// and a line of light that never keeps still.
// `server/src/game/worlds/vesper.rt` says what is where.
import * as THREE from "three";
import { faceWest, hills, noise, rise, speck } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { lump, matte, put, skyline } from "../props.ts";
import { finds } from "./finds.ts";
import { breathBell, embers, pacer, shadeling } from "./life.ts";

/** The server's middle of Vesper. */
const X=6000;
const STAIR={x:X-420,z:-50}, STEPS=9, STEP_WIDE=1.5, ICE={x:X+420,z:60};

/** How far west somebody is of the line where the light ends, in meters. */
const lit=({there,focus}: Now)=>(there.dials[0] ?? 0)-(focus.x-X);
/** While the end of the story plays, the sun comes all the way up. */
function dawn({there}: Now) {
  const scene=there.scenes.find(one=>one.id==="sunrise");
  return scene ? rise(0,12,scene.age)*(1-rise(scene.lasts-10,scene.lasts,scene.age)) : 0;
}

const HOT=new THREE.Color(0xc4693a), SAND=new THREE.Color(0xb98a5c), MOSS=new THREE.Color(0x8d7260), FROST=new THREE.Color(0x8b9bb4), GLASS=new THREE.Color(0x3e6f86);

function height(x: number,z: number) {
  const east=x-X;
  const dunes=1.7*Math.pow(.5+.5*Math.sin(east/17+1.8*noise(east/60,z/45)),2)*rise(150,330,-east);
  const roll=1.7*hills(east/46,z/46)*(1-.6*rise(200,400,Math.abs(east)));
  const away=Math.hypot(x-STAIR.x,z-STAIR.z);
  // The steps of the Sunstair, too even to be natural.
  const stair=Math.max(0,STEPS-Math.floor(away/STEP_WIDE));
  const calm=rise(5,16,Math.hypot(east,z))*rise(12,24,away)*(1-rise(30,40,46-Math.hypot(x-ICE.x,z-ICE.z)));
  return (dunes+roll)*calm+stair*.85;
}

/** Red by day and blue at the far end, by where the sun stands for this player. */
const sun=new THREE.Color(), sky=new THREE.Color(), horizon=new THREE.Color(), bounce=new THREE.Color();
const ramp=(into: THREE.Color,day: number,dusk: number,night: number,sunlit: number)=>
  sunlit>0 ? into.setHex(dusk).lerp(scratch.setHex(day),Math.min(1,sunlit)) : into.setHex(dusk).lerp(scratch.setHex(night),Math.min(1,-sunlit));
const scratch=new THREE.Color();

export const vesper: Painter={
  height,
  soil(x,z,color) {
    const east=x-X+22*noise(x/30,z/30), grain=1+.22*hills(x/4,z/4);
    color.copy(MOSS).lerp(SAND,rise(60,190,-east)).lerp(HOT,rise(240,400,-east)).lerp(FROST,rise(110,260,east));
    const away=Math.hypot(x-STAIR.x,z-STAIR.z);
    if (away<STEPS*STEP_WIDE) color.setHex(away%STEP_WIDE<.22 ? 0x5d3427 : 0xa9643f);
    const ice=1-rise(38,43,Math.hypot(x-ICE.x,z-ICE.z)+3*noise(x/6,z/6));
    if (ice) color.lerp(GLASS,ice);
    color.multiplyScalar(ice>.5 ? 1+.5*Math.max(0,1-9*Math.abs(noise(x/7,z/7))) : grain);
  },
  trail:0xc9a987,
  light(now) {
    const up=Math.max(lit(now)/300,dawn(now)*.9), sunlit=THREE.MathUtils.clamp(up,-1,1);
    // The sun stands on the horizon at the line, and higher to the west of it.
    const high=Math.max(.13,.13+.5*sunlit), bright=rise(-.42,.12,sunlit);
    return {
      sun:ramp(sun,0xffb27a,0xff7a3c,0x7f9be0,sunlit),
      strength:.55+2.9*bright,
      from:bright>.05 ? [-30,34*high,-4] : [-14,30,10],
      sky:ramp(sky,0xc98560,0x5a4a7c,0x070b1e,sunlit*1.15),
      horizon:ramp(horizon,0xf0a878,0xd9694a,0x18203c,sunlit*1.15),
      fill:1.05+.35*Math.max(0,sunlit),
      bounce:ramp(bounce,0xa8623c,0x6b3d3a,0x1c2742,sunlit),
      haze:[28,135],
      lamp:1-rise(-.62,-.2,sunlit),
    };
  },
  models:{
    "sail-tree"() {
      const tree=new THREE.Group();
      put(tree,new THREE.CylinderGeometry(.09,.26,6.4,8),matte(0xb7b1a8,{roughness:.6}),0,3.2,0);
      // One black leaf, always square to the sun in the west.
      const leaf=new THREE.Shape();
      leaf.moveTo(0,0);
      leaf.bezierCurveTo(2.3,.8,2.1,3.4,0,5.4);
      leaf.bezierCurveTo(-2.1,3.4,-2.3,.8,0,0);
      const sail=put(tree,new THREE.ShapeGeometry(leaf,14),matte(0x17131a,{side:THREE.DoubleSide,roughness:.45}),-.2,2.3,0);
      sail.rotation.y=-Math.PI/2;
      for (let i=0;i<5;i++) put(tree,new THREE.CylinderGeometry(.012,.02,1.6,4),matte(0x4a3740),-.17,3.3+.7*i,.3*(i%2 ? 1 : -1)).rotation.x=(i%2 ? 1 : -1)*.9;
      return faceWest(tree);
    },
    bell:()=>bell(.26),
    kite() {
      const kite=new THREE.Group(), skin=matte(0xd98a5a,{side:THREE.DoubleSide,roughness:.5});
      put(kite,lump(.55,14),matte(0x6b4a42),0,.2,0);
      put(kite,new THREE.CylinderGeometry(.008,.008,6,3),matte(0xe8dcc8),0,3,0);
      const wing=new THREE.BufferGeometry();
      wing.setAttribute("position",new THREE.Float32BufferAttribute([0,.12,1.1, 1.7,.35,-.2, 0,0,-1, -1.7,.35,-.2, 0,.12,1.1, 0,0,-1],3));
      wing.setIndex([0,1,2,3,4,5]);
      wing.computeVertexNormals();
      put(kite,wing,skin,0,6,0);
      for (let i=0;i<4;i++) put(kite,new THREE.SphereGeometry(.07-.012*i,7,6),matte(0x5a2f38),0,5.95-.16*i,-1.1-.32*i);
      return faceWest(kite);
    },
    stone() { const one=new THREE.Group(); put(one,lump(.9,4),matte(0x6f5a55),0,.3,0); return one; },
    "red-rock"() {
      const one=new THREE.Group();
      put(one,lump(1.1,6,.4),matte(0x9c4a2c),0,.6,0).scale.set(1,1.5,.85);
      put(one,lump(.5,8,.4),matte(0x7d3a26),1,.15,.4);
      return one;
    },
    ice() {
      const one=new THREE.Group(), look=matte(0x9cc4e6,{roughness:.14,emissive:0x16324e,emissiveIntensity:.6});
      for (let i=0;i<5;i++) {
        const tall=.7+1.5*speck(i,2), shard=put(one,new THREE.ConeGeometry(.3+.1*speck(i,3),tall,5),look,.5*Math.sin(i*2.5),tall*.42,.5*Math.cos(i*2.5));
        shard.rotation.set(.35*Math.cos(i*2.5),i,-.35*Math.sin(i*2.5));
      }
      return one;
    },
    "ice-tree"() {
      const tree=new THREE.Group(), look=matte(0xc4e4f6,{roughness:.1,emissive:0x2a4c66,emissiveIntensity:.5});
      put(tree,new THREE.CylinderGeometry(.06,.2,2.8,6),look,0,1.4,0);
      // The wind grew them, so every branch leans to the west.
      for (let i=0;i<13;i++) {
        const long=.6+.9*speck(i,5), up=1+.17*i, twig=put(tree,new THREE.ConeGeometry(.05,long,5),look,-.36*long,up,.5*(speck(i,6)-.5));
        twig.rotation.set(1.4*(speck(i,6)-.5),0,1.15+.3*speck(i,7));
      }
      return faceWest(tree);
    },
    tuft() {
      const one=new THREE.Group(), blade=matte(0x33242e,{side:THREE.DoubleSide});
      for (let i=0;i<5;i++) {
        const leaf=put(one,new THREE.CircleGeometry(.13,6),blade,.12*Math.sin(i*2.4),.16,.12*Math.cos(i*2.4));
        leaf.scale.set(.5,1.6,1);
        leaf.rotation.set(-.3,i*2.4,0);
        leaf.castShadow=false;
      }
      return one;
    },
    seats() {
      const one=new THREE.Group(), dent=matte(0x3f2f2c);
      for (let row=0;row<5;row++) for (let k=0;k<9;k++) {
        const seat=put(one,new THREE.CircleGeometry(.3,16),dent,-1.6+.85*row,.06,(k-4)*.8+.2*(row%2));
        seat.rotation.x=-Math.PI/2;
        seat.castShadow=false;
        put(one,new THREE.TorusGeometry(.31,.05,5,16),matte(0x8a6a55),seat.position.x,.05,seat.position.z).rotation.x=Math.PI/2;
      }
      put(one,new THREE.SphereGeometry(.07,9,7),matte(0xf1e6d4),-1.6,.1,0);
      return one;
    },
    tied() {
      const one=new THREE.Group();
      put(one,lump(.5,22),matte(0x57505e),0,.2,0);
      const leaf=put(one,new THREE.CircleGeometry(.26,8),matte(0x17131a,{side:THREE.DoubleSide}),-.12,.72,.2);
      leaf.scale.y=1.5;
      const wool=matte(0xc23b2e,{roughness:1});
      put(one,new THREE.SphereGeometry(.12,10,8),wool,.17,.72,.2).scale.set(.8,1.25,.45);
      put(one,new THREE.SphereGeometry(.05,8,6),wool,.28,.7,.2).scale.set(1.2,.8,.7);
      put(one,new THREE.TorusGeometry(.06,.018,6,12),matte(0xe8dcc8),.04,.6,.24);
      return one;
    },
    scoreboard() {
      const one=new THREE.Group(), pale=matte(0xe9c9a4);
      put(one,new THREE.BoxGeometry(1.9,1.5,.28),matte(0x7d4a35),0,.9,0);
      for (let i=0;i<70;i++) put(one,new THREE.BoxGeometry(.02,.11,.02),pale,-.8+.12*(i%14),1.12-.17*Math.floor(i/14),.15).rotation.z=.2*(speck(i,1)-.5);
      for (const x of [-.4,.4]) put(one,new THREE.TorusGeometry(.1,.018,6,16),pale,x,1.42,.15);
      return one;
    },
    sleepers() {
      const one=new THREE.Group();
      for (const [side,back,mark] of [[-1,0xe8cfa6,0xb98a5c],[1,0x3b4257,0x20263a]] as [number,number,number][]) {
        const coil=new THREE.Group();
        for (let i=0;i<4;i++) {
          const ring=put(coil,new THREE.TorusGeometry(.42-.1*i,.085,8,26),matte(i%2 ? mark : back),0,.09+.085*i,0);
          ring.rotation.x=Math.PI/2;
        }
        put(coil,new THREE.SphereGeometry(.11,10,8),matte(back),side*.1,.45,.02).scale.set(1.5,.6,1);
        // Two rattles, touching in the middle.
        for (let k=0;k<6;k++) put(coil,new THREE.SphereGeometry(.05-.004*k,8,6),matte(0xd8b988),side*(-.4-.045*k+.24),.14+.03*k,.32).scale.x=.6;
        coil.position.x=side*.5;
        one.add(coil);
      }
      return one;
    },
    // It faces the wrong way: toward the stars.
    deckchair:()=>deckchair(1),
    "blank-stone"() { const one=new THREE.Group(); put(one,new THREE.BoxGeometry(.55,2.5,1.5),matte(0x8f8378),0,1.25,0); return one; },
    "mitten-nest"() {
      const one=new THREE.Group();
      for (let i=0;i<41;i++) {
        const turn=i*2.4, out=.16*Math.sqrt(i), wool=matte([0xc23b2e,0x35608a,0x4f7a41,0xc99a35,0x7a4f8c][i%5]!,{roughness:1});
        const palm=put(one,new THREE.SphereGeometry(.12,8,6),wool,out*Math.sin(turn),.07+.3*rise(.5,1,out),out*Math.cos(turn));
        palm.scale.set(.8,.4,1.3);
        palm.rotation.y=turn;
      }
      return one;
    },
    tracks() {
      const one=new THREE.Group(), dark=matte(0x6d3c28);
      for (const z of [-.35,.35]) for (let i=0;i<34;i++) {
        const mark=put(one,new THREE.BoxGeometry(.3,.02,.13),dark,-13+.4*i,.05,z);
        mark.castShadow=false;
      }
      put(one,lump(2.4,41,.12),matte(0xb8734a),2.6,-.2,0).scale.set(1.3,.75,1.9);
      return one;
    },
    cup() {
      const one=new THREE.Group();
      put(one,lump(.4,17,.18),matte(0x81756c),0,.2,0);
      put(one,new THREE.CylinderGeometry(.13,.09,.16,14,1,true),matte(0xd9cbb4,{side:THREE.DoubleSide}),0,.62,0);
      return one;
    },
  },
  source:()=>breathBell(bell(.42)),
  creatures:{pacer,embers},
  companions:{shadeling},
  finds,
  finishes:{
    // Pale scales throw the heat back. Dark ones keep what little there is.
    "vesper-sun":{dark:0xa8764a,light:0xfff1d6,share:.62},
    "vesper-dark":{dark:0x0c1022,light:0x6d7fae,share:.6},
  },
  build,
};

function bell(radius: number) {
  const one=new THREE.Group();
  put(one,new THREE.CylinderGeometry(.02,.04,radius*1.5,6),matte(0x4d3a45),0,radius*.7,0);
  const glass=put(one,new THREE.SphereGeometry(radius,16,11),matte(0x9fe8da,{roughness:.12,transparent:true,opacity:.5,emissive:0x2c8f86,emissiveIntensity:.45}),0,radius*1.75,0);
  glass.scale.y=.88;
  glass.name="glass";
  put(one,new THREE.SphereGeometry(radius*.2,8,6),matte(0xffe2a8,{emissive:0xffb656,emissiveIntensity:1}),0,radius*1.65,0);
  return one;
}

function deckchair(way: number) {
  const chair=new THREE.Group(), wood=matte(0x9a6b42);
  for (const z of [-.32,.32]) {
    put(chair,new THREE.BoxGeometry(1.25,.05,.05),wood,0,.36,z).rotation.z=.5*way;
    put(chair,new THREE.BoxGeometry(1.1,.05,.05),wood,0,.3,z).rotation.z=-.55*way;
  }
  for (let i=0;i<5;i++) {
    const strip=put(chair,new THREE.BoxGeometry(1.12,.02,.125),matte(i%2 ? 0xe9dfc4 : 0xb5372c),0,.42,-.25+.125*i);
    strip.rotation.z=.5*way;
  }
  put(chair,new THREE.TorusGeometry(.04,.014,6,12),matte(0xd8b23a,{metalness:.6,roughness:.3}),.25*way,.05,.1).rotation.x=Math.PI/2;
  return chair;
}

function build({sky,group}: Stage) {
  // The sun, more than four times as wide as ours.
  const face=new THREE.Mesh(new THREE.CircleGeometry(12,48),new THREE.MeshBasicMaterial({color:0xff8a4a,fog:false,depthWrite:false,depthTest:false}));
  const halo=new THREE.Mesh(new THREE.CircleGeometry(34,48),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,uniforms:{tint:{value:new THREE.Color(0xff6a30)},strength:{value:1}},
    vertexShader:"varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"uniform vec3 tint;uniform float strength;varying vec2 v;void main(){float d=max(0.,1.-2.*length(v));gl_FragColor=vec4(tint*d*d*strength*.9,1.);}",
  }));
  halo.renderOrder=-19;
  face.renderOrder=-18;
  const disc=new THREE.Group();
  disc.add(halo,face);
  // It looks back at the middle, wherever the sky is.
  disc.rotation.y=Math.atan2(138,14);
  sky.add(disc);
  // More stars than anybody has ever seen.
  const spots=new Float32Array(1500*3), shades=new Float32Array(1500*3);
  for (let i=0;i<1500;i++) {
    const y=.03+.97*speck(i,1), turn=2*Math.PI*speck(i,2), wide=Math.sqrt(1-y*y), glow=.35+.65*speck(i,3)**3;
    spots.set([142*wide*Math.sin(turn),142*y,142*wide*Math.cos(turn)],i*3);
    shades.set([glow,glow*(.86+.14*speck(i,4)),glow*(.8+.2*speck(i,5))],i*3);
  }
  const field=new THREE.BufferGeometry();
  field.setAttribute("position",new THREE.BufferAttribute(spots,3));
  field.setAttribute("color",new THREE.BufferAttribute(shades,3));
  const stars=new THREE.Points(field,new THREE.PointsMaterial({size:1.7,sizeAttenuation:false,vertexColors:true,transparent:true,fog:false,depthWrite:false,depthTest:false}));
  stars.renderOrder=-19;
  stars.frustumCulled=false;
  sky.add(stars);
  const ridge=skyline(9,31,2);
  sky.add(ridge);
  // The second chair, for whoever turned the first.
  const second=deckchair(1);
  second.position.set(X+6,height(X+6,3.4),3.4);
  group.add(second);
  return (now: Now)=>{
    const sunlit=THREE.MathUtils.clamp(Math.max(lit(now)/300,dawn(now)*.9),-1.4,1.2);
    // It is 12 meters from edge to middle and 140 away: about as wide as five of ours.
    disc.position.set(-138,5+44*Math.max(sunlit,-.5),-14);
    disc.visible=sunlit>-.4;
    face.material.color.setHex(0xff7a3a).lerp(scratch.setHex(0xffd9a0),Math.max(0,sunlit));
    stars.material.opacity=1-rise(-.5,.1,sunlit);
    ridge.material.color.copy(horizon).multiplyScalar(.62);
    second.visible=now.there.scenes.some(one=>one.id==="second-chair");
  };
}
