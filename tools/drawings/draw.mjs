// SPDX-License-Identifier: MIT

// Makes the journal's drawings from the game's own models: a pencil sketch, a
// pen drawing, and a watercolor of everybody who lives anywhere, and a small
// watercolor of whatever goes in a pack.
//
//   node tools/drawings/draw.mjs [NAME...]
//
// Without a name it draws whoever is new, or has changed since. A name may be
// the beginning of several, such as `thaw-`, and `all` is everybody. Look at
// what it made before you keep it. `drawn.json` holds what each model was like
// at the time, for test/drawings.test.mjs.
import {existsSync,mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {ourSnake} from "../../build.mjs";
import {from,openPage,serve} from "../chrome.mjs";
import {QUIET} from "../quiet.mjs";
import {BREWS,COVERS,FORMS,GEAR,LIVES,PIECES,TRAYS} from "./names.mjs";

const here=path=>fileURLToPath(new URL(path,import.meta.url));
const OUT=here("../../public/drawings"), BOOK=here("drawn.json");
/** A leaf of the book, and a small one beside a name. */
const LARGE=[640,560,.62], SMALL=[240,204,.7], THING=[216,216,.72], PIECE=[320,280,.7], WIDE=[640,240,.7];
const files=name=>LIVES.includes(name)
  ? [1,2,3].flatMap(hand=>[[`${name}-${hand}`,hand,LARGE],[`${name}-${hand}-small`,hand,SMALL]])
  // What lies on the trail leaves an empty place in its tray, and glass with nothing in it yet is a sketch.
  : TRAYS.has(name) ? [[name,3,THING],[TRAYS.get(name),0,THING]]
  : [[name,name==="vial-empty" ? 1 : 3,/^(pet|vial|medicine|cover)-/.test(name) ? LARGE : name.startsWith("form-") ? SMALL : name==="story-vesper-sunrise" ? WIDE : name.startsWith("story-") ? PIECE : THING]];

const drawn=existsSync(BOOK) ? JSON.parse(readFileSync(BOOK,"utf8")) : {}, wanted=process.argv.slice(2);
const {outputFiles:[code]}=await build({entryPoints:[here("studio.ts")],bundle:true,write:false,format:"iife",logLevel:"warning",plugins:[ourSnake]});
const site=await serve(path=>path==="/" ? '<!DOCTYPE html><title>Studio</title><body>'+QUIET+'<script src="/studio.js"></script>' : path==="/studio.js" ? code.text : from(here("../../public"),path));
const page=await openPage(site.url);
while (!await page.run("Boolean(globalThis.studio)")) await new Promise(done=>setTimeout(done,100));

mkdirSync(OUT,{recursive:true});
const everybody=[...LIVES,...await page.run("studio.SMALL"),...GEAR,...BREWS,...COVERS,...FORMS,...PIECES];
let made=0, bytes=0;
for (const name of everybody.filter(name=>!wanted.length || wanted.some(one=>one==="all" || name.startsWith(one)))) {
  const measured=await page.run(`studio.invite(${JSON.stringify(name)})`);
  if (!measured) throw new Error("there is no model for "+name);
  const there=files(name).every(([file])=>existsSync(join(OUT,file+".webp")));
  if (!wanted.length && there && !await page.run(`studio.changed(${JSON.stringify(drawn[name] ?? null)} ?? undefined,${JSON.stringify(measured)})`)) continue;
  for (const [file,hand,size] of files(name)) {
    const data=Buffer.from(await page.run(`studio.make(${[hand,...size]})`),"base64");
    writeFileSync(join(OUT,file+".webp"),data);
    made++; bytes+=data.length;
  }
  drawn[name]=measured;
  if (page.errors.length) throw new Error(name+": "+page.errors.join("\n"));
  console.log(name);
}
writeFileSync(BOOK,"{\n"+everybody.filter(name=>drawn[name]).map(name=>`  ${JSON.stringify(name)}: ${JSON.stringify(drawn[name])}`).join(",\n")+"\n}\n");
console.log(`${made} drawings, ${Math.round(bytes/1024)} KB`);
site.close();
page.close();
process.exit(0);
