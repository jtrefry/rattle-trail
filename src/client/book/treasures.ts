// SPDX-License-Identifier: MIT

// The pages about what a player has brought home: a leaf for each vial, for
// each collection, and for those who came along because of one.
import type { FindSet, Legend, Tonic } from "../api.ts";
import { button, make } from "../dom.ts";
import { within } from "../names.ts";
import { drawing, ofTheDay } from "./drawings.ts";
import type { Book, Leaf } from "./leaf.ts";
import { RARITY } from "../found.ts";
import { unknown } from "./marks.ts";
import { plural, share } from "./words.ts";

const count=(value: number)=>Math.floor(value).toLocaleString("en-US");

/** How to tell that a medicine is done. */
const READY: Record<string, string>={
  antivenom:"when it has stopped looking at you",
  salve:"when it keeps the print of your thumb",
  wrap:"when you do not want to give it to anybody",
  breath:"when you can smell it from the porch, and so can the snakes",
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
      plate:()=>[make("div","frontispiece","",vial(tonic,480,420),make("p","",tonic.have ? (tonic.opens ? `It opens the ring to ${within(tonic.opens)}.` : "It opens a ring.")+" Take it to the stones beside the Outfitter." : "Everything in it comes from somewhere you have been."))],
      words:()=>[make("p","lead",tonic.have ? "Brewed, bottled, and yours. A vial never runs out. "+tonic.effect : "What has to go in. When you have it all, it brews on any cabin stove."),
        make("ul","notes recipe","",...tonic.needs.map(({name,have,hint})=>tonic.have ? make("li","done","",make("strong","","✓ "+name)) :
          make("li",have ? "done" : "missing","",make("strong","",(have ? "✓ " : "")+name),new Text(have ? ". You have it." : ". "+hint))))]};
  })),()=>({picture:()=>vial(ofTheDay((data()?.vials ?? []).filter(({have})=>have)),480,420),note:[...notes("vials").values()]}));

  // Medicines are brewed on the same stove, from much less. All of them are one leaf, for they are made in one way.
  book.add("vials",once(({pack})=>{
    const all=pack.items.filter(one=>one.kind==="medicine"), have=all.reduce((sum,one)=>sum+one.have,0);
    return [{id:"medicines",instead:all.map(({id})=>id),title:"Medicines",group:"For the way",about:have ? plural(have,"dose")+" at hand" : "None at the moment",
      stamp:()=>drawing("medicine-breath",108,95),
      plate:()=>[make("ul","shelf","",...all.map(({id,name,have,packed})=>make("li",have ? "" : "none","",drawing("medicine-"+id,240,210),make("strong","",name),
        make("span","",have ? have+" at hand"+(packed ? ", "+packed+" packed" : "") : "none at the moment"))))],
      words:()=>[make("p","lead","Any two common finds, and a hot stove in a cabin. They come out of what you have banked, from whatever you have most of. The stove asks which one you want."),
        make("ul","notes","",...all.map(({id,name,text})=>make("li","","",make("strong","",name),new Text(". "+text.replace(/^[^.]*\. /,"")+(READY[id] ? " It is ready "+READY[id]+"." : ""))))),
        button("See your pack",()=>book.open("camp","pack"))]}];
  }));

  function collection(set: FindSet,{profile:{finds,pets,pet}}: Legend): Leaf {
    const have=set.finds.filter(find=>find.id), owned=pets.includes(set.pet), all=set.finds.length;
    return {id:set.id,title:set.name,about:(set.more ? plural(have.length,"find")+" so far" : share(have.length,all))+(owned ? ", and "+set.petName : ""),
      stamp:()=>have[0] ? drawing("find-"+have[0].id,108,108) : unknown(),
      plate:()=>[make("div","finds","",...set.finds.map(({id,name,rarity,hint,tray})=>{
        const many=id ? finds[id] ?? 0 : 0;
        return make("div","find rarity-"+rarity+(id ? "" : " unknown"),"",drawing(id ? "find-"+id : `tray-${set.id}-${tray+1}`,108,108),
          make("strong","",name ?? "Not found yet"),make("span","",id ? RARITY[rarity]+(many ? " · ×"+count(many) : " · None left") : hint));
      }))],
      words:()=>[make("div","sitting small","",owned ? drawing("pet-"+set.pet,420,368) : unknown()),
        make("p","lead",owned ? set.petName+" came with the last one, and stayed." : set.more ? "There is room in this tray for more, and more is on its way." : `Find all ${all}, and somebody comes to see who did.`),
        ...(owned ? [button(pet===set.pet ? "Send "+set.petName+" home" : "Ask "+set.petName+" along",()=>call(pet===set.pet ? "" : set.pet),false,pet===set.pet)] : [])]};
  }
  /** Collections with nothing in them yet, on one leaf: what they are called, and where to look. */
  function begun(sets: FindSet[]): Leaf[] {
    return sets.length ? [{id:"empty",instead:sets.map(({id})=>id),title:"Empty trays",about:plural(sets.length,"collection")+" to begin",blank:true,
      plate:()=>[make("div","frontispiece","",drawing("cover-finds",560,490),make("p","","One find is enough to give a collection a page of its own. The last one brings somebody with it."))],
      words:()=>[make("dl","places","",...sets.flatMap(({name,finds})=>[make("dt","",name),make("dd","",[...new Set(finds.map(({hint})=>hint))].join(". ")+".")]))]}] : [];
  }
  /** Whoever came along, or else the rarest thing that they have, or the tray that waits for it. */
  function best(): Node {
    const pet=ofTheDay(data()?.profile.pets ?? []), find=data()?.goods.sets.flatMap(({finds})=>finds).filter(({id})=>id).sort((a,b)=>b.rarity-a.rarity)[0];
    return pet ? drawing("pet-"+pet,480,420) : find ? drawing("find-"+find.id,216,216) : drawing("cover-finds",560,490);
  }
  book.add("finds",once(known=>{
    const {sets}=known.goods, has=(set: FindSet)=>set.finds.some(find=>find.id);
    return [...sets.filter(has).map(set=>collection(set,known)),...begun(sets.filter(set=>!has(set)))];
  }),()=>({picture:best,note:[...notes("treasures").values()]}));
}
