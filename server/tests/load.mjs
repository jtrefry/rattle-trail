// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Crowds a practice trail and reports how long each player waits to see
// their own step.
//   node server/tests/load.mjs http://127.0.0.1:8787 [players] [seconds]
const [base="http://127.0.0.1:8787",players="50",seconds="12"]=process.argv.slice(2);
const waits=[];
let bytes=0, views=0, sent=0, lost=0, measuring=false;

async function enter(n) {
  const wallet="0x"+(n+4096).toString(16).padStart(40,"0");
  const signed=await fetch(base+"/session",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({wallet})});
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
  socket.send(JSON.stringify({type:"join",role:n%2 ? "snake" : "hiker",name:"P"+n,start:n%3,snakeId:"local"}));
  let heading=n;
  const timer=setInterval(()=>{
    if (!you || socket.readyState!==1) return;
    if (Math.random()<.03) heading=Math.random()*7;
    if (measuring && !asked) asked=performance.now();
    if (measuring) sent++;
    socket.send(JSON.stringify({type:"move",x:you.x+Math.cos(heading),z:you.z+Math.sin(heading)}));
  },100);
  return ()=>{ clearInterval(timer); socket.onclose=null; socket.close(); };
}

const leave=[];
for (let n=0;n<Number(players);n++) leave.push(await enter(n));
await new Promise(resolve=>setTimeout(resolve,2000));
measuring=true;
await new Promise(resolve=>setTimeout(resolve,Number(seconds)*1000));
measuring=false;
waits.sort((a,b)=>a-b);
const at=q=>waits.length ? waits[Math.min(waits.length-1,Math.floor(waits.length*q))].toFixed(1) : "none";
console.log(JSON.stringify({players:Number(players),steps:sent,median:at(.5),p95:at(.95),p99:at(.99),
  viewsPerSecond:Math.round(views/seconds),kilobytesPerSecond:Math.round(bytes/1024/seconds),lost}));
for (const go of leave) go();
setTimeout(()=>process.exit(0),200);
