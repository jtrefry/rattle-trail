// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The hiker beside the list, before the valley. The page looks at a dot of that
// picture, to see that nobody is missing a part, and such a look waits for all
// that the graphics card still has to do.
import test from "node:test";
import assert from "node:assert/strict";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {ourSnake} from "../build.mjs";
import {from,missing as skip,openPage,patience,serve} from "../tools/chrome.mjs";

const root=fileURLToPath(new URL("..",import.meta.url)), nap=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const PAGE=`import {createPreview} from "./src/client/world.ts";
  const gl=WebGL2RenderingContext.prototype, read=gl.readPixels;
  window.looks=0;
  gl.readPixels=function(...all) { window.looks++; return read.apply(this,all); };
  (await createPreview(document.querySelector("canvas")))({});`;

test("nobody looks at the picture of a hiker who has gone out",{timeout:patience(180000),skip},async()=>{
  const {outputFiles:[script]}=await build({stdin:{contents:PAGE,resolveDir:root},bundle:true,format:"esm",write:false,logLevel:"warning",plugins:[ourSnake]});
  const files=await serve(path=>path==="/" ? '<div><canvas style="display:block;width:200px;height:300px"></canvas></div><script type="module" src="/page.js"></script>'
    : path==="/page.js" ? script.contents : from(join(root,"public"),path));
  const page=await openPage(files.url,{width:400,height:400});
  // On a busy computer the first questions come before the page.
  const seen=()=>page.run(`({looks:window.looks,shown:document.querySelector("canvas")?.style.opacity===""})`), until=async done=>{ for (let now;;await nap(50)) if (done(now=await seen())) return now; };
  try {
    await until(({looks,shown})=>looks && shown);
    await page.run(`document.querySelector("div").hidden=true`);
    const {looks}=await seen();
    await nap(2500);
    assert.equal((await seen()).looks,looks);
    // Whoever comes back finds somebody there.
    await page.run(`document.querySelector("div").hidden=false`);
    assert.ok((await until(now=>now.looks>looks)).shown);
  } finally { page.close(); files.close(); }
});
