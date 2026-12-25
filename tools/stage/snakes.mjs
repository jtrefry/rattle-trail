// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Six very different snakes, side by side, in the brightest and the darkest
// places there are. Whatever a place does to them, each has to keep its own
// colors, pattern and markings, and nobody may ever lose sight of a rattle.
// And the giants, each at home, beside one of the usual size. A giant lies in
// the same whole coil as anybody else, with its head and its rattle in sight.
//   node tools/stage/snakes.mjs SERVER FOLDER [NAME...]
import {mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {asking,openStage} from "./stage.mjs";

const adult={stage:"adult",pupil:"slit",fangs:"ivory"};
export const SIX=[
  {...adult,palette:"cream",pattern:"diamond",contrast:"high",rare:"albino",headMark:"mask",belly:"rose",eye:"red",tailBand:"single",rattleCount:7,build:"medium",markSeed:101,hue:4},
  {...adult,palette:"charcoal",pattern:"banded",contrast:"high",rare:"melanistic",headMark:"plain",belly:"gray",eye:"gold",tailBand:"double",rattleCount:9,build:"heavy",markSeed:138,hue:5},
  {...adult,palette:"gold",pattern:"chevron",contrast:"sharp",rare:"goldenRattle",headMark:"stripe",belly:"yellow",eye:"copper",tailBand:"double",rattleCount:10,build:"stout",markSeed:175,hue:6},
  {...adult,palette:"slate",pattern:"hex",contrast:"high",rare:"crown",headMark:"band",belly:"cream",eye:"silver",tailBand:"single",rattleCount:6,build:"slender",markSeed:212,hue:4},
  {...adult,palette:"moss",pattern:"striped",contrast:"high",rare:"splitRattle",headMark:"blotch",belly:"yellow",eye:"green",tailBand:"double",rattleCount:8,build:"medium",markSeed:249,hue:5},
  {...adult,palette:"dusk",pattern:"speckled",contrast:"sharp",headMark:"mask",belly:"rose",eye:"gold",tailBand:"single",rattleCount:5,build:"heavy",markSeed:286,hue:6},
];

/** A place, an hour, and the shade that a snake turns there after a while. */
export const PLACES={
  "vesper-heat":{world:"vesper",x:5656,z:-10,phase:.72,shade:1},
  "vesper-dusk":{world:"vesper",x:6330,z:-20,phase:.8,shade:-1},
  "umbra-dark":{world:"umbra",x:15012,z:24,phase:.5,dials:[1,0,1e4],shade:-1},
  "umbra-unlit":{world:"umbra",x:15012,z:24,phase:.5,dials:[1,0,1e4],shade:-1,away:9},
  "vesper-cold":{world:"vesper",x:6330,z:-20,phase:.95,shade:-1},
  // Too far for the lamp of whoever looks at them, as when a hiker first comes near.
  "vesper-unlit":{world:"vesper",x:6330,z:-20,phase:.95,shade:-1,away:9},
};

/** Two rows of three, seen from a little above, which is how somebody who walks there sees them. */
export async function six(stage,{world,x,z,phase,dials,shade,away=3}) {
  await stage.enter(world);
  await stage.draw(world,{x,z,phase,dials});
  const snakes=SIX.map((look,i)=>({look,shade,turn:.4+.5*i,x:x+1.35*(i%3-1),z:z-away-1.5*Math.floor(i/3)}));
  await stage.run(`stage.lay(${JSON.stringify(snakes)})`);
  await stage.draw(world,{x,z,phase,dials,yaw:0,pitch:away>3 ? -11 : -27,up:2,fov:away>3 ? 22 : 46});
}

/** Where each giant lies, and an hour at which it can be seen well. The one on Plume is not here: it is mostly garden. */
export const GIANTS={
  "giant-vesper":{world:"vesper",finish:"vesper-sun",x:5650,z:96,phase:.72},
  "giant-umbra":{world:"umbra",finish:"umbra",x:15398,z:58,phase:.2,dials:[0,0,0]},
  "giant-yon":{world:"yon",finish:"yon",x:21290,z:84,phase:.3},
};

export async function giant(stage,{world,finish,x,z,phase,dials}) {
  await stage.enter(world);
  await stage.draw(world,{x,z,phase,dials});
  const look={...SIX[5],finish}, snakes=[{look:{...look,size:4.6},turn:.6,x,z},{look,turn:.6,x:x-3.2,z:z+2.4}];
  await stage.run(`stage.lay(${JSON.stringify(snakes)})`);
  await stage.draw(world,{x,z:z+7,phase,dials,yaw:0,pitch:-24,up:3.4,fov:52});
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const [server,folder,...names]=process.argv.slice(2), stage=await openStage({realm:await asking(server)});
  mkdirSync(folder,{recursive:true});
  for (const name of names.length ? names : Object.keys({...PLACES,...GIANTS})) {
    if (GIANTS[name]) await giant(stage,GIANTS[name]); else await six(stage,PLACES[name]);
    writeFileSync(join(folder,name+".png"),await stage.picture());
    console.log(name);
  }
  if (stage.errors.length) console.log([...new Set(stage.errors)].join("\n"));
  stage.close();
  process.exit(0);
}
