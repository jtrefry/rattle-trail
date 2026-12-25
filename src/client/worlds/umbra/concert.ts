// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The concert. When the sun goes out, the snakes come to their places and
// play the Long Piece on their rattles: see `score.ts`. They always stop at
// the same bar, and look at a rock. A footstep stops them sooner. And once,
// for whoever sits down on that rock, they play the rest.
import * as THREE from "three";
import { rise, speck } from "../painter.ts";
import type { Now, Stage } from "../painter.ts";
import { overland, parade, stranger } from "../parade.ts";
import type { Doing, Stop, Way } from "../parade.ts";
import { playing } from "../scene.ts";
import type { Play } from "../scene.ts";
import { hush, play, sample } from "./band.ts";
import { buildBowl, CRACKS, FULL, ROCK, rowAt, ROWS, SEATS_IN } from "./bowl.ts";
import type { Seat } from "./bowl.ts";
import type { Traits } from "../../snake-skin.ts";
import { BEAT, ENCORE, LAST_NOTE, LONG, MISSING, MOON_BEATS, PIECE, SIGH, STOPS } from "./score.ts";
import type { Note, Part } from "./score.ts";
import { clock, cry, echoes, NOTES, notes, shade, X } from "./waves.ts";

/** The dark, in seconds of the clock: as on the server. They are in their seats when they begin. */
const DUSK=756, SEATED=774, DAWN=1108;
/** How long they are offended by a wrong note. */
const OFFENDED=4;
/** How far a snake goes in a second when it does not want to be late. */
const PACE=2.1;
/** A ring of light from a note goes this far in a second, and is gone after so many beats. */
const RUNS=5.4, RINGS_FOR=4.6;
const RATTLE=0x35ffb8;
const TINTS: Record<Part, THREE.Color>={sings:new THREE.Color(0x5affc4),moves:new THREE.Color(0x4a8cff),big:new THREE.Color(0xb070ff),pupil:new THREE.Color(0xffd070)};
const LOUD: Record<Part, number>={sings:.1,moves:.06,big:.13,pupil:.2};

/** What the last note does to the whole world, for the light and the sky. `index.ts` and `sky.ts` read it. */
export const tutti={
  /** How much of the world is lit, out to the horizon, from 0 to 1. */
  whole:0,
  /** How bright each moon is, because it sings. */
  moons:[0,0,0] as [number, number, number],
  /** Where the light of the one that sang last comes from. `sky.ts` says. */
  from:new THREE.Vector3(1,.3,0),
};

interface Player {
  seat: Seat;
  way: Way;
  /** Here every night, or only for the one who sat down. */
  usual: boolean;
  /** The second at which it lies in its seat, when it comes in the evening. */
  seated: number;
}

/** They answer a sound, and in the dark you see them by the light of their own rattles. */
const answers=echoes(1.2);
export const byRattle=(shader: THREE.WebGLProgramParametersWithUniforms)=>{
  answers(shader);
  shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n      totalEmissiveRadiance+=diffuseColor.rgb*(.1+.9*shine)*min(vGlow.x,3.)*.16;");
};

/** Which way a snake goes to its seat: through the gaps between the others, and it says sorry. */
function toSeat(height: Stage["height"],{x,z,turn,away}: Seat,row: number,seed: number): Way {
  const at=(far: number,by: number): Stop=>[ROCK.x+far*Math.sin(by),ROCK.z+far*Math.cos(by)];
  const aisle=(side: number)=>{
    const stops: Stop[]=[at(away+1.02,turn+side*.95/away)];
    let by=turn+side*.04;
    for (let k=row+1;k<ROWS;k++) {
      // The nearest gap in the next row out. There is one more gap than there are seats.
      const count=SEATS_IN[k]!, gap=THREE.MathUtils.clamp(Math.round((by/FULL+1)*count/2),0,count);
      by=FULL*(2*gap/count-1);
      stops.push(at(rowAt(k),by));
    }
    const crack=CRACKS.reduce((a,b)=>Math.abs(a-by)<Math.abs(b-by) ? a : b);
    if (Math.abs(crack-by)<.3) stops.push(at(19.4,(crack+by)/2),at(21.8,crack),at(25.4,crack));
    else stops.push(at(19.4,by),at(25,by+.06*side),at(33,by-.05*side),at(43,by));
    return stops;
  };
  const side=speck(seed,33)<.5 ? 1 : -1;
  // Those from the plain have burrows there, outside the rim.
  const lies=(px: number,pz: number)=>height(px,pz)-1.4*rise(35,39,Math.hypot(px-ROCK.x,pz-ROCK.z));
  return overland(lies,[...aisle(side).reverse(),[x,z,"coil"],...aisle(-side)],3.3);
}

export function buildConcert(stage: Stage) {
  const {group,height,phone}=stage, {seats,rock,from}=buildBowl(stage), top=new THREE.Vector3(ROCK.x,height(ROCK.x,ROCK.z)+.5,ROCK.z);
  notes.many.value=phone ? 7 : NOTES;
  const rowOf=({away}: Seat)=>Math.round((away-rowAt(0))/(rowAt(1)-rowAt(0)));
  const players: Player[]=seats.map((seat,i)=>({seat,way:toSeat(height,seat,rowOf(seat),i),
    // Nobody sits in the first row at a concert, if there is nobody to look at.
    usual:rowOf(seat)>0 && speck(i,41)<.7,seated:SEATED-9*speck(i,42)}));
  const looks=players.map((_,i)=>stranger(i+300,"umbra"));
  const crowd=parade(stage,looks,{middle:ROCK,size:3.3,near:phone ? 4 : 16,shine:RATTLE,also:byRattle});

  // Two who have names. The Regular has its own place, behind the last row, and is there before everybody.
  const REGULAR={x:X+288,z:47};
  const few=parade(stage,[{...stranger(11,"umbra"),palette:"honey",pattern:"banded",rattleCount:6}],{middle:ROCK,size:2.2,near:1,shine:RATTLE,also:byRattle});
  const regular=overland(height,[[REGULAR.x-3,REGULAR.z-2],[REGULAR.x,REGULAR.z,"coil"]],2.2), program=new THREE.Vector3();
  program.set(ROCK.x-REGULAR.x,0,ROCK.z-REGULAR.z).normalize().multiplyScalar(.62).add(new THREE.Vector3(REGULAR.x,height(REGULAR.x,REGULAR.z)+.32,REGULAR.z));
  const small=parade(stage,[youngest()],{middle:ROCK,size:1.35,near:1,shine:0xffc860,also:byRattle});
  const young=overland(height,[[ROCK.x+12.5,ROCK.z-40],[ROCK.x+7,ROCK.z-27],[ROCK.x+2.5,ROCK.z-19],[ROCK.x+.5,ROCK.z-10],[ROCK.x-1.2,ROCK.z-3.4,"coil"],[ROCK.x+.6,ROCK.z-9],[ROCK.x,ROCK.z-19],[ROCK.x+4,ROCK.z-30],[ROCK.x+10,ROCK.z-42]],1.35);

  /** Who plays which note: three of them for each, a third of the way round from one to the next. */
  const own=new Map<string, number[]>();
  for (const part of ["sings","moves","big"] as const) {
    const rows=part==="sings" ? [0,1] : part==="moves" ? [2] : [3], keys=[...new Set([...LONG,...ENCORE].filter(note=>note.part===part).map(({key})=>key))].sort((a,b)=>a-b);
    const room=players.flatMap(({seat,usual},i)=>rows.includes(rowOf(seat)) && (usual || part==="sings") ? [i] : []).sort((a,b)=>seats[a]!.turn-seats[b]!.turn);
    keys.forEach((key,k)=>own.set(part+key,[0,1,2].map(third=>room[Math.floor(room.length*((k+.5)/keys.length/3+third/3))%Math.max(1,room.length)] ?? 0)));
  }

  /** One of the halos that every rattle has, seen from afar. */
  const halos=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",new THREE.BufferAttribute(new Float32Array(3*(players.length+1)),3)).setAttribute("color",new THREE.BufferAttribute(new Float32Array(3*(players.length+1)),3)),
    new THREE.PointsMaterial({map:soft(),size:1.9,vertexColors:true,transparent:true,depthWrite:false,fog:false,toneMapped:false,blending:THREE.AdditiveBlending}));
  halos.position.set(ROCK.x,0,ROCK.z);
  halos.frustumCulled=false;
  group.add(halos);
  const shine=new THREE.PointLight(RATTLE,0,34,1.1);
  shine.position.set(ROCK.x,height(ROCK.x,ROCK.z)+4.5,ROCK.z);
  group.add(shine);

  let mine=NaN, astray=0, played=NaN, offendedAt=-99, offender: THREE.Vector3 | null=null, wrongAt=NaN, lit=99, hushed=0, clapped=false, told="";
  const spot=new THREE.Vector3(), color=new THREE.Color(), envelope=new Float32Array(players.length), look=new THREE.Vector3(), heads=new Float32Array(players.length).fill(.4), bright=new THREE.Color(RATTLE);

  /** How far into the piece they are, in beats. The server says it once in a while, and we count on. */
  function count(now: Now,encore: Play | null) {
    if (encore) { mine=NaN; return encore.age/BEAT; }
    const said=(now.there.dials[3] ?? -1)+.35;
    if (Number.isNaN(mine)) mine=said;
    const gap=said-mine;
    mine+=now.dt;
    // It begins again by itself, and what the server says takes a moment to come round.
    if (mine>=PIECE*BEAT) mine-=PIECE*BEAT;
    astray=Math.abs(gap)>.5 ? astray+now.dt : 0;
    if (astray>2.4) { mine=said; astray=0; }
    else if (!astray) mine+=gap*now.dt*.4;
    return mine/BEAT;
  }

  function sound(all: readonly Note[],beat: number,near: number) {
    // A little ahead, so that no note waits for a frame.
    const until=beat+.16/BEAT, from=Number.isNaN(played) || Math.abs(played-until)>2 ? until : played;
    for (const {at,long,key,part,loud} of all) {
      if (at<from || at>=until) continue;
      const [who]=own.get(part+key) ?? [0], place=part==="pupil" ? {x:ROCK.x-1.2,z:ROCK.z-3.4} : seats[who ?? 0]!, delay=Math.max(0,(at-beat)*BEAT);
      play(part==="pupil" ? "young" : "rattle",key,Math.round(long*BEAT*100)/100,place,{loud:LOUD[part]*loud,reach:75,delay});
      if (part==="big" && at!==told.length) cry(place.x,place.z,24,.5*loud);
    }
    played=until;
    // The next ones are worked out before they are needed, one in each frame.
    if (near>0) for (const {at,long,key,part} of all) if (at>until && at<until+5 && part!=="pupil") {
      const before=performance.now();
      sample("rattle",key,Math.round(long*BEAT*100)/100);
      if (performance.now()-before>2) break;
    }
  }

  /** The light that each note sends over the ground, from every rattle that played it. */
  function rings(all: readonly Note[],beat: number,strong: number,sources: number,still: boolean) {
    let n=0;
    for (let i=all.length-1;i>=0 && n<NOTES;i--) {
      const {at,long,key,part,loud}=all[i]!, since=beat-at;
      if (since<0 || since>RINGS_FOR || (part==="moves" && sources===1)) continue;
      const from=part==="pupil" ? null : own.get(part+key) ?? [];
      for (let k=0;k<(from ? sources : 1) && n<NOTES;k++) {
        const seat=from ? seats[from[k] ?? 0]! : {x:ROCK.x-1.2,z:ROCK.z-3.4};
        notes.at.value[n]!.set(seat.x-ROCK.x,seat.z-ROCK.z,still ? 1.6 : since*BEAT*RUNS,strong*loud*(1-since/RINGS_FOR)**1.4*(part==="moves" ? .45 : 1)*Math.min(1,long+.4));
        notes.tint.value[n]!.copy(TINTS[part]);
        n++;
      }
    }
    for (;n<NOTES;n++) notes.at.value[n]!.w=0;
  }

  return {
    tick(now: Now) {
      from(now.focus);
      const dark=shade(now), hour=clock(now), {focus,dt,time,still}=now, away=Math.hypot(focus.x-ROCK.x,focus.z-ROCK.z);
      const encore=playing(now,"encore");
      const evening=hour>DUSK-24 && hour<DAWN+46;
      lit=dark>.97 ? 0 : lit+dt;
      tutti.whole=0;
      tutti.moons.fill(0);
      notes.dark.value=dark;
      // In the dark there is no music on Umbra but theirs, and mostly there is silence.
      if (dark>.5 && (hushed-=dt)<0) { hushed=.6; hush(1.6); }
      const close=away<130;
      halos.visible=close;
      shine.intensity=0;
      if (!close) { crowd.draw(now); few.draw(now); small.draw(now); rings([],0,0,1,still); played=NaN; mine=NaN; return; }

      const wrong=now.there.marks.find(({kind})=>kind==="wrong");
      if (wrong && !(Math.abs(wrong.x-wrongAt)<.01 && time-offendedAt<OFFENDED+1)) {
        wrongAt=wrong.x;
        offendedAt=performance.now()/1000-wrong.value;
        offender=new THREE.Vector3(wrong.x,height(wrong.x,wrong.z)+1.2,wrong.z);
        // They say what snakes say, three times, and drily.
        for (let i=0;i<3;i++) play("rattle",A5,.12,seats[(i*31+7)%seats.length]!,{loud:.09,reach:60,delay:.5+.24*i});
        mine=-(OFFENDED-wrong.value)-.35;
      }
      const since=performance.now()/1000-offendedAt, offended=!encore && since<OFFENDED;
      const all=encore ? ENCORE : LONG, beat=count(now,encore), plays=!offended && dark>.9 && (encore ? encore.age<79 : beat>=0);
      const near=Math.max(0,1-away/80);
      if (plays) sound(all,beat,near); else played=NaN;
      rings(plays ? all : [],beat,(encore ? .8 : .5)*dark,encore ? 3 : 1,still);

      envelope.fill(0);
      if (plays) for (const {at,long,key,part,loud} of all) {
        if (beat<at || beat>at+long || part==="pupil") continue;
        const into=(beat-at)/long, e=loud*Math.min(1,.3+into*long*8)*(1-into)**.6;
        for (const i of own.get(part+key) ?? []) envelope[i]=Math.max(envelope[i]!,e);
      }
      let total=0;
      for (const e of envelope) total+=e;
      shine.intensity=dark*(plays ? .7+Math.min(2.4,.7*total) : .5);

      // Where the music has a hole, everybody looks at the rock.
      const bar=encore ? encore.since("bar") : (beat-STOPS)*BEAT, held=offended ? 0 : encore ? rise(0,.7,bar)*(1-rise(-.6,0,encore.since("play"))) : rise(.2,.9,bar)*(1-rise(PIECE-4,PIECE-2,beat));
      const sighs=encore || offended ? 0 : rise(SIGH-.4,SIGH+.4,beat)*(1-rise(SIGH+1.6,SIGH+3,beat));
      // On the two beats where the notes should be, they nearly play them.
      const twitch=encore ? 0 : MISSING.reduce((most,at)=>Math.max(most,beat>=at && beat<at+.35 ? 1-(beat-at)/.35 : 0),0);
      if (!encore && !offended && dark>.9 && beat>=SIGH && beat<SIGH+1 && told!=="sigh") {
        told="sigh";
        for (let i=0;i<4;i++) play("sigh",i,1.7,seats[(i*19+5)%seats.length]!,{loud:.17,reach:70,delay:.13*i});
        cry(ROCK.x,ROCK.z,17,.45);
      }
      if (beat<SIGH) told="";
      const applause=encore ? encore.through("sun",1.4)*encore.ending(5) : 0;
      if (applause>.05 && !clapped) { clapped=true; play("applause",1,8,null,{loud:.16*near}); }
      if (!encore) clapped=false;

      const spots=halos.geometry.attributes.position as THREE.BufferAttribute, shades=halos.geometry.attributes.color as THREE.BufferAttribute;
      const early=dark<.97 && hour>DUSK+20 && hour<DAWN-2;
      players.forEach(({way,usual,seated,seat},i)=>{
        const rest=way.rests[0]!, jitter=speck(i,43);
        let at: number;
        if (encore && !usual) at=rest-PACE*Math.max(0,5+13*jitter-encore.age);
        else if (!evening && !encore) at=-1;
        else if (!usual) at=lit>0 && lit<60 && early ? rest : -1;
        else at=rest-PACE*Math.max(0,seated-hour);
        // Home, when it is light: by the clock, or because somebody sat still.
        const home=encore ? encore.since("sun")-14-6*jitter : early ? lit-14-6*jitter : hour-DAWN-9*jitter;
        if (at>=0 && home>0) at=rest+PACE*home;
        shades.setXYZ(i,0,0,0);
        if (at<0 || at>way.long+3) return;
        const there=Math.abs(at-rest)<.05, e=there ? envelope[i]! : 0;
        // What it does with its head: up and swaying while it plays, higher when it waits, and down when it gives up.
        const goal=there ? .62+.1*envelope[i]!+.26*held+(offended ? .3 : 0)-.3*sighs+.12*applause : .16;
        heads[i]!+=(goal-heads[i]!)*Math.min(1,dt*(4+3*jitter));
        const sway=still ? 0 : .8*(1-held)*Math.sin(Math.PI*beat/2+(plays ? 0 : i));
        look.copy(offended && offender ? offender : top);
        if (encore) look.y+=.75;
        if (!offended && held<.5) { look.x+=sway*Math.cos(seat.turn); look.z-=sway*Math.sin(seat.turn); look.y+=1.1*(1-held)-1.2*sighs; }
        // One moon after another: they have waited for this as long as for you.
        const moon=tutti.moons.reduce((a,b)=>Math.max(a,b),0);
        if (encore && moon>.02 && beat<LAST_NOTE-5) look.lerp(spot.copy(tutti.from).multiplyScalar(60).add(top),rise(.05,.5,moon));
        // Nobody can help looking at the one who plays the last note.
        if (encore && beat>LAST_NOTE-2.4 && beat<LAST_NOTE+5) look.set(ROCK.x-1.2,top.y+.3,ROCK.z-3.4);
        const shakes=Math.max(e,.5*twitch,applause);
        const doing: Doing={way,at,neck:heads[i]!,tail:there ? .52+.12*e+.2*applause : .06,rattles:still ? 0 : shakes,glow:dark*(.7+3*shakes)+.25,looks:there ? look : null,gape:.5*sighs*(jitter<.7 ? 1 : 0),winds:.8};
        crowd.put(i,doing);
        crowd.rattle(i,spot);
        spots.setXYZ(i,spot.x-ROCK.x,spot.y+.1,spot.z-ROCK.z);
        color.copy(bright).multiplyScalar(dark*(.2+.8*shakes));
        shades.setXYZ(i,color.r,color.g,color.b);
      });
      spots.needsUpdate=shades.needsUpdate=true;

      // The Regular reads along, with its head going from line to line. When they stop, it looks up. It always hopes.
      const reads=.12*Math.sin(time*.9), regularHeld=dark>.9 ? held : .5+.5*Math.sign(Math.sin(time*.31)-.6);
      look.copy(program).setY(program.y+.02+.1*Math.cos(time*.17));
      look.x+=reads; look.z-=reads;
      look.lerp(offended && offender ? offender : top,offended ? 1 : regularHeld);
      few.put(0,{way:regular,at:regular.rests[0]!,neck:.55+.12*regularHeld,tail:.42,bent:.24,looks:look,rattles:still ? 0 : .5*twitch+applause,glow:.3+dark*(.4+applause)});

      // The youngest comes last, sits nearest, and has one note.
      if (encore) {
        const note=beat-LAST_NOTE, rest=young.rests[0]!, home=encore.since("sun")-17;
        const sings=note>-.05 && note<2.6 ? 1-.5*Math.max(0,note)/2.6 : 0;
        // Before its note, it looks round at everybody. Are you sure?
        const asks=rise(-14,-12,note)*(1-rise(-1,-.4,note));
        look.copy(focus).setY(top.y+1.1);
        look.lerp(spot.set(ROCK.x+6*Math.sin(time*1.4),top.y+.5,ROCK.z+6*Math.cos(time*1.4)),asks*.6);
        const at=home>0 ? rest+1.5*home : rest-1.7*Math.max(0,19-encore.age);
        if (at<young.long+2) small.put(0,{way:young,at:Math.max(0,at),neck:Math.abs(at-rest)<.05 ? .3+.16*asks+.22*(note>-.4 ? 1 : 0) : .1,tail:.2+.25*sings,looks:Math.abs(at-rest)<.05 ? look : null,rattles:still ? 0 : sings+.7*applause,glow:.4+3.4*sings+applause});
        const last=encore.since("whole");
        tutti.whole=rise(.3,3.4,last)*(1-encore.through("sun",7));
        MOON_BEATS.forEach((at,i)=>{ tutti.moons[i]=rise(at-.2,at+1.4,beat)*(1-encore.through("sun",6)); });
        if (last>0 && last<1 && told!=="whole") {
          told="whole";
          // The ring that goes all the way.
          cry(ROCK.x-1.2,ROCK.z-3.4,175,2.6,"none",6.4);
          play("hum",41,7.5,null,{loud:.16*near});
        }
        MOON_BEATS.forEach((at,i)=>{ if (beat>=at && beat<at+1 && told!=="moon"+i) { told="moon"+i; play("hum",[41,45,48][i]!,9,null,{loud:.12*near}); } });
      }
      rock.emissiveIntensity=dark*(encore ? .05+.4*rise(4,40,encore.age)*(.85+.15*Math.sin(time*2)) : .05);
      crowd.draw(now); few.draw(now); small.draw(now);
    },
  };
}
const A5=81;
/** The one who practices in the Quiet. It has a button and nothing more, which is why it has only one note. */
export const youngest=(): Traits=>({...stranger(7,"umbra"),palette:"sage",pattern:"diamond",contrast:"high",stage:"juvenile",rattleCount:3,build:"slender"});

/** A round light with a soft edge. */
function soft() {
  const wide=32, dots=new Uint8Array(wide*wide*4);
  for (let v=0;v<wide;v++) for (let u=0;u<wide;u++) dots.set([255,255,255,255*Math.max(0,1-Math.hypot(u-15.5,v-15.5)/16)**2.2],4*(v*wide+u));
  const spot=new THREE.DataTexture(dots,wide,wide);
  spot.magFilter=spot.minFilter=THREE.LinearFilter;
  spot.needsUpdate=true;
  return spot;
}
