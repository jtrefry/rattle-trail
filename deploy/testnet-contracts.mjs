// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Replace the test trail's contracts. It tests them, deploys a new collection
// to Base Sepolia, backs up the test records, clears the old snakes, and
// points the test trail at the new contracts.
//   npm run contracts:testnet
//
// Settings come from the environment or from .env.testnet, which git ignores:
//   DEPLOYER_KEY  a wallet used for nothing else, with a little test ETH
//   TREASURY      the wallet that receives the test fees
//   DEPLOY_HOST   the test server, as in deploy.sh
//
// It stops before doing anything if any part of this is the real network.
import {spawnSync} from "node:child_process";
import {existsSync,mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {keccak_256} from "@noble/hashes/sha3";

const CHAIN="84532";
const FOUNDRY="ghcr.io/foundry-rs/foundry:v1.11.0@sha256:73cea6c040a2389ba81024b192450226be495638e390d3aa1a943c69b4d94610";
const root=fileURLToPath(new URL("..",import.meta.url));
if (existsSync(join(root,".env.testnet"))) process.loadEnvFile(join(root,".env.testnet"));
const env=process.env;
const site=env.SITE || "https://testnet.rattletrail.com";
const rpc=env.TEST_RPC_URL || "https://sepolia.base.org";
// Set to rehearse against a local chain and server. It skips git and SSH.
const rehearsal=env.REHEARSE==="1";

function stop(message) { console.error("Stopped: "+message); process.exit(1); }
function need(name,pattern) {
  if (!pattern.test(env[name] || "")) stop(`set ${name} in .env.testnet.`);
  return env[name];
}
function run(command,args,options={}) {
  const done=spawnSync(command,args,{cwd:root,stdio:["ignore","inherit","inherit"],...options});
  if (done.status!==0) stop(`${options.name || command} failed.`);
  return done.stdout?.toString() || "";
}
async function call(method,...params) {
  const response=await fetch(rpc,{method:"POST",headers:{"Content-Type":"application/json","User-Agent":"curl/8"},
    body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})});
  const {result,error}=await response.json();
  if (error) throw new Error(`${method}: ${error.message}`);
  return result;
}
const selector=signature=>"0x"+Buffer.from(keccak_256(signature)).toString("hex").slice(0,8);
const view=(to,signature)=>call("eth_call",{to,data:selector(signature)},"latest");
const address=word=>"0x"+word.slice(-40);
function string(data) {
  const bytes=Buffer.from(data.slice(2),"hex"), length=Number(BigInt("0x"+bytes.subarray(32,64).toString("hex")));
  return bytes.subarray(64,64+length).toString();
}
const settings=async()=>(await fetch(site+"/config")).json();

// ---- Everything here must be the test network ----

const key=need("DEPLOYER_KEY",/^(0x)?[0-9a-f]{64}$/i), treasury=need("TREASURY",/^0x[0-9a-f]{40}$/i);
const host=rehearsal ? "" : need("DEPLOY_HOST",/./);
const before=await settings();
if (before.env!=="test" || before.chainId!==CHAIN) stop(`${site} is not a test trail.`);
if (BigInt(await call("eth_chainId"))!==BigInt(CHAIN)) stop(`${rpc} is not Base Sepolia.`);
const signer=before.snakeSigner;
if (!/^0x[0-9a-f]{40}$/.test(signer || "")) stop("the test trail has no CLAIM_SIGNER_KEY, or runs an older server.");
if (!rehearsal) {
  const git=(...args)=>run("git",args,{stdio:["ignore","pipe","inherit"]}).trim();
  git("fetch","--quiet","origin","main");
  if (git("rev-parse","HEAD")!==git("rev-parse","origin/main") || git("status","--porcelain","--untracked-files=no"))
    stop("deploy from an up to date main, with no changes.");
}
const old=before.snake ? string(await view(before.snake,"name()")) : "";
const collection="Rattle Trail Test "+(Number(old.match(/\d+$/)?.[0] || 0)+1);

// ---- Test and deploy ----

const work=mkdtempSync(join(tmpdir(),"contracts-"));
process.on("exit",()=>rmSync(work,{recursive:true,force:true}));
// In the container, so everyone deploys the same bytes. The key goes in the
// environment, where other users of this machine cannot list it.
const forge=(...args)=>run("docker",["run","--rm","--network","host","--user",`${process.getuid()}:${process.getgid()}`,
  "-e","HOME=/tmp","-e","DEPLOYER_KEY","-e","TREASURY","-e","SIGNER","-e","COLLECTION","-e","PICTURES",
  "-v",`${root}:/repo:ro`,"-v",`${work}:/tmp/rattle-trail`,"-w","/repo","--entrypoint","forge",FOUNDRY,...args],
  {name:"forge "+args[0],env:{...env,DEPLOYER_KEY:key.startsWith("0x") ? key : "0x"+key,TREASURY:treasury,SIGNER:signer,COLLECTION:collection,PICTURES:pictures}});
const pictures=site+"/pictures/";
console.log("testing the contracts");
forge("test");
console.log(`deploying ${collection}`);
forge("script","deploy/Testnet.s.sol:Testnet","--rpc-url",env.FORGE_RPC_URL || rpc,"--broadcast","--slow");
const sent=JSON.parse(readFileSync(join(work,`broadcast/Testnet.s.sol/${CHAIN}/run-latest.json`),"utf8")).transactions;
const made=name=>sent.find(tx=>tx.contractName===name && tx.transactionType==="CREATE").contractAddress.toLowerCase();
const [snakes,play,art]=["RattleSnakes","RattlePlay","SnakeArt"].map(made);
if (string(await view(snakes,"name()"))!==collection || address(await view(snakes,"signer()"))!==signer
  || address(await view(snakes,"treasury()"))!==treasury.toLowerCase() || address(await view(snakes,"art()"))!==art
  || address(await view(play,"treasury()"))!==treasury.toLowerCase()
  || string(await view(art,"base()"))!==pictures)
  stop("the new contracts do not answer as expected. The trail still uses the old ones.");
console.log(`snakes ${snakes}\nplay   ${play}`);
if (rehearsal) process.exit(0);

// ---- Point the trail at them ----

const script=`set -eu
umask 077
snakes=${snakes} play=${play}
env=/etc/rattle/trail-server.env
records=/var/lib/private
cp -p $env $env.prev
systemctl stop trail-server trail-api
undo() {
  echo "failed: putting the old records and contracts back" >&2
  systemctl stop trail-server trail-api
  cp -p $env.prev $env
  if [ -f /tmp/before-contracts.tar ]; then
    rm -rf $records/rattle-trail $records/rattle-trail-api
    tar -xpf /tmp/before-contracts.tar -C $records
  fi
  systemctl start trail-api trail-server
}
rm -f /tmp/before-contracts.tar
trap undo EXIT
/opt/rattle/backup.sh
tar -cpf /tmp/before-contracts.tar -C $records rattle-trail rattle-trail-api
python3 -I - $records/rattle-trail-api $records/rattle-trail <<'CLEAR'
${readFileSync(join(root,"deploy/clear-snakes.py"),"utf8")}
CLEAR
kept=$(grep -vE '^(SNAKE|PLAY)_CONTRACT=' $env || true)
printf '%s\\nSNAKE_CONTRACT=%s\\nPLAY_CONTRACT=%s\\n' "$kept" "$snakes" "$play" >$env
systemctl start trail-api trail-server
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fs http://127.0.0.1:8080/config | grep -q "$snakes"; then
    trap - EXIT
    rm -f /tmp/before-contracts.tar
    echo "the trail uses the new contracts"
    exit 0
  fi
  sleep 1
done
exit 1
`;
const sshKey=env.DEPLOY_KEY || join(env.HOME,".ssh/rattle_linode");
run("ssh",["-i",sshKey,host,"sh -s"],{name:"the switch on the server",input:script,stdio:["pipe","inherit","inherit"]});
const after=await settings();
if (after.snake.toLowerCase()!==snakes || after.play.toLowerCase()!==play) stop(`${site} does not show the new contracts.`);
console.log(`${collection} is live on ${site}. Its trail is empty until you draw snakes: npm run snakes`);
