// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Each loss of balance is one smooth episode. Its timing is selected by
// the server, so input frequency cannot reroll the direction of a stumble.
export function takeBite(hiker,now,pause,draw) {
  hiker.bites++;
  hiker.stumbleUntil=now+pause;
  hiker.stagger={at:now,duration:pause,side:draw(2) ? 1 : -1,force:1};
  hiker.nextStagger=hiker.stumbleUntil+(hiker.bites===1 ? 3200+draw(4001) : 850+draw(2001));
}

export function imbalance(stagger,now) {
  if (!stagger) return 0;
  const t=(now-stagger.at)/stagger.duration;
  if (t<=0 || t>=1) return 0;
  return stagger.side*stagger.force*Math.sin(Math.PI*t)**2;
}

export function footing(hiker,now,draw) {
  if (!hiker.bites || hiker.bites>=3 || hiker.water==="swim" || now<hiker.stumbleUntil) return null;
  const severe=hiker.bites===2;
  if (now>=hiker.nextStagger) {
    const duration=severe ? 780+draw(521) : 530+draw(201);
    hiker.stagger={at:now,duration,side:draw(2) ? 1 : -1,force:.72+draw(29)/100};
    hiker.nextStagger=now+duration+(severe ? 950+draw(2451) : 4300+draw(4701));
  }
  const sway=imbalance(hiker.stagger,now);
  if (!sway) return null;
  return {angle:sway*(severe ? .49 : .13),pace:1-Math.abs(sway)*(severe ? .38 : .13)};
}

export function staggerStep(dx,dz,balance) {
  const c=Math.cos(balance.angle)*balance.pace,s=Math.sin(balance.angle)*balance.pace;
  return {dx:dx*c-dz*s,dz:dx*s+dz*c};
}
