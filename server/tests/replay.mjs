// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Plays sessions on the JavaScript trail, replays them on the Rattle one,
// and compares everything both sent.
// RECORD=folder also saves each session there, for tests/golden.mjs.
//   node tests/replay.mjs bazel-bin/trail_replay [sessions] [steps] [first seed]
import {spawnSync} from "node:child_process";
import {writeFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
import {difference,drift,pack} from "./compare.mjs";
import {crowd,market,tour} from "./session.mjs";

const [binary,sessions="6",steps="4000",first="1"]=process.argv.slice(2);

let events=0, forks=0, failed=false;
const seen=new Set();
async function check(name,s) {
  if (process.env.RECORD) writeFileSync(`${process.env.RECORD}/${name.replace(" ","-")}.json.gz`,
    gzipSync(JSON.stringify({session:s.session,expected:pack(JSON.parse(JSON.stringify(s.expected)))}),{level:9}));
  drift.clear();
  const run=spawnSync(binary,{input:JSON.stringify(s.session),maxBuffer:2**31});
  const lines=run.stdout.toString().trim().split("\n");
  for (const kind of s.seen) seen.add(kind);
  for (const [i,want] of s.expected.entries()) {
    const got=lines[i] ? JSON.parse(lines[i]) : {missing:run.stderr.toString().slice(0,500)};
    const before=new Set(drift);
    const found=difference(JSON.parse(JSON.stringify(want)),got);
    events++;
    if (!found) continue;
    if (before.has(found.split(": ")[0]) && /\.(x|z|facingX|facingZ|heading)$/.test(found.split(": ")[0])) {
      forks++;
      console.log(`${name} stopped at event ${i}, where rounding changed a step\n  ${found}`);
      return;
    }
    failed=true;
    console.error(`${name}, event ${i} ${JSON.stringify(s.session.events[i])}\n  ${found}`);
    return;
  }
}
if (first==="1") await check("market",await market(77));
for (let seed=Number(first);seed<Number(first)+Number(sessions);seed++) await check("tour "+seed,await tour(seed));
for (let seed=Number(first);seed<Number(first)+Number(sessions);seed++) await check("crowd "+seed,await crowd(seed,Number(steps)));
console.log(`${events} events compared, ${forks} sessions stopped by rounding`);
console.log([...seen].sort().join("\n"));
process.exit(failed ? 1 : 0);
