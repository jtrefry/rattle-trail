// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Make somebody who has truly been to the end, for a practice server.
//   node server/tests/finished.mjs FOLDER [ACCOUNT]
//
// 1. Start a practice server with DATA_DIR=FOLDER, press Play once as whoever
//    is to be the guide, and stop the server.
// 2. In server/, run `bazel build //:trail_server_test`, and then this. It
//    plays the whole journey for that account by the game's own rules, as the
//    tests in server/src/game/path.rt do, and saves it there. Everybody else's
//    records stay as they are.
// 3. Start the server again with the same folder, and come back in the same
//    browser.
// With more than one account in the folder, say which. It is the long name in
// legend.ACCOUNT.json.
import {spawnSync} from "node:child_process";
import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";

const server=new URL("..",import.meta.url).pathname, [folder,asked]=process.argv.slice(2);
if (!folder) throw Error("Say which folder the practice server keeps its data in");
const there=readdirSync(folder).map(name=>/^legend\.([0-9a-f]{32})\.json$/.exec(name)?.[1]).filter(Boolean);
const account=asked ?? (there.length===1 ? there[0] : null);
if (!account || !there.includes(account)) throw Error("Say which account it is: "+(there.join(", ") || "nobody has played there yet"));

const run=(command,args,more={})=>spawnSync(command,args,{cwd:server,stdio:"inherit",...more}).status;
if (!existsSync(join(server,"bazel-bin/trail_server_test_harness"))) throw Error("First run in server/: bazel build //:trail_server_test");
const test="a_whole_journey_can_be_kept_for_a_practice_server";
const list=readFileSync(join(server,"bazel-bin/trail_server.tests.test-list"),"utf8").split("\n");
const [id]=list.find(line=>line.includes("::"+test))?.split(" ") ?? [];
if (!id) throw Error("The test is not there: "+test);
// The journey takes place in a folder with this account's own records, and only those come back.
const scratch=mkdtempSync(join(tmpdir(),"finished-")), alone=join(scratch,"data"), theirs=from=>readdirSync(from).filter(name=>name.includes("."+account+"."));
mkdirSync(alone);
for (const name of theirs(folder)) copyFileSync(join(folder,name),join(alone,name));
const env={...process.env,FINISHED:account,KEPT_IN:alone};
// A harness ends with 50 when its test went well, and with 52 if the test is in the other one.
const ends=["trail_server_test_harness","trail_server_test_io_harness"].map(name=>run(join(server,"bazel-bin",name),[id],{env,cwd:scratch}));
if (!ends.includes(50)) { rmSync(scratch,{recursive:true}); throw Error("The journey did not end well: "+ends.join(", ")); }
for (const name of theirs(alone)) copyFileSync(join(alone,name),join(folder,name));
// What they found has been found, so the website has a page for it. Others may have found it as well.
const read=path=>existsSync(path) ? JSON.parse(readFileSync(path,"utf8")) : {}, found=read(join(folder,"found.json"));
for (const what of Object.keys(read(join(alone,"found.json")))) found[what]=Math.max(found[what] ?? 0,1);
writeFileSync(join(folder,"found.json"),JSON.stringify(found));
rmSync(scratch,{recursive:true});
const {tonics,known}=JSON.parse(readFileSync(join(folder,"journey."+account+".json"),"utf8"));
console.log("Been to the end:",known.includes("hall/slot"),"· Vials:",tonics.length);
