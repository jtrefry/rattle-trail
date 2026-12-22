// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Draws snakes in Chrome on this computer. See stock.mjs.
import {spawn} from "node:child_process";
import {existsSync,mkdtempSync,readFileSync,rmSync} from "node:fs";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {ourSnake} from "../../build.mjs";
import {build} from "esbuild";

export const STAGES=["newborn","juvenile","adult"], SIZE=1536;
const root=fileURLToPath(new URL("../..",import.meta.url));
const TYPES={".js":"text/javascript",".webp":"image/webp"};

/** Open a studio. `draw(traits,stage)` gives a WebP file. */
export async function studio() {
  const chrome=process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  if (!existsSync(chrome)) throw new Error("install Google Chrome, or set CHROME to its path");
  const {outputFiles:[script]}=await build({entryPoints:[join(root,"tools/snakes/studio.js")],bundle:true,
    format:"iife",write:false,logLevel:"warning",plugins:[ourSnake]});
  const drawn=new Map();
  const server=createServer((request,response)=>{
    const path=request.url;
    if (request.method==="POST") {
      const parts=[];
      request.on("data",part=>parts.push(part));
      request.on("end",()=>{ drawn.set(path,Buffer.concat(parts)); response.end(); });
      return;
    }
    if (path==="/") return response.setHeader("Content-Type","text/html").end('<script src="/studio.js"></script>');
    const file=path==="/studio.js" ? script.contents : /^\/[\w-]+\.(js|webp)$/.test(path) && existsSync(join(root,"public",path))
      ? readFileSync(join(root,"public",path)) : null;
    if (!file) return response.writeHead(404).end();
    response.setHeader("Content-Type",TYPES[path.slice(path.lastIndexOf("."))]).end(file);
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const home="http://127.0.0.1:"+server.address().port, profile=mkdtempSync(join(tmpdir(),"snake-studio-"));
  const browser=spawn(chrome,["--headless=new","--remote-debugging-port=0","--user-data-dir="+profile,"--no-first-run",
    ...(process.platform==="darwin" ? ["--use-angle=metal"] : []),"about:blank"],{stdio:["ignore","ignore","pipe"]});
  // Even if this program stops early, take Chrome with it.
  process.on("exit",()=>{ browser.kill("SIGKILL"); try { rmSync(profile,{recursive:true,force:true,maxRetries:5}); } catch {} });
  const close=async()=>{
    const gone=browser.exitCode===null && new Promise(resolve=>browser.on("exit",resolve));
    browser.kill();
    await gone;
    server.closeAllConnections();
    server.close();
    // Chrome's helpers may still be writing. What is left goes when we exit.
    try { rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}); } catch {}
  };
  try {
    const port=await new Promise((resolve,reject)=>{
      let said="";
      browser.on("exit",()=>reject(new Error("Chrome did not start")));
      browser.stderr.on("data",text=>{
        const found=(said+=text).match(/ws:\/\/[^:]+:(\d+)/);
        if (found) resolve(found[1]);
      });
    });
    const page=(await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(target=>target.type==="page");
    const socket=new WebSocket(page.webSocketDebuggerUrl), waiting=new Map();
    await new Promise(resolve=>{ socket.onopen=resolve; });
    let count=0;
    socket.onmessage=({data})=>{ const {id,result}=JSON.parse(data); waiting.get(id)?.(result); waiting.delete(id); };
    const send=(method,params)=>new Promise((resolve,reject)=>{
      const id=++count, late=setTimeout(()=>reject(new Error("Chrome stopped answering")),120_000);
      waiting.set(id,result=>{ clearTimeout(late); resolve(result); });
      socket.send(JSON.stringify({id,method,params}));
    });
    const run=async expression=>{
      const answer=await send("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});
      if (answer?.exceptionDetails) throw new Error(answer.exceptionDetails.exception?.description || "the page failed");
      return answer?.result?.value;
    };
    await send("Page.navigate",{url:home});
    for (let i=0;!(await run("window.ready"));i++) {
      if (i===100) throw new Error("the studio did not load");
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    return {close,async draw(traits,stage) {
      const path="/drawn-"+stage;
      drawn.delete(path);
      await run(`shoot(${JSON.stringify(traits)},"${stage}",${SIZE},"${path}")`);
      const file=drawn.get(path);
      // A blank or broken picture is far smaller than a real one.
      if (!file || file.length<60_000 || file.toString("latin1",8,12)!=="WEBP") throw new Error("a picture came out wrong");
      return file;
    }};
  } catch (error) {
    await close();
    throw error;
  }
}
