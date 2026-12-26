// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

/** How one rattle sounds. A cutoff makes it far away. */
interface Mix {
  pan: number;
  gain: number;
  speed: number;
  voice: string;
  cutoff?: number;
}

// Two irregular impacts per shake, each with a short, hollow resonance.
// Render the burst in one buffer so a slow frame can't bunch up the clicks.
export function rattleSamples(rate: number,rand=Math.random,voice="dry") {
  const length=voice==="short" ? .49+rand()*.27 : .97+rand()*.47;
  const out=new Float32Array(Math.ceil((length+.03)*rate));
  const resonance=(voice==="hollow" ? 2100 : 3100)+rand()*1000;
  const pace=(voice==="hollow" ? 39 : 50)+rand()*12;
  for (let t=0;t<length;) {
    const strength=Math.min(1,t/.095,(length-t)/.19);
    const period=1/(pace*(.76+.24*strength)*(.94+.12*rand()));
    for (const offset of [0,period*(.37+.22*rand())]) {
      const index=Math.floor((t+offset)*rate);
      const gain=(.065+.092*rand())*strength*(offset ? .79 : 1);
      const phase=2*Math.PI*resonance*(.9+.21*rand())/rate;
      let prev=0;
      for (let j=0;j<.014*rate && index+j<out.length;j++) {
        const noise=2*rand()-1;
        const click=noise-prev+.47*Math.sin(phase*j)+.31*Math.sin(phase*1.62*j);
        out[index+j]+=gain*click*Math.exp(-j/(rate*.0031));
        prev=noise;
      }
    }
    t+=period;
  }
  return out;
}

// Loudness, speed and timbre are independent of position. Only a broad
// compass sector is available here, never distance or a hidden snake ID.
export function warningMix(sector: number | null,yaw: number,rand=Math.random) {
  const side = sector===null ? 0 : Math.cos(sector*Math.PI/2+yaw);
  return {pan:side*(.37+rand()*.34)+(rand()-.5)*.16,
    gain:.68+rand()*.32, speed:.91+rand()*.19,
    voice:["classic","dry","hollow","short"][Math.floor(rand()*4)]!};
}

// The remote echo has no bearing. Reflections arrive on both sides and
// pitch, gain and filtering vary independently of the original position.
export function distantMix(rand=Math.random) {
  const mix=warningMix(null,0,rand);
  return {...mix,pan:0,gain:mix.gain*.52,cutoff:2800+rand()*1200};
}

export function playRattle(ctx: AudioContext,mix: Mix) {
  const bus=ctx.createGain();
  bus.gain.value=mix.gain;
  const spatial=ctx.createStereoPanner();
  spatial.pan.value=mix.pan;
  if (mix.cutoff) {
    const air=ctx.createBiquadFilter();
    air.type="lowpass";
    air.frequency.value=mix.cutoff;
    bus.connect(air).connect(spatial);
    for (const side of [-1,1]) {
      const delay=ctx.createDelay(.1), gain=ctx.createGain(), reflection=ctx.createStereoPanner();
      delay.delayTime.value=.035+.042*Math.random();
      gain.gain.value=.26;
      reflection.pan.value=side*.85;
      air.connect(delay).connect(gain).connect(reflection).connect(spatial);
    }
  } else bus.connect(spatial);
  spatial.connect(ctx.destination);
  const now=ctx.currentTime;
  if (mix.voice==="classic") {
    for (const [pitch,length,volume] of [[180,.18,.08],[240,.12,.05]]) {
      const osc=ctx.createOscillator(),amp=ctx.createGain();
      osc.type="square";
      osc.frequency.value=pitch*mix.speed;
      amp.gain.setValueAtTime(volume,now);
      amp.gain.exponentialRampToValueAtTime(.0001,now+length);
      osc.connect(amp).connect(bus);
      osc.start(now);
      osc.stop(now+length);
    }
  } else {
    const samples=rattleSamples(ctx.sampleRate,Math.random,mix.voice);
    const source=ctx.createBufferSource();
    source.buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);
    source.buffer.copyToChannel(samples,0);
    source.playbackRate.value=mix.speed;
    const shell=ctx.createBiquadFilter();
    shell.type="bandpass";
    shell.frequency.value=mix.voice==="hollow" ? 3600 : 5200;
    shell.Q.value=.68;
    source.connect(shell).connect(bus);
    source.start();
  }
  return {stop:()=>spatial.disconnect()};
}

/** Two dry clicks, one after the other, as when a single ring moves. */
export function playTick(ctx: AudioContext,side: number,gain: number) {
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.13),ctx.sampleRate), samples=buffer.getChannelData(0);
  for (const [from,loud] of [[0,1],[.075,.6]] as const) {
    const start=Math.floor(from*ctx.sampleRate);
    for (let i=0;i<ctx.sampleRate*.02;i++) samples[start+i]=(Math.random()*2-1)*loud*Math.exp(-i/(ctx.sampleRate*.0032));
  }
  const source=ctx.createBufferSource(), shell=ctx.createBiquadFilter(), level=ctx.createGain(), spatial=ctx.createStereoPanner();
  source.buffer=buffer;
  shell.type="bandpass";
  shell.frequency.value=4300;
  shell.Q.value=.9;
  level.gain.value=gain;
  spatial.pan.value=Math.max(-1,Math.min(1,side))*.85;
  source.connect(shell).connect(level).connect(spatial).connect(ctx.destination);
  source.start();
}

export function forestAudio(ctx: AudioContext) {
  const rand=(lo: number,hi: number)=>lo+(hi-lo)*Math.random();
  const noise=ctx.createBuffer(2,ctx.sampleRate*6,ctx.sampleRate);
  for (let c=0;c<2;c++) {
    const channel=noise.getChannelData(c);
    for (let i=0;i<channel.length;i++) channel[i]=Math.random()*2-1;
  }
  const bus=ctx.createGain();
  bus.connect(ctx.destination);
  let gust=0, call=ctx.currentTime+1, level=1;
  function pulse(source: AudioNode,pan: number,start: number,duration: number,gain: number,attack: number) {
    const amp=ctx.createGain();
    const spatial=ctx.createStereoPanner();
    spatial.pan.value=pan;
    amp.gain.setValueAtTime(0,start);
    amp.gain.linearRampToValueAtTime(gain,start+duration*attack);
    amp.gain.setTargetAtTime(0,start+duration*attack,duration*(1-attack)*.19);
    source.connect(amp).connect(spatial).connect(bus);
  }
  function breeze(now: number,center: number,span: number,volume: number,pan: number) {
    const source=ctx.createBufferSource();
    source.buffer=noise;
    const filter=ctx.createBiquadFilter();
    filter.type="bandpass";
    filter.Q.value=.95;
    filter.frequency.setValueAtTime(center,now);
    filter.frequency.linearRampToValueAtTime(center*1.42,now+span*.36);
    filter.frequency.linearRampToValueAtTime(center*.74,now+span);
    source.connect(filter);
    pulse(filter,pan,now,span,volume,.35);
    source.start(now,rand(0,6-span),span);
  }
  function song(now: number) {
    const base=rand(1460,2760), pan=rand(-.88,.88);
    const trill=Math.random()<.36;
    const count=trill ? 7 : Math.floor(rand(2,5));
    for (let i=0;i<count;i++) {
      const note=ctx.createOscillator();
      const at=now+i*(trill ? .087 : .21);
      const len=trill ? .079 : rand(.115,.23);
      const pitch=base*(trill ? 1-.025*i : rand(.92,1.22));
      note.frequency.setValueAtTime(pitch,at);
      note.frequency.exponentialRampToValueAtTime(pitch*rand(1.11,1.3),at+.34*len);
      note.frequency.exponentialRampToValueAtTime(pitch*rand(.84,1.07),at+len);
      pulse(note,pan,at,len,rand(.003,.009),.21);
      note.start(at);
      note.stop(at+len);
    }
  }
  return {
    tick(water: boolean,indoors: boolean) {
      const t=ctx.currentTime;
      const gain=indoors ? .17 : water ? .45 : 1;
      if (level!==gain) {
        bus.gain.setTargetAtTime(gain,t,.38);
        level=gain;
      }
      if (t>=gust) {
        gust=t+rand(1.9,3.1);
        const side=rand(-.7,.7);
        breeze(t,rand(210,375),5.8,rand(.025,.044),side);
        breeze(t+rand(.2,1.2),rand(1400,2450),rand(2.2,4),rand(.004,.011),-side);
        if (Math.random()<.46) {
          for (let i=0;i<4;i++) breeze(t+1+i*.13,rand(2900,3900),.13,.004,side);
        }
      }
      if (t>=call && !indoors) {
        call=t+rand(5,12);
        song(t);
      }
    },
    stop() {
      bus.gain.setTargetAtTime(0,ctx.currentTime,.03);
      setTimeout(()=>bus.disconnect(),350);
    },
  };
}
