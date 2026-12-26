// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Paints the wide picture of each world that the game does not draw well
// enough yet, with the brush of the journal.
//
//   node tools/pictures/globes.mjs [WORLD...]
//
// GLOBES in shots.mjs says how each of them hangs there. Without a name it
// paints all of them. It needs no server.
import {mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {openPage,serve} from "../chrome.mjs";
import {GLOBES} from "./shots.mjs";

const here=path=>fileURLToPath(new URL(path,import.meta.url));
const OUT=process.env.OUT || here("../../public/journal"), wanted=process.argv.slice(2);

const {outputFiles:[code]}=await build({entryPoints:[here("globe.ts")],bundle:true,write:false,format:"iife",logLevel:"warning"});
const site=await serve(path=>path==="/" ? '<!DOCTYPE html><title>Globes</title><body><script src="/globe.js"></script>' : path==="/globe.js" ? code.text : null);
const page=await openPage(site.url);
while (!await page.run("Boolean(globalThis.file)")) await new Promise(done=>setTimeout(done,100));

mkdirSync(OUT,{recursive:true});
for (const globe of GLOBES.filter(({world})=>!wanted.length || wanted.includes(world))) {
  for (const [end,wide] of [["",1600],["-small",800]]) {
    const data=Buffer.from(await page.run(`file(${JSON.stringify(globe)},${wide},.8)`),"base64"), name=globe.world+end+".webp";
    writeFileSync(join(OUT,name),data);
    console.log(name,Math.round(data.length/1024)+" KB");
  }
}
if (page.errors.length) throw new Error(page.errors.join("\n"));
site.close();
page.close();
process.exit(0);
