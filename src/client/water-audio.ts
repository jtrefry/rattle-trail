// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { mineAt, SPAN, CELL } from "../mines.ts";
import type { Point } from "../layout.ts";

type Swimmer = Point & { water?: string | null };

// A quiet wash near shore. Each footfall pushes a low surge first, then
// smaller, brighter ripples. Random offsets keep the surf from pulsing in time.
export function waterLevel({x,z,water}: Swimmer) {
  if (water) return 1;
  const mine=mineAt(x);
  if (mine) {
    const gap=Math.hypot(Math.max(0,Math.abs(x-mine.exit.x)-SPAN/2),z+6*CELL);
    return .77*Math.max(0,1-gap/16);
  }
  const distance=Math.min(Math.abs(x-40)-5,Math.hypot(x-20,z-58)-5.6,
    Math.hypot(x-50,z-18)-3.7,Math.hypot(x-28,z-30)-3.2);
  return Math.max(0,Math.min(1,1-distance/4))**2;
}

export function makeWaterAudio(ctx: AudioContext) {
  const noise=ctx.createBuffer(2,ctx.sampleRate*7,ctx.sampleRate);
  for (let ch=0;ch<2;ch++) {
    const samples=noise.getChannelData(ch);
    for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
  }
  const mix=ctx.createGain();
  mix.gain.value=0;
  mix.connect(ctx.destination);
  let level=0, nextWash=0, nextStep=0;
  let source: AudioBufferSourceNode | null;
  const between=(lo: number,hi: number)=>lo+Math.random()*(hi-lo);

  function layer(start: number,center: number,end: number,duration: number,volume: number) {
    const band=ctx.createBiquadFilter();
    band.type="bandpass";
    band.Q.value=between(.65,1.4);
    band.frequency.setValueAtTime(center,start);
    band.frequency.exponentialRampToValueAtTime(end,start+duration);
    const amp=ctx.createGain();
    amp.gain.setValueAtTime(0,start);
    amp.gain.linearRampToValueAtTime(volume,start+duration*between(.12,.27));
    amp.gain.exponentialRampToValueAtTime(.0001,start+duration);
    const wave=ctx.createBufferSource();
    wave.buffer=noise;
    wave.connect(band).connect(amp).connect(mix);
    wave.start(start,between(0,7-duration),duration);
  }

  function silence() {
    const now=ctx.currentTime;
    mix.gain.cancelScheduledValues(now);
    mix.gain.setTargetAtTime(0,now,.025);
    if (source) source.stop(now+.2);
    source=null;
    level=nextWash=nextStep=0;
  }
  function update(player: Swimmer & {role: string},moved: boolean) {
    const now=ctx.currentTime;
    const volume=waterLevel(player);
    if (!volume && !source) return;
    if (!source) {
      source=ctx.createBufferSource();
      source.buffer=noise;
      source.loop=true;
      const low=ctx.createBiquadFilter();
      low.type="lowpass";
      low.frequency.value=650;
      const high=ctx.createBiquadFilter();
      high.type="highpass";
      high.frequency.value=135;
      const bed=ctx.createGain();
      bed.gain.value=.047;
      source.connect(low).connect(high).connect(bed).connect(mix);
      source.start();
    }
    if (Math.abs(level-volume)>.025 || (!volume && level)) {
      level=volume;
      mix.gain.setTargetAtTime(volume,now,.23);
    }
    if (!volume) {
      if (mix.gain.value<.001) silence();
      return;
    }
    if (now>=nextWash) {
      nextWash=now+between(.53,1.65);
      layer(now,between(500,980),between(210,530),between(1.8,3.2),between(.018,.034));
      layer(now+.18,between(1300,1900),850,between(1,2.2),between(.004,.009));
    }
    if (!player.water || !moved || now<nextStep) return;
    const wading=player.role==="hiker" && player.water==="wade";
    nextStep=now+(wading ? between(.38,.58) : between(.65,.98));
    const strength=between(.052,.086)*(wading ? 1 : .56);
    layer(now,between(400,740),190,between(.58,.96),strength);
    layer(now+.05,between(940,1650),440,between(.36,.7),strength*.54);
    for (let i=0;i<5;i++) {
      layer(now+between(.04,.34),between(850,2200),between(460,1400),between(.09,.27),strength*.15);
    }
  }
  return {update,silence};
}
