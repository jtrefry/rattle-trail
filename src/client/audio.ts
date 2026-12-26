// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { forestAudio, playRattle, playTick, warningMix, distantMix } from "./forest-audio.ts";
import { makeSteady } from "./steady-audio.ts";
import { makeWaterAudio, waterLevel } from "./water-audio.ts";
import { HIKER_RATE, reactionMix, reactionSamples, syncReaction } from "./hiker-audio.ts";
import { ACTION_MS, IMPACT } from "../fishing.ts";
import { waterMode } from "../layout.ts";
import { makeFarAudio } from "./far-audio.ts";
import { createMusic } from "./music.ts";
import type { Choice, Place } from "./music.ts";
import type { You } from "./api.ts";
import { trailTime } from "./clock.ts";
import type { Cue, Heard, Reactions } from "./hiker-audio.ts";
import { noiseSamples } from "./body-audio.ts";
import type { Noise } from "./body-audio.ts";
import { WORKED_RATE } from "./worlds/painter.ts";

/** The sounds one hiker is making. */
interface Track extends Reactions {
  playing: Set<AudioBufferSourceNode>;
  frame?: number;
}

/** What the drawn world knows that sound needs. */
interface World {
  yaw(): number;
  /** Seconds since a hiker fell, or null while they stand. */
  fallTime(id: string): number | null;
}

export function createAudio() {
  let ctx: AudioContext | null = null;
  let far: ReturnType<typeof makeFarAudio> | undefined, steady: ReturnType<typeof makeSteady> | undefined, water: ReturnType<typeof makeWaterAudio> | undefined, forest: ReturnType<typeof forestAudio> | null | undefined, rattle: ReturnType<typeof playRattle> | null | undefined;
  let muted = false;
  let lastRattle = -Infinity;
  let lastDistant = false;
  const hikers=new Map<string, Track>();
  let frame=0;

  function ensure() {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  const music = createMusic(ensure);
  let nextStep = 0;
  let lastPlace = "";
  function tone(freq: number, duration: number, gain: number, type: OscillatorType, end = freq, delay = 0) {
    if (muted) return;
    const audio = ensure();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.value = gain;
    osc.connect(amp);
    amp.connect(audio.destination);
    const start = audio.currentTime + delay;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(end, start + duration);
    osc.start(start);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.stop(start + duration);
  }

  /** A rattle in a scene. It is softer than any that warns of a bite. */
  function shake(loud: number, side=0, speed=1) {
    if (!muted) playRattle(ensure(),{pan:side,gain:Math.min(.5,loud),speed,voice:"dry"});
  }

  function rustle(duration: number, gain: number, pitch: number, delay=0) {
    if (muted) return;
    const audio = ensure();
    const noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * duration), audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i=0; i<samples.length; i++) samples[i] = (Math.random()*2-1) * gain * (1-i/samples.length);
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = pitch;
    source.connect(filter).connect(audio.destination);
    source.start(audio.currentTime+delay);
  }

  /** Sounds that were worked out before, as `play` in `painter.ts` says. */
  const worked=new WeakMap<Float32Array, AudioBuffer>();
  function play(samples: Float32Array<ArrayBuffer>,gain: number,pan=0,delay=0,rate=1) {
    if (muted || gain<.0004) return;
    const audio=ensure(), source=audio.createBufferSource(), level=audio.createGain(), spatial=audio.createStereoPanner();
    let buffer=worked.get(samples);
    if (!buffer) {
      buffer=audio.createBuffer(1,samples.length,WORKED_RATE);
      buffer.copyToChannel(samples,0);
      worked.set(samples,buffer);
    }
    source.buffer=buffer;
    source.playbackRate.value=rate;
    level.gain.value=gain;
    spatial.pan.value=Math.max(-1,Math.min(1,pan));
    source.connect(level).connect(spatial).connect(audio.destination);
    source.start(audio.currentTime+Math.max(0,delay));
  }

  function reaction(track: Track,cue: Cue,person: Heard,listener: You,world: World) {
    if (muted) return;
    const {gain,pan}=reactionMix(listener,person,world.yaw());
    if (!gain) return;
    const audio=ensure();
    const samples=reactionSamples(cue,{
      female:person.look?.body?.startsWith("Female"),
      water:person.water || waterMode(person.x,person.z),
      bites:person.bites,
    });
    const source=audio.createBufferSource();
    source.buffer=audio.createBuffer(1,samples.length,HIKER_RATE);
    source.buffer.copyToChannel(samples,0);
    const level=audio.createGain();
    level.gain.value=gain;
    const spatial=audio.createStereoPanner();
    spatial.pan.value=pan;
    source.connect(level).connect(spatial).connect(audio.destination);
    track.playing.add(source);
    source.onended=()=>track.playing.delete(source);
    source.start();
  }

  function stopReactions(track: Track) {
    for (const source of track.playing) source.stop();
    track.playing.clear();
  }

  function quiet() {
    for (const track of hikers.values()) stopReactions(track);
    music.stop();
    water?.silence();
    far?.silence();
    steady?.silence();
    forest?.stop();
    rattle?.stop();
    rattle=forest=null;
    lastPlace="";
  }
  return {
    unlock() {
      ensure();
    },
    setMuted(value: boolean) {
      muted = Boolean(value);
      if (muted) quiet();
    },
    quiet,
    /** Music for where the player is. */
    place(where: Place) {
      if (!muted) music.play(where);
    },
    /** From 0 to 1. */
    setMusic(volume: number) { music.setVolume(volume); },
    /** What this player likes to hear. */
    choose(song: Choice) { music.choose(song); },
    /** A snake is after this hiker. */
    hunted() {
      if (!muted) music.hunt();
    },
    /** A find: brighter and longer the rarer it is. */
    found(rarity: number) {
      const notes=[[659,880],[659,880,1109],[587,880,1109,1319],[523,784,1047,1319,1568],[440,659,880,1109,1319,1760]][rarity] || [659,880];
      for (const [i,hz] of notes.entries()) {
        tone(hz,.32+rarity*.1,.04,"triangle",hz,i*.07);
        tone(hz*2,.2+rarity*.12,.01,"sine",hz*2,i*.07);
      }
    },
    /** Coins for what was banked, one for each find. */
    banked(count: number) {
      for (let i=0;i<Math.min(12,count+2);i++) tone(980+i*62,.16,.03,"triangle",1240+i*62,i*.06);
    },
    fanfare() {
      for (const [i,hz] of [392,523,659,784,1047].entries()) {
        tone(hz,.55+i*.12,.05,"triangle",hz,i*.12);
        tone(hz/2,.6,.03,"sine",hz/2,i*.12);
      }
    },
    closeCall() {
      tone(180,.22,.09,"sine",60);
      tone(1200,.3,.022,"sine",420,.04);
    },
    omen() {
      for (const [i,hz] of [110,165,220,277,330].entries()) tone(hz,3.2-i*.3,.045/(1+i*.3),"sine",hz*1.01,i*.28);
    },
    danger() { tone(92,.5,.11,"sawtooth",48); },
    lost() { for (const [i,hz] of [392,330,262].entries()) tone(hz,.4,.04,"triangle",hz*.97,i*.16); },
    crossing() {
      for (const [i,hz] of [392,494,587,784].entries()) {
        tone(hz,.78,.045,"sine",hz,i*.115);
        tone(hz*2,.3,.009,"sine",hz*2,i*.115);
      }
    },
    hikers(listener: You,others: Heard[],world: World) {
      frame++;
      const now=trailTime();
      function update(person: Heard) {
        let track=hikers.get(person.id);
        if (!track) {
          track={playing:new Set()};
          hikers.set(person.id,track);
        }
        track.frame=frame;
        if (!person.bites && track.bites) stopReactions(track);
        const time=person.bites>=3 ? world.fallTime(person.id) : null;
        syncReaction(track,person,time,now,(cue: Cue)=>reaction(track,cue,person,listener,world));
      }
      if (listener.role==="hiker") update(listener);
      for (const person of others) update(person);
      for (const [id,track] of hikers) {
        if (track.frame===frame) continue;
        stopReactions(track);
        hikers.delete(id);
      }
    },
    tone, rustle, shake, play,
    /** A small noise of somebody's own, from 0 to 1, and from the left at -1 to the right at 1. */
    body(what: Noise,gain: number,pan: number,female: boolean) {
      if (muted || gain<.01) return;
      const audio=ensure(), samples=noiseSamples(what,female), source=audio.createBufferSource();
      source.buffer=audio.createBuffer(1,samples.length,HIKER_RATE);
      source.buffer.copyToChannel(samples,0);
      source.connect(new GainNode(audio,{gain})).connect(new StereoPannerNode(audio,{pan})).connect(audio.destination);
      source.start();
    },
    /** The music steps back for this long, for something that wants to be heard. */
    hush(seconds: number) { if (!muted) music.hush(seconds); },
    /** How a hiker breathes from a tank: 0 is easy, 1 is nearly out. Null is without one. */
    breathe(worry: number | null) {
      if (muted || (worry==null && !far)) return;
      (far ||= makeFarAudio(ensure())).breathe(worry);
    },
    /** The air that goes by, for this many meters a second. */
    wind(fast: number) {
      if (muted || (fast<=0 && !far)) return;
      (far ||= makeFarAudio(ensure())).wind(fast);
    },
    /** A sound that goes on, as `keep` in `painter.ts` says. */
    keep(name: string,loud: number,pitch: number,sharp?: number,pan?: number) {
      if (muted || (loud<=0 && !steady)) return;
      (steady ||= makeSteady(ensure())).keep(name,loud,pitch,sharp,pan);
    },
    /** Air goes through a hose that this hiker holds. */
    flow(on: boolean) {
      if (muted || (!on && !far)) return;
      (far ||= makeFarAudio(ensure())).flow(on);
    },
    /** A stone ring, from 0 to 1. */
    hum(loud: number) {
      if (muted || (loud<=0 && !far)) return;
      (far ||= makeFarAudio(ensure())).hum(loud);
    },
    /** `mineDistance` is how far the woods are from here: near 0, nothing sings. */
    ambience(you: You, mineDistance: number) {
      if (muted) return;
      const now = performance.now();
      const place = you.x + "," + you.z;
      const moved = Boolean(lastPlace && place !== lastPlace);
      lastPlace = place;
      if (waterLevel(you)>0) water ||= makeWaterAudio(ensure());
      water?.update(you,moved);
      const staggering=you.stagger && trailTime()-you.stagger.at<you.stagger.duration;
      if (moved && !you.water && !staggering && now > nextStep) {
        nextStep = now + (you.stamina?.running ? 285 : 360);
        rustle(.15,.045,650);
      }
      forest ||= forestAudio(ensure());
      forest.tick(Boolean(you.water) || waterLevel(you)>.25,mineDistance<4);
    },
    /** One ring of a hidden snake's rattle knocks against the next. `side` is from -1, left, to 1. */
    tick(side: number,gain: number) { if (!muted) playTick(ensure(),side,gain); },
    rattle(sector: number | null,yaw: number,distant=false) {
      const now = performance.now();
      // A far echo must never mask a nearby strike warning.
      if (now-lastRattle<(distant ? 1600 : lastDistant ? 0 : 400)) return false;
      lastDistant=distant;
      lastRattle=now;
      if (!muted) {
        music.rattle(!distant);
        rattle?.stop();
        rattle=playRattle(ensure(),distant ? distantMix() : warningMix(sector,yaw));
      }
      return true;
    },
    gear(job: string) {
      if (job==="cook") rustle(3.5,.042,3600);
      else if (job==="chop") {
        const hit=ACTION_MS.chop*IMPACT/1000;
        rustle(.19,.049,680,hit-.18);
        tone(162,.15,.075,"sine",68,hit);
        rustle(.19,.094,860,hit);
      } else if (job==="twist" || job==="craft") {
        for(let t=.12;t<ACTION_MS[job]/1000;t+=.32) rustle(.19,.036,1510+Math.random()*410,t);
      } else if (job==="cut") {
        rustle(.23,.085,2520,ACTION_MS.cut*IMPACT/1000);
      } else if (job==="splash" || job==="tug") {
        tone(270,.093,.042,"sine",570);
        rustle(.3,.071,1050);
      } else if (job==="fade") {
        // Three small notes, each lower and softer than the one before.
        for (const [i,hz] of [1318,988,740].entries()) tone(hz,.9,.03/(1+i),"sine",hz*.94,.25+i*.42);
      } else rustle(.38,.057,1850);
    },
    bell() {
      for(const delay of [0,.39,.79]) {
        for(const [index,hz] of [164,329,394,498,693,927].entries())
          tone(hz,4.6-index*.53,.069/(1+index)/(1+delay*12),"sine",hz,delay);
      }
    },
    chip() {
      rustle(0.18,0.48,1300);
      tone(1130,0.4,0.06,"sine",920);
      tone(1960,0.55,0.035,"sine",1860);
    },
  };
}
