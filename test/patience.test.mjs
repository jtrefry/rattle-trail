// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { patience } from "../src/client/patience.ts";

const sleep=ms=>new Promise(done=>setTimeout(done,ms));

test("a question is given up after its time",async()=>{
  const signal=patience(500);
  await sleep(300);
  assert.equal(signal.aborted,false);
  await sleep(500);
  assert.equal(signal.aborted,true);
  assert.equal(signal.reason.name,"TimeoutError");
});

test("the time in which the page stands still does not count",async()=>{
  const signal=patience(1000), until=Date.now()+1500;
  while (Date.now()<until);
  await sleep(50);
  assert.equal(signal.aborted,false);
});

test("every question to the server has a limit",()=>{
  // A browser sends six at a time. Six that wait on a dead line would keep the page from ever finding the trail again.
  const files=readdirSync("src/client",{recursive:true}).filter(file=>file.endsWith(".ts") && file!=="api.ts"), without=[];
  let all=0;
  for (const file of files) for (const {0:call,index} of readFileSync("src/client/"+file,"utf8").matchAll(/(\bapi|await fetch)\([^;]*/g)) {
    all++;
    if (!/\b(soon|patience)\(/.test(call)) without.push(`${file} at ${index}: ${call.slice(0,60)}`);
  }
  assert.ok(all>15,"looked for them in the wrong place");
  assert.deepEqual(without,[]);
});
