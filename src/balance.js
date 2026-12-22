// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

export function imbalance(stagger,now) {
  if (!stagger) return 0;
  const t=(now-stagger.at)/stagger.duration;
  if (t<=0 || t>=1) return 0;
  return stagger.side*stagger.force*Math.sin(Math.PI*t)**2;
}
