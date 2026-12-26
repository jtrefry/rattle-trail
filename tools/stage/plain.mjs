// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Does the graphics card of this computer lose things? Ask before you look for
// a fault in the game because something is missing for one picture.
//   node tools/stage/plain.mjs [PICTURES]
// It draws a plain page of three.js with smooth edges and with rough ones, as
// large as a phone and as a computer, and counts what is missing.
import {dirname} from "node:path";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {from,openPage,serve} from "../chrome.mjs";

const three=dirname(fileURLToPath(import.meta.resolve("three"))), many=Number(process.argv[2]) || 200;
const files=await serve(path=>path==="/" ? readFileSync(new URL("plain.html",import.meta.url)) : from(three,path));
for (const [width,height] of [[390,844],[1440,900]]) for (const smooth of [true,false]) {
  const page=await openPage(files.url,{width,height,smooth});
  while (!await page.run("Boolean(window.count)")) await new Promise(resolve=>setTimeout(resolve,50));
  const {knots,missing,pictures,spoiled}=await page.run(`count(${many})`);
  console.log(`${width}x${height}, ${smooth ? "smooth" : "rough"} edges: of ${knots} things, ${missing} were missing in ${spoiled} of ${pictures} pictures`);
  page.close();
}
files.close();
