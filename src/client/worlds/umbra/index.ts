// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Umbra looks: pale stone under a striped giant, until the sun goes out.
// Then it is black, and a sound draws whatever it touches: see `waves.ts`.
// `server/src/game/worlds/umbra.rt` says what is where.
import * as THREE from "three";
import { faceWest, hills, noise, rise, speck } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { limb, lump, matte, put, rock } from "../props.ts";
import { buildConcert } from "./concert.ts";
import { finds } from "./finds.ts";
import { cover, dusk, mossy, paint, plants, pondward, ROCK, shards, SHARDS } from "./land.ts";
import { beatRattles, hush, lightRattle, mock, tapper, vent } from "./life.ts";
import { buildSky, starward, sunward } from "./sky.ts";
import { cry, heard, makeEars, makeWaves, QUIET, shade, X } from "./waves.ts";

const OVERLOOK={x:X+510,z:-60}, CLIFF=-206;

function height(x: number,z: number) {
  const east=x-X, rock=Math.hypot(x-ROCK.x,z-ROCK.z), top=Math.hypot(x-OVERLOOK.x,z-OVERLOOK.z);
  const calm=rise(6,18,Math.hypot(east,z))*rise(20,36,rock)*rise(7,20,top);
  const roll=2.1*hills(east/48,z/48)*calm;
  // The Concert Ground is a bowl, with a step for each row.
  const bowl=rock<32 ? 1.9*rise(4,26,rock)+.35*Math.floor(THREE.MathUtils.clamp((rock-5)/3,0,4)) : 3.3*(1-rise(32,52,rock));
  const climb=15*rise(350,496,east), cliff=19*rise(0,15,CLIFF-east);
  const pond=pondward(x,z);
  return roll*rise(1.1,2.2,pond)-.7*(1-rise(.7,1.12,pond))+bowl+climb+cliff+(rock<1 ? .6 : 0);
}

const ASH=new THREE.Color(0x9189a3), LICHEN=new THREE.Color(0xa99a63), MOSS=new THREE.Color(0x46605e), GLASS=new THREE.Color(0x65719f), BASALT=new THREE.Color(0x4f4b68), WORN=new THREE.Color(0xa99daf);

const sky=new THREE.Color(), horizon=new THREE.Color(), bounce=new THREE.Color(), sun=new THREE.Color(), night=new THREE.Color();
const fade=(into: THREE.Color,day: number,dark: number,share: number)=>into.setHex(day).lerp(night.setHex(dark),share);

export const umbra: Painter={
  height,
  soil(x,z,color) {
    const east=x-X, grain=1+.24*hills(x/4,z/4);
    color.copy(ASH).lerp(LICHEN,.75*rise(.12,.4,hills(x/21+40,z/21,3)));
    color.lerp(BASALT,rise(330,460,east+20*noise(x/18,z/18))).lerp(BASALT,rise(0,6,CLIFF-east));
    color.lerp(MOSS,1-rise(30,42,Math.hypot(x-QUIET.x,z-QUIET.z)+6*noise(x/7,z/7)));
    color.lerp(GLASS,1-rise(20,32,Math.hypot(x-SHARDS.x,z-SHARDS.z)+5*noise(x/6,z/6)));
    const rock=Math.hypot(x-ROCK.x,z-ROCK.z);
    if (rock<24) color.lerp(WORN,1-rise(18,24,rock)).multiplyScalar(rock>5 && (rock-5)%3<.4 ? .72 : 1);
    color.multiplyScalar(grain);
  },
  trail:0xcfc4c9,
  light(now) {
    const dark=shade(now), snake=now.you.role==="snake";
    // A packed lamp still works here. It shows you less than a clap would.
    const lamp=now.you.legend?.pack.includes("lamp") ? rise(.3,1,dark) : 0;
    const from=dark<.9 ? sunward(now) : starward;
    return {
      sun:fade(sun,0xffeed2,0x7f9cff,rise(.6,1,dark)),
      strength:2.9*(1-dark)+.16*dark,
      from:[from.x,Math.max(.3,from.y),from.z],
      sky:fade(sky,0x4f63a6,0x02030a,dark),
      horizon:fade(horizon,0xc7bfdd,0x060812,dark),
      // Snakes feel warmth, so the dark is a little less dark for them.
      fill:1.15*(1-dark)+(snake ? .5 : .45)*dark,
      bounce:fade(bounce,0x8c7f96,0x0c1024,dark),
      haze:[30-14*dark,140-40*dark],
      lamp,
    };
  },
  cover:cover(),
  models:{
    ...plants,
    "face-tree":faceTree,
    oldest() {
      const one=shards(.7,0x1f3a58,0xa8e0f0,3,11);
      one.scale.set(1.3,1.7,1.3);
      return one;
    },
    striker() {
      const one=new THREE.Group(), glass=heard(0xa9b8ff,{roughness:.1,emissive:0x2c3a9a,emissiveIntensity:.5},1.8);
      put(one,rock(.55,24,{color:0x5c5674,top:0xa094ac,detail:2}),paint(),0,.05,0).scale.y=.6;
      for (const side of [-1,1]) {
        const shard=put(one,new THREE.CylinderGeometry(.015,.07,.5,6),glass,side*.14,.4,0);
        shard.rotation.set(1.3,side*.6,0);
      }
      return one;
    },
    pipe:()=>pipe(false),
    "door-pipe":()=>pipe(true),
    rock() {
      const one=new THREE.Group();
      put(one,new THREE.CylinderGeometry(1.2,1.42,1.3,22),heard(0xc9bfcc,{roughness:.55},1.4),0,-.66,0);
      return one;
    },
    notices() {
      const one=new THREE.Group(), slate=heard(0x35313f,{},1.2), chalk=heard(0xe8e2d2,{},2);
      [[-.75,1.05,-.12],[0,1.3,.02],[.75,.95,.14]].forEach(([x,tall,lean],k)=>{
        const slab=new THREE.Group();
        put(slab,new THREE.BoxGeometry(.64,tall!,.09),slate,0,tall!/2,0);
        for (let i=0;i<14;i++) put(slab,new THREE.BoxGeometry(.05+.05*speck(i,k),.018,.01),chalk,-.2+.13*(i%4),tall!-.18-.14*Math.floor(i/4),.05).rotation.z=.4*(speck(i,k+3)-.5);
        slab.position.x=x!;
        slab.rotation.set(-.12,0,lean!);
        one.add(slab);
      });
      // The review's subject, drawn from memory. It is a boot.
      put(one,new THREE.BoxGeometry(.2,.05,.012),chalk,.03,.38,.05);
      put(one,new THREE.BoxGeometry(.07,.17,.012),chalk,-.03,.48,.05);
      return faceWest(one);
    },
    regular() {
      const one=smallSnake(0xc9a06a,0x7a4a2a,true), slate=heard(0x35313f,{},1.2), chalk=heard(0xe8e2d2,{},2);
      const program=new THREE.Group();
      put(program,new THREE.BoxGeometry(.34,.44,.03),slate);
      for (let i=0;i<4;i++) put(program,new THREE.BoxGeometry(.2-.03*i,.018,.01),chalk,-.02,.13-.08*i,.02);
      program.position.set(.05,.3,.52);
      program.rotation.set(-.5,Math.PI,0);
      one.add(program);
      one.rotation.y=Math.atan2(ROCK.x-(X+288),ROCK.z-47);
      return faceWest(turned(one));
    },
    pupil() { const one=smallSnake(0x9cb98a,0x3f5f43,false); one.scale.setScalar(.6); return turned(one); },
    cup() {
      const one=new THREE.Group();
      put(one,lump(.4,17,.18),heard(0x6b6478),0,.2,0);
      put(one,new THREE.CylinderGeometry(.13,.09,.16,14,1,true),heard(0xd8dde4,{side:THREE.DoubleSide,metalness:.5,roughness:.35},3),0,.62,0);
      return one;
    },
  },
  source:vent,
  creatures:{tapper,hush},
  companions:{mock},
  finds,
  finishes:{umbra:{dark:0x1c1830,light:0xb9b2dc,share:.6,dress:lightRattle}},
  music:"night",
  build,
};

/** The same model inside a group of its own, so that how it is turned is kept. */
function turned(object: THREE.Object3D) {
  const holder=new THREE.Group();
  holder.add(object);
  return holder;
}

/** They are knots. */
function faceTree() {
  const tree=new THREE.Group(), bark=heard(0x4d4356,{},.8), knot=heard(0xcdbfae,{},4), hole=matte(0x07060c);
  put(tree,new THREE.CylinderGeometry(.42,.6,3.4,16),bark,0,1.7,0);
  for (let i=0;i<6;i++) put(tree,limb([[0,.9,0],[.65*Math.sin(i*1.05),.2,.65*Math.cos(i*1.05)],[1.5*Math.sin(i*1.05+.2),-.12,1.5*Math.cos(i*1.05+.2)]],.2,.05,5,5),bark).castShadow=false;
  mossy(tree);
  for (let i=0;i<13;i++) {
    const turn=i*2.4, up=.45+.2*i, out=.6-.18*up/3.4, face=new THREE.Group();
    for (const x of [-.075,.075]) {
      put(face,new THREE.TorusGeometry(.045,.014,6,14),knot,x,.05,0);
      put(face,new THREE.CircleGeometry(.036,12),hole,x,.05,.004);
    }
    const mouth=put(face,new THREE.TorusGeometry(.05,.014,6,14),knot,0,-.1,0);
    mouth.scale.set(1,.6+.8*speck(i,4),1);
    face.position.set(out*Math.sin(turn),up,out*Math.cos(turn));
    face.rotation.y=turn;
    tree.add(face);
  }
  return tree;
}

/** One pipe of the Organ: a hollow column with a lip, as if somebody had cut it. Nobody did. */
function pipe(door: boolean) {
  const one=new THREE.Group(), stone=heard(door ? 0xb7a6b4 : 0x8a8098,{side:THREE.DoubleSide,roughness:.75},1.3), dark=matte(0x0a0810), tall=door ? 5 : 7.5;
  const tube=new THREE.CylinderGeometry(.78,.9,tall,18,14,true), at=tube.attributes.position!, shades=new Float32Array(3*at.count), low=new THREE.Color(0x4f4860), high=new THREE.Color(door ? 0xd0bccc : 0xb0a4bc), shade=new THREE.Color();
  for (let i=0;i<at.count;i++) {
    // It grew a ring at a time, as a stalagmite does, and it was never quite straight.
    const x=at.getX(i), y=at.getY(i), z=at.getZ(i), turn=Math.atan2(x,z), k=1+.05*Math.sin(y*5.3)+.05*noise(turn*2,y*.8);
    at.setXYZ(i,x*k+.05*Math.sin(y*.9),y,z*k);
    shade.copy(low).lerp(high,.45+.35*Math.sin(y*5.3)+.4*noise(turn*2+4,y*1.7));
    shades.set([shade.r,shade.g,shade.b],3*i);
  }
  tube.setAttribute("color",new THREE.BufferAttribute(shades,3));
  tube.computeVertexNormals();
  put(one,tube,paint({side:THREE.DoubleSide,roughness:.75},1.3),0,tall/2,0);
  for (let i=0;i<5;i++) put(one,rock(.34+.2*speck(i,3),i+70,{color:0x5c5674,top:0xa094ac,detail:1}),paint(),1.05*Math.sin(i*1.3+2.4),.05,1.05*Math.cos(i*1.3+2.4));
  put(one,new THREE.CircleGeometry(.76,14),dark,0,tall-.35,0).rotation.x=-Math.PI/2;
  put(one,new THREE.TorusGeometry(.8,.1,7,18),stone,0,tall,0).rotation.x=Math.PI/2;
  for (const up of [.18,.62]) put(one,new THREE.TorusGeometry(.87-.06*up,.05,6,18),stone,0,tall*up,0).rotation.x=Math.PI/2;
  // The mouth faces east, where people come from.
  const mouth=put(one,door ? new THREE.CapsuleGeometry(.34,1.1,6,14) : new THREE.CapsuleGeometry(.16,.5,5,10),dark,door ? .82 : .85,door ? .85 : 1.6,0);
  mouth.scale.x=.3;
  if (door) for (let i=0;i<3;i++) put(one,new THREE.SphereGeometry(.05,8,6),heard(0xe6cf9a,{},3),.88,1.9+.16*i,0);
  return faceWest(one);
}

/** A snake sitting up in its coil, facing +z. Its rattle shines, as they all do here. */
function smallSnake(back: number,mark: number,crooked: boolean) {
  const one=new THREE.Group(), look=heard(back,{roughness:.6}), dark=heard(mark,{roughness:.6});
  for (let i=0;i<4;i++) put(one,new THREE.TorusGeometry(.4-.09*i,.085,8,24),i%2 ? dark : look,0,.09+.09*i,0).rotation.x=Math.PI/2;
  put(one,new THREE.CylinderGeometry(.05,.075,.5,8),look,0,.6,.02).rotation.x=.15;
  put(one,new THREE.SphereGeometry(.11,12,9),look,0,.88,.1).scale.set(.85,.6,1.35);
  for (const x of [-.06,.06]) put(one,new THREE.SphereGeometry(.018,7,5),matte(0x0a0810),x,.91,.18);
  const shine=new THREE.MeshBasicMaterial({color:0x35d9a8,fog:false});
  for (let i=0;i<6;i++) put(one,new THREE.SphereGeometry(.062-.005*i,9,7),shine,-.42-(crooked && i>2 ? .05*(i-2) : 0),.3+.075*i,-.1).scale.y=.6;
  return one;
}

/** Whoever does the repairs, as a sound would draw them. */
function somebody() {
  const one=new THREE.Group(), line=new THREE.MeshBasicMaterial({color:0xc4e2ff,transparent:true,fog:false});
  put(one,new THREE.CapsuleGeometry(.24,.55,6,14),line,0,.95,0);
  put(one,new THREE.BoxGeometry(.36,.3,.3),line,0,1.65,0);
  put(one,new THREE.BoxGeometry(.5,.05,.42),line,0,1.82,.05);
  put(one,new THREE.BoxGeometry(.34,.3,.3),line,0,.36,0);
  for (const x of [-.24,.24]) put(one,new THREE.CylinderGeometry(.2,.2,.1,18),line,x,.2,0).rotation.z=Math.PI/2;
  put(one,new THREE.CapsuleGeometry(.055,.5,4,8),line,.38,1.3,.1).rotation.z=-.9;
  put(one,new THREE.CapsuleGeometry(.055,.5,4,8),line,-.34,.95,.05).rotation.z=-.25;
  // The wrench, held up, as if the sound had been a question.
  put(one,new THREE.BoxGeometry(.06,.55,.05),line,.64,1.72,.1);
  put(one,new THREE.TorusGeometry(.1,.04,6,14,4.6),line,.64,2.06,.1).rotation.z=2.4;
  return {one,line};
}

/** What the scenes sound like, the moment they begin: how far, and how bright. */
const LOUD: Record<string, [reach: number, loud: number]>={wrench:[26,1.1],faces:[7,1.6],spark:[11,1.5],chord:[70,1.2],encore:[34,1]};

function build(stage: Stage) {
  const {group}=stage, sky=buildSky(stage), concert=buildConcert(stage), waves=makeWaves(stage,one=>concert.hear(one)), ears=makeEars();
  const {one: figure,line}=somebody(), rain=rainfall(), begun=new Set<string>();
  figure.position.set(X+431,height(X+431,-13),-13);
  figure.lookAt(X+420,figure.position.y,-16);
  rain.position.set(X+118,height(X+118,-114),-114);
  group.add(figure,rain);
  // The only lamp for miles.
  const lamp=new THREE.PointLight(0xffc27a,0,22,1.2);
  lamp.position.set(X+3.4,height(X+3.4,-3.2)+2.7,-3.2);
  group.add(lamp);
  return (now: Now)=>{
    ears(now);
    const {scenes}=now.there;
    for (const {id,x,z,age} of scenes) if (!begun.has(id)) {
      begun.add(id);
      const sound=LOUD[id];
      if (sound && age<2) {
        cry(x,z,...sound);
        stage.sound.rustle(.08,.14,1800);
      }
    }
    for (const id of begun) if (!scenes.some(one=>one.id===id)) begun.delete(id);
    // For half a second there is somebody. You clap again.
    const age=scenes.find(one=>one.id==="wrench")?.age ?? 9;
    figure.visible=age>.2 && age<1.4;
    line.opacity=rise(.2,.45,age)*(1-rise(.8,1.4,age));
    const drops=scenes.find(one=>one.id==="rain");
    rain.visible=Boolean(drops);
    if (drops) {
      rain.children.forEach((drop,i)=>{ drop.position.y=6*(1-((now.still ? 0 : drops.age*1.6)+speck(i,71))%1); });
      if (Math.random()<now.dt*30) stage.sound.rustle(.05,.02,2600+2400*Math.random());
    }
    lamp.intensity=9*shade(now);
    waves(now);
    concert.tick(now);
    beatRattles(now);
    dusk.value=shade(now);
    sky(now);
  };
}

/** The memory of a shower, just over one crystal. */
function rainfall() {
  const rain=new THREE.Group(), drop=new THREE.CylinderGeometry(.006,.006,.35,3), look=new THREE.MeshBasicMaterial({color:0xbcd8ff,transparent:true,opacity:.6});
  for (let i=0;i<90;i++) {
    const one=new THREE.Mesh(drop,look), away=4.5*Math.sqrt(speck(i,72)), turn=2*Math.PI*speck(i,73);
    one.position.set(away*Math.sin(turn),0,away*Math.cos(turn));
    rain.add(one);
  }
  return rain;
}
