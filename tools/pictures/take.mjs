// SPDX-License-Identifier: MIT

// Takes the pictures on the website's pages, from the real game.
//
//   node tools/pictures/take.mjs [NAME...]
//
// It starts a practice server of its own with fresh data, plays through the
// practice ring to each world, and puts a camera there. shots.mjs says where.
// Names are those in shots.mjs: `vesper` is the wide one, and `vesper-` is
// everybody who lives there. Without a name it takes all of them, but not who
// is in NOT_YET: ask for those by name, and look hard at what comes. The server
// has to be built: `cd server && bazel build //:trail_server_unproved`.
// To try something out, give a whole shot as JSON in place of a name.
// It takes no picture with something in view that a hiker should find: see FEW.
// With --look it only says so, for each picture that there is.
import {spawn} from "node:child_process";
import {cpSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {ourSnake} from "../../build.mjs";
import {openPage} from "../chrome.mjs";
import {FEW,NEAR,NOT_YET,SHOTS,TELLS_NOTHING} from "./shots.mjs";

const here=path=>fileURLToPath(new URL(path,import.meta.url));
const OUT=process.env.OUT || here("../../public/journal"), SERVER=process.env.SERVER || here("../../server/bazel-bin/trail_server_unproved");
// Wide ones for a world, and smaller ones for who lives there. Each also has a small size for a phone or a card.
const SIZES={world:[1600,900,[1600,800]],life:[960,720,[960,480]]}, QUALITY=.75;

const only=process.argv.includes("--look"), given=process.argv.slice(2).filter(one=>one!=="--look"), tries=given.filter(one=>one.startsWith("{")).map(one=>JSON.parse(one)), wanted=given.filter(one=>!one.startsWith("{"));
const chosen=[...tries,...tries.length && !wanted.length ? [] : SHOTS.filter(shot=>wanted.includes(shot.name) || !(shot.name in NOT_YET) && (!wanted.length || wanted.some(name=>name.endsWith("-") ? shot.name.startsWith(name) : shot.name===name)))];
if (!chosen.length) throw new Error("no such picture");

const nap=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const work=mkdtempSync(join(tmpdir(),"trail-pictures-")), stops=[];
process.on("exit",()=>{ for (const stop of stops) stop(); try { rmSync(work,{recursive:true,force:true,maxRetries:5}); } catch {} });
for (const signal of ["SIGINT","SIGTERM"]) process.on(signal,()=>process.exit(1));

/** The game's files, with our camera in its script. */
async function files() {
  const to=join(work,"public");
  cpSync(here("../../public"),to,{recursive:true});
  await build({stdin:{contents:'import "./studio.ts"; import "../../src/client/main.ts";',resolveDir:here(".")},outfile:join(to,"game.js"),bundle:true,format:"iife",logLevel:"warning",plugins:[ourSnake]});
  return to;
}

async function serve(folder) {
  const port=20000+Math.floor(Math.random()*20000);
  const server=spawn(SERVER,[],{env:{PATH:process.env.PATH,RATTLE_ENV:"local",TRAIL_FAST:"1",WORLDS:"all",PORT:String(port),DATA_DIR:join(work,"data"),PUBLIC_DIR:folder},stdio:"ignore"});
  stops.push(()=>server.kill());
  for (let i=0;i<600;i++) { try { await fetch(`http://127.0.0.1:${port}/`); return `http://localhost:${port}/`; } catch { await nap(100); } }
  throw new Error("the server did not start");
}

const page=await openPage(await serve(await files()),{args:["--mute-audio"]}), {send,run}=page;
const until=async(what,ms=60_000)=>{ for (let i=0;i<ms/100;i++) { if (await run(what)) return; await nap(100); } throw new Error("never: "+what+"\n"+page.errors.join("\n")); };

/** Past the gate, as a player does, and then only the drawing. */
async function enter() {
  await until('document.getElementById("sign") && !document.getElementById("sign").disabled');
  await run('document.getElementById("sign").click()');
  await until('document.getElementById("early").open');
  await run('document.getElementById("early-ok").click()');
  await until('!document.getElementById("outfit").hidden');
  await run('document.getElementById("hiker").click(); document.getElementById("start-point").value="1"; document.getElementById("start").click()');
  await until("studio.seen");
  await run('document.getElementById("view-eyes").click(); { const only=new CSSStyleSheet(); only.replaceSync("*{visibility:hidden!important}#trail,#trail canvas,canvas#trail{visibility:visible!important}"); document.adoptedStyleSheets=[only]; }');
}

const walk=async(x,z)=>{
  await run(`new Promise((done,fail)=>{ const t0=Date.now(), id=setInterval(()=>{ const {x,z}=studio.seen.you;
    if (Math.hypot(x-(${x}),z-(${z}))<.8) { clearInterval(id); done(); } else if (Date.now()-t0>60000) { clearInterval(id); fail(new Error("cannot walk there")); }
    else studio.say({type:"move",x:${x},z:${z},sprint:true}); },130); })`);
};
const world=()=>run('studio.seen.you.there?.id ?? "valley"');

/** To a world, by way of the gray one, whose ring leads everywhere in practice. */
async function go(to) {
  let at=await world();
  if (at===to) return;
  if (at!=="valley" && at!=="gray") throw new Error("one world for each visit");
  await run("studio.take(null)");
  if (at==="valley") {
    await walk(-114,45.4);
    await run('studio.say({type:"ring",to:"gray"})');
    await until('studio.seen.you.there?.id==="gray"');
  }
  if (to!=="gray") {
    await walk(3000,-3.4);
    await run(`studio.say({type:"ring",to:"${to}"})`);
    await until(`studio.seen.you.there?.id==="${to}"`);
  }
  await until(`studio.realm?.id==="${to}"`);
  await nap(2500);
}

/** Whether nothing is in view that a hiker should find. */
async function clear(shot) {
  const rare=Object.entries(await run(`studio.rare(${FEW})`)).filter(([kind])=>!TELLS_NOTHING.includes(kind) && kind!==shot.of && !shot.shows?.includes(kind));
  if (!rare.length) return true;
  const near=rare.some(([,away])=>away<NEAR), all=rare.map(([kind,away])=>`${kind}, ${away} m away`).join("; ");
  console.log(`${shot.name}: ${near ? "NOT TAKEN. In view" : "look whether it shows"}: ${all}`);
  if (near) process.exitCode=1;
  return !near;
}

/** One picture, in each of its sizes. */
async function take(shot,first) {
  const [width,height,widths]=SIZES[shot.size ?? "life"];
  await send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:false});
  if (shot.phase!=null) await run(`studio.say({type:"clock",world:"${shot.world}",phase:${shot.phase}})`);
  await run(`studio.take(${JSON.stringify(shot)})`);
  await nap(1500);
  if (!await run("Boolean(studio.at())")) return console.log(`${shot.name}: there is no ${shot.of} there`);
  if (!await clear(shot) || only) return;
  // The first body of a visit is built from nothing, and only then gets comfortable.
  if (first) { await nap(15_000); await run("studio.frames=0"); }
  await nap(shot.wait ?? 3500);
  // On a busy computer that is not many frames, and a snake is still getting comfortable.
  for (let i=0;i<600 && await run("studio.at() && studio.frames<250");i++) await nap(100);
  // The light has gone on in the meantime, and some things only show for a minute.
  if (shot.phase!=null) { await run(`studio.say({type:"clock",world:"${shot.world}",phase:${shot.phase}})`); await nap(2500); }
  if (page.errors.length) throw new Error(`${shot.name}: ${page.errors.join("\n")}`);
  // Creatures walk, so there may be something else behind this one by now.
  if (!await clear(shot)) return;
  const data=(await page.picture()).toString("base64");
  for (const wide of widths) {
    const small=await run(`(async()=>{ const image=await createImageBitmap(new Blob([Uint8Array.from(atob("${data}"),one=>one.charCodeAt(0))]),{resizeWidth:${wide},resizeQuality:"high"});
      const canvas=new OffscreenCanvas(image.width,image.height); canvas.getContext("2d").drawImage(image,0,0);
      const bytes=new Uint8Array(await (await canvas.convertToBlob({type:"image/webp",quality:${QUALITY}})).arrayBuffer());
      let text=""; for (let i=0;i<bytes.length;i+=8192) text+=String.fromCharCode(...bytes.subarray(i,i+8192)); return btoa(text); })()`);
    const file=join(OUT,`${shot.name}${wide===widths[0] ? "" : "-small"}.webp`);
    writeFileSync(file,Buffer.from(small,"base64"));
    console.log(file.split("/").at(-1),Math.round(small.length*.75/1024)+" KB");
  }
}

mkdirSync(OUT,{recursive:true});
await enter();
const worlds=[...new Set(chosen.map(shot=>shot.world))];
for (const [i,one] of worlds.entries()) {
  // Somebody new for each world: a hiker who leaves far away comes back to the same place.
  if (i) { await send("Network.clearBrowserCookies"); await send("Page.reload"); await nap(1500); await enter(); }
  await go(one);
  for (const [n,shot] of chosen.filter(shot=>shot.world===one).entries()) await take(shot,n===0);
}
process.exit();
