// SPDX-License-Identifier: MIT

// How Vesper looks: a huge red sun that never sets, black sails that face it,
// and a line of light that never keeps still.
// `server/src/game/worlds/vesper.rt` says what is where.
import * as THREE from "three";
import { board, chalk } from "../board.ts";
import { hills, noise, phone, rise } from "../painter.ts";
import type { Now, Painter, Stage, Stand } from "../painter.ts";
import { grain, venomCup } from "../props.ts";
import { AIR, HEAVEN } from "../haze.ts";
import { clouds, ranges, SHEER } from "../vista.ts";
import { beasts } from "./awe.ts";
import { beetles } from "./beetles.ts";
import { breathBell, hour, wildBell } from "./bells.ts";
import { bleach, covering, cracked, roomy } from "./between.ts";
import { burrow } from "./burrows.ts";
import { cache, caches } from "./caches.ts";
import { carvings } from "./carvings.ts";
import { iceStack, sunStones } from "./carried.ts";
import { campLamp, campLife, campOf, FIRE, trodden } from "./camp.ts";
import { rolls } from "./clearings.ts";
import { besideOne, chimney, chimneys } from "./chimneys.ts";
import { dance } from "./dance.ts";
import { lantern, longDark, sprouts, standing } from "./dark.ts";
import { drift } from "./drift.ts";
import { dusk } from "./dusk.ts";
import { above, ending, fromAbove } from "./ending.ts";
import { coats, embers } from "./embers.ts";
import { finds } from "./finds.ts";
import { temper, white } from "./flare.ts";
import { flash } from "./flash.ts";
import { blooms } from "./flowers.ts";
import { darkPot, gather, holedRock, pebble } from "./gather.ts";
import { kite, kites } from "./kites.ts";
import { listeningIce } from "./ice.ts";
import { knot, stake } from "./knot.ts";
import { BOWL, bowl, hollow, inBowl, petal } from "./hollow.ts";
import { humming } from "./hum.ts";
import { baskStone, lain, warmRock, worn } from "./lair.ts";
import { cover, ice, redRock, stone } from "./land.ts";
import { flats, FLATS, fused, glassFin, glassKettle, glassWave } from "./flats.ts";
import { furnaceGate } from "./gate.ts";
import { goingOn, goingsOn } from "./goings-on.ts";
import { heat } from "./heat.ts";
import { daylight, faceOf, HALF, light, lightHigh, starry, sunWay } from "./light.ts";
import { shadeling } from "./life.ts";
import { makeMeals } from "./meals.ts";
import { lostMitten, mittenNest, mittens } from "./mittens.ts";
import { footStone, nine } from "./nine.ts";
import { coatTree, iceTree, orchard } from "./orchard.ts";
import { pacer } from "./pacer.ts";
import { dipper, queue } from "./pool.ts";
import { CHAIR, mat, referee } from "./referee.ts";
import { melting } from "./melt.ts";
import { overtaking } from "./overtake.ts";
import { pair } from "./pair.ts";
import { pits } from "./pits.ts";
import { bank, beside as river, carries, carve, half, iceAt, inTarn, level, middle, onStone, POOL, SHORES, SPRING, TARN, X } from "./river.ts";
import { secondRing } from "./ring.ts";
import { blankStone, shadowDoor } from "./shadow-door.ts";
import { lamplight } from "./shadow-room.ts";
import { beside, makeSpace, pose, sailTree } from "./sails.ts";
import { scoreboard } from "./score.ts";
import { refuge } from "./refuge.ts";
import { shadelings } from "./shadelings.ts";
import { sounds } from "./sounds.ts";
import { bleached, brinks, ends, landLeft, landLost } from "./ends.ts";
import { overlook } from "./overlook.ts";
import { dent, FINE, polish, savedPlace, seats } from "./seats.ts";
import { stairs, toRock } from "./stair.ts";
import { dune, trampled, imprints } from "./trodden.ts";
import { sunstair } from "./stair-rock.ts";
import { makeNight } from "./stars.ts";
import { under } from "./under.ts";
import { waters } from "./water.ts";
import { whole } from "./whole.ts";
import { windblown } from "./windblown.ts";
import { tracks as snakeTracks } from "./strokes.ts";
import { sanded, wreck } from "./wrecks.ts";

const ICE={x:X+420,z:60};
const WOOD={x:X-95,z:45};
const SANK=new THREE.Color(0x8d5b3a), HEAPED=new THREE.Color(0xe2b083), BLANCHED=new THREE.Color(0xe8d8c4), FROZEN=new THREE.Color(0x4d6484), FROSTED=new THREE.Color(0xc4d4e6);
const BLEACHED=new THREE.Color(2.5,2.3,2.05), WARM=new THREE.Color(1.35,1.02,.8), GLASS=new THREE.Color(0x3e6f86), MUD=new THREE.Color(0x4a3438), STONE=new THREE.Color(1.5,1.25,1.12);

/** From 0 on dry land to 1 in the tarn or the river. */
const wet=(x: number,z: number)=>Math.max(inTarn(x,z),bank(x,z,1.3));
/** The Listening Ice, from 0 beyond it to 1 on it. */
const glassy=(x: number,z: number)=>1-rise(38,43,Math.hypot(x-ICE.x,z-ICE.z)+3*noise(x/6,z/6));

/** Vesper is round. Past one end of the map is the other, and there is a rise between them. */
const round=(x: number)=>x-2*HALF*Math.round((x-X)/(2*HALF));
/** How far the end of the map is, from either side. */
const brink=(x: number)=>HALF-Math.abs(round(x)-X);
/** The rise is bare rock and sand, whichever side it is seen from. */
const inland=(x: number,z: number)=>rise(0,26,brink(x)+5*noise(2,z/4));
/** Where the light has been longest, there is no color left in the ground. A little of that lies on both sides of the rise. */
const pale=(x: number,z: number)=>x<X ? bleached(x,z)*(.5+.5*rise(0,30,brink(x))) : .5*(1-rise(0,24,brink(x)));
/** A picture fits a whole number of times round the world, so that it goes on over the rise. */
const even=(size: number)=>2*HALF/Math.round(2*HALF/size);

function height(farX: number,z: number) {
  const x=round(farX), end=brink(x), crest=(4.6+.9*noise(3,z/13)+.5*noise(9,z/5))*(1-rise(0,30,end));
  return crest+(end<40 ? rise(2,40,end) : 1)*plains(x,z);
}
function plains(x: number,z: number) {
  const east=x-X;
  const dunes=1.7*Math.pow(.5+.5*Math.sin(east/17+1.8*noise(east/60,z/45)),2)*rise(150,330,-east);
  const roll=1.7*hills(east/46,z/46)*(1-.6*rise(200,400,Math.abs(east)));
  const tarn=inTarn(x,z);
  const calm=rolls(x,z)*rise(5,16,Math.hypot(east,z))*rise(3,20,toRock(x,z))*(1-rise(30,40,46-Math.hypot(x-ICE.x,z-ICE.z)))*rise(1.1,2,Math.hypot((x-TARN.x)/TARN.long,(z-TARN.z)/TARN.wide))*rise(41,62,Math.hypot(x-FLATS.x,z-FLATS.z));
  return carve(x,z,(dunes+roll)*calm*(1-tarn)*(1-inBowl(x,z))+bowl(x,z)-1.05*tarn+1.2*onStone(x,z)+stairs(x,z)-.2*glassy(x,z)+dent(x,z)+dune(x,z));
}

/** What a snake goes over: the ground, or the top of the water, because all of them swim. */
function swims(x: number,z: number) {
  const run=river(x,z), top=inTarn(x,z)>.1 ? TARN.level : Math.hypot(x-POOL.x,z-POOL.z)<POOL.wide ? POOL.level : run && run.away<run.wide ? level(run.east) : -9;
  return Math.max(height(x,z),top-.05);
}

/** The river, a stretch at a time, for whoever looks at it. */
const STRETCHES=Array.from({length:24},(_,i)=>SPRING-12-26*i).map((east): Stand=>["river",X+east,middle(east),.2,2*half(east)]);

/** From 0 in the water, on the ice, or where many have been, to 1 where the ground is dry and nobody minds what lies on it. */
const dry=(x: number,z: number)=>(1-rise(.03,.2,wet(x,z)))*(1-rise(.1,.6,glassy(x,z)))*(1-trodden(x,z));

/** Sail Wood, from 0 beyond it to 1 among the trees. */
const wood=(x: number,z: number)=>1-rise(34,54,Math.hypot(x-WOOD.x,z-WOOD.z)+9*noise(x/12,z/12));

export const vesper: Painter={
  height,under:stairs,
  pictures:["bark","bark-bump","crust","crust-bump","frost","frost-bump","hide","hide-bump","litter","litter-bump","plants-cut","rock","rock-bump","sail-bump","sail-cut","sail-share","sand","sand-bump","trail","trail-bump"].map(name=>"vesper-"+name),
  ground:{
    layers:[{picture:"vesper-sand",size:even(3.6),deep:.8},{picture:"vesper-crust",size:even(3.1)},{picture:"vesper-litter",size:even(2.3),deep:1.2},{picture:"vesper-frost",size:even(3.3)}],
    trail:{picture:"vesper-trail",size:2.7},
    fine:[FINE,BOWL,...SHORES],
    black:.24,
    worn:cracked,
    shares(farX,z,steep,share) {
      const x=round(farX), inner=inland(x,z);
      const east=x-X+22*noise(x/30,z/30), mild=rise(-300,-170,east)*(1-rise(120,230,east)), trees=wood(x,z), rough=noise(x/5.3,z/5.3)+.5*noise(x/1.9,z/1.9);
      // Sand gathers where it is flat, and leaves lie wherever a tree has dropped them.
      share[1]=mild*rise(-.62,.22,.8*noise(x/13+5,z/13)+.45*rough+1.2*steep+.25*trees);
      share[2]=1.5*mild*(trees*rise(-.7,.35,rough)+.8*rise(.35,.8,noise(x/17-9,z/17)+.3*rough));
      share[3]=1.6*rise(90,240,east+38*rough)*inner+2*glassy(x,z);
      share[0]=.25+.75*(1-mild)*(1-rise(110,230,east)*inner);
      const sand=sanded(x-X,z);
      if (sand) { for (let i=1;i<4;i++) share[i]!*=1-sand; share[0]+=1.2*sand; }
      // Along the water there is only what it has brought.
      const shore=bank(x,z,1.9+rough);
      if (shore) for (let i=1;i<4;i++) share[i]!*=1-.9*shore;
      // Bare and trampled, where so many have sat or waited.
      const bare=.86*Math.max(trodden(x,z),lain(x,z));
      for (let i=0;i<4;i++) share[i]!*=1-bare;
      share[0]+=1.4*bare+3*onStone(x,z);
    },
  },
  // The pictures have their own colors. This is what the place does to them.
  soil(farX,z,color) {
    const x=round(farX), east=x-X+22*noise(x/30,z/30), water=inTarn(x,z), shore=bank(x,z,1.5+.6*noise(x/2,z/2)), ice=glassy(x,z);
    // Under the trees the ground is old leaves, gone pale.
    color.setScalar(.86+.62*wood(x,z)).lerp(WARM,rise(110,330,-east)*inland(x,z));
    bleach(x,z,color);
    if (water) color.lerp(MUD,rise(-.05,.3,water)).lerp(STONE,rise(.35,.75,onStone(x,z)));
    if (shore) color.lerp(MUD,.86*shore);
    if (ice) color.lerp(GLASS,ice);
    // Where the light has been longest, there is no color left in it.
    color.lerp(BLEACHED,pale(x,z));
    polish(x,z,color);
    worn(x,z,color);
  },
  trail:0xc9a987,
  // From the cold side to the hot one, always.
  wind:[-.9,-.1],
  light:now=>lamplight(now) ?? {...fromAbove(light(now,X),above(now)),lantern:campLamp(now)},
  // A little past where the cold begins, and none of it beside a chimney.
  chill:(x,z,{dials},things)=>rise(-10,70,x-X-(dials[2] ?? 0))*besideOne(things,x,z),
  ledges:{"high-shelf":{shape:"mesa",layers:[0x80503f,0xa06a53,0x8a5644,0xb98a6c,0x6e463b],thick:.62,top:0xc79e80,rag:0x2e7186}},
  ends,
  models:{
    "sail-tree":[sailTree(1),sailTree(2),sailTree(3)],
    bell:wildBell,
    // `meals.ts` draws these, because they are eaten.
    supper:()=>new THREE.Group(),
    carvings:()=>new THREE.Group(),
    beetle:()=>new THREE.Group(),
    dipper:[dipper(1),dipper(2),dipper(3)],
    petal:[petal(1),petal(2),petal(5),petal(9)],
    kite,
    stone:[stone(1),stone(2),stone(3)],
    "red-rock":[redRock(1),redRock(2),redRock(3),redRock(4)],
    ice:[ice(1),ice(2),ice(3)],
    "ice-tree":[iceTree(1),iceTree(2),iceTree(3)],
    "coat-tree":coatTree,
    chimney:[chimney(1),chimney(4),chimney(7)],
    lantern:[lantern(1),lantern(2),lantern(3)],
    sprouts:[sprouts(1),sprouts(2),sprouts(3)],
    standing:[standing(1),standing(2),standing(3),standing(4)],
    seats,
    tied:stake,
    burrow,
    "ice-stack":iceStack,
    "sun-stones":sunStones,
    wreck:[wreck(0),wreck(1),wreck(2)],
    scoreboard,
    // `stair-rock.ts` draws it, all in one.
    "stair-rock":null,
    // `pair.ts` draws the two who lie there.
    sleepers:null,
    // What stands on it goes round now and then: see `referee.ts`.
    deckchair:mat,
    board,
    "blank-stone":blankStone,
    "mitten-nest":mittenNest,
    // `trodden.ts` draws both, on the ground wherever it goes.
    tracks:null,
    "gate-prints":null,
    "gate-rock":null,
    "glass-wave":glassWave,
    // It is part of a wave, and only the server needs it.
    "glass-foot":null,
    "glass-fin":[glassFin(1),glassFin(2),glassFin(3)],
    "glass-kettle":glassKettle,
    cup:venomCup,
    "old-bell":footStone,
    cache,
    "lost-mitten":lostMitten,
    pebble,
    "holed-rock":holedRock,
    "dark-pot":darkPot,
    // `strokes.ts` draws the tracks that lie there.
    "snake-way":null,
    "bask-stone":baskStone,
    "warm-rock":[warmRock(1),warmRock(2),warmRock(3)],
  },
  // Nothing has ever grown on the Sunstair or on glass, and nothing grows through the mat under the chair, nor where one end of the world comes to the other.
  cover:[...roomy([...cover(X,wet,glassy,wood),...blooms(dry)]),...covering(dry)].map(one=>({...one,where:(x,z,trail)=>toRock(x,z)<.3 || fused(x,z)>=.1 || Math.hypot(x-CHAIR.x,z-CHAIR.z)<1.3 ? 0 : one.where(x,z,trail)*rise(18,36,brink(x))*(1-trampled(x,z))})),
  // Whoever keeps watch wants to see something, and whoever lies on a stone wants all of it.
  bares:{burrow:1.5,"bask-stone":2.1},
  source:breathBell,
  camp:campOf,
  fire:FIRE,
  // Whoever arrives sees the tent and the fire. On a phone there is only room for the tent, where the shadows play.
  gaze:phone ? [.68,.02] : [.12,.02],
  // Nobody has ever seen a singer. What there is of one is in `under.ts`.
  creatures:{pacer,embers,singer:()=>({object:new THREE.Group()})},
  beasts,
  // Dust is as good as snow. It is frost in the east, and the lake and the glass keep nothing.
  // The Listening Ice never melts.
  over:(x,z)=>glassy(x,z)>.1 ? -.015 : iceAt(x,z,hour.value) ?? -Infinity,
  marks(x,z,mark) {
    // In sand a foot goes in deeper, and what it leaves has the color of the sand and not of the earth in the middle.
    const cold=rise(110,240,x-X), sandy=Math.max(rise(110,290,X-x),sanded(x-X,z)), white=pale(x,z);
    mark.floor.setHex(0x2f1c17).lerp(FROZEN,.8*cold).lerp(SANK,.9*sandy).lerp(BLANCHED,.7*white);
    mark.rim.setHex(0x6d4a3a).lerp(FROSTED,cold).lerp(HEAPED,sandy).lerp(BLANCHED,.9*white);
    mark.deep=.08+.05*sandy;
    mark.show=wet(x,z)>.1 || fused(x,z)>.2 ? 0 : .8*rise(4,20,brink(x));
  },
  companions:{shadeling},
  finds,
  sights:[["lake",TARN.x,TARN.z,.2,46],["last-pool",POOL.x,POOL.z,.2,9],...STRETCHES],
  called(kind,x) {
    if (kind==="river" || kind==="lake") return [carries(x-X,hour.value) ? kind+"-ice" : kind,1];
    return [kind,1];
  },
  around:goingOn,
  build,
};

function build(stage: Stage) {
  const {sky,group,air}=stage;
  // The sun, more than four times as wide as ours. Its foot is lost in the haze.
  const disc=new THREE.Mesh(new THREE.CircleGeometry(15,64),new THREE.ShaderMaterial({
    ...SHEER,uniforms:{...AIR,tint:{value:new THREE.Color(0xff8a4a)},boils:{value:0},time:{value:0},grain:{value:grain()}},
    vertexShader:"varying vec2 v;varying vec3 at;void main(){v=(uv-.5)*2.5;vec4 w=modelMatrix*vec4(position,1.);at=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}",
    // Darker at its edge, as every star is, with a few spots as wide as a planet.
    fragmentShader:`uniform vec3 tint;uniform float boils,time;uniform sampler2D grain;varying vec2 v;varying vec3 at;${HEAVEN}
      float spot(vec2 at,float wide){return smoothstep(wide*.6,wide,length((v-at)*vec2(1.,1.5)));}
      void main(){float edge=length(v),turn=atan(v.y,v.x);
        // Before it flashes it boils: its edge heaves, and tongues of fire stand up from it.
        float heave=boils*(texture2D(grain,vec2(cos(turn),sin(turn))*.31+time*.021).r-.42);
        edge-=.22*max(0.,heave)*smoothstep(.55,1.,edge);
        float cells=boils*(texture2D(grain,v*.45+time*vec2(.013,-.017)).r-.5);
        float deep=sqrt(max(0.,1.-edge*edge));vec3 way=normalize(at);
        vec3 color=tint*(.8+.45*deep)*(.7+.3*spot(vec2(.3,.22),.13)*spot(vec2(.46,.3),.07)*spot(vec2(-.42,-.12),.1));
        color*=1.+1.5*cells+.5*boils;
        color=mix(heaven(way),color,smoothstep(-.02,.11,way.y));
        gl_FragColor=vec4(color,smoothstep(1.,.985,edge));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  disc.renderOrder=-18;
  sky.add(disc);
  const night=makeNight(sky,stage.phone);
  // The far land goes under as one comes to the end of the dark, so that there are stars where it was.
  const land=new THREE.Group(), lost={value:0}, end=brinks(stage);
  sky.add(land);
  ranges(land,air,[{seed:31,high:21,kind:"mesas",shade:.74,gap:4.82},{seed:63,high:12,kind:"mesas",shade:.52,gap:4.82},{seed:12,high:5,kind:"hills",shade:.36}],lost);
  const lakeLight={face:{value:disc.material.uniforms.tint!.value},sunAt:{value:new THREE.Vector3()},strength:{value:1}};
  const water=waters(group,height,lakeLight), hear=sounds(stage.sound), frozen=listeningIce(height,ICE,air,night);
  group.add(frozen.mesh);
  const below=under(stage,frozen,ICE), cold=orchard(stage,X,{x:X+176,z:-88}), warm=chimneys(stage), dark=longDark(stage,X,{x:X+540,z:60},glassy);
  makeSpace(stage.realm.things.filter(one=>one.kind==="sail-tree").flatMap(one=>one.at),WOOD);
  const small=drift(stage,wood), drifting=clouds(sky,air,.34);
  // Everybody here who does something of their own.
  const alive=[below,dark,cold,chalk(stage,"chalk"),nine(stage),campLife(stage),hollow(stage),dusk(stage),windblown(stage),queue(stage),makeMeals(stage),carvings(stage),coats(stage),dance(stage),ending(stage,swims,referee(stage)),overlook(stage),secondRing(stage),knot(stage),shadowDoor(stage),caches(stage),mittens(stage),gather(stage),savedPlace(stage),snakeTracks(stage),pair(stage,{x:X+8,z:93}),pits(stage)];
  const melts=melting(stage), hums=humming(stage.sound);
  /** Seconds since the world was built, also for whoever asked for less motion. */
  let clock=0;
  const animals=[shadelings(stage),beetles(stage),kites(stage)];
  const tower=sunstair(stage), pressed=imprints(stage), flashes=flash(stage), far=whole(stage,{shares:vesper.ground!.shares,soil:vesper.soil!,wet:(x,z)=>Math.max(wet(x,z),glassy(x,z))});
  const shows=refuge(stage), swelters=heat(stage,X), glass=flats(stage), gate=furnaceGate(stage), about=goingsOn(stage,X,dry);
  return (now: Now)=>{
    // From high up, too, whatever is in the sky is as high above the horizon as it is from below.
    sky.position.y=Math.max(0,now.camera.position.y-2);
    for (const one of alive) one(now);
    for (const one of animals) one(beasts(now));
    pressed(now.camera.position);
    tower(now,X);
    hour.value=now.there.phase;
    const {meters,high,day}=daylight(now,X);
    far(now,above(now));
    hums(now,clock+=now.dt);
    melts(now,rise(-120,60,meters));
    overtaking.share=now.there.marks?.find(one=>one.kind==="overtakes")?.value ?? null;
    flashes(now,meters);
    shows(now);
    swelters(now,meters,high);
    glass(now);
    gate(now,X,meters);
    about(now,meters);
    // It is 12 meters from edge to middle and 140 away: about as wide as five of ours. It looks back at the middle, wherever the sky is.
    sunWay(high,disc.position).multiplyScalar(139);
    disc.lookAt(sky.position);
    const {tint,boils,time}=disc.material.uniforms, glare=white(now.still);
    tint!.value.copy(faceOf(meters,day)).multiplyScalar(2.4*(1+6*glare));
    boils!.value=temper()*(now.still ? .5 : 1);
    time!.value=now.time;
    disc.scale.setScalar(1+.35*glare);
    lakeLight.sunAt.value.copy(disc.position).normalize();
    lakeLight.strength.value=rise(-130,-20,meters);
    pose.value.set(.9*lightHigh(high),1-rise(-120,-25,meters));
    beside.value.set(now.focus.x,now.focus.z);
    water(now);
    hear(now);
    drifting(now.time);
    small(now,faceOf(meters,day),rise(-70,30,meters));
    night.show(now.time,starry(meters));
    end(now,starry(meters),rise(-20,120,meters));
    land.scale.y=Math.max(.001,landLeft(now.focus.x));
    lost.value=landLost(now.focus.x);
    land.visible=lost.value<1;
    frozen.flow(now.time,now.dt);
    warm(now,air.low.value);
  };
}
