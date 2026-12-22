// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Builds the browser code. The snake's shape comes from src/snake-model.
import {fileURLToPath} from "node:url";
import {build} from "esbuild";

const here=path=>fileURLToPath(new URL(path,import.meta.url));

/** Puts our snake in place of the one in Procedural Animals. */
export const ourSnake={name:"our-snake",setup(task) {
  // "animal:" names a file inside the package, which does not export them.
  task.onResolve({filter:/^animal:/},({path})=>({path:here("node_modules/procedural-animals/src/"+path.slice(7))}));
  task.onLoad({filter:/procedural-animals\/src\/species\/snake\/sculpt\.js$/},()=>({
    contents:'export * from "./src/snake-model/sculpt.js";',resolveDir:here(".")}));
}};

if (process.argv[1]===here("build.mjs")) await Promise.all([
  build({entryPoints:[here("src/client/main.js")],outfile:here("public/game.js"),bundle:true,format:"iife",plugins:[ourSnake]}),
  build({entryPoints:[here("node_modules/procedural-animals/src/worker.js")],outfile:here("public/animal-worker.js"),bundle:true,format:"iife",minify:true,plugins:[ourSnake]}),
]);
