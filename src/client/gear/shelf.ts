// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Nicer versions of what goes in a pack, in the journal. Each is a picture of
// the thing itself, as everybody else will see it.
import type { Legend, Version } from "../api.ts";
import { button, make } from "../dom.ts";
import { takePicture } from "../finds.ts";
import { lying } from "./alone.ts";
import { pictured } from "./stuff.ts";

/** The order that things are put on in. */
const ORDER=["mask","tank","canteen","coat","sunshade","lamp","rope","case","jar","satchel"];
const PLAIN: Record<string, [name: string, text: string]>={
  mask:["Plain mask","Everybody in it sounds like the sea."],
  tank:["Plain tanks","Full of the ordinary kind of air."],
  canteen:["Plain canteen","It has been up more hills than you have."],
  coat:["Plain coat","The color of a very calm bear."],
  sunshade:["Plain sunshade","Do not call it an umbrella. It minds."],
  lamp:["Plain lamp","It has never once asked where you are going."],
  rope:["Plain rope","Long enough. Nobody has ever measured it."],
  case:["Plain case","The leaf is there so that you know it is serious."],
  jar:["Plain jar","It held pickles once. Nothing has complained."],
  satchel:["Plain pack","It knows the shape of your back."],
};

/** A picture that is taken again once its paint is here. */
function picture(item: string,look: string) {
  const take=()=>takePicture(`gear-${item}-${look}`,()=>lying(item,look),192);
  const frame=make("div","shown");
  void pictured().then(()=>frame.replaceChildren(take()));
  return frame;
}

export function versions({versions,rank,profile}: Legend,act: (what: string,id: string) => void): HTMLElement[] {
  if (!versions?.length) return [];
  const card=(name: string,text: string,item: string,look: string,worn: boolean,press: HTMLElement)=>
    make("div","version"+(worn ? " worn" : ""),"",picture(item,look),make("strong","",name),make("span","",text),press);
  const offer=({id,item,name,text,have,worn,price,rank: from}: Version)=>card(name,text,item,id,worn,
    have ? button(worn ? "Using" : "Use",()=>act("wear",id),false,worn)
      : button(rank<(from ?? 0) ? "Rank "+from : (price ?? 0).toLocaleString()+" amber",()=>act("buy",id),rank<(from ?? 0) || profile.amber<(price ?? 0)));
  return [
    make("p","","You have "+profile.amber.toLocaleString()+" amber."),
    make("p","","These do what the plain ones do, and look better at it. The air inside is the same air. Some are not for sale: somebody left them out there."),
    ...ORDER.map(item=>{
      const all=versions.filter(one=>one.item===item), used=all.find(one=>one.worn);
      const [name,text]=PLAIN[item] ?? [item,""], plain=card(name,text,item,"",!used,
        button(used ? "Use" : "Using",()=>{ if (used) act("wear",used.id); },false,!used));
      return make("section","versions","",plain,...all.map(offer));
    }),
  ];
}
