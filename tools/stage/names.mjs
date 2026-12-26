// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Everything that has a name in a far world, with its picture over its words.
// It is for whoever writes the words or draws the thing: is what is said of it
// true of what is on the screen, at every hour?
//   node tools/stage/names.mjs SERVER WORLD FOLDER [PHASE...] [--only=KIND,KIND]
// SERVER is a practice server that runs. A PHASE is a time of the world's year,
// from 0 to 1. It writes sheets of pictures, and says which names stand where
// nothing is.
import {mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {openPage} from "../chrome.mjs";
import {DIALS,asking,openStage} from "./stage.mjs";

const read=path=>readFileSync(new URL("../../"+path,import.meta.url),"utf8");

/** What the server says of each kind of thing in a world: its name and its line. A life has more than one line if a season changes it. */
export function wordsOf(world) {
  const words=new Map(), looks=read("server/src/game/looks.rt"), add=(kind,name,line)=>words.set(kind,[...words.get(kind) ?? [],{name,line}]);
  for (const table of [world.toUpperCase(),"ANYWHERE"]) {
    const from=looks.indexOf(`static ${table}:`);
    for (const [,kind,name,line] of looks.slice(from,looks.indexOf("\n];",from)).matchAll(/\("([\w-]+)", "([^"]+)", "((?:[^"\\]|\\.)+)"\)/g)) if (table===world.toUpperCase() || !words.has(kind)) add(kind,name,line);
  }
  const pages=read(`server/src/game/worlds/${world}/pages.rt`)+read(`server/src/game/worlds/${world}.rt`), lives=new Map([...pages.matchAll(/name: "([^"]+)",\s*kind: [\w:]+,\s*model: "([\w-]+)"/g)].map(([,name,model])=>[name,model]));
  for (const [,name,kind,line] of pages.matchAll(/seen\("[\w-]+-1",\s*"([^"]+)",\s*"([\w-]+)",\s*"((?:[^"\\]|\\.)+)"/g)) add(kind,name,line);
  for (const [,line,name] of pages.matchAll(/says: "((?:[^"\\]|\\.)+)",(?:(?!says: )[^])*?\.\.moment\("[\w-]+-1", Kind::Life\("([^"]+)", 1\)/g)) if (lives.has(name)) add(lives.get(name),name,line);
  // What is drawn as two things, and lives as one.
  for (const [,where,drawn,life] of looks.slice(looks.indexOf("static ALSO:")).matchAll(/\("([\w-]+)", "([\w-]+)", "([\w-]+)"\)/g)) if (where===world && words.has(life) && !words.has(drawn)) words.set(drawn,words.get(life));
  return words;
}

/** The hour of a world, with what the server works out from it. */
export const hour=(world,phase)=>({phase,dials:DIALS[world](phase)});

/** Everybody who walks or flies there, in a row beside the camp, each on open ground. All the good air is there, or none of it. */
export const parade=({camp,creatures,sources},full=true)=>({creatures:creatures.map((_,i)=>[camp.x+24+16*i,camp.z+20,0]),full:full ? sources.map((_,i)=>i) : []});

/** Each kind of thing that a world shows at this hour, with good air or without, how many there are, and one of them near the camp and one far from it. */
export async function kindsAt(stage,world,phase,full=true) {
  const realm=await stage.run("(({ground,camp,creatures,sources})=>({ground,camp,creatures,sources}))(stage.realm())"), {ground:[west,east,north,south],camp}=realm, found=new Map(), there=parade(realm,full);
  // The game goes from one season to the next in two seconds.
  await stage.draw(world,{...camp,...hour(world,phase),there},120);
  const spots=[];
  for (let x=west+30;x<east;x+=55) for (let z=north+30;z<south;z+=55) spots.push({...hour(world,phase),there,x,z});
  for (const one of await stage.run(`${JSON.stringify(spots)}.flatMap(spot=>stage.sights(${JSON.stringify(world)},spot))`)) {
    // Two spots may both see it.
    if (!found.has(one.what)) found.set(one.what,new Map());
    found.get(one.what).set(one.x.toFixed(1)+" "+one.z.toFixed(1),one);
  }
  const away=one=>Math.hypot(one.x-camp.x,one.z-camp.z);
  return [...found].sort(([a],[b])=>a<b ? -1 : 1).map(([kind,seen])=>{
    const all=[...seen.values()];
    all.sort((a,b)=>away(a)-away(b));
    return {kind,there,many:all.length,some:all.length>1 ? [all[Math.min(1,all.length-2)],all[Math.floor(all.length*.7)]] : all};
  });
}

/** Where to stand to see the whole of it, and most of what is round it. Nothing has a name from farther away than 40 meters. */
export function facing({x,z,tall,wide},yaw=150) {
  const away=Math.min(36,Math.max(2.2,1.25*Math.max(tall,wide)+wide/2)), turn=yaw*Math.PI/180, up=1.62;
  return {x:x-away*Math.sin(turn),z:z+away*Math.cos(turn),yaw,pitch:Math.atan2(tall/2-up,away)*180/Math.PI,up};
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const [server,world,folder,...phases]=process.argv.slice(2).filter(word=>!word.startsWith("--")), only=process.argv.find(word=>word.startsWith("--only="))?.slice(7).split(",");
  const stage=await openStage({realm:await asking(server),width:480,height:400}), words=wordsOf(world), cards=[];
  mkdirSync(folder,{recursive:true});
  await stage.enter(world);
  const began=Date.now();
  for (const [i,phase] of (phases.length ? phases.map(Number) : [0,.25,.5,.75]).entries()) for (const {kind,there,many,some} of await kindsAt(stage,world,phase,i%2===0)) {
    if (process.stderr.isTTY || process.env.SLOW) console.error(`${Math.round((Date.now()-began)/1000)} s: ${phase} ${kind}, ${many}`);
    if (only && !only.includes(kind)) continue;
    // Another one, from another side, at every other hour.
    const one=some[i%some.length], said=words.get(kind) ?? [{name:"?",line:kind.startsWith("place/") ? "" : "NO WORDS"}];
    await stage.draw(world,{...facing(one,i%2 ? 330 : 150),...hour(world,phase),there,fov:50},40);
    const picture=(await stage.picture()).toString("base64"), drawn=await stage.run(`stage.seen(${JSON.stringify(one)}).length/3`);
    cards.push({kind,phase,picture,text:`<b>${kind}</b> · ${many} · ${phase} · ${Math.round(one.x)},${Math.round(one.z)} · ${one.tall.toFixed(1)} by ${one.wide.toFixed(1)} · ${drawn} dots`+said.map(({name,line})=>`<br><i>${name}</i> ${line}`).join("")});
  }
  if (stage.errors.length) console.log([...new Set(stage.errors)].join("\n"));
  stage.close();
  // The same thing at every hour stands side by side.
  cards.sort((a,b)=>a.kind<b.kind ? -1 : a.kind>b.kind ? 1 : a.phase-b.phase);
  const each=20;
  for (let i=0;i<cards.length;i+=each) {
    const file=join(folder,`${world}-${String(i/each+1).padStart(2,"0")}`);
    writeFileSync(file+".html",`<meta charset="utf-8"><style>body{margin:0;background:#fff;color:#000;font:13px/1.25 sans-serif;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}img{width:100%;display:block}</style>`+cards.slice(i,i+each).map(({picture,text})=>`<div><img src="data:image/png;base64,${picture}">${text}</div>`).join(""));
    const page=await openPage(pathToFileURL(file+".html").href,{width:1600,height:2150});
    while (!await page.run("document.readyState==='complete' && [...document.images].every(one=>one.complete && one.naturalWidth)")) await new Promise(resolve=>setTimeout(resolve,100));
    writeFileSync(file+".png",await page.picture());
    page.close();
  }
  console.log(`${cards.length} pictures of ${new Set(cards.map(one=>one.kind)).size} kinds in ${folder}`);
  process.exit(0);
}
