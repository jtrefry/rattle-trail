// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Plays the page in headless Chrome, as a hiker and as a snake, against a
// trail server running in local practice. Any script error fails it.
//   node tests/page.mjs http://localhost:8787 [folder for pictures]
//   node tests/page.mjs path/to/trail_server
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";

const [target,pictures]=process.argv.slice(2);
const folder=mkdtempSync(join(tmpdir(),"trail-page-"));
const running=[];
// Nothing here should take long, even drawn without a graphics card.
setTimeout(()=>{
  console.error("gave up after four minutes");
  for (const child of running) child.kill("SIGKILL");
  process.exit(1);
},240000).unref();

async function until(what,check) {
  for (let i=0;i<240;i++) {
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

/** Drive a page through Chrome's debugging port. */
async function open(url) {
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
    setTimeout(()=>reject(new Error("Chrome did not answer "+method)),90000).unref();
    socket.send(JSON.stringify({id:last,method,params}));
  });
  for (const area of ["Runtime","Log","Page"]) await send(area+".enable");
  // Without a graphics card a frame takes most of a second, so ask for few.
  if (process.env.CI) await send("Page.addScriptToEvaluateOnNewDocument",{source:
    "requestAnimationFrame=draw=>setTimeout(()=>draw(performance.now()),1000);cancelAnimationFrame=clearTimeout;"});
  await send("Page.navigate",{url});
  const run=async expression=>{
    const {result,exceptionDetails}=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if (exceptionDetails) throw new Error(expression+": "+(exceptionDetails.exception?.description ?? exceptionDetails.text));
    return result.value;
  };
  return {errors,run,
    text:id=>run(`document.getElementById("${id}").textContent`),
    shown:id=>until("#"+id,()=>run(`document.getElementById("${id}").getClientRects().length>0`)),
    async click(id) {
      await until("#"+id+" to be ready",()=>run(`(b=>b.getClientRects().length>0 && !b.disabled)(document.getElementById("${id}"))`));
      await run(`document.getElementById("${id}").click()`);
    },
    async hold(key,what,check) {
      await send("Input.dispatchKeyEvent",{type:"keyDown",key});
      await until(what,check);
      await send("Input.dispatchKeyEvent",{type:"keyUp",key});
    },
    async picture(name) {
      if (pictures) writeFileSync(join(pictures,name+".png"),Buffer.from((await send("Page.captureScreenshot")).data,"base64"));
    }};
}

try {
  let url=target;
  if (!/^http/.test(target)) {
    url="http://localhost:18093";
    start(target,[],{PORT:"18093",RATTLE_ENV:"local",TRAIL_FAST:"1",DATA_DIR:join(folder,"trail"),
      PUBLIC_DIR:fileURLToPath(new URL("../../public",import.meta.url))});
  }
  await until("the server",async()=>(await fetch(url+"/health")).ok);
  const page=await open(url);
  // The corner leads to the code. On a small screen it is gone on the trail.
  await page.shown("source");
  assert.equal(await page.run(`document.getElementById("source").href`),"https://github.com/jtrefry/rattle-trail");
  await page.picture("gate");
  // Before the first trail everybody is told that this is a preview, once.
  await page.click("sign");
  await page.shown("early");
  await page.picture("early");
  await page.click("early-ok");
  assert.equal(await page.run(`document.getElementById("early").open`),false);
  await page.click("back");
  await page.click("sign");
  await page.shown("outfit");
  assert.equal(await page.run(`document.getElementById("early").open`),false,"it is told once");
  await page.run(`document.getElementById("look-shirt").value="rust"`);
  await page.picture("outfit");
  // On a small screen the buttons are folded into one, and fold after a choice.
  const small=await page.run(`matchMedia("(max-width:800px), (pointer:coarse)").matches`);
  const folded=()=>page.run(`document.getElementById("tools-toggle").getAttribute("aria-expanded")==="false"`);
  const choose=async id=>{
    assert.equal(await folded(),small,"the buttons are folded only on a small screen");
    if (small) await page.click("tools-toggle");
    await page.click(id);
    assert.equal(await folded(),small);
  };
  for (const role of ["hiker","snake"]) {
    await page.click(role);
    await page.click("start");
    await page.shown("play");
    assert.equal(await page.run(`document.getElementById("source").getClientRects().length===0`),small);
    const place=()=>page.run(`document.getElementById("progress").style.width`);
    const from=await until("a view as a "+role,place);

    await page.hold("w","the "+role+" move",async()=>await place()!==from);
    assert.match(await page.text("stats-row"),/pts/);
    await page.picture(role);
    // A hiker picks from the listed phrases. A snake has none.
    if (role==="snake") assert.equal(await page.run(`document.getElementById("talk").hidden`),true);
    else {
      await page.click("talk-toggle");
      await page.shown("phrases");
      await page.picture("phrases");
      await page.run(`document.querySelector("[data-phrase=hello]").click()`);
      await until("the hiker say hello",async()=>/YouHello!/.test(await page.text("toasts")));
      assert.equal(await page.text("speech"),"Hello!");
      await page.picture("hello");
    }
    await choose("map-btn");
    await page.shown("map");
    await page.picture(role+"-map");
    await page.run(`document.getElementById("map").close()`);
    await choose("menu-btn");
    await page.click("menu-ranks");
    await until("the scores",async()=>!/Loading|unavailable/.test(await page.text("rank-scope")));
    await page.run(`document.querySelectorAll("dialog[open]").forEach(dialog=>dialog.close())`);
    await choose("leave");
    await page.click("depart-confirm");
    await page.shown("outfit");
    console.log("played as a "+role+", "+Math.round(performance.now()/1000)+" s in");
  }
  assert.equal(await page.run(`fetch("/look").then(answer=>answer.json()).then(look=>look.shirt)`),"rust");
  console.log("the outfit was saved");
  assert.deepEqual(page.errors,[]);
  console.log("no script errors");
} finally {
  await Promise.all(running.map(child=>new Promise(resolve=>{
    if (child.exitCode!==null || child.signalCode) return resolve();
    child.on("exit",resolve);
    child.kill();
  })));
  // Chrome's helpers may still be writing for a moment. Leftovers do no harm.
  try { rmSync(folder,{recursive:true,force:true,maxRetries:10,retryDelay:200}); }
  catch (error) { console.warn("left "+folder+": "+error.code); }
}
