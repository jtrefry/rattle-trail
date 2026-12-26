// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The rattlesnakes that live on other worlds. Snakes went there long ago, and
// each place shaped its own: here is what the trouble was, what they had that
// could help, and what it cost them. The cost is how a hiker gets away.

export interface Kind {
  /** The server's name for how it looks. */
  finish: string;
  world: string;
  name: string;
  /** What it was before, what it became, and what its rattle is for now. */
  began: string;
  became: string;
  rattle: string;
  /** What it cannot do. */
  cost: string;
  note?: string;
}

export const KINDS: Kind[] = [
  { finish:"vesper-sun", world:"vesper", name:"Sun-side rattlesnake",
    began:"Desert snakes that crawl sideways, to keep off hot sand.",
    became:"The ground here is too hot to lie on. So they are slim, their scales are pale and throw the heat back, and only two short stretches of the body ever touch the ground.",
    rattle:"Held high, off the sand. You can see it over a dune.",
    cost:"It has to rest in shade, and there is not much of that. Read the slanted tracks, and go round the shade.",
    note:"it is not waiting for you. it is waiting for the sunset" },
  { finish:"vesper-dark", world:"vesper", name:"Dark-side rattlesnake",
    began:"Snakes whose rattle muscles could already run for hours.",
    became:"There is no sun here to lie in. So the body is thick, and the muscles of the rattle shiver to make heat. The frost melts wherever it lies.",
    rattle:"Hums, to keep the rest of it warm.",
    cost:"It is always hungry, and it must hum. Listen for the hum, and look for wet ground." },
  { finish:"plume-glider", world:"plume", name:"Glider",
    began:"Tree snakes that flatten themselves when they fall. Some in Asia do it today.",
    became:"Everything worth eating lives in another tree. So the ribs spread until the body is a wide, flat wing. The air is thick, and nobody weighs much. That helps.",
    rattle:"Streams out behind, and keeps it straight. You hear it before you see it, and it gets louder.",
    cost:"It can only come down. Get above it.",
    note:"on purpose" },
  { finish:"plume-old", world:"plume", name:"The one with the garden",
    began:"A glider that grew too big to glide.",
    became:"It has lived among the branches for so long that a garden grows on it. The garden keeps it warm, and hides it from everybody, itself included.",
    rattle:"Under some ferns. It still works.",
    cost:"It does not turn quickly. There are things on it that could fall off." },
  { finish:"thaw", world:"thaw", name:"Snow rattlesnake",
    began:"Snakes that followed mice under the snow, and stayed there.",
    became:"Winter goes on for a very long time. Under the snow it is much milder than above, so that is where they hunt, shivering to keep warm. In summer the pale skin comes off.",
    rattle:"Sticks up through the snow, and cuts along like a fin.",
    cost:"It feels for warmth, so a warm stone will do instead of you. And it cannot dig through rock." },
  { finish:"umbra", world:"umbra", name:"Listening rattlesnake",
    began:"Snakes that felt footsteps through the jaw, as all of them do.",
    became:"It goes completely dark here. So the jaw is wide, and lies flat on the ground, and hears you put your foot down from a long way off.",
    rattle:"Glows, from living light in its hollow rings. They all keep the same beat.",
    cost:"It knows only what moves. Stand still, or throw a stone.",
    note:"you walk in three four. nobody walks in three four" },
  { finish:"hither", world:"hither", name:"Day-shift rattlesnake",
    began:"One family, before it was split between two worlds.",
    became:"The other world hangs in the sky, so it never gets quite dark. These hunt by day, and are blue as wet slate.",
    rattle:"Calls the change of shift.",
    cost:"It stops when its shift ends. Look up, and see whose noon it is." },
  { finish:"yon", world:"yon", name:"Night-shift rattlesnake",
    began:"The other half of the same family.",
    became:"These hunt by the light of the world next door, and are as gold as the grass they lie in.",
    rattle:"Calls the change of shift. The others call back.",
    cost:"By day it would much rather sleep. That is the time to walk." },
];
