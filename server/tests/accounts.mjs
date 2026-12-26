// SPDX-License-Identifier: MIT

// Accounts, passkeys, and choosing a snake, against a running trail and API.
// connected.mjs runs this. The devices here are made of software, and sign as
// real ones do.
import assert from "node:assert/strict";
import {createHash,generateKeyPairSync,randomBytes,sign} from "node:crypto";

const hash=data=>createHash("sha256").update(data).digest();
const length=data=>Buffer.from([data.length>>8,data.length&255]);

/** A phone or laptop with one passkey. */
export function device(origin,site=new URL(origin).hostname) {
  const {privateKey,publicKey}=generateKeyPairSync("ec",{namedCurve:"P-256"});
  const {x,y}=publicKey.export({format:"jwk"}), id=randomBytes(20);
  const client=(type,challenge)=>Buffer.from(JSON.stringify({type,challenge,origin,crossOrigin:false}));
  const facts=(flags,more=[])=>Buffer.concat([hash(site),Buffer.from([flags,0,0,0,0]),...more]);
  return {
    id:id.toString("base64url"),
    create({challenge},flags=0x45) {
      const key=Buffer.concat([Buffer.from("a5010203262001215820","hex"),Buffer.from(x,"base64url"),
        Buffer.from("225820","hex"),Buffer.from(y,"base64url")]);
      return {clientData:client("webauthn.create",challenge).toString("base64url"),
        authenticatorData:facts(flags,[Buffer.alloc(16),length(id),id,key]).toString("base64url")};
    },
    use({challenge},flags=0x05) {
      const data=client("webauthn.get",challenge), seen=facts(flags);
      return {id:this.id,clientData:data.toString("base64url"),authenticatorData:seen.toString("base64url"),
        signature:sign("sha256",Buffer.concat([seen,hash(data)]),privateKey).toString("base64url")};
    },
  };
}

/** One browser, with its own cookie. */
function browser(url) {
  return {
    cookie:"",
    async call(path,body,method=body ? "POST" : "GET") {
      const response=await fetch(url+path,{method,headers:{Cookie:this.cookie,"Content-Type":"application/json"},
        body:body && JSON.stringify(body)});
      const set=response.headers.get("Set-Cookie");
      if (set) { this.cookie=set.split(";")[0]; this.age=Number(set.match(/Max-Age=(\d+)/)[1]); }
      return {status:response.status,body:await response.json()};
    },
    async ok(...what) {
      const {status,body}=await this.call(...what);
      assert.equal(status,200,what[0]+" "+JSON.stringify(body));
      return body;
    },
    ask(kind) { return this.ok("/passkeys/challenge",{for:kind}); },
    async guest() { await this.ok("/session",undefined,"POST"); return this; },
    /** Make the first passkey, as the page does before the trail. */
    async keep(origin) {
      await this.ok("/passkeys",device(origin).create(await this.ask("create")));
      return this;
    },
    /** The account, read from the cookie. */
    get account() { return Buffer.from(this.cookie.split("=")[1].split(".")[1],"hex").toString().split(":")[0]; },
    join(role,snakeId) {
      const socket=new WebSocket(url.replace(/^http/,"ws")+"/ws",{headers:{Cookie:this.cookie}});
      return new Promise((resolve,reject)=>{
        setTimeout(()=>reject(new Error("no answer to join")),15000).unref();
        socket.onerror=()=>reject(new Error("socket refused"));
        socket.onopen=()=>socket.send(JSON.stringify({type:"join",role,name:"Impostor",start:0,snakeId}));
        socket.onmessage=({data})=>{
          const said=JSON.parse(data);
          if (said.type==="error" || said.type==="view") resolve({...said,socket});
        };
      });
    },
  };
}

/** `claim(account)` gives an account one more snake, and returns its id. */
export async function testAccounts(url,origin,claim) {
  const phone=device(origin), laptop=device(origin);
  const home=await browser(url).guest();
  assert.equal(home.age,400*86400);
  const start=await home.ok("/me");
  assert.match(start.username,/^[A-Z][a-z]+[A-Z][a-z]+\d{4}$/);
  assert.deepEqual(start.passkeys,[]);

  // Usernames.
  assert.equal((await home.ok("/me/username",{username:"Snake_Fan"},"PUT")).username,"Snake_Fan");
  const other=await browser(url).guest();
  assert.equal((await other.call("/me/username",{username:"snake_fan"},"PUT")).status,409);
  assert.equal((await other.call("/me/username",{username:"ann@example.com"},"PUT")).status,400);
  console.log("usernames are unique, and an email address is refused");

  // A guest cannot sign out, since nothing could open the account again.
  assert.equal((await home.call("/sign-out",{})).status,409);

  // The first passkey ends any copy of the guest's cookie.
  const copy=browser(url);
  copy.cookie=home.cookie;
  const asked=await home.ask("create"), answer=phone.create(asked);
  for (const wrong of [device("https://evil.example").create(asked),device(origin,"evil.example").create(asked),
    phone.create(asked,0x41),phone.create(await other.ask("create"))])
    assert.equal((await home.call("/passkeys",wrong)).status,400);
  const saved=await home.ok("/passkeys",answer);
  assert.equal(home.age,30*86400);
  assert.deepEqual(saved.passkeys,[{id:phone.id,backedUp:false}]);
  assert.equal((await home.call("/passkeys",answer)).status,400,"a used answer");
  assert.equal((await copy.call("/me")).status,401);
  console.log("a passkey is saved, and a copied guest cookie stops working");

  // Another device signs in with it.
  const away=browser(url);
  const question=await away.ask("sign-in"), signed=phone.use(question);
  const {signature}=phone.use(await away.ask("sign-in"));
  assert.equal((await away.call("/passkeys/sign-in",{...signed,signature})).status,400);
  assert.equal((await away.call("/passkeys/sign-in",{...laptop.use(question)})).status,404);
  assert.equal(away.cookie,"");
  const opened=await away.ok("/passkeys/sign-in",signed);
  assert.equal(opened.username,"Snake_Fan");
  assert.equal(away.account,home.account);
  assert.equal((await browser(url).call("/passkeys/sign-in",signed)).status,400,"a replayed sign-in");
  console.log("another device signs in, and a replayed sign-in is refused");

  // Changing passkeys takes more than a cookie.
  assert.equal((await away.call("/passkeys",laptop.create(await away.ask("create")))).status,403);
  assert.equal((await away.call("/passkeys",{...laptop.create(await away.ask("create")),pass:other.cookie})).status,403);
  const second=await away.ok("/passkeys",{...laptop.create(await away.ask("create"),0x5d),pass:opened.pass});
  assert.deepEqual(second.passkeys.map(passkey=>passkey.backedUp),[false,true]);
  assert.equal((await away.call("/passkeys/remove",{id:phone.id,pass:opened.pass})).status,403,"a used pass");
  assert.equal((await other.call("/passkeys",phone.create(await other.ask("create")))).status,409);
  assert.equal((await other.call("/passkeys/confirm",phone.use(await other.ask("confirm")))).status,403);
  console.log("a cookie alone cannot add or remove a passkey");

  // Snakes: the player's own, by choice, or the standard one.
  const mine=[await claim(home.account),await claim(home.account)], theirs=await claim(other.account);
  assert.deepEqual((await home.ok("/account")).collection.map(snake=>snake.id),mine.toReversed());
  for (const id of mine) {
    const {type,you,socket}=await home.join("snake",id);
    assert.equal(type,"view");
    assert.equal(you.name,"Snake_Fan","the account names the player, not the page");
    assert.equal(you.snake.id,id);
    socket.close();
  }
  for (const id of [theirs,"999999","../stock"]) assert.equal((await home.join("snake",id)).type,"error",id);
  const plain=await home.join("snake","local");
  assert.equal(plain.you.snake.id,"local");
  console.log("a player chooses among their own snakes, or takes the standard one");

  // On the trail, a hiker becomes one of their own snakes, and nobody else's.
  const walkOut=async who=>{
    const {type,you,socket}=await who.join("hiker"), said=[];
    assert.equal(type,"view");
    socket.onmessage=({data})=>said.push(JSON.parse(data));
    const hear=async(what,check)=>{
      for (let i=0;i<100;i++) {
        const found=said.find(check);
        if (found) return found;
        await new Promise(resolve=>setTimeout(resolve,50));
      }
      throw new Error("never heard "+what);
    };
    const morph=(role,snakeId)=>socket.send(JSON.stringify({type:"morph",role,snakeId}));
    // Snakes are barred from the trailheads.
    morph("snake","");
    await hear("the rule about gates",({message})=>message?.startsWith("Snakes are not allowed"));
    let here=you;
    for (let i=0;i<200 && here.x<-98;i++) {
      socket.send(JSON.stringify({type:"move",x:here.x+1,z:10}));
      await new Promise(resolve=>setTimeout(resolve,70));
      here=said.findLast(({type})=>type==="view")?.you ?? here;
    }
    assert.ok(here.x>=-98,"walked out, to "+here.x);
    await new Promise(resolve=>setTimeout(resolve,300));
    return {socket,said,hear,morph,here:said.findLast(({type})=>type==="view").you};
  };
  const visitor=await browser(url).guest(), refused=await visitor.join("hiker");
  assert.equal(refused.type,"error");
  assert.match(refused.message,/passkey/);
  refused.socket.close();
  console.log("a guest cannot enter the trail without a passkey");
  const newcomer=await walkOut(await visitor.keep(origin));
  newcomer.morph("snake","");
  await newcomer.hear("a refusal",({message})=>message?.startsWith("Claim a newborn first"));
  assert.ok(newcomer.said.every(({type,you})=>type!=="view" || you.role==="hiker"));
  newcomer.socket.close();
  console.log("a player with no snake cannot become one");
  const hiker=await walkOut(away), {said,hear,morph,here}=hiker;
  morph("snake",theirs);
  await hear("a refusal",({message})=>message?.startsWith("That snake could not be loaded"));
  assert.ok(said.every(({type,you})=>type!=="view" || you.role==="hiker"));
  morph("snake",mine[0]);
  const {you:changed}=await hear("a change",({type,you})=>type==="view" && you.role==="snake");
  assert.equal(changed.snake.id,mine[0]);
  assert.deepEqual([changed.x,changed.z],[here.x,here.z]);
  hiker.socket.close();
  console.log("a hiker becomes their own snake in place, and nobody else's");

  // The leaderboard names players, and never their accounts.
  const boards=await home.ok("/leaders");
  assert.deepEqual(boards.you,{hiker:0,snake:0});
  assert.deepEqual(boards.hikers.map(({points,mine})=>[points,mine]),[[120,false]]);
  assert.deepEqual(boards.snakes,[]);
  assert.ok(boards.hikers.every(row=>Object.keys(row).toSorted().join()==="mine,name,points"));
  assert.equal((await browser(url).call("/leaders")).status,401);
  console.log("the leaderboard shows names and points only");

  // A lost phone: remove it, and everything it had open closes.
  const {socket}=await home.join("snake","local");
  const dropped=new Promise((resolve,reject)=>{
    socket.onclose=({code,reason})=>resolve([code,reason]);
    setTimeout(()=>reject(new Error("the lost phone is still connected")),15000).unref();
  });
  const {pass}=await away.ok("/passkeys/confirm",laptop.use(await away.ask("confirm"),0x1d));
  await away.ok("/passkeys/remove",{id:phone.id,pass});
  assert.deepEqual(await dropped,[4001,"signed out"]);
  assert.equal((await home.call("/me")).status,401);
  assert.equal((await away.ok("/me")).passkeys.length,1);
  assert.equal((await home.call("/passkeys/sign-in",phone.use(await home.ask("sign-in")))).status,404);
  console.log("a removed passkey signs its devices out for good");

  const old=away.cookie;
  await away.ok("/sign-out",{everywhere:true});
  away.cookie=old;
  assert.equal((await away.call("/me")).status,401);
  await away.ok("/passkeys/sign-in",laptop.use(await away.ask("sign-in"),0x1d));
  assert.equal((await away.ok("/account")).collection.length,2);
  console.log("signing out everywhere works, and a passkey opens the account again");

  // Another site's page cannot act for the player.
  const forged=await fetch(url+"/sign-out",{method:"POST",body:'{"everywhere":true}',
    headers:{Cookie:away.cookie,"Content-Type":"application/json",Origin:"https://evil.example"}});
  assert.equal(forged.status,403);
  console.log("another site cannot act for a player");
  return {device:laptop,account:away.account};
}
