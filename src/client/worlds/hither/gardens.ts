// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Gardens that hikers plant on either world, with seeds from the other one.
// A day later there is air in them for a stranger, and a green dot in the sky
// of the world that the seeds came from. `server/src/game/gardens.rt` has the
// rule. The old gardens, which were always there, are in `life.ts`.
import * as THREE from "three";
import { grownBy, lasting } from "../../lasting.ts";
import type { Hour, Keeper, Left } from "../../lasting.ts";
import { speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { lump, matte, put } from "../props.ts";
import { SHEER } from "../vista.ts";
import { garden } from "./life.ts";
import { HALF_WIDE, other, TWIN } from "./sky.ts";
import type { Twin } from "./sky.ts";

/** What comes up on each world: the flowers of the other one. */
const FLOWERS: Record<Twin, () => ReturnType<typeof garden>>={hither:()=>garden(0xf0b13c,0xfff0b8),yon:()=>garden(0x4f9fe0,0xe4f6ff)};
/** The soil of each, and what is printed on the packets of its seeds. */
const SOIL: Record<Twin, number>={hither:0x2f4a44,yon:0x7a5530}, INK: Record<Twin, number>={hither:0x2f6fb0,yon:0xc98a1c};

/** Gardens count on from here among what gives air, as `FIRST` does in `gardens.rt`. */
const FIRST=100;
/** How one of them looks from its first hour to its first evening of air. */
function planted(here: Twin): Keeper {
  return (left: Left)=>{
    const object=new THREE.Group(), {object: flowers,show}=FLOWERS[here]();
    flowers.rotation.y=.5*(left.spot%3-1);
    object.add(flowers);
    return {object,follow({grown,there,dt,time}: Hour) {
      flowers.scale.setScalar(.12+.88*Math.sqrt(grown));
      show(grown>=1 && Boolean(there?.full.includes(FIRST+left.spot)),{dt,time});
    }};
  };
}

export const keepersOf=(here: Twin): Record<string, Keeper>=>({["garden-"+here]:planted(here)});

/** A bed with nothing in it yet: a ring of white stones, and a label in two languages, neither of which you know. */
function emptyBed(here: Twin): THREE.Object3D {
  const one=new THREE.Group(), white=matte(0xd6dde0), ink=[0x4a4a55,0x4a4a55,0xa8323a];
  put(one,lump(.95,8,.1,2),matte(SOIL[here],{roughness:1}),0,-.1,0).scale.y=.17;
  for (let i=0;i<13;i++) {
    const turn=i*2*Math.PI/13;
    put(one,lump(.12,i+5,.22,1),white,1.05*Math.sin(turn),.05,1.05*Math.cos(turn)).scale.y=.75;
  }
  put(one,new THREE.CylinderGeometry(.018,.022,.62,6),matte(0x5f4a38),.72,.28,.8);
  const label=new THREE.Group();
  put(label,new THREE.BoxGeometry(.3,.2,.014),matte(0xf5ecd2),0,0,0);
  ink.forEach((color,k)=>put(label,new THREE.BoxGeometry(.2-.05*k,.018,.004),matte(color),-.025*k,.055-.05*k,.009));
  label.position.set(.72,.6,.81);
  label.rotation.x=-.3;
  one.add(label);
  return one;
}

/** The flower that is printed on a packet, and on the sign over them. */
function flower(here: Twin,parent: THREE.Object3D,wide: number,x: number,y: number,z: number) {
  const ink=matte(INK[here],{roughness:.6});
  for (let k=0;k<8;k++) put(parent,new THREE.CircleGeometry(.3*wide,10),ink,x+.62*wide*Math.sin(k*Math.PI/4),y+.62*wide*Math.cos(k*Math.PI/4),z+.0006*k).castShadow=false;
  put(parent,new THREE.CircleGeometry(.36*wide,14),matte(0xfff0b8),x,y,z+.006).castShadow=false;
}

/** One packet of seeds from this world. */
export function seedPacket(here: Twin): THREE.Object3D {
  const packet=new THREE.Group();
  put(packet,new THREE.BoxGeometry(.19,.27,.03),matte(0xf5ecd2,{side:THREE.DoubleSide}),0,0,0);
  flower(here,packet,.07,0,.03,.017);
  put(packet,new THREE.BoxGeometry(.13,.014,.034),matte(INK[here],{roughness:.6}),0,-.08,0);
  return packet;
}

/** Packets of seeds by the ring, for anybody who is going that way. The sign says what comes up, and what color. */
function seedCrate(here: Twin): THREE.Object3D {
  const one=new THREE.Group(), box=new THREE.Group(), wood=matte(0x8a6a48), pale=matte(0xf5ecd2,{side:THREE.DoubleSide}), ink=matte(INK[here],{roughness:.6});
  // A stand as high as a hand, and a tray that leans toward you.
  for (const x of [-.44,.44]) for (const [z,tall] of [[-.24,.9],[.24,.68]] as const) put(one,new THREE.BoxGeometry(.07,tall,.07),wood,x,tall/2,z);
  for (const [x,z,wide,deep] of [[0,.33,1.04,.04],[0,-.33,1.04,.04],[.5,0,.04,.66],[-.5,0,.04,.66]] as const) put(box,new THREE.BoxGeometry(wide,.17,deep),wood,x,.07,z);
  put(box,new THREE.BoxGeometry(1,.03,.64),wood,0,0,0);
  for (let i=0;i<12;i++) {
    const packet=seedPacket(here), row=Math.floor(i/4);
    packet.position.set(-.345+.23*(i%4)+.02*(speck(i,2)-.5),.17,-.2+.2*row);
    packet.rotation.set(-.32-.12*speck(i,3),.22*(speck(i,4)-.5),.14*(speck(i,5)-.5));
    box.add(packet);
  }
  box.position.set(0,.8,0);
  box.rotation.x=.33;
  one.add(box);
  put(one,new THREE.CylinderGeometry(.03,.035,1.75,8),wood,0,.87,-.36);
  put(one,new THREE.BoxGeometry(.62,.62,.03),pale,0,1.62,-.33);
  flower(here,one,.24,0,1.66,-.312);
  // An arrow, up. The other world is up from either of them.
  put(one,new THREE.ConeGeometry(.045,.1,3),ink,.24,1.4,-.305).scale.z=.15;
  return one;
}

export const bedsOf=(here: Twin)=>({"garden-bed":()=>emptyBed(here),"seed-crate":()=>seedCrate(here)});

// ---- A green dot ----

/** How far away the page with the dots is, and how wide the other world is there. */
const AWAY=86, WIDE=AWAY*Math.tan(HALF_WIDE), MOST=8;

/** Each garden over there, on the other world. Your own have a ring round them. It runs for each frame. */
export function greenDots({sky}: Stage,here: Twin) {
  const over=other(here), page=new THREE.Group();
  page.position.copy(TWIN).multiplyScalar(AWAY);
  page.lookAt(0,0,0);
  sky.add(page);
  const dots=Array.from({length:MOST},()=>{
    const uniforms={mine:{value:0},ripe:{value:0}}, one=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
      ...SHEER,uniforms,
      vertexShader:"varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      // A light in a dark wood, so that it can be seen by day and by night. A thin ring says whose it is.
      fragmentShader:`uniform float mine,ripe;varying vec2 v;void main(){
        float d=length(v),core=1.-smoothstep(.17,.27,d),glow=pow(max(0.,1.-d/.62),2.)*ripe,ring=mine*(1.-smoothstep(.028,.055,abs(d-.7))),wood=.8*(1.-smoothstep(.2,.6,d))+.45*mine*(1.-smoothstep(.04,.16,abs(d-.7)));
        float light=min(1.,core+.7*glow+ring);
        gl_FragColor=vec4(mix(vec3(.004,.05,.03),mix(vec3(.1,.85,.4),vec3(.8,1.,.85),core*(1.-smoothstep(0.,.16,d))),light),max(light,wood));
        #include <colorspace_fragment>
      }`,
    }));
    one.renderOrder=-15;
    one.frustumCulled=false;
    one.visible=false;
    page.add(one);
    return {one,uniforms};
  });
  return (now: Now)=>{
    const gardens=lasting.world===here ? lasting.all.filter(one=>one.kind==="garden-"+over) : [];
    dots.forEach(({one: dot,uniforms},i)=>{
      const one=gardens[i];
      dot.visible=Boolean(one);
      if (!one) return;
      const grown=grownBy(one), along=one.spot/(MOST-1);
      // The beds are numbered along the trail, so the dots are too. They are clear of the lamp, and of whoever waves.
      dot.position.set(WIDE*(-.62+1.24*along),WIDE*(.2+.16*Math.sin(3*along)+.05*Math.sin(one.spot*2.4)),0);
      dot.scale.setScalar(.7+.65*Math.sqrt(grown));
      uniforms.mine.value=Number(one.mine);
      uniforms.ripe.value=grown<1 ? .3*grown : now.still ? .85 : .85+.15*Math.sin(now.time*.9+i*2);
    });
  };
}
