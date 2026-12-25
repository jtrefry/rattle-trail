// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The pages about what a player has brought home: a leaf for each vial, for
// each collection, and for those who came along because of one.
import type { FindSet, Legend, Tonic } from "../api.ts";
import { button, make } from "../dom.ts";
import { findPicture } from "../finds.ts";
import { icon } from "../icons.ts";
import type { Book, Leaf } from "./leaf.ts";
import { sketch } from "./ink.ts";
import { strokes, unknown } from "./marks.ts";
import { companion } from "./models.ts";
import { share } from "./words.ts";

export const RARITY=["Common","Uncommon","Rare","Epic","Legendary"];
const count=(value: number)=>Math.floor(value).toLocaleString("en-US");

/** How to tell that a medicine is done. */
const READY: Record<string, string>={
  antivenom:"It is ready when it has stopped looking at you.",
  salve:"It is ready when it keeps the print of your thumb.",
  wrap:"It is ready when you do not want to give it to anybody.",
  breath:"It is ready when you can smell it from the porch, and so can the snakes.",
};

interface Tools {
  book: Book;
  data(): Legend | null;
  /** What somebody has written in the margins of a page. */
  notes(page: string): Map<string, string>;
  /** Ask a companion along, or nobody. */
  call(pet: string): void;
}

/** The bottle, filled as far as there is something to put in it. */
function bottle(tonic: Tonic) {
  const got=tonic.needs.filter(one=>one.have).length, high=tonic.have ? 1 : got/Math.max(1,tonic.needs.length+1), top=54-24*high;
  const svg=strokes(64,"M27 6c3.500-.4 7-.3 10.200 0","M28.500 6.500l.2 14.500L17 47.500c-2 4.500.5 8.300 5 8.500 6.700.3 13.600.3 20.300 0 4.600-.2 6.800-4 4.700-8.400L35.400 21l.1-14.500",
    ...(high ? [`M${17+.46*(47-top)} ${top}c5-2.500 9 2 ${28-.92*(47-top)} -.3`] : []),...(tonic.have ? ["M26 44c1.500-.8 2.300-.3 2 1M35 39c1.300-.6 2-.1 1.800 1M31 49c1.300-.6 2 0 1.700 1"] : []));
  svg.classList.add("bottle");
  return svg;
}

export function setupTreasures({book,data,notes,call}: Tools) {
  const once=(leaves: (data: Legend) => Leaf[])=>()=>{ const known=data(); return known ? leaves(known) : []; };

  book.add("vials",once(({vials})=>(vials ?? []).map(tonic=>{
    const got=tonic.needs.filter(one=>one.have).length;
    return {id:tonic.id,title:tonic.name,group:"Tonics",about:tonic.have ? "It is ready" : share(got,tonic.needs.length)+" things found",
      stamp:()=>bottle(tonic),
      plate:()=>[make("div","frontispiece","",bottle(tonic),make("p","",tonic.have ? "It opens a ring. Take it to the stones on the hill." : "Everything in it comes from somewhere you have been."))],
      words:()=>[make("p","lead",tonic.have ? "Brewed, bottled, and yours. A vial never runs out. "+tonic.effect : "What has to go in. When you have it all, it brews on any cabin stove."),
        make("ul","notes recipe","",...tonic.needs.map(({name,have,hint})=>tonic.have ? make("li","done","",make("strong","","✓ "+name)) :
          make("li",have ? "done" : "missing","",make("strong","",(have ? "✓ " : "")+name),new Text(have ? ". You have it." : ". "+hint))))]};
  })),()=>({note:[...notes("vials").values()]}));

  // Medicines are brewed on the same stove, from much less.
  book.add("vials",once(({pack})=>pack.items.filter(one=>one.kind==="medicine").map(({id,name,text,have,packed})=>({
    id,title:name,group:"Medicines",about:have ? `${have} at hand` : "None at the moment",
    stamp:()=>icon(id),
    plate:()=>[make("div","frontispiece","",icon(id),make("p","",text))],
    words:()=>[make("p","lead",`Any two common finds, and a hot stove in a cabin. ${READY[id] ?? ""}`),
      make("p","",have ? `You have ${have}. ${packed ? packed+" of them in your pack." : "None of them in your pack."}` : "You have none."),
      button("See your pack",()=>book.open("camp","pack"))],
  }))));

  function collection(set: FindSet,{profile:{finds,pets,pet}}: Legend): Leaf {
    const have=set.finds.filter(find=>find.id), owned=pets.includes(set.pet), all=set.finds.length;
    return {id:set.id,title:set.name,about:share(have.length,all)+(owned ? ", and "+set.petName : ""),
      stamp:()=>have[0] ? findPicture(have[0].id!) : unknown(),
      plate:()=>[make("div","finds","",...set.finds.map(({id,name,rarity,hint})=>{
        const many=id ? finds[id] ?? 0 : 0;
        return make("div","find rarity-"+rarity+(id ? "" : " unknown"),"",id ? findPicture(id) : unknown(),
          make("strong","",name ?? "Not found yet"),make("span","",id ? RARITY[rarity]+" · ×"+count(many) : hint));
      }))],
      words:()=>[make("div","sitting small","",owned ? sketch("pet/"+set.pet,420,360,3,()=>companion(set.pet)) : unknown()),
        make("p","lead",owned ? set.petName+" came with the last one, and stayed." : `Find all ${all}, and somebody comes to see who did.`),
        ...(owned ? [button(pet===set.pet ? "Send "+set.petName+" home" : "Ask "+set.petName+" along",()=>call(pet===set.pet ? "" : set.pet),false,pet===set.pet)] : [])]};
  }
  book.add("finds",once(known=>known.goods.sets.map(set=>collection(set,known))),()=>({note:[...notes("treasures").values()]}));
}
