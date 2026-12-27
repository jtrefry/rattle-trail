// SPDX-License-Identifier: MIT

// Small noises of a hiker's own: a cough, chattering teeth, a rattle at the
// belt, knees, and the one button of a hatchling that came along. All of them are made here, and none is a recording.
import { HIKER_RATE } from "./hiker-audio.ts";
import type { Rand } from "./maps.ts";

export type Noise="cough" | "teeth" | "rattle" | "knee" | "wrap" | "better" | "gulp" | "button";

const tau=2*Math.PI;

/** What rings after it is struck, at one pitch. */
function ringing(hz: number,width: number) {
  const r=Math.exp(-Math.PI*width/HIKER_RATE), a=2*r*Math.cos(tau*hz/HIKER_RATE), gain=Math.sin(tau*hz/HIKER_RATE)*Math.sqrt(2*(1-r*r));
  let x=0, y=0;
  return (input: number)=>{ const value=gain*input+a*x-r*r*y; y=x; return x=value; };
}

export function noiseSamples(what: Noise,female=false,rand: Rand=Math.random) {
  const lasts={cough:1.6,teeth:.55,rattle:.42,knee:.5,wrap:.7,better:1.3,gulp:.6,button:.5}[what], out=new Float32Array(Math.ceil(HIKER_RATE*lasts));
  /** A burst of air through a throat, with a voice in it. */
  function burst(at: number,long: number,level: number,voiced: number) {
    const size=female ? 1.15 : 1, low=ringing(520*size,210), mid=ringing(1080*size,330), high=ringing(2700*size,900), start=Math.floor(at*HIKER_RATE), many=Math.floor(long*HIKER_RATE);
    let turn=0;
    for (let i=0;i<many && start+i<out.length;i++) {
      const t=i/many, shape=Math.min(1,i/(.006*HIKER_RATE))*Math.exp(-t*4.4);
      turn+=(female ? 240 : 145)*(1.15-.45*t)*(.94+.12*rand())/HIKER_RATE;
      const source=(rand()*2-1)*(1-.35*voiced)+voiced*(Math.sin(tau*turn)>.3 ? 1 : -.4)*Math.exp(-t*7);
      out[start+i]!+=level*shape*(low(source)*.9+mid(source)*.7+high(source)*.4);
    }
  }
  /** Something hard and small is struck. */
  function click(at: number,hz: number,width: number,level: number) {
    const ring=ringing(hz*(.93+.14*rand()),width), start=Math.floor(at*HIKER_RATE), many=Math.floor(.05*HIKER_RATE);
    for (let i=0;i<many && start+i<out.length;i++) out[start+i]!+=level*ring(i<18 ? rand()*2-1 : 0);
  }
  if (what==="cough") {
    for (const [at,loud] of [[0,1],[.42,.8],[.98,1.05]] as const) {
      burst(at,.10,.23*loud,.25);
      burst(at+.055,.30,.165*loud,.85);
    }
  } else if (what==="teeth") {
    for (let at=0;at<.5;at+=.052+.012*rand()) { click(at,2300,260,.10); click(at+.004,3900,420,.05); }
  } else if (what==="rattle") {
    // Dry rings of horn, fifty times a second, as in the valley.
    for (let at=0;at<.34;at+=1/52) {
      const loud=Math.sin(Math.PI*Math.min(1,at/.34+.08))*(.7+.5*rand());
      click(at,3400,700,.30*loud); click(at+.006,6100,1100,.24*loud); click(at+.011,8700,1600,.15*loud);
    }
  } else if (what==="button") {
    // One hollow ring has nothing to knock against but the tail. Three light shakes, with air between them, and nothing of the long dry buzz that warns.
    for (const [at,loud] of [[0,.7],[.14,1],[.28,.8]] as const) for (let i=0;i<4;i++) {
      click(at+i*.024,5200,520,.11*loud*(1-i*.18)); click(at+i*.024+.004,7900,900,.06*loud);
    }
  } else if (what==="knee") {
    // A hinge that wants oil: it sticks and slips, slower and slower, and then it cracks.
    const wood=ringing(430,60), thin=ringing(1130,90);
    let next=0;
    for (let i=0;i<.33*HIKER_RATE;i++) {
      const t=i/HIKER_RATE;
      let push=0;
      if (t>=next) { push=1; next=t+1/(96-190*t+18*rand()); }
      out[i]!+=(.27*wood(push*6)+.16*thin(push*5))*Math.min(1,t*30)*Math.min(1,(.33-t)*14);
    }
    click(.335,1500,130,.35); click(.341,2600,240,.2);
  } else if (what==="wrap") {
    const soft=ringing(1700,1500);
    for (let i=0;i<out.length;i++) { const t=i/HIKER_RATE; out[i]!+=.085*soft(rand()*2-1)*Math.max(0,Math.sin(t*tau*2.9))**2*(1-t/lasts); }
  } else if (what==="gulp") {
    for (const at of [0,.22]) for (let i=0;i<.11*HIKER_RATE;i++) {
      const t=i/HIKER_RATE;
      out[Math.floor(at*HIKER_RATE)+i]!+=.28*Math.sin(tau*(210*t+1500*t*t))*Math.sin(Math.PI*t/.11);
    }
  } else {
    // A long breath out.
    const air=ringing(1250,1100);
    for (let i=0;i<out.length;i++) { const t=i/out.length; out[i]!+=.11*air(rand()*2-1)*Math.min(1,t*9)*(1-t)**1.7; }
  }
  return out;
}

/** How loud something is, and on which side, for somebody who looks along `yaw`. */
export function heardFrom(listener: { x: number; z: number },at: { x: number; z: number },yaw: number,reach: number) {
  const dx=at.x-listener.x, dz=at.z-listener.z, away=Math.hypot(dx,dz);
  return {gain:Math.max(0,1-away/reach)**1.5,pan:.75*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,away)};
}
