// SPDX-License-Identifier: MIT

// One headless Chrome with one page, for the tools here that draw. It uses the
// graphics card if there is one. CHROME is the program, if it is not google-chrome.
// NO_CARD=1 draws without the card, to see what a computer that has none makes of it.
import {spawn,spawnSync} from "node:child_process";
import {existsSync,mkdtempSync,readFileSync,rmSync} from "node:fs";
import {createServer} from "node:http";
import {availableParallelism,loadavg,tmpdir} from "node:os";
import {extname,join} from "node:path";

const TYPES={".js":"text/javascript",".html":"text/html",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".json":"application/json",".bin":"application/octet-stream",".gltf":"model/gltf+json"};
const MAC="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const nap=ms=>new Promise(resolve=>setTimeout(resolve,ms));

/** Serve files to a page on this computer: `find(path)` gives the contents of one, or nothing. */
export async function serve(find) {
  const server=createServer(async(request,response)=>{
    const path=decodeURIComponent(new URL(request.url,"http://page").pathname), file=await find(path);
    if (file==null) return response.writeHead(404).end();
    response.setHeader("Content-Type",TYPES[extname(path)] ?? (path==="/" ? "text/html" : "application/json")).end(file);
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  return {url:"http://127.0.0.1:"+server.address().port,close() { server.closeAllConnections(); server.close(); }};
}
/** A file in a folder, for `serve`. Nothing outside the folder can be asked for. */
export const from=(folder,path)=>/^\/[\w./-]+$/.test(path) && !path.includes("..") && existsSync(join(folder,path)) ? readFileSync(join(folder,path)) : null;

const program=process.env.CHROME || process.env.CHROME_BIN || (process.platform==="darwin" ? MAC : "google-chrome");
/** Why there can be no page here, or false. For tests, which a computer without Chrome may skip. */
export const missing=spawnSync(program,["--version"],{stdio:"ignore"}).error ? "there is no Chrome here: set CHROME" : false;

/** Whether this computer has a graphics card to draw with. */
export const card=existsSync("/proc/driver/nvidia/version") && !process.env.NO_CARD;

/** Why a test that draws the whole game for many minutes does not run here, or false. Without a card it would take hours. */
export const slow=missing || !card && "there is no graphics card here to draw with";
/** How long a test may take, in milliseconds. It takes a few times as long without a card, and longer again while other programs want the processors. */
export const patience=ms=>Math.round(ms*(card ? 1 : 4)*Math.max(1,2*loadavg()[0]/availableParallelism()));

/** A page that has not answered for so many milliseconds never will: it may be in a loop without an end. */
const SILENT=600000*(card ? 1 : 4);

// Whoever is told to stop does so, and takes every Chrome along: see `openPage`.
for (const signal of ["SIGINT","SIGTERM","SIGHUP"]) process.once(signal,()=>process.exit(1));

/** Open a page. `run` works something out in it, `picture` takes one, and `errors` has what went wrong. A `phone` is touched, and has no mouse. Without `smooth` edges, no card loses anything while it is busy: see `stage/plain.mjs`. */
export async function openPage(url,{width=1440,height=900,phone=false,smooth=true,args=[]}={}) {
  const profile=mkdtempSync(join(tmpdir(),"page-"));
  // A graphics card is a hundred times faster than none, and headless Chrome has to be told about one.
  const drawing=card ? ["--use-angle=gl-egl","--ignore-gpu-blocklist","--enable-gpu"] : ["--enable-unsafe-swiftshader"];
  const chrome=spawn(program,["--headless","--no-first-run","--hide-scrollbars","--disable-background-timer-throttling",...drawing,
    `--window-size=${width},${height}`,"--remote-debugging-port=0","--user-data-dir="+profile,...(smooth ? [] : ["--webgl-antialiasing-mode=none"]),...args,"about:blank"],{stdio:"ignore"});
  const stop=()=>{ chrome.kill("SIGKILL"); try { rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100}); } catch {} };
  // Even if this program stops early, take Chrome with it.
  process.on("exit",stop);
  let failed=null, port;
  chrome.on("error",error=>{ failed=error; });
  for (let i=0;!port;i++) {
    if (failed || i>300) throw failed ?? new Error("Chrome did not start");
    try { port=readFileSync(join(profile,"DevToolsActivePort"),"utf8").split("\n")[0]; } catch { await nap(50); }
  }
  let tab;
  while (!tab) tab=(await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(one=>one.type==="page") ?? await nap(50);
  const socket=new WebSocket(tab.webSocketDebuggerUrl), waiting=new Map(), errors=[];
  await new Promise(resolve=>{ socket.onopen=resolve; });
  let count=0;
  socket.onmessage=({data})=>{
    const {id,result,error,method,params}=JSON.parse(data);
    if (id) { waiting.get(id)?.(error ? {error} : result); waiting.delete(id); }
    if (method==="Runtime.exceptionThrown") errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    if (method==="Runtime.consoleAPICalled" && params.type==="error") errors.push(params.args.map(one=>one.value ?? one.description).join(" "));
  };
  const send=(method,params={})=>new Promise(resolve=>{ waiting.set(++count,resolve); socket.send(JSON.stringify({id:count,method,params})); });
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:phone});
  if (phone) await send("Emulation.setTouchEmulationEnabled",{enabled:true});
  await send("Page.navigate",{url});
  return {errors,send,close:stop,
    async run(expression) {
      // A test that ran out of time would wait for this browser for ever, and so would everybody who waits for the test.
      let silent;
      const late=new Promise((_,fail)=>{ silent=setTimeout(()=>{ stop(); fail(new Error("the page does not answer: "+expression.slice(0,120))); },SILENT); });
      const {result,exceptionDetails}=await Promise.race([send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true}),late]).finally(()=>clearTimeout(silent));
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    },
    picture:async()=>Buffer.from((await send("Page.captureScreenshot",{format:"png"})).data,"base64")};
}
