// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Purely descriptive. No rank, title or counter is read by movement,
// targeting, rewards, role balancing, discovery or the claim checks.
export function distinction(record: {bites: number, stops: number, hunts: number, bonds: number}) {
  const weights: [string, number][]=[["Ambusher",record.bites+record.stops],["Hunter",record.hunts],["Tracker",record.bonds]];
  const [style,count]=weights.sort((a,b)=>b[1]-a[1])[0];
  return count ? style : "Unproven";
}
