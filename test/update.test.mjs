// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// deploy/update.sh replaces the live game, so it is tested against a pretend
// server: its curl reads files, and its systemctl only takes notes.
import assert from "node:assert/strict";
import {execFileSync,spawnSync} from "node:child_process";
import {chmodSync,cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after,test} from "node:test";
import {fileURLToPath} from "node:url";

const script=fileURLToPath(new URL("../deploy/update.sh",import.meta.url));
const has=tool=>spawnSync("sh",["-c","command -v "+tool]).status===0;
const skip=process.platform!=="linux" || !["jq","ssh-keygen","sha256sum"].every(has) ? "needs Linux, jq and ssh-keygen" : false;
const made=[];
after(()=>made.forEach(folder=>rmSync(folder,{recursive:true,force:true})));

function server() {
  const at=mkdtempSync(join(tmpdir(),"update-")), path=name=>join(at,name);
  made.push(at);
  for (const name of ["bin","web/latest/download","live/public","state"]) mkdirSync(path(name),{recursive:true});
  for (const key of ["key","other"]) execFileSync("ssh-keygen",["-q","-t","ed25519","-N","","-f",path(key)]);
  writeFileSync(path("signers"),"deploy "+readFileSync(path("key.pub")));
  for (const [name,text] of [["trail-api","api 1"],["trail-server","server 1"],["public/game.js","page 1"],["public/style.css","style 1"]])
    writeFileSync(path("live/"+name),text);
  // A program is healthy unless its file says "bad".
  writeFileSync(path("bin/curl"),`#!/bin/sh
for last; do :; done
out=; while [ $# -gt 0 ]; do [ "$1" = -o ] && out=$2; case $1 in http*) url=$1;; esac; shift; done
case $url in
  http://127.0.0.1:8082/ready) ! grep -q bad "${at}/live/trail-api";;
  http://127.0.0.1:8080/health) ! grep -q bad "${at}/live/trail-server";;
  https://releases/*) cp "${at}/web/\${url#https://releases/}" "$out" 2>/dev/null || exit 22;;
  *) exit 6;;
esac
`);
  writeFileSync(path("bin/systemctl"),`#!/bin/sh\necho "$*" >>"${at}/restarts"\n`);
  writeFileSync(path("bin/sleep"),"#!/bin/sh\n");
  for (const name of ["curl","systemctl","sleep"]) chmodSync(path("bin/"+name),0o755);
  return {path,
    live:name=>readFileSync(path("live/"+name),"utf8"),
    says:()=>JSON.parse(readFileSync(path("state/public/release.json"),"utf8")),
    restarts:()=>existsSync(path("restarts")) ? readFileSync(path("restarts"),"utf8").trim().split("\n") : [],
    release(number,files={},{key="key",sha256,link}={}) {
      const from=path("make"), web=path("web/latest/download"), own=path("web/download/live-"+number);
      rmSync(from,{recursive:true,force:true});
      mkdirSync(join(from,"public"),{recursive:true});
      mkdirSync(own,{recursive:true});
      const all={"trail-api":"api 1","trail-server":"server "+number,"public/game.js":"page "+number,"public/style.css":"style "+number,...files};
      for (const [name,text] of Object.entries(all)) if (text!==null) writeFileSync(join(from,name),text);
      if (link) symlinkSync("/etc/passwd",join(from,"public/link"));
      execFileSync("tar",["-czf",join(own,"release.tar.gz"),"-C",from,"."]);
      const sum=execFileSync("sha256sum",[join(own,"release.tar.gz")],{encoding:"utf8"}).slice(0,64);
      writeFileSync(join(web,"release.json"),JSON.stringify({number,commit:"a".repeat(40),sha256:sha256 ?? sum}));
      rmSync(join(web,"release.json.sig"),{force:true});
      execFileSync("ssh-keygen",["-q","-Y","sign","-n","rattle-trail-release","-f",path(key),join(web,"release.json")],{stdio:"ignore"});
    },
    update() {
      const {status,stderr,stdout}=spawnSync("sh",[script],{encoding:"utf8",env:{PATH:path("bin")+":"+process.env.PATH,
        RELEASES:"https://releases",LIVE_DIR:path("live"),STATE_DIR:path("state"),SIGNERS:path("signers"),TRIES:"2"}});
      return {status,said:stdout+stderr};
    }};
}
/** Nothing was touched. */
function untouched(at) {
  assert.equal(at.live("trail-server"),"server 1");
  assert.equal(at.live("public/game.js"),"page 1");
  assert.deepEqual(at.restarts(),[]);
}

test("a signed release is installed once, and an unchanged API keeps running",{skip},()=>{
  const at=server();
  assert.equal(at.update().status,0,"no release yet");
  untouched(at);
  at.release(101);
  const {status,said}=at.update();
  assert.equal(status,0,said);
  assert.equal(at.live("trail-server"),"server 101");
  assert.equal(at.live("public/game.js"),"page 101");
  assert.equal(at.live("trail-server.prev"),"server 1");
  assert.deepEqual([at.says().number,at.says().state],[101,"live"]);
  assert.equal(at.update().status,0);
  assert.deepEqual(at.restarts(),["restart trail-server"]);
  at.release(201,{"trail-api":"api 2"});
  assert.equal(at.update().status,0);
  assert.deepEqual(at.restarts().slice(1),["restart trail-api","restart trail-server"]);
});

test("a release signed by another key, or changed after signing, is refused",{skip},()=>{
  const at=server();
  at.release(101,{},{key:"other"});
  assert.match(at.update().said,/not signed/);
  untouched(at);
  at.release(101);
  const file=at.path("web/latest/download/release.json");
  writeFileSync(file,readFileSync(file,"utf8").replace("101","102"));
  assert.match(at.update().said,/not signed/);
  untouched(at);
});

test("an older release cannot be played back",{skip},()=>{
  const at=server();
  at.release(101);
  cpSync(at.path("web"),at.path("old"),{recursive:true});
  at.release(201);
  assert.equal(at.update().status,0);
  rmSync(at.path("web"),{recursive:true});
  cpSync(at.path("old"),at.path("web"),{recursive:true});
  assert.match(at.update().said,/not newer/);
  assert.equal(at.live("trail-server"),"server 201");
});

test("a release that is damaged, incomplete, or holds a link is refused",{skip},()=>{
  const at=server();
  at.release(101,{},{sha256:"0".repeat(64)});
  assert.notEqual(at.update().status,0);
  at.release(101,{"trail-api":null});
  assert.match(at.update().said,/no trail-api/);
  at.release(101,{},{link:true});
  assert.match(at.update().said,/link/);
  untouched(at);
  // None of those used the number up.
  at.release(101);
  assert.equal(at.update().status,0);
});

test("an install that cannot be finished is reported",{skip},()=>{
  const at=server();
  at.release(101);
  writeFileSync(at.path("bin/cp"),`#!/bin/sh\ncase "$*" in *trail-server.new) exit 1;; esac\nexec /bin/cp "$@"\n`);
  chmodSync(at.path("bin/cp"),0o755);
  assert.notEqual(at.update().status,0);
  assert.deepEqual([at.says().number,at.says().state],[101,"failed"]);
  untouched(at);
});

test("an unhealthy release is rolled back, and not tried again",{skip},()=>{
  for (const files of [{"trail-server":"bad"},{"trail-api":"bad"},{"trail-api":"api 2","trail-server":"bad"}]) {
    const at=server();
    at.release(101,files);
    assert.equal(at.update().status,1);
    assert.equal(at.live("trail-server"),"server 1");
    assert.equal(at.live("trail-api"),"api 1");
    assert.equal(at.live("public/game.js"),"page 1");
    assert.deepEqual([at.says().number,at.says().state],[101,"rolled back"]);
    const before=at.restarts().length;
    assert.equal(at.update().status,0);
    assert.equal(at.restarts().length,before);
    at.release(201);
    assert.equal(at.update().status,0);
    assert.equal(at.says().state,"live");
  }
});
