// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How Vesper looks: a huge red sun that never sets, black sails that face it,
// and a line of light that never keeps still.
// `server/src/game/worlds/vesper.rt` says what is where.
import * as THREE from "three";
import { board, chalk } from "../board.ts";
import { hills, noise, phone, rise, speck } from "../painter.ts";
import type { Now, Painter, Stage, Stand } from "../painter.ts";
import { lump, matte, put, venomCup } from "../props.ts";
import { AIR, HEAVEN } from "../haze.ts";
import { lookPast } from "../still.ts";
import { clouds, pool, ranges, SHEER } from "../vista.ts";
import { beetles } from "./beetles.ts";
import { breathBell, hour, wildBell } from "./bells.ts";
import { cache, caches } from "./caches.ts";
import { carvings } from "./carvings.ts";
import { campLamp, campLife, campOf, FIRE, trodden } from "./camp.ts";
import { rolls } from "./clearings.ts";
import { dance } from "./dance.ts";
import { drift } from "./drift.ts";
import { dusk } from "./dusk.ts";
import { coats, embers } from "./embers.ts";
import { finds } from "./finds.ts";
import { blooms } from "./flowers.ts";
import { kite, kites } from "./kites.ts";
import { knot, stake } from "./knot.ts";
import { BOWL, bowl, hollow, inBowl, petal } from "./hollow.ts";
import { cover, ice, iceTree, redRock, stone } from "./land.ts";
import { faceOf, light, lightHigh, starry, sunny, sunWay } from "./light.ts";
import { shadeling } from "./life.ts";
import { makeMeals } from "./meals.ts";
import { lostMitten, mittenNest, mittens } from "./mittens.ts";
import { footStone, nine } from "./nine.ts";
import { pacer } from "./pacer.ts";
import { dipper, queue } from "./pool.ts";
import { CHAIR, mat, referee } from "./referee.ts";
import { bank, carries, carve, half, iceAt, inTarn, middle, onStone, POOL, SHORES, SPRING, TARN, X } from "./river.ts";
import { blankStone, shadowDoor } from "./shadow-door.ts";
import { lamplight } from "./shadow-room.ts";
import { beside, makeSpace, pose, sailTree } from "./sails.ts";
import { shadelings } from "./shadelings.ts";
import { sounds } from "./sounds.ts";
import { bleached, brinks, ends, landLeft, landLost } from "./ends.ts";
import { dent, FINE, polish, seats } from "./seats.ts";
import { waters } from "./water.ts";
import { windblown } from "./windblown.ts";

const STAIR={x:X-420,z:-50}, STEPS=9, STEP_WIDE=1.5, ICE={x:X+420,z:60};
const WOOD={x:X-95,z:45};
const FROZEN=new THREE.Color(0x4d6484), FROSTED=new THREE.Color(0xc4d4e6);
const BLEACHED=new THREE.Color(2.5,2.3,2.05), WARM=new THREE.Color(1.35,1.02,.8), GLASS=new THREE.Color(0x3e6f86), MUD=new THREE.Color(0x4a3438);

/** From 0 on dry land to 1 in the tarn or the river. */
const wet=(x: number,z: number)=>Math.max(inTarn(x,z),bank(x,z,1.3));
/** The Listening Ice, from 0 beyond it to 1 on it. */
const glassy=(x: number,z: number)=>1-rise(38,43,Math.hypot(x-ICE.x,z-ICE.z)+3*noise(x/6,z/6));

function height(x: number,z: number) {
  const east=x-X;
  const dunes=1.7*Math.pow(.5+.5*Math.sin(east/17+1.8*noise(east/60,z/45)),2)*rise(150,330,-east);
  const roll=1.7*hills(east/46,z/46)*(1-.6*rise(200,400,Math.abs(east)));
  const away=Math.hypot(x-STAIR.x,z-STAIR.z), tarn=inTarn(x,z);
  // The steps of the Sunstair, too even to be natural.
  const stair=Math.max(0,STEPS-Math.floor(away/STEP_WIDE));
  const calm=rolls(x,z)*rise(5,16,Math.hypot(east,z))*rise(12,24,away)*(1-rise(30,40,46-Math.hypot(x-ICE.x,z-ICE.z)))*rise(1.1,2,Math.hypot((x-TARN.x)/TARN.long,(z-TARN.z)/TARN.wide));
  return carve(x,z,(dunes+roll)*calm*(1-tarn)*(1-inBowl(x,z))+bowl(x,z)-1.05*tarn+1.2*onStone(x,z)+stair*.85-.2*glassy(x,z)+dent(x,z));
}

/** The river, a stretch at a time, for whoever looks at it. */
const STRETCHES=Array.from({length:24},(_,i)=>SPRING-12-26*i).map((east): Stand=>["river",X+east,middle(east),.2,2*half(east)]);

/** Sail Wood, from 0 beyond it to 1 among the trees. */
const wood=(x: number,z: number)=>1-rise(34,54,Math.hypot(x-WOOD.x,z-WOOD.z)+9*noise(x/12,z/12));

export const vesper: Painter={
  height,
  pictures:["bark","bark-bump","crust","crust-bump","frost","frost-bump","hide","hide-bump","litter","litter-bump","plants-cut","rock","rock-bump","sail-bump","sail-cut","sail-share","sand","sand-bump","trail","trail-bump"].map(name=>"vesper-"+name),
  ground:{
    layers:[{picture:"vesper-sand",size:3.6,deep:.8},{picture:"vesper-crust",size:3.1},{picture:"vesper-litter",size:2.3,deep:1.2},{picture:"vesper-frost",size:3.3}],
    trail:{picture:"vesper-trail",size:2.7},
    fine:[FINE,BOWL,...SHORES],
    black:.24,
    shares(x,z,steep,share) {
      const east=x-X+22*noise(x/30,z/30), mild=rise(-300,-170,east)*(1-rise(120,230,east)), trees=wood(x,z), rough=noise(x/5.3,z/5.3)+.5*noise(x/1.9,z/1.9);
      // Sand gathers where it is flat, and leaves lie wherever a tree has dropped them.
      share[1]=mild*rise(-.62,.22,.8*noise(x/13+5,z/13)+.45*rough+1.2*steep+.25*trees);
      share[2]=1.5*mild*(trees*rise(-.7,.35,rough)+.8*rise(.35,.8,noise(x/17-9,z/17)+.3*rough));
      share[3]=1.6*rise(90,240,east+38*rough)+2*glassy(x,z);
      share[0]=.25+.75*(1-mild)*(1-rise(110,230,east));
      // Along the water there is only what it has brought.
      const shore=bank(x,z,1.9+rough);
      if (shore) for (let i=1;i<4;i++) share[i]!*=1-.9*shore;
      // Bare and trampled, where so many have sat or waited.
      const bare=.86*trodden(x,z);
      for (let i=0;i<4;i++) share[i]!*=1-bare;
      share[0]+=1.4*bare;
    },
  },
  // The pictures have their own colors. This is what the place does to them.
  soil(x,z,color) {
    const east=x-X+22*noise(x/30,z/30), away=Math.hypot(x-STAIR.x,z-STAIR.z), water=inTarn(x,z), shore=bank(x,z,1.5+.6*noise(x/2,z/2)), ice=glassy(x,z);
    // Under the trees the ground is old leaves, gone pale.
    color.setScalar(.86+.62*wood(x,z)).lerp(WARM,rise(110,330,-east));
    if (away<STEPS*STEP_WIDE) color.setHex(away%STEP_WIDE<.22 ? 0x6b4030 : 0xe09a70);
    if (water) color.lerp(MUD,rise(-.05,.3,water));
    if (shore) color.lerp(MUD,.86*shore);
    if (ice) color.lerp(GLASS,ice);
    // Where the light has been longest, there is no color left in it.
    color.lerp(BLEACHED,bleached(x,z));
    polish(x,z,color);
  },
  trail:0xc9a987,
  // From the cold side to the hot one, always.
  wind:[-.9,-.1],
  light:now=>lamplight(now) ?? {...light(now,X),lantern:campLamp(now)},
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
    "ice-tree":[iceTree(1),iceTree(2)],
    seats,
    tied:stake,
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
    // What stands on it goes round now and then: see `referee.ts`.
    deckchair:mat,
    board,
    "blank-stone":blankStone,
    "mitten-nest":mittenNest,
    tracks() {
      const one=new THREE.Group(), dark=matte(0x6d3c28);
      for (const z of [-.35,.35]) for (let i=0;i<34;i++) {
        const mark=put(one,new THREE.BoxGeometry(.3,.02,.13),dark,-13+.4*i,.05,z);
        mark.castShadow=false;
      }
      put(one,lump(2.4,41,.12),matte(0xb8734a),2.6,-.2,0).scale.set(1.3,.75,1.9);
      return one;
    },
    cup:venomCup,
    "old-bell":footStone,
    cache,
    "lost-mitten":lostMitten,
  },
  // Nothing grows through the mat under the chair.
  cover:[...cover(X,wet,glassy,wood),...blooms((x,z)=>(1-rise(.03,.2,wet(x,z)))*(1-rise(.1,.6,glassy(x,z)))*(1-trodden(x,z)))].map(one=>({...one,where:(x,z,trail)=>Math.hypot(x-CHAIR.x,z-CHAIR.z)<1.3 ? 0 : one.where(x,z,trail)})),
  source:breathBell,
  camp:campOf,
  fire:FIRE,
  // Whoever arrives sees the tent and the fire. On a phone there is only room for the tent, where the shadows play.
  gaze:phone ? [.68,.02] : [.12,.02],
  creatures:{pacer,embers},
  // Dust is as good as snow. It is frost in the east, and the lake keeps nothing.
  over:(x,z)=>iceAt(x,z,hour.value) ?? -Infinity,
  marks(x,z,mark) {
    const cold=rise(110,240,x-X);
    mark.floor.setHex(0x2f1c17).lerp(FROZEN,.8*cold);
    mark.rim.setHex(0x6d4a3a).lerp(FROSTED,cold);
    mark.deep=.08;
    mark.show=wet(x,z)>.1 ? 0 : .8;
  },
  companions:{shadeling},
  finds,
  sights:[["lake",TARN.x,TARN.z,.2,46],["last-pool",POOL.x,POOL.z,.2,9],...STRETCHES],
  called(kind,x) {
    if (kind==="river" || kind==="lake") return [carries(x-X,hour.value) ? kind+"-ice" : kind,1];
    return [kind,1];
  },
  build,
};

/** The sun, for the water to have in it, and the dark line of the far shore. */
const inTheLake=`uniform vec3 face,sunAt;uniform float strength;
  vec3 heavens(vec3 from,vec3 way,vec3 color){
    float near=max(0.,dot(way,sunAt)),turn=atan(way.z,way.x)*26.;
    color=mix(color,face*1.25,strength*smoothstep(.9945,.9975,near));
    float shore=.028+.05*soft(vec2(turn,1.))*soft(vec2(turn*3.7,5.));
    // The far shore, as pale as the haze makes it. A wave that is far away is smaller than a dot, so there one sees something between the shore and the sky.
    float blur=chop*smoothstep(4.,40.,length(from-cameraPosition));
    return mix(.42*heaven(normalize(vec3(way.x,0.,way.z))),color,smoothstep(shore*.8-blur,shore+blur,way.y));
  }`;
/** The ice lies where it is night most of the time, so it holds the stars as well. */
const inTheIce=inTheLake.replace("vec3 heavens(","uniform float night;\nvec3 withoutStars(")+`
  vec3 heavens(vec3 from,vec3 way,vec3 color){
    float high=asin(clamp(way.y,0.,1.));
    vec2 p=vec2(atan(way.x,-way.z)*floor(1.+38.*cos(floor(high*40.)/40.)),high*40.), cell=floor(p), spot=.2+.6*vec2(hash(cell),hash(cell+7.3));
    float star=step(.8,hash(cell+3.1))*(1.-smoothstep(.03,.09,length(fract(p)-spot)));
    return withoutStars(from,way,color)+night*star*(.25+.6*hash(cell+5.7))*vec3(.9,.95,1.);
  }`;

function build(stage: Stage) {
  const {sky,group,air}=stage;
  // The sun, more than four times as wide as ours. Its foot is lost in the haze.
  const disc=new THREE.Mesh(new THREE.CircleGeometry(12,64),new THREE.ShaderMaterial({
    ...SHEER,uniforms:{...AIR,tint:{value:new THREE.Color(0xff8a4a)}},
    vertexShader:"varying vec2 v;varying vec3 at;void main(){v=(uv-.5)*2.;vec4 w=modelMatrix*vec4(position,1.);at=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}",
    // Darker at its edge, as every star is, with a few spots as wide as a planet.
    fragmentShader:`uniform vec3 tint;varying vec2 v;varying vec3 at;${HEAVEN}
      float spot(vec2 at,float wide){return smoothstep(wide*.6,wide,length((v-at)*vec2(1.,1.5)));}
      void main(){float edge=length(v),deep=sqrt(max(0.,1.-edge*edge));vec3 way=normalize(at);
        vec3 color=tint*(.8+.45*deep)*(.7+.3*spot(vec2(.3,.22),.13)*spot(vec2(.46,.3),.07)*spot(vec2(-.42,-.12),.1));
        color=mix(heaven(way),color,smoothstep(-.02,.11,way.y));
        gl_FragColor=vec4(color,smoothstep(1.,.985,edge));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  disc.renderOrder=-18;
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
  const stars=new THREE.Points(field,new THREE.PointsMaterial({size:1.7,sizeAttenuation:false,vertexColors:true,...SHEER}));
  stars.renderOrder=-19;
  stars.frustumCulled=false;
  sky.add(stars);
  // The far land goes under as one comes to the end of the dark, so that there are stars where it was.
  const land=new THREE.Group(), lost={value:0}, end=brinks(stage);
  sky.add(land);
  ranges(land,air,[{seed:31,high:21,kind:"mesas",shade:.74,gap:4.82},{seed:63,high:12,kind:"mesas",shade:.52,gap:4.82},{seed:12,high:5,kind:"hills",shade:.36}],lost);
  const lakeLight={face:{value:disc.material.uniforms.tint!.value},sunAt:{value:new THREE.Vector3()},strength:{value:1}};
  const water=waters(group,height,lakeLight), hear=sounds(stage.sound);
  // The Listening Ice is as flat as the tarn, and holds as much sky. At night it glows a little, as all ice does there.
  const night={value:0}, iceLight={value:new THREE.Color()};
  const mirror=pool(height,{west:ICE.x-46,east:ICE.x+46,north:ICE.z-46,south:ICE.z+46,level:-.02,deep:0x1d5a78,rough:.012,air,heavens:inTheIce,own:iceLight,uniforms:{...lakeLight,night}});
  group.add(mirror.mesh);
  makeSpace(stage.realm.things.filter(one=>one.kind==="sail-tree").flatMap(one=>one.at),WOOD);
  const small=drift(stage,wood), drifting=clouds(sky,air,.34);
  // Everybody here who does something of their own.
  const alive=[chalk(stage,"chalk"),nine(stage),campLife(stage),hollow(stage),dusk(stage),windblown(stage),queue(stage),makeMeals(stage),carvings(stage),shadelings(stage),coats(stage),beetles(stage),kites(stage),dance(stage),referee(stage),knot(stage),shadowDoor(stage),caches(stage),mittens(stage),lookPast(stage,{seats:"seats"})];
  return (now: Now)=>{
    for (const one of alive) one(now);
    hour.value=now.there.phase;
    const meters=sunny(now,X);
    // It is 12 meters from edge to middle and 140 away: about as wide as five of ours. It looks back at the middle, wherever the sky is.
    sunWay(meters,disc.position).multiplyScalar(139);
    disc.lookAt(sky.position);
    disc.material.uniforms.tint!.value.copy(faceOf(meters)).multiplyScalar(2.4);
    lakeLight.sunAt.value.copy(disc.position).normalize();
    lakeLight.strength.value=rise(-130,-20,meters);
    pose.value.set(.9*lightHigh(meters),1-rise(-120,-25,meters));
    beside.value.set(now.focus.x,now.focus.z);
    water(now);
    hear(now);
    drifting(now.time);
    small(now,faceOf(meters),rise(-70,30,meters));
    stars.material.opacity=night.value=starry(meters);
    iceLight.value.setRGB(.004,.011,.021).multiplyScalar(night.value);
    end(now,starry(meters));
    land.scale.y=Math.max(.001,landLeft(now.focus.x));
    lost.value=landLost(now.focus.x);
    land.visible=lost.value<1;
  };
}
