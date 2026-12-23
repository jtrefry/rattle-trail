// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { distinction } from "../reputation.ts";
import type { Life, Offer, SwapAct, Swapped } from "./api.ts";
import type { Ids } from "./page.ts";

interface SwapOptions {
  /** The id of the chosen snake. */
  selection(): string | undefined;
  record(id: string | null | undefined): Life | undefined;
  /** Load the collection again, and choose a snake. */
  refresh(select: string | undefined): Promise<unknown>;
}

const $=<K extends keyof Ids>(id: K)=>document.getElementById(id) as Ids[K];
function element<T extends keyof HTMLElementTagNameMap>(tag: T,text?: string | number): HTMLElementTagNameMap[T] {
  const el=document.createElement(tag);
  if (text!=null) el.textContent=text as string;
  return el;
}

function medal(label: string) {
  const span=element("span");
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 26 30");
  svg.setAttribute("aria-hidden","true");
  const path=document.createElementNS(svg.namespaceURI,"path");
  const symbol=/bond|kin/i.test(label) ? "M12 10l-5 5 5 5 5-5-5-5 M16 10l5 5-5 5" :
    /hunt/i.test(label) ? "M8 20l10-10m-8 0h8v8M8 15v5h5" :
    /keeper/i.test(label) ? "M7 20V10h12v10M13 10v10M7 13h12" :
    "M7 10l3 10 3-7 3 7 3-10";
  path.setAttribute("d","M13 1L24 8v14l-11 7L2 22V8Z "+symbol);
  svg.append(path);
  span.append(svg,label);
  return span;
}

export function showMarks(life: Life | null | undefined) {
  const strip=$("portrait-marks");
  strip.hidden=!life?.marks.length;
  strip.replaceChildren();
  if (strip.hidden) return;
  for (const label of life!.marks) {
    const stamp=medal(label);
    stamp.title=label;
    stamp.setAttribute("aria-label",label);
    stamp.lastChild!.remove();
    strip.append(stamp);
  }
}

const date=new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric"});
export function inspect(record: Life) {
  $("life-identity").textContent="Trail record · "+record.id.slice(-8);
  $("life-name").textContent=record.name;
  $("life-style").textContent=[distinction(record),record.best ? "Best #"+record.best : "Unranked",
    record.trades+" swap"+(record.trades===1 ? "" : "s")].join("  ·  ");
  const totals=$("life-totals");
  totals.replaceChildren();
  for (const [label,value] of [["Bites",record.bites],["Stops",record.stops],["Hunts",record.hunts],["Bonds",record.bonds]] as const) {
    const pair=element("div");
    pair.append(element("dt",label),element("dd",value));
    totals.append(pair);
  }
  $("life-marks").replaceChildren(...record.marks.map(medal));
  if (!record.marks.length) $("life-marks").textContent="Earn a mark with a first credited bite, hunt or bond.";
  const log=$("life-log");
  log.replaceChildren();
  const events=[...record.history].reverse();
  if (record.bornAt) events.push({at:record.bornAt,label:"Hatched"});
  for (const {at,label} of events) {
    const row=element("li");
    row.append(element("time",date.format(at)),label);
    log.append(row);
  }
  log.scrollTop=0;
  $("life").showModal();
}

export function setupSwaps({selection,record,refresh}: SwapOptions) {
  const panel=$("swap-panel"), message=$("swap-message");
  let busy=false;
  function action(text: string,handler: () => unknown,style="") {
    const button=element("button",text);
    button.className=style;
    button.onclick=handler;
    panel.append(button);
  }
  function show(label: string,life: Life | null | undefined) {
    if (!life) return;
    panel.append(element("label",label));
    action(life.name+" · View history →",()=>inspect(life),"inspect");
  }
  function draw(offer: Offer | null | undefined) {
    panel.replaceChildren();
    const chosen=record(offer?.outgoing || selection());
    if (!offer) {
      if (chosen) {
        show("Your selection",chosen);
        action("Create a swap code",()=>request({action:"create",id:chosen.id}),"primary");
      } else {
        panel.append(element("p","Select an owned snake at camp to start a swap."));
        return;
      }
      const input=element("input");
      input.id="invite-code";
      input.autocomplete="off";
      input.maxLength=16;
      const label=element("label","Have a code from another player?");
      label.htmlFor=input.id;
      panel.append(label,input);
      action("Review their offer",()=>request({action:"inspect",code:input.value.trim()}));
      return;
    }
    const {code,incoming,outgoing,mine}=offer;
    show("You give",chosen);
    show("You receive",incoming);
    if (!incoming) {
      const input=element("input");
      input.readOnly=true;
      input.value=code!;
      input.setAttribute("aria-label","Swap code");
      input.onclick=()=>input.select();
      panel.append(element("p","Share this code with the other player. Refresh here to review their reply."),input);
    } else if (!outgoing && chosen) {
      action("Approve this pair and send reply",()=>request({action:"reply",code,id:chosen.id,want:incoming.id}),"primary");
    } else if (mine) {
      action("Confirm and exchange snakes",()=>request({action:"confirm",code,id:outgoing,want:incoming.id}),"primary");
    } else panel.append(element("p","Waiting for the other player to confirm. Refresh to see the result."));
    panel.append(element("p","Expires at "+new Date(offer.expires!).toLocaleTimeString("en-US")));
    if (outgoing) action("Cancel swap",()=>request({action:"cancel",code}));
  }
  async function request(data: SwapAct) {
    if (busy) return;
    busy=true;
    message.textContent="";
    try {
      const response=await fetch("/practice-swap",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
      const result: Swapped & {error?: string}=await response.json();
      if (!response.ok || result.offer?.error) throw Error(result.error || result.offer?.error || "Refresh to check this swap.");
      if (data.action==="status" || result.complete) {
        const before=selection();
        await refresh(result.received || before);
        if (result.complete || (before && before!==selection())) {
          panel.replaceChildren(element("p","Collection updated. Return to camp to inspect your snakes."));
          return;
        }
      }
      draw(result.offer);
    } catch (error) {
      message.textContent=(error as Error).message;
    } finally {
      busy=false;
    }
  }
  const update=()=>request({action:"status"});
  $("swap-refresh").onclick=update;
  $("swap-button").onclick=()=>{
    panel.replaceChildren();
    $("swap").showModal();
    update();
  };
}
