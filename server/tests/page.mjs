// SPDX-License-Identifier: MIT

// Plays the page in headless Chrome, as a hiker and as a snake, against a
// trail server running in local practice. Any script error fails it.
//   node tests/page.mjs http://localhost:8787 [folder for pictures]
//   node tests/page.mjs path/to/trail_server
import assert from "node:assert/strict";
import {open,serve,stop,until} from "./browser.mjs";

const [target,pictures]=process.argv.slice(2);
/** Runs first in the page, and remembers where the server says that they are. */
const first=`{ const Real=WebSocket; window.WebSocket=class extends Real {
  constructor(...address) { super(...address); this.addEventListener("message",event=>{
    const {type,you}=JSON.parse(event.data);
    if (type==="view") window.at=[you.x,you.z];
  }); }
}; }`;

try {
  const page=await open(await serve(target),{pictures,first,minutes:15});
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
  // Somebody new is shown only what they need to set out. The rest is one button away.
  await page.click("everything");
  await page.shown("outfit");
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
    await page.run("window.at=null");
    await page.setOut();
    assert.equal(await page.run(`document.getElementById("source").getClientRects().length===0`),small);
    const place=()=>page.run("window.at");
    const from=await until("a view as a "+role,place);
    // On a first walk most of the screen is not there yet. Ask for all of it, as anybody can.
    await page.run(`document.getElementById("menu-all").click()`);

    await page.hold("w","the "+role+" move",async()=>{ const [x,z]=await place(); return Math.hypot(x-from[0],z-from[1])>1; });
    assert.match(await page.text("stats-row"),/pts/);
    await page.picture(role);
    // A hiker picks from the listed phrases. A snake has none.
    if (role==="snake") assert.equal(await page.run(`document.getElementById("talk").hidden`),true);
    else {
      await page.click("talk-toggle");
      await page.shown("phrases");
      await page.picture("phrases");
      // Both are gone again soon, and a busy machine may not look in time.
      await page.run(`{ window.shown=[]; for (const id of ["toasts","speech"]) { const node=document.getElementById(id);
        new MutationObserver(()=>shown.push(id+": "+node.textContent)).observe(node,{childList:true,subtree:true,characterData:true}); } }`);
      // What is said while the line is lost is not heard, so say it until it is.
      await until("the hiker say hello",()=>page.run(`document.querySelector("[data-phrase=hello]").click(); shown.some(text=>/^toasts: .*YouHello!/.test(text))`));
      await until("the bubble",()=>page.run(`shown.includes("speech: Hello!")`));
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
  await stop();
}
