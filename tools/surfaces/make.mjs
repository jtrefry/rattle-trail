// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Makes the pictures that a world is covered in, and says where they came from.
//   node tools/surfaces/make.mjs vesper            every picture of Vesper
//   node tools/surfaces/make.mjs vesper bark sand  only these
//   node tools/surfaces/make.mjs --parts fern_02   what a model is made of
// The recipes are in a file for each world, such as `vesper.mjs`.
import {readFileSync,readdirSync,statSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {from,openPage,serve} from "../chrome.mjs";
import {KEPT,fetched} from "./sources.mjs";

const here=fileURLToPath(new URL(".",import.meta.url)), OUT=process.env.OUT || join(here,"../../public/surfaces");
const [world,...only]=process.argv.slice(2);

const {outputFiles:[script]}=await build({entryPoints:[join(here,"studio.js")],bundle:true,format:"iife",write:false,logLevel:"warning"});
const files=await serve(path=>path==="/" ? '<script src="/studio.js"></script>' : path==="/studio.js" ? script.contents : from(KEPT,path));
const page=await openPage(files.url,{width:400,height:300});
while (!await page.run("Boolean(window.studio)")) await new Promise(resolve=>setTimeout(resolve,50));

if (world==="--parts") for (const id of only) console.log(id,await page.run(`studio.list(${JSON.stringify(await fetched(id))})`));
else {
  const {default:recipes}=await import(`./${world}.mjs`);
  for (const [name,recipe] of Object.entries(recipes)) {
    if (only.length && !only.includes(name)) continue;
    const scans={}, cells=recipe.cells && await Promise.all(recipe.cells.map(async cell=>({...cell,files:await fetched(cell.of,cell.detail)})));
    for (const [as,id] of Object.entries(recipe.scans ?? {})) scans[as]=await fetched(...id.split("@"));
    const file=Buffer.from(await page.run(`studio.draw(${JSON.stringify({...recipe,scans,cells})})`),"base64");
    writeFileSync(join(OUT,`${world}-${name}.webp`),file);
    console.log(`${world}-${name}.webp ${Math.round(file.length/1024)} KB`);
  }
  const sum=readdirSync(OUT).filter(name=>name.startsWith(world+"-")).reduce((all,name)=>all+statSync(join(OUT,name)).size,0);
  console.log(`${world} has ${(sum/1048576).toFixed(2)} MB of pictures. It may have 3.`);
  if (!process.env.OUT) credit(world,recipes);
}
if (page.errors.length) console.error([...new Set(page.errors)].join("\n"));
page.close();
files.close();
process.exit(page.errors.length ? 1 : 0);

/** Write where each picture came from into the list beside them. */
function credit(world,recipes) {
  const path=join(OUT,"CREDITS.md"), link=id=>/^[A-Z]/.test(id) ? `[${id}](https://ambientcg.com/view?id=${id})` : `[${id}](https://polyhaven.com/a/${id})`;
  const lines=Object.entries(recipes).map(([name,{scans={},cells=[]}])=>{
    const used=[...new Set([...Object.values(scans).map(id=>id.split("@")[0]),...cells.map(cell=>cell.of)])];
    return `| \`${world}-${name}.webp\` | \`tools/surfaces/${world}.mjs\`${used.length ? ", from "+used.map(link).join(", ")+" (CC0)" : ""} |`;
  });
  // Pictures of the same world that came from somewhere else keep their lines.
  const old=readFileSync(path,"utf8").trimEnd().split("\n").filter(line=>!Object.keys(recipes).some(name=>line.startsWith(`| \`${world}-${name}.webp\``)));
  writeFileSync(path,[...old,...lines].join("\n")+"\n");
}
