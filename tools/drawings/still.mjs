// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Measures models without a browser, for the tests that say when a drawing in
// the journal is no longer true.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {ourSnake} from "../../build.mjs";

// Bundled like the page, so that a snake is our snake.
const {outputFiles:[code]}=await build({stdin:{resolveDir:fileURLToPath(new URL(".",import.meta.url)),contents:`
  export {changed,measure} from "./measure.ts";
  export {sitter,SMALL} from "./sitters.ts";
  export {plainly} from "./snakes.ts";
  export {setWorkerFactory} from "procedural-animals";
  export {ImageLoader,Texture,TextureLoader} from "three";`},bundle:true,write:false,format:"esm",platform:"node",logLevel:"error",plugins:[ourSnake]});
const {changed,ImageLoader,measure,plainly,setWorkerFactory,sitter,SMALL,Texture,TextureLoader}=await import("data:text/javascript;base64,"+Buffer.from(code.contents).toString("base64"));
export {SMALL};

// Some models paint their own skin. Nobody looks at it here: this pen moves, and leaves nothing.
const pen=new Proxy({},{get:(_,name)=>/ImageData$/.test(name) ? (...sizes)=>({data:new Uint8ClampedArray(4*sizes.at(-2)*sizes.at(-1))}) : ()=>pen,set:()=>true});
globalThis.document ??= {createElement:()=>({getContext:()=>pen})};
TextureLoader.prototype.load=()=>new Texture();
ImageLoader.prototype.load=()=>{};
setWorkerFactory(()=>null);
plainly(true);

const drawn=JSON.parse(readFileSync(new URL("drawn.json",import.meta.url),"utf8"));

/** Fails if somebody looks different from when they were drawn. */
export async function stillTrue(names) {
  const other=[];
  for (const name of names) {
    const who=await sitter(name);
    assert.ok(who,"there is no model for "+name);
    const now=measure(who);
    if (changed(drawn[name],now)) other.push(`${name} was ${drawn[name]}, and is ${now}`);
    who.done?.();
  }
  assert.deepEqual(other,[],"these changed since they were drawn: run node tools/drawings/draw.mjs, and look at what it made");
}
