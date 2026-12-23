// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Replays the recorded sessions in tests/golden and compares everything the
// trail sends each player. The first recordings came from the JavaScript
// trail this server replaced, so they hold its rules in place.
//   node tests/golden.mjs bazel-bin/trail_replay
//
// After changing a rule on purpose, read the first difference, then record
// the new behavior and review which sessions changed:
//   node tests/golden.mjs bazel-bin/trail_replay update
import {spawn} from "node:child_process";
import {readdirSync,readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {gunzipSync,gzipSync} from "node:zlib";
import {difference,pack,unpack} from "./compare.mjs";

const [binary,mode,only]=process.argv.slice(2);
const folder=new URL("golden/",import.meta.url);

function replay(session) {
  return new Promise((resolve,reject)=>{
    const run=spawn(binary,{stdio:["pipe","pipe","inherit"]}), parts=[];
    run.on("error",reject);
    run.stdout.on("data",part=>parts.push(part));
    run.on("close",code=>code ? reject(Error("the replay stopped")) : resolve(Buffer.concat(parts).toString().trim().split("\n").map(line=>line && JSON.parse(line))));
    run.stdin.end(JSON.stringify(session));
  });
}

async function check(name) {
  const {session,expected:packed}=JSON.parse(gunzipSync(readFileSync(new URL(name,folder))));
  const expected=unpack(packed), got=await replay(session);
  const at=expected.findIndex((want,i)=>difference(want,got[i]));
  const same=at<0 && got.length===expected.length;
  if (!same) console.error(`${name}, event ${at} ${JSON.stringify(session.events[at])}\n  ${at<0 ? "length differs" : difference(expected[at],got[at])}`);
  if (!same && mode==="update") writeFileSync(new URL(name,folder),gzipSync(JSON.stringify({session,expected:pack(got)}),{level:9}));
  console.log(`${name}: ${expected.length} events, ${same ? "the same" : mode==="update" ? "recorded again" : "different"}`);
  return same || mode==="update";
}

if (only) process.exit(await check(only) ? 0 : 1);
// Each session has its own process, so they run side by side.
const names=readdirSync(folder).filter(name=>name.endsWith(".json.gz")).sort();
const codes=await Promise.all(names.map(name=>new Promise(resolve=>{
  spawn(process.execPath,[fileURLToPath(import.meta.url),binary,mode || "check",name],{stdio:"inherit"}).on("close",resolve);
})));
process.exit(names.length && codes.every(code=>code===0) ? 0 : 1);
