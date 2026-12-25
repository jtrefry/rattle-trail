// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Sounds that go on for as long as they are needed: a hiker breathing from a
// tank, air that goes through a hose, the hum of a stone ring, and the air that
// goes by in a glide.

export function makeFarAudio(ctx: AudioContext) {
  const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate), data=noise.getChannelData(0);
  for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
  let breath: { source: AudioBufferSourceNode; band: BiquadFilterNode; level: GainNode } | null=null;
  let hum: { voices: OscillatorNode[]; level: GainNode } | null=null;
  let rush: { source: AudioBufferSourceNode; band: BiquadFilterNode; level: GainNode } | null=null;
  let hiss: { sources: AudioScheduledSourceNode[]; level: GainNode } | null=null;
  let turn=0, last=0;

  function startNoise() {
    const source=new AudioBufferSourceNode(ctx,{buffer:noise,loop:true}), band=new BiquadFilterNode(ctx,{type:"bandpass",Q:.8}), level=new GainNode(ctx,{gain:0});
    source.connect(band).connect(level).connect(ctx.destination);
    source.start();
    return {source,band,level};
  }
  function startHum() {
    const level=new GainNode(ctx,{gain:0});
    // F and C, low, and a little apart, so that it beats slowly.
    const voices=[87.3,87.9,130.8,174.6].map((frequency,i)=>{
      const voice=new OscillatorNode(ctx,{frequency,type:i<2 ? "triangle" : "sine"});
      voice.connect(level);
      voice.start();
      return voice;
    });
    level.connect(ctx.destination);
    return {voices,level};
  }

  return {
    /** Slow and soft with air to spare, quick and loud without. Null is no mask at all. */
    breathe(worry: number | null) {
      if (worry==null) {
        if (breath) { breath.level.gain.setTargetAtTime(0,ctx.currentTime,.1); breath.source.stop(ctx.currentTime+.6); }
        breath=null;
        return;
      }
      breath??=startNoise();
      const now=ctx.currentTime;
      turn+=Math.min(.2,now-last)*(1.6+3.4*worry);
      last=now;
      const phase=Math.sin(turn);
      breath.level.gain.setTargetAtTime(Math.max(0,Math.abs(phase)-.25)*(.02+.13*worry),now,.03);
      breath.band.frequency.setTargetAtTime(phase>0 ? 900 : 480,now,.05);
    },
    /** The faster, the louder and the higher. */
    wind(fast: number) {
      if (fast<=0) {
        if (rush) { rush.level.gain.setTargetAtTime(0,ctx.currentTime,.25); rush.source.stop(ctx.currentTime+1.5); }
        rush=null;
        return;
      }
      rush??=startNoise();
      // It comes in gusts.
      const gust=1+.3*Math.sin(ctx.currentTime*1.7)*Math.sin(ctx.currentTime*.6);
      rush.level.gain.setTargetAtTime(Math.min(.16,.007*fast)*gust,ctx.currentTime,.2);
      rush.band.frequency.setTargetAtTime(260+55*fast*gust,ctx.currentTime,.2);
    },
    /** Air goes across from one tank to another: a click of the valve, and a soft hiss that comes and goes. */
    flow(on: boolean) {
      const now=ctx.currentTime;
      if (on===Boolean(hiss)) return;
      const click=new AudioBufferSourceNode(ctx,{buffer:noise}), ring=new BiquadFilterNode(ctx,{type:"bandpass",frequency:on ? 2600 : 1700,Q:9}), knock=new GainNode(ctx,{gain:.5});
      knock.gain.exponentialRampToValueAtTime(.001,now+.07);
      click.connect(ring).connect(knock).connect(ctx.destination);
      click.start(now,Math.random(),.08);
      if (!on) {
        hiss!.level.gain.setTargetAtTime(0,now,.06);
        for (const source of hiss!.sources) source.stop(now+.5);
        hiss=null;
        return;
      }
      const source=new AudioBufferSourceNode(ctx,{buffer:noise,loop:true}), high=new BiquadFilterNode(ctx,{type:"bandpass",frequency:4200,Q:.7}), level=new GainNode(ctx,{gain:0});
      // It swells as often as the hose is seen to.
      const swell=new OscillatorNode(ctx,{frequency:1.65}), much=new GainNode(ctx,{gain:.009});
      source.connect(high).connect(level).connect(ctx.destination);
      swell.connect(much).connect(level.gain);
      level.gain.setTargetAtTime(.02,now+.05,.12);
      source.start(now+.05);
      swell.start(now+.05);
      hiss={sources:[source,swell],level};
    },
    /** From 0 to 1. */
    hum(loud: number) {
      if (loud<=0) {
        if (hum) { hum.level.gain.setTargetAtTime(0,ctx.currentTime,.4); for (const voice of hum.voices) voice.stop(ctx.currentTime+2); }
        hum=null;
        return;
      }
      hum??=startHum();
      hum.level.gain.setTargetAtTime(.05*loud,ctx.currentTime,.5);
    },
    silence() { this.breathe(null); this.hum(0); this.wind(0); this.flow(false); },
  };
}
