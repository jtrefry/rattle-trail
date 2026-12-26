// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Umbra looks: pale stone under a striped giant, until the sun goes out.
// Then it is black, and a sound draws whatever it touches: see `waves.ts`.
// `server/src/game/worlds/umbra.rt` says what is where.
import * as THREE from "three";
import { faceWest, hills, noise, rise, speck } from "../painter.ts";
import type { Now, Painter, Stage } from "../painter.ts";
import { limb, matte, put, rock, venomCup } from "../props.ts";
import { ears as listener } from "./band.ts";
import { carriers, carryVoices } from "./carry.ts";
import { buildConcert, tutti } from "./concert.ts";
import { label, moonsCross, program, reviews, slates } from "./chalk.ts";
import { ends } from "./ends.ts";
import { finds } from "./finds.ts";
import { bowl, ROCK, under } from "./bowl.ts";
import { clear, keepSounds, shards } from "./glass.ts";
import { cover, dusk, paint, plants, pondward, SHARDS } from "./land.ts";
import { buildMoments, DOOR, knot, KNOTS, mood, smallRoom, TALL, tube } from "./moments.ts";
import { barked, mossy, trunkBark } from "./moss.ts";
import { buildOrgan, moonStone } from "./organ.ts";
import { buildSong } from "./song.ts";
import { beatRattles, fourthBeat, hush, mock, tapper, vent } from "./life.ts";
import { halos } from "./rattle.ts";
import { buildSky, starward, sunward } from "./sky.ts";
import { heard, makeEars, makeWaves, QUIET, shade, X } from "./waves.ts";

const OVERLOOK={x:X+510,z:-60}, CLIFF=-206;

function height(x: number,z: number) {
  const east=x-X, rock=Math.hypot(x-ROCK.x,z-ROCK.z), top=Math.hypot(x-OVERLOOK.x,z-OVERLOOK.z);
  const calm=rise(6,18,Math.hypot(east,z))*rise(20,36,rock)*rise(7,20,top);
  const roll=2.1*hills(east/48,z/48)*calm;
  const climb=15*rise(350,496,east), cliff=19*rise(0,15,CLIFF-east);
  const pond=pondward(x,z);
  return roll*rise(1.1,2.2,pond)-.7*(1-rise(.7,1.12,pond))+bowl(x,z)+climb+cliff;
}

const ASH=new THREE.Color(0x9189a3), LICHEN=new THREE.Color(0xa99a63), MOSS=new THREE.Color(0x46605e), GLASS=new THREE.Color(0x65719f), BASALT=new THREE.Color(0x4f4b68), WORN=new THREE.Color(0xa99daf);

const sky=new THREE.Color(), horizon=new THREE.Color(), bounce=new THREE.Color(), sun=new THREE.Color(), night=new THREE.Color();
const fade=(into: THREE.Color,day: number,dark: number,share: number)=>into.setHex(day).lerp(night.setHex(dark),share);

// No picture on the website yet: umbra. See NOT_YET in tools/pictures/shots.mjs.
export const umbra: Painter={
  height, under,
  pictures:["umbra-seat","umbra-seat-bump","umbra-cliff","umbra-cliff-bump","umbra-lamp-cut","umbra-moss","umbra-moss-bump","umbra-strands-cut","umbra-bark","umbra-bark-bump"],
  soil(x,z,color) {
    const east=x-X, grain=1+.24*hills(x/4,z/4);
    color.copy(ASH).lerp(LICHEN,.75*rise(.12,.4,hills(x/21+40,z/21,3)));
    color.lerp(BASALT,rise(330,460,east+20*noise(x/18,z/18))).lerp(BASALT,rise(0,6,CLIFF-east));
    color.lerp(MOSS,1-rise(30,42,Math.hypot(x-QUIET.x,z-QUIET.z)+6*noise(x/7,z/7)));
    color.lerp(GLASS,1-rise(20,32,Math.hypot(x-SHARDS.x,z-SHARDS.z)+5*noise(x/6,z/6)));
    const rock=Math.hypot(x-ROCK.x,z-ROCK.z);
    if (rock<34) color.lerp(WORN,.7*(1-rise(20,34,rock+4*noise(x/4,z/4))));
    color.multiplyScalar(grain);
  },
  trail:0xcfc4c9,
  // In the dark there is only what is within reach of a hand, until a sound finds the rest.
  sees:({dials:[dark=0]})=>dark>.6 ? 6 : Infinity,
  light(now) {
    const dark=shade(now), snake=now.you.role==="snake";
    // Eyes that have a lamp in front of them see what is near, and little else.
    const lamp=now.you.gear?.some(one=>one.id==="lamp" && one.on) ? dark : 0;
    const from=dark<.9 ? sunward(now) : starward, all=tutti.whole;
    // When the moons sing to the ending, they are as bright as they are loud.
    const [a,b,c]=tutti.moons, moons=(a+b+c)*dark*(1-all);
    if (moons>.01) return {
      sun:0xa8c4ff,strength:.16+.5*moons,from:[tutti.from.x,Math.max(.3,tutti.from.y),tutti.from.z],sky:fade(sky,0x02030a,0x0a1230,moons/3),horizon:fade(horizon,0x060812,0x141d38,moons/3),
      fill:.45+.12*moons,bounce:0x0c1024,haze:[16,100],lamp:0,
    };
    // The last note of all shows the whole world at once, by a light of its own.
    if (all) return {
      sun:fade(sun,0xffeed2,0x9fc4ff,rise(.3,1,dark)),strength:2.9*(1-dark)+(.16+1.5*all)*dark,from:[from.x,Math.max(.3,from.y),from.z],
      sky:fade(sky,0x4f63a6,0x02030a,dark).lerp(night.setHex(0x101c4a),all*dark),horizon:fade(horizon,0xc7bfdd,0x060812,dark).lerp(night.setHex(0x3f66a8),all*dark),
      fill:1.15*(1-dark)+(.45+.9*all)*dark,bounce:fade(bounce,0x8c7f96,0x3c5aa0,dark),haze:[30-14*dark+20*all*dark,140-40*dark+60*all*dark],lamp:0,
    };
    return {
      sun:fade(sun,0xffeed2,0x7f9cff,rise(.6,1,dark)),
      strength:(2.9*(1-dark)+.16*dark)*(1-.62*mood.rain),
      from:[from.x,Math.max(.3,from.y),from.z],
      sky:fade(sky,0x4f63a6,0x02030a,dark),
      horizon:fade(horizon,0xc7bfdd,0x060812,dark),
      // Snakes feel warmth, so the dark is a little less dark for them.
      fill:(1.15*(1-dark)+(snake ? .5 : .45)*dark*(1-.45*lamp))*(1-.3*mood.rain),
      bounce:fade(bounce,0x8c7f96,0x0c1024,dark),
      haze:[30-14*dark-8*lamp,140-40*dark-45*lamp],
    };
  },
  cover:cover(),
  ledges:{"quiet-shelf":{shape:"columns",layers:[0x857c8e,0x958c9c,0x746b7e],top:0xb9b0c0}},
  ends,
  models:{
    ...plants,
    ...carriers,
    "face-tree":faceTree,
    oldest() {
      return shards(clear(true),.86,3,11,1.7);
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
    "small-moon":()=>faceWest(turnedBy(moonStone(0),Math.PI/2)),
    "middle-moon":()=>faceWest(turnedBy(moonStone(1),Math.PI/2)),
    "great-moon":()=>faceWest(turnedBy(moonStone(2),Math.PI/2)),
    "moons-cross":()=>faceWest(turnedBy(moonsCross(),Math.PI/2)),
    pipe:()=>pipe(false),
    "door-pipe":()=>faceWest(turnedBy(pipe(true),DOOR.turn)),
    // The bowl draws these itself: see `bowl.ts`.
    rock:()=>new THREE.Group(),
    hollow:()=>new THREE.Group(),
    notices:()=>faceWest(turnedBy(reviews(),0)),
    // The snake itself is one of the crowd: see `concert.ts`.
    regular() {
      const one=new THREE.Group(), page=program();
      page.position.set(0,.02,-.62);
      page.rotation.x=-.35;
      for (const x of [-.2,.2]) put(one,rock(.13,x>0 ? 3 : 8,{color:0x5c5674,top:0xa094ac,detail:1}),paint(),x,.02,-.5);
      one.add(page);
      return faceWest(turnedBy(one,Math.PI+Math.atan2(ROCK.x-(X+288),ROCK.z-47)));
    },
    label() {
      // It hangs from the lamp on a cord, high up, where people look when they are not thinking.
      const one=new THREE.Group(), tag=label(), cord=heard(0xd8c8a8);
      for (const side of [-1,1]) put(one,limb([[0,2.62,.1],[side*.06,2.5,.13],[side*.16,2.36,.14]],.009,.009,4,4),cord);
      tag.position.set(0,1.56,.15);
      tag.rotation.set(.06,0,.04);
      one.add(tag);
      return faceWest(turnedBy(one,0));
    },
    // Alive, and in `moments.ts`.
    pupil:()=>new THREE.Group(),
    cup:()=>venomCup(heard(0x6b6478),heard(0xd8dde4,{side:THREE.DoubleSide,metalness:.5,roughness:.35},3)),
  },
  source:vent,
  creatures:{tapper,hush},
  companions:{mock},
  finds,
  music:"night",
  build,
};

/** The same model inside a group of its own, turned this far. */
function turnedBy(object: THREE.Object3D,turn: number) {
  const holder=new THREE.Group();
  object.rotation.y=turn;
  holder.add(object);
  return holder;
}

/** They are knots. For half a second, once, they are something else: see `moments.ts`. */
function faceTree() {
  const tree=new THREE.Group(), bark=trunkBark(.8), closed=heard(0x4d4356,{},.8), knots=heard(0xb9a896,{},3), hole=heard(0x1c1622,{},.4);
  put(tree,barked([[0,-.2,0],[.02,.9,0],[0,2.1,0],[.05,3.4,0]],.66,.4,18,14),bark);
  for (let i=0;i<7;i++) { const turn=i*.9; put(tree,barked([[.3*Math.sin(turn),.5,.3*Math.cos(turn)],[.75*Math.sin(turn),.14,.75*Math.cos(turn)],[1.6*Math.sin(turn+.2),-.14,1.6*Math.cos(turn+.2)]],.2,.05,6,6),bark).castShadow=false; }
  mossy(tree);
  // From far away it has a trunk, and moss, and nothing to hide.
  const far=new THREE.Group();
  put(far,barked([[0,-.2,0],[.02,.9,0],[0,2.1,0],[.05,3.4,0]],.66,.4,5,7),bark);
  mossy(far,0,false);
  tree.userData.far=far;
  for (let i=0;i<KNOTS;i++) {
    const {up,turn,size,out}=knot(i), one=new THREE.Group();
    // Where a bough once was, the bark has closed over it, ring after ring.
    for (let k=0;k<4;k++) put(one,new THREE.TorusGeometry(.036+.034*k,.014,6,18),k%2 ? closed : knots,.004*Math.sin(k*2+i),.006*Math.cos(k+i),.03-.012*k);
    put(one,new THREE.SphereGeometry(.03,8,6),hole,0,0,.012);
    one.scale.set(size,size*(.8+.5*speck(i,4)),size);
    one.position.set((out+.01)*Math.sin(turn),up,(out+.01)*Math.cos(turn));
    one.rotation.set(0,turn,0);
    one.rotateZ(speck(i,5)*3);
    tree.add(one);
  }
  // It stands as it is, so that its knots are where the faces will be.
  return faceWest(tree);
}

/** One pipe of the Organ: a hollow column with a lip, as if somebody had cut it. Nobody did. */
function pipe(door: boolean) {
  const one=new THREE.Group(), stone=heard(door ? 0xb7a6b4 : 0x8a8098,{side:THREE.DoubleSide,roughness:.75},1.3), dark=matte(0x0a0810), tall=door ? TALL : 7.5;
  const {wall}=tube(door,tall);
  put(one,wall,paint({side:THREE.DoubleSide,roughness:.75},1.3),0,tall/2,0);
  if (door) one.add(smallRoom());
  // Nobody leaves a stone in front of a door.
  for (let i=0;i<5;i++) if (!door || Math.sin(i*1.3+2.4)<.4) put(one,rock(.34+.2*speck(i,3),i+70,{color:0x5c5674,top:0xa094ac,detail:1}),paint(),1.05*Math.sin(i*1.3+2.4),.05,1.05*Math.cos(i*1.3+2.4));
  put(one,new THREE.CircleGeometry(.76,14),dark,0,tall-.35,0).rotation.x=-Math.PI/2;
  put(one,new THREE.TorusGeometry(.8,.1,7,18),stone,0,tall,0).rotation.x=Math.PI/2;
  for (const up of door ? [.5,.72] : [.18,.62]) put(one,new THREE.TorusGeometry(.87-.06*up,.05,6,18),stone,0,tall*up,0).rotation.x=Math.PI/2;
  // The mouth faces east, where people come from.
  if (!door) put(one,new THREE.CapsuleGeometry(.16,.5,5,10),dark,.85,1.6,0).scale.x=.3;
  return faceWest(one);
}

function build(stage: Stage) {
  listener.sound=stage.sound;
  const {group}=stage, sky=buildSky(stage), concert=buildConcert(stage), moments=buildMoments(stage), organ=buildOrgan(stage), song=buildSong(stage), fourth=fourthBeat(stage), glass=keepSounds(stage), waves=makeWaves(stage,glass.hear), ears=makeEars(), carry=carryVoices(stage);
  // The only lamp for miles.
  const lamp=new THREE.PointLight(0xffc27a,0,22,1.2);
  lamp.position.set(X+3.4,height(X+3.4,-3.2)+2.7,-3.2);
  group.add(lamp,halos);
  return (now: Now)=>{
    listener.now=now;
    ears(now);
    lamp.intensity=9*shade(now);
    carry(now);
    concert.tick(now);
    moments(now);
    organ(now);
    song(now);
    fourth(now);
    glass.tick(now,sunward(now));
    waves(now);
    beatRattles(now);
    dusk.value=shade(now);
    for (const one of slates) one.emissiveIntensity=.42*(1-shade(now));
    sky(now);
  };
}
