// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Sounds that go on for as long as somebody asks for them, such as wind, or
// water that runs. Whoever wants one says so again in each frame. If nobody
// does any more, it fades by itself, so none can be left on by mistake.

/** How long one goes on after it was last asked for, and how often it is worth changing, in seconds. */
const HOLDS=.5, EVERY=.09;

export function makeSteady(ctx: AudioContext) {
  const noise=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate), data=noise.getChannelData(0);
  // A little of each sample stays for the next, so it is as soft as wind and not as sharp as a tap.
  let last=0;
  for (let i=0;i<data.length;i++) { last=.55*last+.45*(Math.random()*2-1); data[i]=1.7*last; }
  // Its end runs into its beginning.
  for (let i=0;i<2000;i++) data[data.length-2000+i]=data[data.length-2000+i]!*(1-i/2000)+data[i]!*(i/2000);
  interface Voice { source: AudioBufferSourceNode; band: BiquadFilterNode; level: GainNode; side: StereoPannerNode; changed: number }
  const voices=new Map<string, Voice>();
  return {
    /** `sharp` is how much of a tone it has: under 1 is a wide rush of air, and over 8 is nearly a whistle. */
    keep(name: string,loud: number,pitch: number,sharp=.8,pan=0) {
      const now=ctx.currentTime;
      let voice=voices.get(name);
      if (!voice) {
        if (loud<.0005) return;
        voice={source:new AudioBufferSourceNode(ctx,{buffer:noise,loop:true,loopEnd:5-2000/ctx.sampleRate}),band:new BiquadFilterNode(ctx,{type:"bandpass",frequency:pitch,Q:sharp}),level:new GainNode(ctx,{gain:0}),side:new StereoPannerNode(ctx),changed:-1};
        voice.source.connect(voice.band).connect(voice.level).connect(voice.side).connect(ctx.destination);
        voice.source.onended=()=>{ if (voices.get(name)===voice) voices.delete(name); };
        voice.source.start(0,Math.random()*4);
        voices.set(name,voice);
      }
      if (now-voice.changed<EVERY) return;
      voice.changed=now;
      const gain=voice.level.gain;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(Math.max(0,loud),now,.12);
      gain.setTargetAtTime(0,now+HOLDS,.25);
      voice.band.frequency.setTargetAtTime(pitch,now,.15);
      voice.band.Q.setTargetAtTime(sharp,now,.15);
      voice.side.pan.setTargetAtTime(Math.max(-1,Math.min(1,pan)),now,.15);
      voice.source.stop(now+HOLDS+3);
    },
    silence() {
      for (const {source,level} of voices.values()) {
        level.gain.cancelScheduledValues(ctx.currentTime);
        level.gain.setTargetAtTime(0,ctx.currentTime,.05);
        source.stop(ctx.currentTime+.4);
      }
      voices.clear();
    },
  };
}
