// SPDX-License-Identifier: MIT

// Starts a trail server and headless Chrome, and plays the page through
// Chrome's debugging port. `page.mjs` and `screen.mjs` use it.
import {spawn} from "node:child_process";
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";

const folder=mkdtempSync(join(tmpdir(),"trail-page-"));
const running=[];
/** Nothing here should take long, even drawn without a graphics card. */
function giveUpAfter(minutes) {
  setTimeout(()=>{
    console.error("gave up after "+minutes+" minutes");
    for (const child of running) child.kill("SIGKILL");
    process.exit(1);
  },60000*minutes).unref();
}

/** The address of a trail server: the one given, or a new one from its program. */
export async function serve(target,more={}) {
  let url=target;
  if (!/^http/.test(target)) {
    // Each run has a port of its own, so that two can play at once.
    const port=String(18000+process.pid%2000);
    url="http://localhost:"+port;
    start(target,[],{PORT:port,RATTLE_ENV:"local",TRAIL_FAST:"1",DATA_DIR:join(folder,"trail"),
      PUBLIC_DIR:fileURLToPath(new URL("../../public",import.meta.url)),...more});
  }
  await until("the server",async()=>(await fetch(url+"/health")).ok);
  return url;
}

/** Stop everything that was started here. */
export async function stop() {
  await Promise.all(running.map(child=>new Promise(resolve=>{
    if (child.exitCode!==null || child.signalCode) return resolve();
    child.on("exit",resolve);
    child.kill();
  })));
  // Chrome's helpers may still be writing for a moment. Leftovers do no harm.
  try { rmSync(folder,{recursive:true,force:true,maxRetries:10,retryDelay:200}); }
  catch (error) { console.warn("left "+folder+": "+error.code); }
}

export async function until(what,check,seconds=90) {
  // A busy computer answers late, and that is not a fault.
  for (const end=Date.now()+1000*seconds;Date.now()<end;) {
    const value=await Promise.resolve().then(check).catch(()=>{});
    if (value) return value;
    await new Promise(resolve=>setTimeout(resolve,125));
  }
  throw new Error("never saw "+what);
}
function start(command,args,env) {
  const child=spawn(command,args,{env:{...process.env,...env},stdio:"ignore"});
  running.push(child);
}

/** Drive a page through Chrome's debugging port. `first` is a script to run before the page's own, and pictures go to a folder. */
export async function open(url,{pictures,first,minutes=4}={}) {
  giveUpAfter(minutes);
  start(process.env.CHROME_BIN || (process.platform==="darwin"
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "google-chrome"),
  ["--headless","--no-first-run","--disable-background-networking","--enable-unsafe-swiftshader",...(process.env.CI ? ["--use-angle=swiftshader","--window-size=500,400"] : ["--window-size=1100,750"]),
    "--remote-debugging-port=0","--user-data-dir="+join(folder,"chrome"),"about:blank"]);
  const port=await until("Chrome",()=>readFileSync(join(folder,"chrome/DevToolsActivePort"),"utf8").split("\n")[0]);
  const [page]=await until("a tab",async()=>(await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter(tab=>tab.type==="page"));
  const socket=new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(resolve=>socket.addEventListener("open",resolve));
  const waiting=new Map(), errors=[];
  let last=0;
  socket.addEventListener("message",({data})=>{
    const {id,result,error,method,params}=JSON.parse(data);
    if (id) {
      const {resolve,reject}=waiting.get(id);
      return error ? reject(new Error(error.message)) : resolve(result);
    }
    if (method==="Runtime.exceptionThrown") errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    if (method==="Runtime.consoleAPICalled" && params.type==="error") errors.push(params.args.map(arg=>arg.value ?? arg.description).join(" "));
    if (method==="Log.entryAdded" && params.entry.level==="error") errors.push(params.entry.text+" "+(params.entry.url ?? ""));
  });
  const send=(method,params={})=>new Promise((resolve,reject)=>{
    waiting.set(++last,{resolve,reject});
    // The first frame of a scene can take most of a minute on a slow runner.
    setTimeout(()=>reject(new Error("Chrome did not answer "+method)),240000).unref();
    socket.send(JSON.stringify({id:last,method,params}));
  });
  for (const area of ["Runtime","Log","Page"]) await send(area+".enable");
  // Without a graphics card a frame takes most of a second, so ask for few.
  if (process.env.CI) await send("Page.addScriptToEvaluateOnNewDocument",{source:
    "requestAnimationFrame=draw=>setTimeout(()=>draw(performance.now()),1000);cancelAnimationFrame=clearTimeout;"});
  if (first) await send("Page.addScriptToEvaluateOnNewDocument",{source:first});
  await send("Page.navigate",{url});
  const run=async expression=>{
    const {result,exceptionDetails}=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if (exceptionDetails) throw new Error(expression+": "+(exceptionDetails.exception?.description ?? exceptionDetails.text));
    return result.value;
  };
  return {errors,run,
    /** Make the window another size, as a phone if it is `touched`. */
    async resize(width,height,touch=false) {
      await send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:touch});
      await send("Emulation.setTouchEmulationEnabled",{enabled:touch});
    },
    text:id=>run(`document.getElementById("${id}").textContent`),
    shown:id=>until("#"+id,()=>run(`document.getElementById("${id}").getClientRects().length>0`)),
    async click(id) {
      await until("#"+id+" to be ready",()=>run(`(b=>b.getClientRects().length>0 && !b.disabled)(document.getElementById("${id}"))`));
      await run(`document.getElementById("${id}").click()`);
    },
    /** Set out on the trail. A busy computer may take so long that the page gives up and says to try again, so do. */
    async setOut() {
      await this.click("start");
      await until("the trail",()=>run(`(()=>{ const $=id=>document.getElementById(id);
        if ($("play").getClientRects().length) return true;
        if (!$("gate-error").hidden && !$("start").disabled) $("start").click(); })()`));
      // Nothing happens to anybody until they can see where they are. The page says that it waits only after a moment, so look twice.
      const sees=()=>run(`!document.getElementById("play").classList.contains("coming") && document.getElementById("trail").style.visibility!=="hidden"`);
      await until("the world",async()=>{ if (!await sees()) return false; await new Promise(resolve=>setTimeout(resolve,1500)); return sees(); },300);
    },
    async hold(key,what,check) {
      // A key that is held repeats, so a page that had to join again hears it too.
      await send("Input.dispatchKeyEvent",{type:"keyDown",key});
      await until(what,async()=>{ await send("Input.dispatchKeyEvent",{type:"keyDown",key,autoRepeat:true}); return check(); });
      await send("Input.dispatchKeyEvent",{type:"keyUp",key});
    },
    async picture(name) {
      if (pictures) writeFileSync(join(pictures,name+".png"),Buffer.from((await send("Page.captureScreenshot")).data,"base64"));
    }};
}
