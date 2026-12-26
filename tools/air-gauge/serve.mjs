// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Builds the air gauge test and serves it on this computer only.
import {fileURLToPath} from "node:url";
import {context} from "esbuild";

const here=fileURLToPath(new URL(".",import.meta.url));
const task=await context({entryPoints:[here+"page.ts"],bundle:true,format:"esm",outfile:here+"page.js",write:false,logLevel:"warning"});
const {port}=await task.serve({host:"127.0.0.1",port:Number(process.env.PORT || 8790),servedir:here});
console.log(`The air gauge test is at http://localhost:${port}`);
