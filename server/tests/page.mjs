// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Plays the page in headless Chrome, as a hiker and as a snake, against a
// trail server running in local practice. Any script error fails it.
//   node tests/page.mjs http://localhost:8787 [folder for pictures]
//   node tests/page.mjs path/to/trail_server
import assert from "node:assert/strict";
import {open,serve,stop,until} from "./browser.mjs";

const [target,pictures]=process.argv.slice(2);

try {
  const page=await open(await serve(target),{pictures});
  // The corner leads to the code. On a small screen it is gone on the trail.
  await page.shown("source");
  assert.equal(await page.run(`document.getElementById("source").href`),"https://github.com/jtrefry/rattle-trail");
  await page.picture("gate");
  await page.click("sign");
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
      // The bubble comes with the next frame, which may be a while without a graphics card.
      await until("the bubble",async()=>await page.text("speech")==="Hello!");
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
