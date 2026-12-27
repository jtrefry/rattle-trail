// SPDX-License-Identifier: MIT

// Crowds a practice trail and reports how long each player waits to see
// their own step.
//   node server/tests/load.mjs http://127.0.0.1:8787 [players] [seconds] [worlds]
// With a list of far worlds, such as vesper,thaw, the players spread out over
// those. The server must run with WORLDS=on, or with WORLDS=all for those that
// are not ready.
const [base="http://127.0.0.1:8787",players="50",seconds="12",worlds=""]=process.argv.slice(2);
const far=worlds ? worlds.split(",") : [];
const waits=[];
let bytes=0, views=0, sent=0, lost=0, measuring=false;

async function enter(n) {
  const signed=await fetch(base+"/session",{method:"POST"});
  if (!signed.ok) throw new Error("sign-in answered "+signed.status);
  const cookie=signed.headers.get("Set-Cookie").split(";")[0];
  const socket=new WebSocket(base.replace(/^http/,"ws")+"/ws",{headers:{Cookie:cookie}});
  let you=null, asked=0;
  socket.onmessage=event=>{
    if (measuring) { bytes+=event.data.length; views++; }
    const data=JSON.parse(event.data);
    if (data.type!=="view") return;
    you=data.you;
    if (asked) { if (measuring) waits.push(performance.now()-asked); asked=0; }
  };
  socket.onclose=()=>{ lost++; };
  await new Promise((resolve,reject)=>{ socket.onopen=resolve; socket.onerror=()=>reject(new Error("no socket")); });
  socket.send(JSON.stringify({type:"join",role:n%2 && !far.length ? "snake" : "hiker",name:"P"+n,start:far.length ? 1 : n%3,snakeId:"local"}));
  const say=message=>socket.send(JSON.stringify(message));
  // To a far world by way of the empty one, whose ring leads to all of them.
  const rings=far.length ? [{x:-114,z:45,to:"gray"},{x:3000,z:-3,to:far[n%far.length]}] : [];
  const arrived=()=>!rings.length;
  let heading=n;
  const timer=setInterval(()=>{
    if (!you || socket.readyState!==1) return;
    const ring=rings[0];
    if (ring) {
      if (you.there?.id===ring.to) return void rings.shift();
      const x=ring.x-you.x, z=ring.z-you.z, away=Math.hypot(x,z);
      if (away<.3) return say({type:"ring",to:ring.to});
      const step=Math.min(1,.55/away);
      return say({type:"move",x:you.x+x*step,z:you.z+z*step});
    }
    if (Math.random()<.03) heading=Math.random()*7;
    if (measuring && !asked) asked=performance.now();
    if (measuring) sent++;
    socket.send(JSON.stringify({type:"move",x:you.x+Math.cos(heading),z:you.z+Math.sin(heading)}));
  },100);
  return {arrived,go() { clearInterval(timer); socket.onclose=null; socket.close(); }};
}

const crowd=[];
for (let n=0;n<Number(players);n++) crowd.push(await enter(n));
for (let wait=0;wait<60 && !crowd.every(one=>one.arrived());wait++) await new Promise(resolve=>setTimeout(resolve,1000));
const strays=crowd.filter(one=>!one.arrived()).length;
if (strays) throw new Error(strays+" players never got there");
await new Promise(resolve=>setTimeout(resolve,2000));
measuring=true;
await new Promise(resolve=>setTimeout(resolve,Number(seconds)*1000));
measuring=false;
waits.sort((a,b)=>a-b);
const at=q=>waits.length ? waits[Math.min(waits.length-1,Math.floor(waits.length*q))].toFixed(1) : "none";
console.log(JSON.stringify({players:Number(players),steps:sent,median:at(.5),p95:at(.95),p99:at(.99),
  viewsPerSecond:Math.round(views/seconds),kilobytesPerSecond:Math.round(bytes/1024/seconds),lost}));
for (const {go} of crowd) go();
setTimeout(()=>process.exit(0),200);
