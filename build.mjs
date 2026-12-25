// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Builds the browser code. The snake's shape comes from src/snake-model.
import {realpathSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {build,context} from "esbuild";

const here=path=>fileURLToPath(new URL(path,import.meta.url));

/** Puts our snake in place of the one in Procedural Animals. */
export const ourSnake={name:"our-snake",setup(task) {
  // "animal:" names a file inside the package, which does not export them.
  // With "?own" it is the package's file even where we have one instead.
  task.onResolve({filter:/^animal:/},({path})=>{
    const [file,own]=path.slice(7).split("?");
    // Its real path, as for every other file. A second copy would go in if node_modules is a link.
    return {path:realpathSync(here("node_modules/procedural-animals/src/"+file)),suffix:own ? "?own" : ""};
  });
  task.onLoad({filter:/procedural-animals\/src\/species\/snake\/(sculpt|regions)\.js$/},({path,suffix})=>suffix ? null : {
    contents:`export * from "./src/snake-model/${path.split("/").at(-1).replace(".js",".ts")}";`,resolveDir:here(".")});
}};

// "node build.mjs --watch" builds again whenever a source file changes.
if (process.argv[1]===here("build.mjs")) await Promise.all([
  {entryPoints:[here("src/client/main.ts")],outfile:here("public/game.js"),minify:true},
  {entryPoints:[here("node_modules/procedural-animals/src/worker.js")],outfile:here("public/animal-worker.js"),minify:true},
].map(async one=>{
  const task={...one,bundle:true,format:"iife",logLevel:"warning",plugins:[ourSnake]};
  if (process.argv.includes("--watch")) await (await context(task)).watch();
  else await build(task);
}));
