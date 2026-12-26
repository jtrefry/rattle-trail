// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Counts the rows of the checklists, and fails until every one has passed.
//   node tools/checklists/count.mjs [LIST...] [--open]
// With --open, it also names each row that is left.
import {readdirSync,readFileSync} from "node:fs";

const home=new URL("../../docs/plans/checklists/",import.meta.url);
const STATES=["todo","built","pass","blocked"];
const asked=process.argv.slice(2), open=asked.includes("--open"), names=asked.filter(name=>name!=="--open");
const lists=names.length ? names : readdirSync(home).filter(file=>file.endsWith(".md") && file!=="README.md").map(file=>file.slice(0,-3));

const seen=new Set(), faults=[];
let left=0;
for (const list of lists) {
  const count=Object.fromEntries(STATES.map(state=>[state,0])), rest=[];
  for (const line of readFileSync(new URL(list+".md",home),"utf8").split("\n")) {
    // A row is: | ID | what | passes when | state | proof |
    const [id,what,,state,proof]=line.split(/(?<!\\)\|/).slice(1,-1).map(cell=>cell.trim());
    if (!/^[A-Z]+-?\d+$/.test(id ?? "")) continue;
    if (seen.has(id)) faults.push(id+" is used twice");
    seen.add(id);
    if (!STATES.includes(state)) { faults.push(id+" has no state"); continue; }
    if (state==="pass" && !proof) faults.push(id+" passed without proof");
    if (state==="blocked" && !proof) faults.push(id+" is blocked, and does not say why");
    count[state]++;
    if (state!=="pass") rest.push(`  ${state.padEnd(8)}${id.padEnd(7)}${what}`);
  }
  left+=rest.length;
  console.log(list.padEnd(10)+STATES.map(state=>`${state} ${count[state]}`).join("  "));
  if (open && rest.length) console.log(rest.join("\n"));
}
for (const fault of faults) console.log("FAULT  "+fault);
console.log(left || faults.length ? `Not finished: ${left} rows left.` : "Finished: every row has passed.");
process.exitCode=left || faults.length ? 1 : 0;
