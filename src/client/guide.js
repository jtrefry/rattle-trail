// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// How to play: the page itself, and tips that each appear once, at the
// moment they first matter. Only this browser remembers which were read.
const $=id=>document.getElementById(id);
const STORE="trail-tips";

export const TIPS={
  hiker:["Look for glints","Walk over a glint to put the find in your satchel. It is yours for good once you bank it."],
  snake:["Hunt from cover","Hide in the brush and wait. When a hiker comes close, press Space or tap Bite. Walk over glints to collect finds too."],
  "find-hiker":["In your satchel","Step inside a cabin or reach an east gate to bank it. There is a cabin on each side of the river."],
  "find-snake":["In your satchel","Press Hide in cover, or F at a hollow log, to bank it."],
  nerve:["Your nerve is rising","The longer you go without banking, the more your satchel is worth: up to three times as much."],
  warning:["That rattle is a snake","Look for the coil, and step aside when it strikes."],
  bite:["Snakebite","Each bite costs you nerve. The third ends your run, and only a quarter of your satchel is saved."],
  bank:["Safely banked","These finds are yours for good. Open your journal to see your collections."],
  omen:["A great event","Follow the arrow at the top of the screen. Everybody can join in, and nobody can take your share."],
  rank:["You ranked up","You have a craft point. Spend it in the journal, under Craft. It helps from your next run."],
};

function read() {
  try { return new Set(JSON.parse(localStorage.getItem(STORE)) || []); } catch { return new Set(); }
}
function write(seen) {
  try { localStorage.setItem(STORE,JSON.stringify([...seen])); } catch { /* Shown again next time. */ }
}

export function setupGuide() {
  let seen=read(), showing=false, timer=0, bites=0;
  const waiting=[];

  function next() {
    clearTimeout(timer);
    const id=waiting.shift();
    showing=Boolean(id);
    $("tip").hidden=!id;
    if (!id) return;
    seen.add(id);
    write(seen);
    [$("tip-title").textContent,$("tip-text").textContent]=TIPS[id];
    timer=setTimeout(next,14000);
  }
  function tip(id) {
    if (seen.has(id) || waiting.includes(id)) return;
    waiting.push(id);
    if (!showing) next();
  }
  function stop() {
    waiting.length=0;
    next();
  }

  $("tip-done").onclick=next;
  for (const node of document.querySelectorAll(".how-open")) node.onclick=()=>{
    if ($("menu").open) $("menu").close();
    $("how").showModal();
    $("how").scrollTop=0;
  };
  $("how-done").onclick=()=>$("how").close();
  $("tips-again").onclick=()=>{
    seen=new Set();
    write(seen);
    $("tips-again").textContent="Tips are back on";
    $("tips-again").disabled=true;
  };

  return {
    stop,
    /** A run begins. */
    begin() {
      stop();
      bites=0;
      $("tips-again").textContent="Show the tips again";
      $("tips-again").disabled=false;
    },
    /** News from the trail that a tip may explain. */
    hear(message,role) {
      if (message.type==="find") tip("find-"+role);
      if (message.type==="bank" && !message.lost) tip("bank");
      if (message.type==="omen" || message.type==="rank") tip(message.type);
      if (message.type==="warning" && role==="hiker" && !message.distant) tip("warning");
    },
    /** What the player can see now. */
    watch(you) {
      if (!you.legend || you.finished) return;
      tip(you.role);
      if (you.legend.nerve>=1.25) tip("nerve");
      if (you.role==="hiker" && you.bites>bites) tip("bite");
      bites=you.bites;
    },
  };
}
