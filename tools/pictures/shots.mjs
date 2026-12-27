// SPDX-License-Identifier: MIT

// Every picture on the website's pages: which world, which moment of its year,
// and where the camera stands. studio.ts says what each word means.
// A name is the world's, or WORLD-LIFE for somebody who lives there.
const X={vesper:6000,plume:9000,thaw:12000,umbra:15000,hither:18000,yon:21000};
/** A point in a world, from its ring: east, south, and meters up. */
const at=(world,x,z,up)=>[X[world]+x,z,up];

const WORLDS=[
  // Somebody is on the trail first.
  {world:"valley",sky:.3,look:[-22.6,14.6,.55],eye:[-20,15.7,.5],lens:42,wait:7000,hikers:[[-4.9,-1.2,108]],
    snakes:[{x:.2,z:-.42,facingX:1,facingZ:.05,stage:"adult",rattleCount:10}]},
  {world:"vesper",phase:.02,eye:at("vesper",-15,-3,1.9),look:at("vesper",-60,-15,4.5),lens:44,hikers:[[36,10,275]]},
  {world:"plume",phase:.3,eye:at("plume",0,-9,1.7),look:at("plume",4,-40,3.4),lens:46,hikers:[[-2,20,10]]},
  {world:"thaw",phase:.25,eye:at("thaw",-3.5,-9,1.7),look:at("thaw",-40,-30,4),lens:46,hikers:[[28,14,300]]},
  {world:"umbra",phase:.6,eye:at("umbra",70,-94.5,1.2),look:at("umbra",101,-94,4.8),lens:48,hikers:[[-20,-2.6,95]]},
  {world:"hither",phase:.47,eye:at("hither",10,-9.5,1.7),look:at("hither",46,-16,4),lens:46,hikers:[[-27,5,80]]},
  {world:"yon",phase:.965,eye:at("yon",4.4,-5,1.7),look:at("yon",44,-11,4.5),lens:46,hikers:[[-32,4,81]]},
].map(shot=>({name:shot.world,size:"world",...shot}));

/**
 * What a hiker should find on the trail and not on a page: a wall of writing, a
 * bush that is dead, a door. There are never many of such a thing, so take.mjs
 * refuses a picture with anything in view that a world has fewer than `FEW` of,
 * and names what is farther off than `NEAR` meters, so that somebody looks.
 * TELLS_NOTHING may be seen. A shot may also have `shows`, for what somebody
 * has looked for there, and it is behind something.
 */
export const FEW=20, NEAR=32;
export const TELLS_NOTHING=["ring","hive","deer","bullfrog","stage","shingle","deckchair","board","camp","spring","cup","seed-bed","garden-bed","seed-crate","lagoon-tower","bark","snag","pipe","old-bell"];

/** The time of its year at which most of a world is seen best. */
const LIGHT={vesper:.02,plume:.3,thaw:.25,umbra:.15,hither:.47,yon:.965};
/** Somebody who lives there, where the game has put them. */
const life=(name,of,shot)=>{ const world=name.split("-")[0]; return {name,world,phase:LIGHT[world],of,...shot}; };
/** A snake, put there for the picture: coiled, a little to the left, with its rattle up. */
const snake=(name,look,looks,shot)=>{
  const world=name.split("-")[0], {from=30,away=2.6,up=.7}=shot, turn=from*Math.PI/180, left=.13*away;
  return {name,world,phase:LIGHT[world],lens:34,wait:looks.size ? 14000 : 7000,look,eye:[look[0]+Math.sin(turn)*away,look[1]-Math.cos(turn)*away,up],
    snakes:[{x:Math.cos(turn)*left,z:Math.sin(turn)*left,facingX:Math.sin(turn-.55),facingZ:-Math.cos(turn-.55),stage:"adult",rattleCount:9,...looks}],...shot};
};

const LIVES=[
  snake("valley-diamondback",[-12,17,.3],{},{from:95,up:.6,sky:.42}),
  {name:"valley-mouse",world:"valley",look:[17.2,21.95,.15],eye:[16.15,20.85,.3],lens:32,wait:16000,prey:[["mouse",-.22,-.15]],
    snakes:[{x:1.08,z:.65,facingX:-.8,facingZ:-.6,stage:"adult",rattleCount:7}],sky:.42},
  {name:"valley-lizard",world:"valley",look:[48,38,.06],eye:[47.72,38.42,.17],shows:["halving"],lens:26,prey:[["lizard",0,0]],sky:.42},
  {name:"valley-frog",world:"valley",look:[48,17,.45],eye:[48.9,16.1,.95],shows:["numbered-stone"],lens:32,sky:.42},
  {name:"valley-trout",world:"valley",look:[40,33,.3],eye:[42.2,30.6,2.4],lens:40,trout:5,sky:.42},
  {name:"valley-pine",world:"valley",look:[-24,14,7],eye:[-33,11,1.2],lens:62,sky:.42},
  {name:"valley-thunder",world:"valley",look:[-15,30,2],eye:[-14.6,18,1.5],lens:52,legend:"thunder",sky:.56,wait:6000},
  {name:"valley-stag",world:"valley",look:[-15,28,1.6],eye:[-14.4,21.5,1.4],lens:46,legend:"stag",sky:.8,wait:6000},
  {name:"valley-bee",world:"valley",look:[12,14.2,.5],eye:[12.55,15.75,1.2],lens:36,sky:.42},

  life("vesper-pacer","pacer",{away:21,up:1.7,aim:4.1,from:70,lens:38,aside:1}),
  life("vesper-ember","embers",{which:1,away:5.5,up:1.5,aim:.7,from:215,lens:46}),
  life("vesper-kite","kite",{away:12,up:1.6,aim:5,from:90,lens:52}),
  // They sit between the feet of a Pacer.
  life("vesper-shadeling","pacer",{away:6.2,up:1.15,aim:.62,from:115,lens:26}),
  life("vesper-beetle","mirror-beetle",{away:2,up:.6,aim:.1,from:60,lens:30}),
  life("vesper-singer","singer",{away:5.4,up:1.9,aim:.1,from:75,lens:46,hikers:[[-2.1,-1.5,115]]}),
  // Whoever keeps still has all of them sitting beside them. So something else stands behind the camera, and they are up for that.
  life("vesper-lookout","burrow",{which:2,phase:.535,away:3,up:.7,aim:.34,from:125,lens:27,wait:14000,snakes:[{x:6.6,z:4.6,stage:"adult",rattleCount:9}]}),
  life("vesper-sail-tree","sail-tree",{which:3,away:15,up:1.6,aim:4,from:80,lens:48}),
  life("vesper-bell","source",{which:7,phase:.062,away:3.4,up:1.3,aim:.6,from:184,lens:38}),
  life("vesper-ice-tree","ice-tree",{phase:.26,away:8,up:1.4,aim:2,from:90,lens:44}),
  snake("vesper-sun-side",at("vesper",-262,-34,.3),{finish:"vesper-sun"},{from:80}),
  // Among the frost flowers, where the last of the sun comes through the ice trees and warms nobody.
  snake("vesper-dark-side",at("vesper",231,-86,.3),{finish:"vesper-dark"},{from:95,phase:.26}),
  snake("vesper-old-glass",at("vesper",-350,96,1.4),{finish:"vesper-sun",size:4.6},{from:70,away:11,up:1.7,lens:44,hikers:[[-6,-2,90]]}),

  life("plume-drifter","drifter",{away:19,up:2,aim:0,from:40,lens:46}),
  life("plume-snowherd","snowherd",{away:6,up:1.5,aim:.9,from:40,lens:46}),
  life("plume-skipper","skipper",{away:4,up:1,aim:.5,from:40,lens:38}),
  life("plume-comb","comb",{away:3.4,up:1,aim:.8,from:40,lens:42}),
  life("plume-vine","vine",{away:9,up:1.6,aim:3.4,from:40,lens:48}),
  {name:"plume-trunk",world:"plume",phase:.3,look:at("plume",-27,-40,8.5),eye:at("plume",-13,-17,1.4),lens:62,hikers:[[8,8,315]]},
  life("plume-lantern","lantern",{away:6.5,up:1.1,aim:1.7,from:40,lens:46,phase:.7}),
  life("plume-pod","source",{which:6,away:5.2,up:1.2,aim:1.65,from:40,lens:44,phase:.21}),
  life("plume-leaf","leaf",{away:5,up:1.7,aim:.3,from:40,lens:42}),
  snake("plume-glider",at("plume",-92,28,.3),{finish:"plume-glider"},{}),
  snake("plume-old-garden",at("plume",258,60,1.4),{finish:"plume-old",size:4.6},{from:200,away:11,up:1.9,lens:46}),

  life("thaw-hauler","hauler",{away:9.5,up:1.4,aim:1.6,from:20,lens:42}),
  life("thaw-clink","clink",{away:4,up:.8,aim:.4,from:200,lens:36}),
  life("thaw-dashling","dashling",{away:2.6,up:.6,aim:.2,from:200,lens:34,phase:.7}),
  life("thaw-threes","threes",{away:2.2,up:.7,aim:.2,from:200,lens:34,phase:.7}),
  life("thaw-old-slow","old-slow",{away:4.4,up:1.2,aim:.4,from:200,lens:38}),
  life("thaw-giant-flower","giant-flower",{away:4.6,up:.9,aim:1.8,from:200,lens:50,phase:.7}),
  life("thaw-larch","larch",{away:14,up:1.6,aim:5,from:200,lens:50}),
  life("thaw-old-air","source",{which:1,away:4.6,up:1.3,aim:.5,from:200,lens:40}),
  snake("thaw-night-shift",at("thaw",262,-30,.3),{finish:"thaw"},{from:200}),

  life("umbra-tapper","tapper",{away:9,up:1.6,aim:2.6,from:270,lens:44}),
  life("umbra-hush","hush",{away:7,up:1.5,aim:1.4,from:120,lens:46}),
  life("umbra-mock","mock",{away:3,up:.9,aim:.5,from:270,lens:36}),
  life("umbra-chorus","chorus",{away:4.5,up:1.2,aim:.6,from:270,lens:40}),
  // It lights up for whoever is loud, so somebody has to be.
  life("umbra-lamplighter","lamplighter",{away:1.9,up:.6,aim:.5,from:270,lens:38,phase:.6,wait:9000,
    snakes:[{x:1.1,z:-.55,facingX:-.95,facingZ:.3,stage:"adult",rattleCount:9,finish:"umbra"}]}),
  life("umbra-moss-tree","moss-tree",{which:4,away:12,up:1.6,aim:3.4,from:270,lens:46}),
  life("umbra-ear-tree","ear-tree",{which:3,away:9,up:1.5,aim:2.4,from:250,lens:46}),
  life("umbra-vent","source",{away:3.6,up:1.1,aim:.3,from:270,lens:38,phase:.62}),
  snake("umbra-critic",at("umbra",150,-28,.3),{finish:"umbra"},{from:270,phase:.6}),
  snake("umbra-low-note",at("umbra",398,58,1.8),{finish:"umbra",size:4.6},{from:270,away:9,up:2.6,lens:50,phase:.6}),

  life("hither-looker","looker",{away:5.6,up:1.3,aim:1,from:70,lens:40}),
  life("hither-blueback","blueback",{away:4,up:1.1,aim:.5,from:250,lens:38}),
  life("hither-heliotrope","heliotrope",{away:3.4,up:1.1,aim:.7,from:250,lens:42}),
  life("hither-noon-singer","noon-singer",{away:2.4,up:.8,aim:.4,from:250,lens:34}),
  life("hither-garden","source",{away:3.8,up:1.1,aim:.4,from:250,lens:40,phase:.7}),
  life("hither-willow","willow",{away:11,up:1.6,aim:3,from:250,lens:48}),
  snake("hither-day-shift",at("hither",118,34,.3),{finish:"hither"},{from:250}),

  life("yon-post","slow-post",{away:4.2,up:1.3,aim:.9,from:250,lens:40}),
  life("yon-goldback","goldback",{away:4,up:1.1,aim:.5,from:250,lens:38}),
  life("yon-lean-tree","lean-tree",{away:9,up:1.5,aim:2.4,from:250,lens:46}),
  life("yon-garden","source",{away:3.8,up:1.1,aim:.4,from:250,lens:40,phase:.25}),
  snake("yon-second-shift",at("yon",84,26,.3),{finish:"yon"},{from:250}),
  snake("yon-commuter",at("yon",290,84,1.4),{finish:"yon",size:4.6},{from:250,away:11,up:1.7,lens:46}),
];

export const SHOTS=[...WORLDS,...LIVES];

/**
 * Whoever has no picture yet: the file with the model, and why. A page looks
 * better with the journal's own drawing of them than with a poor picture. The
 * model itself has a line that says so. Whoever makes a better model takes that line out, and then the test asks
 * for the picture: take it by name, look hard at it, and take the name off
 * this list. A world on it has its page all the same, with the journal's
 * painting of it: see GLOBES.
 */
export const NOT_YET={
  "plume":["src/client/worlds/plume/index.ts","all of it is yellow fog, over one plain trunk"],
  "thaw":["src/client/worlds/thaw/index.ts","white ground with sticks in it"],
  "umbra":["src/client/worlds/umbra/index.ts","dark blue bars, and nothing to say how large they are"],
  "hither":["src/client/worlds/hither/index.ts","smooth pillars with paper trees on them"],
  "yon":["src/client/worlds/yon/index.ts","two bent clay pipes, and bare ground"],
  "valley-trout":["src/client/scenery.ts","smooth shapes with a paper tail"],
  "valley-thunder":["src/client/marvels.ts","a smooth dome with a pattern on it, and a ball for a head"],
  "valley-stag":["src/client/marvels.ts","rings and tubes of light, and no stag yet"],
  "plume-drifter":["src/client/worlds/plume/life.ts","a smooth fish among trees cut from paper"],
  "plume-snowherd":["src/client/worlds/plume/life.ts","a loaf on bent sticks"],
  "plume-comb":["src/client/worlds/plume/flora.ts","a flat fan of orange plastic"],
  "plume-vine":["src/client/worlds/plume/vine.ts","folded paper flowers on green pipes"],
  "plume-trunk":["src/client/worlds/plume/flora.ts","a smooth post in smooth fog"],
  "plume-lantern":["src/client/worlds/plume/flora.ts","a plastic toadstool"],
  "plume-pod":["src/client/worlds/plume/pod.ts","soap bubbles on bent wire"],
  "plume-leaf":["src/client/worlds/plume/flora.ts","flat, with straight cut edges, on flat ground"],
  "plume-glider":["src/client/worlds/finishes.ts","it lies on bare brown ground between paper leaves"],
  "plume-old-garden":["src/client/worlds/finishes.ts","a salad on a snake, beside a tree of green lumps"],
  "thaw-clink":["src/client/worlds/thaw/life.ts","smooth rubber frogs"],
  "thaw-giant-flower":["src/client/worlds/thaw/land.ts","folded paper bells, over paper petals"],
  "thaw-larch":["src/client/worlds/thaw/land.ts","a pole with straight poles on it"],
  "thaw-old-air":["src/client/worlds/thaw/oldair.ts","a lump of blue glass with a few corners"],
  "thaw-night-shift":["src/client/worlds/finishes.ts","it floats on snow that shows no mark of it"],
  "umbra-tapper":["src/client/worlds/umbra/life.ts","its legs are pipes"],
  "umbra-ear-tree":["src/client/worlds/umbra/land.ts","copper plates with a ball in each"],
  "umbra-vent":["src/client/worlds/umbra/life.ts","dark lumps, with balls for mussels"],
  "hither-willow":["src/client/worlds/hither/land.ts","strips of paper on a pipe, and loose scraps of it over the crown"],
  "hither-looker":["src/client/worlds/hither/life.ts","a fir cone with painted goggles"],
  "hither-garden":["src/client/worlds/hither/life.ts","flat paper stars on straight sticks"],
  "yon-post":["src/client/worlds/hither/life.ts","a crumpled bag for a shell, and balls for eyes"],
  "yon-lean-tree":["src/client/worlds/yon/land.ts","brown trays on pipes"],
  "yon-garden":["src/client/worlds/hither/life.ts","flat paper stars on straight sticks"],
};

/** The worlds of NOT_YET, as globes.mjs paints them until then: where their suns are, and which side of them we see. globe.ts says what each word means. */
const EARLY={id:"early",light:"#f4dfa6",dark:"#b08a4c"}, GOLDIE={id:"goldie",light:"#e9b949",dark:"#a9702a"}, COIN={id:"coin",light:"#f0ead8",dark:"#a79c7f"};
const MILK={id:"milk",light:"#f7f3e6",dark:"#aab0bd"}, MARMALADE={id:"marmalade",light:"#ec9440",dark:"#94481d"};
export const GLOBES=[
  // It is at its best in the dark, when the moss glows.
  {world:"umbra",tilt:.3,turned:.1,suns:[{...EARLY,x:-.96,z:-.28,at:[190,250,84]}]},
  {world:"plume",tilt:.3,turned:.35,suns:[{...GOLDIE,x:-.72,z:.69,at:[190,230,92]}]},
  // Half of it is still under the ice, and the other half is in flower.
  {world:"thaw",tilt:.32,turned:.2,warm:.64,suns:[{...COIN,x:-.72,z:.69,at:[190,230,80]}]},
  {world:"hither",tilt:.3,turned:.15,suns:[{...MILK,x:-.72,z:.69,at:[170,210,78]},{...MARMALADE,x:.9,z:.43,at:[1440,330,60]}]},
  {world:"yon",tilt:.3,turned:.6,suns:[{...MARMALADE,x:-.72,z:.69,at:[180,240,74]},{...MILK,x:-.35,z:.93,at:[330,110,50]}]},
];
