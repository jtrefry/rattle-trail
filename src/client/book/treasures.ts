// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The pages about what a player has brought home: a leaf for each vial, for
// each collection, and for those who came along because of one.
import type { FindSet, Legend, Tonic } from "../api.ts";
import { button, make } from "../dom.ts";
import { drawing, ofTheDay } from "./drawings.ts";
import type { Book, Leaf } from "./leaf.ts";
import { unknown } from "./marks.ts";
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

/** The vial, or a sketch of the glass while there is nothing in it. */
const vial=(tonic: Tonic | undefined,wide: number,high: number)=>drawing(tonic?.have ? "vial-"+tonic.id : "vial-empty",wide,high);

export function setupTreasures({book,data,notes,call}: Tools) {
  const once=(leaves: (data: Legend) => Leaf[])=>()=>{ const known=data(); return known ? leaves(known) : []; };

  book.add("vials",once(({vials})=>(vials ?? []).map(tonic=>{
    const got=tonic.needs.filter(one=>one.have).length;
    return {id:tonic.id,title:tonic.name,group:"Tonics",about:tonic.have ? "It is ready" : share(got,tonic.needs.length)+" things found",
      stamp:()=>vial(tonic,108,95),
      plate:()=>[make("div","frontispiece","",vial(tonic,480,420),make("p","",tonic.have ? "It opens a ring. Take it to the stones on the hill." : "Everything in it comes from somewhere you have been."))],
      words:()=>[make("p","lead",tonic.have ? "Brewed, bottled, and yours. A vial never runs out. "+tonic.effect : "What has to go in. When you have it all, it brews on any cabin stove."),
        make("ul","notes recipe","",...tonic.needs.map(({name,have,hint})=>tonic.have ? make("li","done","",make("strong","","✓ "+name)) :
          make("li",have ? "done" : "missing","",make("strong","",(have ? "✓ " : "")+name),new Text(have ? ". You have it." : ". "+hint))))]};
  })),()=>({picture:()=>vial(ofTheDay((data()?.vials ?? []).filter(({have})=>have)),480,420),note:[...notes("vials").values()]}));

  // Medicines are brewed on the same stove, from much less.
  book.add("vials",once(({pack})=>pack.items.filter(one=>one.kind==="medicine").map(({id,name,text,have,packed})=>({
    id,title:name,group:"Medicines",about:have ? `${have} at hand` : "None at the moment",
    stamp:()=>drawing("medicine-"+id,108,95),
    plate:()=>[make("div","frontispiece","",drawing("medicine-"+id,400,350),make("p","",text))],
    words:()=>[make("p","lead",`Any two common finds, and a hot stove in a cabin. ${READY[id] ?? ""}`),
      make("p","",have ? `You have ${have}. ${packed ? packed+" of them in your pack." : "None of them in your pack."}` : "You have none."),
      button("See your pack",()=>book.open("camp","pack"))],
  }))));

  function collection(set: FindSet,{profile:{finds,pets,pet}}: Legend): Leaf {
    const have=set.finds.filter(find=>find.id), owned=pets.includes(set.pet), all=set.finds.length;
    return {id:set.id,title:set.name,about:share(have.length,all)+(owned ? ", and "+set.petName : ""),
      stamp:()=>have[0] ? drawing("find-"+have[0].id,108,108) : unknown(),
      plate:()=>[make("div","finds","",...set.finds.map(({id,name,rarity,hint})=>{
        const many=id ? finds[id] ?? 0 : 0;
        return make("div","find rarity-"+rarity+(id ? "" : " unknown"),"",id ? drawing("find-"+id,108,108) : unknown(),
          make("strong","",name ?? "Not found yet"),make("span","",id ? RARITY[rarity]+" · ×"+count(many) : hint));
      }))],
      words:()=>[make("div","sitting small","",owned ? drawing("pet-"+set.pet,420,368) : unknown()),
        make("p","lead",owned ? set.petName+" came with the last one, and stayed." : `Find all ${all}, and somebody comes to see who did.`),
        ...(owned ? [button(pet===set.pet ? "Send "+set.petName+" home" : "Ask "+set.petName+" along",()=>call(pet===set.pet ? "" : set.pet),false,pet===set.pet)] : [])]};
  }
  /** Whoever came along, or else the rarest thing that they have. */
  function best(): Node | undefined {
    const pet=ofTheDay(data()?.profile.pets ?? []), find=data()?.goods.sets.flatMap(({finds})=>finds).filter(({id})=>id).sort((a,b)=>b.rarity-a.rarity)[0];
    return pet ? drawing("pet-"+pet,480,420) : find && drawing("find-"+find.id,216,216);
  }
  book.add("finds",once(known=>known.goods.sets.map(set=>collection(set,known))),()=>({picture:best,note:[...notes("treasures").values()]}));
}
