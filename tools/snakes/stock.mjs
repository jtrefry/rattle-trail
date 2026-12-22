// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Draw snakes on this computer and add them to the test trail's stock. The
// trail takes its newborns from the stock, at random, and births wait when it
// is empty.
//   npm run snakes           draw 10
//   npm run snakes -- 10000  draw them all, which takes most of a day
//   npm run snakes -- --count  only say how many are ready
//
// DEPLOY_HOST comes from the environment or .env.testnet, as in deploy.sh.
// Stopping early is safe: the next run draws the snakes that were left. Each
// snake is sent as soon as it is drawn, and nothing stays on this computer.
import {spawn} from "node:child_process";
import {createHash} from "node:crypto";
import {existsSync,mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {STAGES,studio} from "./draw.mjs";

const root=fileURLToPath(new URL("../..",import.meta.url));
if (existsSync(join(root,".env.testnet"))) process.loadEnvFile(join(root,".env.testnet"));
const env=process.env, wish=process.argv[2] || "10", only=wish==="--count";

function stop(message) { console.error("Stopped: "+message); process.exit(1); }
if (!env.DEPLOY_HOST) stop("set DEPLOY_HOST in .env.testnet.");
if (!only && !(/^\d+$/.test(wish) && wish>=1 && wish<=10_000)) stop("ask for 1 to 10000 snakes.");

// One connection carries every command.
const line=mkdtempSync(join(tmpdir(),"snakes-"));
process.on("exit",()=>rmSync(line,{recursive:true,force:true}));
process.on("SIGINT",()=>process.exit(130));
function remote(command,input="") {
  return new Promise((resolve,reject)=>{
    const child=spawn("ssh",["-i",env.DEPLOY_KEY || join(env.HOME,".ssh/rattle_linode"),"-o","ControlMaster=auto",
      "-o","ControlPath="+join(line,"ssh"),"-o","ControlPersist=30",env.DEPLOY_HOST,command],
      {stdio:["pipe","pipe","inherit"]});
    const parts=[];
    child.stdout.on("data",part=>parts.push(part));
    child.stdin.on("error",()=>{});
    child.on("error",reject);
    child.on("close",code=>code ? reject(new Error("the server refused: "+Buffer.concat(parts))) : resolve(Buffer.concat(parts)));
    child.stdin.end(input);
  });
}

// The API answers only on the server itself. Its key is read there, and never
// comes to this computer.
async function api(method,path,body) {
  const answer=await remote(`set -eu
key=$(sed -n 's/^API_KEYS=//p' /etc/rattle/trail-api.env | tr -d "\\"'" | cut -d, -f1)
printf 'header = "Authorization: Bearer %s"\\n' "$key" >/dev/shm/stock.$$
trap 'rm -f /dev/shm/stock.$$' EXIT
curl -sS --fail-with-body -K /dev/shm/stock.$$ -X ${method} -H 'Content-Type: application/json' ${body ? "--data-binary @-" : ""} http://127.0.0.1:8082${path}`,
    body ? JSON.stringify(body) : "");
  return JSON.parse(answer);
}

// Named by its contents, as 43 letters of base64url: how the contract writes
// an address, and how Arweave does.
async function keep(file) {
  const hash=createHash("sha256").update(file).digest(), name=hash.toString("base64url");
  await remote(`set -eu
cd /var/lib/rattle-pictures
cat >.new-${name}
echo '${hash.toString("hex")}  .new-${name}' | sha256sum -c --quiet
chmod 644 .new-${name}
mv .new-${name} ./${name}`,file);
  return hash.toString("hex");
}

if (only) {
  console.log((await api("GET","/stock")).ready+" snakes are ready to be born");
  process.exit();
}
const {draw,close}=await studio();
try {
  let done=0, snakes=[];
  while (done<wish) {
    if (!snakes.length) ({snakes}=await api("POST","/stock",{count:Math.min(100,wish-done)}));
    const snake=snakes.shift();
    if (!snake) { console.log("all 10,000 snakes have been drawn"); break; }
    const files=[];
    for (const stage of STAGES) files.push(await draw(snake,stage));
    const pictures=await Promise.all(files.map(keep));
    await api("PUT","/stock/"+snake.id,{pictures});
    console.log(`${++done} of ${wish}: ${snake.palette} ${snake.pattern}${snake.rare && ", rare: "+snake.rare}`);
  }
} finally {
  await close();
}
console.log((await api("GET","/stock")).ready+" snakes are ready to be born");
