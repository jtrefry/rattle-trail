// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The Night Shift, and how it ends. Somebody rings the bell, the Long Mound
// turns out to be a rattlesnake who has overslept by forty thousand years, and
// spring comes all at once. thaw.rt has the steps, and what each is for:
//
//   ring       rings go out over the snow, and the snow slides off the mound
//   eye        an eye opens, behind a pane of ice that makes it as large as a door
//   rises      fifteen meters of snake stand up over the bell, and go to the edge
//   rattles    once, properly
//   cracks     the ice breaks from the mound to the far shore, and along the lake
//   everybody  the Sleepers wake, one row after another, and the green comes behind
//   looks      it sees what it has missed
//   hides      behind a tree that is much too thin
//   round      down the hill and over the lake, to see if everybody is up
//   camp       it stands up over the camp, and looks at each of them
//   tucks      behind another tree
//   home       and back again, the same way
//   dozes      it only wants to rest its eyes
//
// The air is full of ice in winter, and nobody sees farther than a stone's
// throw. The bell shakes it out of the air, so everybody can watch from anywhere.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { overland } from "../parade.ts";
import type { Stop, Way } from "../parade.ts";
import { matte, painted, put, rock, weld } from "../props.ts";
import { cues, playing } from "../scene.ts";
import type { Play } from "../scene.ts";
import { star } from "../star.ts";
import type { Star } from "../star.ts";
import { BREATH, breathes, LIES, LONG, nightcap, raised, RESTS, under } from "./mound.ts";
import { BRANCH, clearer, early, lakeward, MOUTH, ranTo, rillAt, ROCKS, season, SOUND, split, SPREAD, STROKE, toll, X } from "./seasons.ts";
import { PACE } from "./sleepers.ts";
import { steam } from "./steam.ts";

const BELL={x:X+408,z:-18}, CAMP={x:X,z:0};
/** Where it stands: at the edge of the rocks, and over the camp. And the middle of its coil behind each of the two trees. */
const EDGE=[X+389,-25] as const, STANDS=[X+16.5,.8] as const, BEHIND=[X+409.3,-38.6] as const, BEHIND_TOO=[X+21.8,-8.4] as const;
/** The way down to the camp: along the Rill, over the lake, and in by the trail. */
const DOWN: readonly Stop[]=[[X+397,-41],[X+374,-43],[X+342,-51],[X+312,-47],[X+280,-50],[X+248,-40],[X+216,-42],[X+188,-31],[X+160,-18],[X+128,-8],[X+100,-2],[X+70,2],[X+46,2.5],[X+30,1.8]];
/** How fast the crack runs, in meters each second. */
const CRACK=38;
/** Spring comes early as far as the lake, and no farther. */
const FAR=262;
/** The one who overslept: pale, as everybody is here in winter, with a rattle of eight rings. */
const LOOK={palette:"slate",pattern:"diamond",contrast:"high",belly:"cream",build:"medium",headMark:"stripe",markSeed:47,rattleCount:8,finish:"thaw"};

/** It gets going, goes on evenly, and slows down again: how much of its way it has gone, after this share of the time. */
const goes=(share: number)=>{ const t=THREE.MathUtils.clamp(share,0,1), soft=.12; return (t<soft ? t*t/(2*soft) : t>1-soft ? 1-soft-(1-t)**2/(2*soft) : t-soft/2)/(1-soft); };

/** Its whole walk, and how far along it each place is where it stops. */
interface Round { way: Way; bed: number; edge: number; tree: number; stands: number; second: number; home: number }
function plan(height: Stage["height"],from: { x: number; z: number }): Round {
  const lies=LIES.map(([x,z,...coil])=>[from.x+x,from.z+z,...coil] as Stop);
  // It swims, so the lake is as high as its water.
  const level=(x: number,z: number)=>lakeward(x,z)<1.03 ? Math.max(height(x,z),.05) : height(x,z)+raised(Math.hypot(x-from.x,z-from.z));
  const way=overland(level,[...lies.slice(0,2),[from.x-6,from.z-5.5],[X+411.5,-28.4],[X+402,-26],EDGE,[X+382,-30],[X+386,-41],[X+399,-44],[...BEHIND,"coil",1],
    ...DOWN,STANDS,[X+15,-.5],[X+11,-5],[X+13,-12],[...BEHIND_TOO,"coil",1],[X+30,-3],...[...DOWN].reverse(),[X+406,-48],...lies],LONG/1.2);
  /** Where it goes past a place, after it has been at another. */
  const passes=([x,z]: readonly [number, number],after: number)=>{
    let best=after, least=Infinity;
    for (let s=after;s<Math.min(way.long,after+560);s+=.5) { const [px,,pz]=way.steps[Math.round(s*10)]!, away=Math.hypot(px-x,pz-z); if (away<least) { least=away; best=s; } }
    return best;
  };
  const [bed,tree,second,home]=way.rests as [number, number, number, number], edge=passes(EDGE,bed+RESTS);
  return {way,bed:bed+RESTS,edge,tree,stands:passes(STANDS,tree+20),second,home:home+RESTS};
}

export function nightShift(stage: Stage) {
  const {height,sound,group,glance}=stage, bell=alarmBell(stage), spray=fountains(stage), wake=wash(stage), breath=steam(group,16), cue=cues();
  const cap=nightcap();
  let sleeper: Star | null=null, round: Round | null=null, lies={x:NaN,z:NaN}, rattled=0, before=-1, snored=-1;
  const eyes=new THREE.Vector3(), aim=new THREE.Vector3(), west=new THREE.Vector3(X+150,2,-20), sun=new THREE.Vector3(X-500,330,-300), camp=new THREE.Vector3(CAMP.x+5,1.5,CAMP.z+3);
  /** Ask whoever is this near to look at a place. They can look away at any time. */
  const show=({focus}: Now,x: number,z: number,up: number,aside=0)=>glance(Math.atan2(focus.x-x,focus.z-z),up,aside);

  return (now: Now)=>{
    const play=playing(now,"wake"), {there,dt,focus}=now, place=there.creatures[3];
    bell(play,now);
    spray(play,now);
    clearer.value=play ? rise(.5,5,play.age)*play.ending(12) : 0;
    const away=place ? Math.hypot(focus.x-place[0],focus.z-place[1]) : Infinity;
    if (!sleeper && (play || away<110)) { sleeper=star(stage,LOOK,LONG); sleeper.wear(cap); }
    under.it=Boolean(sleeper?.ready);
    if (place && !play && !(Math.hypot(place[0]-lies.x,place[1]-lies.z)<.5)) round=plan(height,lies={x:place[0],z:place[1]});
    if (!play || !place) {
      early.value.w=toll.value.w=0;
      split.value=-1;
      before=-1;
      cue(null,"",()=>{});
      wake(null,now);
      if (round && sleeper && place) asleep(now,sleeper,round,place,away); else breath.cloud.visible=false;
      return;
    }
    breath.cloud.visible=false;
    const since=play.since;

    // The sound of the bell goes out over the snow, as far as the camp and past it.
    toll.value.set(BELL.x-X,BELL.z,SOUND*play.age,rise(0,.4,play.age)*(1-rise(23,27,play.age)));
    // The great crack.
    split.value=since("cracks")>0 ? Math.min(SPREAD+80,CRACK*since("cracks")) : -1;
    // Everybody, and the green.
    early.value.set(place[0]-X,place[1],Math.min(FAR,PACE*Math.max(0,since("everybody"))),since("everybody")>0 ? play.ending(20) : 0);

    // Somebody may come into the world in the middle of it.
    round??=plan(height,lies={x:place[0],z:place[1]});
    const {bed,edge,tree,stands,second,home}=round, leg=(from: number,to: number,step: string,late: number,seconds: number)=>(to-from)*goes((since(step)-late)/seconds);
    const at=bed+leg(bed,edge,"rises",8,7.2)+leg(edge,tree,"hides",0,11.5)+leg(tree,stands,"round",0,58)+leg(stands,second,"tucks",0,11)+leg(second,home,"home",0,102);
    /** How much it holds its head up in one place: from when it begins, and until when. */
    const up=(step: string,late: number,until: string,over: number)=>rise(late,late+3,since(step))*(1-rise(over,over+2.5,since(until)));
    const wakes=up("rises",.6,"rises",6.5), looksOut=up("rises",13.5,"hides",-1), visits=up("round",56,"tucks",-1), high=Math.max(wakes,looksOut,visits);
    const tucked=Math.max(up("hides",10.5,"round",-1),up("tucks",10,"home",-1)), peeks=Math.max(0,Math.sin(play.age*.42)), nods=rise(4,14,since("dozes"));
    const goesNow=1-Math.max(high,tucked,1-rise(0,2,since("rises")),nods);
    const rings=since("rattles"), tells=since("camp")-9, rattles=Math.max(rise(0,.35,rings)*(1-rise(2.5,3,rings)),rise(0,.35,tells)*(1-rise(1.9,2.4,tells)));
    if (sleeper) {
      eyes.set(focus.x,focus.y+1.2,focus.z);
      // At you, at the sun, and then for a long time at what it has missed.
      if (since("rattles")<0) aim.copy(eyes).lerp(sun,rise(14,15.2,since("rises")));
      else if (since("looks")<0) aim.copy(west);
      else if (since("round")<0) {
        const looks=since("looks"), pan=THREE.MathUtils.lerp(-70,60,.5+.5*Math.sin(looks*.7));
        aim.set(X+250,ROCKS.high-6,pan).lerp(eyes,rise(8.5,9.3,looks));
      // At whoever is at the camp, at the kettle, and at whoever is at the camp again.
      } else aim.copy(eyes).lerp(camp,rise(-.1,.3,Math.sin(since("camp")*.33+1))*visits);
      sleeper.object.visible=true;
      sleeper.object.position.set(0,0,0);
      sleeper.object.scale.setScalar(1);
      sleeper.play({
        way:round.way,at,
        neck:5.2*Math.max(looksOut,visits)+4.8*wakes*(1-looksOut)+(3+.8*peeks)*tucked+1.5*goesNow,
        tail:.3+1.4*Math.max(high,.8*tucked),
        looks:high>.4 || tucked>.4 ? aim : null,
        gape:.4*rise(1,2,since("looks"))*(1-rise(7.5,8.5,since("looks")))+.3*rise(20,21,since("camp"))*(1-rise(23,24,since("camp"))),
        rattles,
      },now);
      // The lids go up when the eye behind the ice does, and down again in bed.
      sleeper.lids(1-rise(1,2.2,since("eye"))*(1-nods));
      wake(sleeper.head,now);
      point(now,play,sleeper.head);
    }

    // ---- What one hears ----
    // A bell of this size, a rattle of this size, and the ice are heard in all of Thaw.
    const by=(x: number,z: number)=>1-rise(60,420,Math.hypot(focus.x-x,focus.z-z)), hill=by(BELL.x,BELL.z), far=Math.max(.34,hill), {head}=sleeper ?? {head:eyes}, near=1-rise(12,120,Math.hypot(focus.x-head.x,focus.z-head.z));
    const step=(name: string,late=0)=>before<play.age-since(name)+late && since(name)>=late;
    if (before>=0 || play.age<2) {
      for (const late of [0,STROKE,2*STROKE]) if (step("ring",late)) { const loud=far*(1-late*.08); sound.tone(147,7,.26*loud,"sine",146); sound.tone(294.5,5,.13*loud,"sine",293); sound.tone(441,3.2,.09*loud,"sine",439); sound.tone(784,1.6,.05*loud,"triangle",780); }
      if (step("ring")) { sound.rustle(3.5,.12*hill,420,1.4); sound.rustle(2.5,.1*hill,700,3); }
      // The rings come by, and all the snow sits down at once.
      const comes=Math.hypot(focus.x-BELL.x,focus.z-BELL.z)/SOUND;
      for (const late of [0,STROKE,2*STROKE]) if (comes>1 && step("ring",comes+late)) { const loud=1-late*.09; sound.rustle(1.4,.2*loud,520); sound.tone(70,1.1,.16*loud,"sine",34); }
      if (step("rises")) { sound.rustle(.5,.3*hill,4200); for (let i=0;i<7;i++) sound.tone(1900+500*speck(i,2),.25,.04*hill,"triangle",900,.06*i); sound.rustle(9,.12*hill,900,.5); sound.tone(46,3,.2*hill,"sine",38,.3); }
      if (step("cracks")) {
        sound.tone(64,1.2,.34*far,"sine",22); sound.rustle(.35,.34*far,3100);
        // It goes away down the valley, and then all of the lake answers.
        for (let i=0;i<9;i++) { sound.tone(150-9*i,.5,(.16-.012*i)*far,"triangle",40,.25+.62*i); sound.rustle(.3,(.2-.016*i)*far,2600-190*i,.25+.62*i); }
        sound.tone(40,7,.34*far,"sine",19,5.6); sound.rustle(9,.2*far,520,5.8); sound.rustle(6,.12*far,1900,6.4);
      }
      if (step("everybody")) for (let i=0;i<34;i++) sound.tone(620+1500*speck(i,4),.09+.1*speck(i,5),.035*hill,i%3 ? "sine" : "triangle",900+1400*speck(i,6),.5+i*.42+.4*speck(i,7));
      if (step("looks")) { sound.tone(118,1.6,.1*hill,"sine",92,.6); sound.tone(98,1.4,.08*hill,"sine",70,2.6); }
      if (step("camp",20)) { sound.tone(112,1.7,.12*near,"sine",84); sound.tone(92,1.4,.1*near,"sine",66,2); }
      // Something this long hisses over the grass, and washes through the water.
      if (goesNow>.5 && Math.floor(before/1.1)!==Math.floor(play.age/1.1)) { const wet=lakeward(head.x,head.z)<1; sound.rustle(1.5,(wet ? .16 : .11)*near,wet ? 560 : 1050); }
      if (step("tucks",11) || step("hides",11)) for (let i=0;i<5;i++) sound.rustle(.12,.1*near,2600,.1+.23*i*i*.3);
    }
    rattled-=dt;
    if (rattles>.3 && rattled<=0) { const loud=rings<4 ? far : near; rattled=.055; sound.rustle(.05,.3*loud,2300); sound.rustle(.04,.16*loud,5200,.02); }
    before=play.age;
  };

  /** Turn whoever is near enough toward what comes next. Those by the bell see all of it from there, and the others when it comes to them. */
  function point(now: Now,play: Play,head: THREE.Vector3) {
    const {focus}=now, hill=Math.hypot(focus.x-BELL.x,focus.z-BELL.z)<45, [bx,bz]=[lies.x-3,lies.z-2], home=Math.hypot(focus.x-CAMP.x,focus.z-CAMP.z)<45, lake=lakeward(focus.x,focus.z)<1.5;
    if (hill) {
      cue(play,"ring",()=>show(now,bx,bz,-.04),1.2);
      cue(play,"rises",()=>show(now,head.x,head.z,.16),1.4);
      cue(play,"rises",()=>show(now,EDGE[0],EDGE[1],.06,-.12),9);
      cue(play,"cracks",()=>show(now,X+200,-22,-.06,-.1),.6);
      cue(play,"hides",()=>show(now,X+409,-33.5,.02),6);
      cue(play,"round",()=>show(now,X+300,-40,-.04),5);
      return;
    }
    // The crack comes from the east, and so does everything else.
    cue(play,"cracks",()=>show(now,X+400,-20,.02),1);
    if (!home && !lake) return;
    for (const late of lake ? [18,24,30,36,42,48] : [44,51]) cue(play,"round",()=>{ if (Math.hypot(head.x-focus.x,head.z-focus.z)<130) show(now,head.x,head.z,.03); },late);
    if (home) { cue(play,"camp",()=>show(now,STANDS[0],STANDS[1],.14),1); cue(play,"tucks",()=>show(now,BEHIND_TOO[0],BEHIND_TOO[1],.04),5); }
  }

  /** It lies on its bed under the moss, and the bed goes up and down with it. */
  function asleep({focus,time,dt}: Now,snake: Star,{way,bed}: Round,[x,z]: readonly number[],away: number) {
    const seen=away<130, {object}=snake, breathed=breathes(time), high=1+.05*breathed, wide=1+.012*breathed, ground=height(lies.x,lies.z)+raised(0);
    object.visible=breath.cloud.visible=seen;
    if (!seen) return;
    // It grows as it breathes in, about the place where it lies, and walks in its sleep with its bed.
    object.scale.set(wide,high,wide);
    object.position.set(x!-lies.x*wide,ground*(1-high),z!-lies.z*wide);
    snake.play({way,at:bed,tail:.6+.08*breathed,rattles:.16*rise(.75,1,breathed)},{time,dt});
    snake.lids(1);
    // Out of its nose it comes in two small clouds, once for each breath.
    const t=(time/BREATH.long)%1, {head}=snake, nose=object.localToWorld(eyes.copy(head));
    breath.each((i,set)=>{
      const age=(t-BREATH.out)*BREATH.long-.11*i, side=i%2 ? 1 : -1;
      if (age>0 && age<2.6) set(nose.x-.45-.45*age+.09*side,nose.y-.18+.2*age,nose.z-.45-.45*age-.09*side,.16+.6*age,.34*rise(0,.2,age)*(1-rise(.8,2.6,age)));
    });
    // In like a saw, and out like a kettle.
    const loud=1-rise(9,85,away), part=t<BREATH.out ? 0 : 1;
    if (loud>0 && part!==snored) {
      snored=part;
      if (part) { sound.tone(520,1.5,.03*loud,"sine",330,.1); sound.rustle(1.7,.09*loud,1500,.05); }
      else for (let i=0;i<13;i++) { const deep=52+16*rise(0,12,i); sound.tone(deep,.17,.2*loud*(.5+.5*rise(0,8,i)),"sawtooth",deep-9,.21*i); sound.rustle(.13,.1*loud,300+30*i,.21*i); }
    }
  }
}

/** Where it swims, two long lines of foam run out behind it, and the water between them is rough. */
function wash({group}: Stage) {
  const LONGER=22, shape=new THREE.PlaneGeometry(1,1,1,1).rotateX(-Math.PI/2).translate(0,0,-.5), uniforms={time:season.time,much:{value:0}};
  const foam=new THREE.Mesh(shape,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:true,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),...uniforms},
    vertexShader:`varying vec2 at;
      #include <fog_pars_vertex>
      void main(){ at=vec2(uv.x*2.-1.,uv.y); vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`varying vec2 at; uniform float time,much;
      #include <fog_pars_fragment>
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*4375.5); }
      float soft(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
      void main(){
        float back=1.-at.y,wide=.07+.86*back,edge=abs(at.x)/wide,rough=soft(vec2(at.x*26.,back*40.+time*5.))*.6+.4*soft(vec2(at.x*70.,back*90.+time*9.));
        float line=smoothstep(.72,.93,edge)*(1.-smoothstep(.97,1.08,edge))*(1.-back*.75),middle=(1.-smoothstep(.25,.95,edge))*(1.-smoothstep(0.,.75,back))*.7;
        float white=smoothstep(.42,.72,rough+.35*line)*max(line,middle)*much*smoothstep(0.,.04,back);
        if (white<.02) discard;
        gl_FragColor=vec4(vec3(.93,.98,1.),white);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`}));
  foam.scale.set(9.5,1,LONGER);
  foam.renderOrder=4;
  foam.frustumCulled=foam.visible=false;
  group.add(foam);
  let x=NaN, z=0, turn=0;
  return (head: THREE.Vector3 | null,{dt}: Now)=>{
    if (!head) { foam.visible=false; x=NaN; return; }
    const went=Math.hypot(head.x-x,head.z-z), wet=1-rise(.98,1.1,lakeward(head.x,head.z));
    if (went>.02) { const way=Math.atan2(head.x-x,head.z-z); turn+=Math.atan2(Math.sin(way-turn),Math.cos(way-turn))*Math.min(1,dt*2.5); }
    const pace=went/Math.max(.001,dt);
    x=head.x; z=head.z;
    uniforms.much.value+=((Number.isFinite(pace) ? wet*rise(.5,3,pace) : 0)-uniforms.much.value)*Math.min(1,dt*2);
    foam.visible=uniforms.much.value>.02;
    foam.position.set(x,.17,z);
    foam.rotation.y=turn;
  };
}

/** The bell itself swings. Its frame and its card stand in `things.ts`. */
function alarmBell({group,height}: Stage) {
  const parts=new THREE.Group(), brass=matte(0xc9973a,{metalness:.75,roughness:.28,side:THREE.DoubleSide});
  const line=[[.03,0],[.08,-.02],[.3,-.05],[.42,-.27],[.48,-.67],[.62,-1.02],[.86,-1.25],[.89,-1.31],[.83,-1.32]].map(([r,y])=>new THREE.Vector2(r,y));
  put(parts,new THREE.LatheGeometry(line,36),brass);
  for (const [r,y] of [[.47,-.62],[.72,-1.12]] as const) put(parts,new THREE.TorusGeometry(r,.018,6,36).rotateX(Math.PI/2),brass,0,y,0);
  put(parts,new THREE.CylinderGeometry(.03,.03,.3,6),brass,0,.1,0);
  const swings=weld(parts), tongue=new THREE.Group(), iron=matte(0x5a4a34,{metalness:.6,roughness:.5});
  put(tongue,new THREE.CylinderGeometry(.018,.018,1.1,5),iron,0,-.55,0);
  put(tongue,new THREE.SphereGeometry(.13,14,10),iron,0,-1.14,0);
  const clapper=weld(tongue);
  swings.add(clapper);
  swings.position.set(BELL.x,height(BELL.x,BELL.z)+1.72,BELL.z);
  group.add(swings);
  return (play: Play | null,{still,time}: Now)=>{
    const t=play?.age ?? 99, wide=still ? 0 : .55*Math.exp(-t*.16)*rise(0,.15,t);
    swings.rotation.x=wide*Math.sin(t*3.7)+.012*Math.sin(time*.9);
    clapper.rotation.x=-1.3*wide*Math.sin(t*3.7-.5);
  };
}

/** Water and broken ice, thrown up along the crack as it runs, and slabs that stand up and lie down again. */
function fountains({group,height,phone}: Stage) {
  const count=phone ? 900 : 2600, from=new Float32Array(3*count), run=new Float32Array(count), kick=new Float32Array(4*count);
  const total=BRANCH.reduce((sum,{long})=>sum+long,0);
  for (let i=0;i<count;i++) {
    // Some on the way down the hill, most along the great crack in the lake, and the rest to both sides of it.
    const part=i%6, side=2*speck(i,2)-1;
    let px=0, pz=0, far=0, strong=0, size=.6+speck(i,14);
    if (part<1) {
      far=MOUTH*Math.sqrt(speck(i,1));
      const {x,z,wide}=rillAt(far);
      px=x+side*wide*.7; pz=z+side*wide*.4; strong=3+4*far/MOUTH; size*=.22;
    } else {
      let along=total*speck(i,1), one=BRANCH[0]!;
      for (const next of BRANCH) { one=next; if (along<=next.long) break; along-=next.long; }
      const share=along/one.long, out=part<5 ? 1.6*side : 24*side*Math.sqrt(speck(i,3));
      px=X+one.x+share*one.dx-out*one.dz/one.long; pz=one.z+share*one.dz+out*one.dx/one.long;
      far=ranTo(px,pz); strong=part<5 ? 13+8*speck(i,7) : 6+5*speck(i,7); size*=part<5 ? 1 : .6;
      if (lakeward(px,pz)>.98) size=0;
    }
    from.set([px-X,height(px,pz)+.1,pz],3*i);
    run[i]=far/CRACK+.25*speck(i,6);
    kick.set([(speck(i,11)-.5)*3.2,strong*(.35+.65*speck(i,12)),(speck(i,13)-.5)*3.2,size],4*i);
  }
  const shape=new THREE.BufferGeometry(), uniforms={age:{value:-1},tall:{value:900}};
  shape.setAttribute("position",new THREE.BufferAttribute(from,3));
  shape.setAttribute("run",new THREE.BufferAttribute(run,1));
  shape.setAttribute("kick",new THREE.BufferAttribute(kick,4));
  const cloud=new THREE.Points(shape,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,fog:true,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),...uniforms},
    vertexShader:`attribute float run;attribute vec4 kick;uniform float age,tall;varying float thin;
      #include <fog_pars_vertex>
      void main(){
        float t=age-run,lasts=kick.y/3.4; vec3 at=position+kick.xyz*t-vec3(0.,4.2*t*t,0.);
        thin=t<0. ? 0. : smoothstep(0.,.12,t)*(1.-smoothstep(lasts*.55,lasts,t));
        vec4 mvPosition=modelViewMatrix*vec4(at,1.);
        gl_Position=thin>0. ? projectionMatrix*mvPosition : vec4(2.,2.,2.,1.);
        gl_PointSize=min(160.,tall*kick.w*(1.+1.3*t)/max(1.,-mvPosition.z));
        #include <fog_vertex>
      }`,
    fragmentShader:`varying float thin;
      #include <fog_pars_fragment>
      void main(){
        vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if (r>1.) discard;
        gl_FragColor=vec4(mix(vec3(.80,.91,1.),vec3(1.),.5-.5*p.y),(1.-r)*thin*.62);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  cloud.position.x=X;
  cloud.frustumCulled=false;
  cloud.renderOrder=3;
  group.add(cloud);

  const some=phone ? 60 : 150, ice=painted({roughness:.12,emissive:0x1c5a84,emissiveIntensity:.35}), slabs=new THREE.InstancedMesh(rock(1,77,{color:0x5fb2e2,top:0xf4fbff,cut:.9,detail:1}).scale(1,.2,.8),ice,some);
  const places=Array.from({length:some},(_,i)=>{
    const z=-88+138*speck(i,21), x=X+148+(speck(i,22)-.5)*70*Math.sqrt(Math.max(0,1-((z+16)/86)**2));
    return {x,z,at:ranTo(x,z)/CRACK,size:1.2+2.2*speck(i,23),turn:6.283*speck(i,24)};
  });
  slabs.frustumCulled=false;
  slabs.castShadow=false;
  slabs.position.x=X;
  group.add(slabs);
  const matrix=new THREE.Matrix4(), turn=new THREE.Quaternion(), tip=new THREE.Euler(), size=new THREE.Vector3(), spot=new THREE.Vector3();
  return (play: Play | null,{camera,time}: Now)=>{
    const age=play ? play.since("cracks") : -1;
    cloud.visible=age>0 && age<16;
    slabs.visible=age>0 && season.ice.value>.3;
    uniforms.age.value=age;
    uniforms.tall.value=.5*innerHeight*Math.min(2,devicePixelRatio)/Math.tan((camera as THREE.PerspectiveCamera).fov*Math.PI/360);
    if (!slabs.visible) return;
    places.forEach(({x,z,at,size: wide,turn: way},i)=>{
      const t=age-at, up=t>0 ? Math.sin(Math.PI*Math.min(1,t/2.6))*Math.exp(-t*.25) : 0;
      // Afterward they float, and lean a little.
      tip.set(1.25*up+.07*Math.sin(time*.9+i),way,.05*Math.sin(time*.7+2*i));
      matrix.compose(spot.set(x-X,-.12+1.3*up*wide*.5+.03*Math.sin(time+i),z),turn.setFromEuler(tip),size.setScalar(t>0 ? wide*rise(.35,.75,season.ice.value) : 0));
      slabs.setMatrixAt(i,matrix);
    });
    slabs.instanceMatrix.needsUpdate=true;
  };
}
