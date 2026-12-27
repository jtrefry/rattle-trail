// SPDX-License-Identifier: MIT

// The stories, each with a gap where a piece is still missing. Most belong to
// one world. Two worlds that look at each other have one between them.
import type { Piece, Planet } from "../api.ts";
import { button, make } from "../dom.ts";
import { wobbly } from "../handwriting.ts";
import { inOrOn } from "../names.ts";
import type { Book, Leaf } from "./leaf.ts";
import { strokes } from "./marks.ts";
import { storyPicture, storyStamp } from "./story-pictures.ts";
import { names, plural, share } from "./words.ts";

/** A story, and the worlds that it is on. `overhead` is how many pieces are on one that hangs in the sky there, and that nobody has gone to yet. */
interface Story { id: string; name: string; question: string; worlds: Planet[]; pieces: Piece[]; overhead: number }

function storiesOf(worlds: Planet[]): Story[] {
  const all: Story[]=[];
  for (const at of worlds) {
    const {story,question,pieces,overhead}=at.full ?? {story:"",question:"",pieces:[],overhead:0}, same=all.find(({name})=>name===story);
    if (!pieces.length) continue;
    if (same) { same.worlds.push(at); same.pieces.push(...pieces); } else all.push({id:at.id,name:story,question,worlds:[at],pieces:[...pieces],overhead:overhead ?? 0});
  }
  return all;
}

const told=(pieces: Piece[])=>pieces.filter(piece=>piece.known);
/** How much of a story somebody has. How it ends is not one of its pieces: that comes after them. */
function counted(pieces: Piece[],missing=0) {
  const body=pieces.filter(piece=>!piece.ending), have=told(body).length, many=body.length+missing;
  return have<many ? share(have,plural(many,"piece")) : "All but the end";
}

/** What the page of a world says of its story. */
export function soFar(book: Book,worlds: Planet[],at: Planet): Node[] {
  const story=storiesOf(worlds).find(one=>one.worlds.includes(at));
  if (!story) return [];
  const {id,question,pieces,overhead}=story, have=told(pieces), last=have.at(-1), many=pieces.length+overhead, all=have.length===many;
  return [make("h4","","Its story so far"),make("p","question",question),
    make("p","",all ? "You know all of it." : have.length ? `${pieces.some(piece=>!piece.ending && !piece.known) || overhead ? `You have ${counted(pieces,overhead)}.` : "You have everything but the end."}${overhead ? ` ${overhead} of them are on the world overhead.` : ""} The last one:` : "You have none of it yet."),
    ...(last?.text && !all ? [make("blockquote","",last.text)] : []),button("Read the story",()=>book.open("stories",id))];
}

/** A trail with a stone for each piece, and a gap for each that is missing. */
function trail(pieces: Piece[]) {
  const many=pieces.length, at=(i: number): [number, number]=>[14+92*(many>1 ? i/(many-1) : .5),62+22*Math.sin(i*1.9+.6)];
  const svg=strokes(120,...pieces.map(({known},i)=>{
    const [x,y]=at(i), r=known ? 4.6 : 3.4;
    return `M${x-r} ${y+.4}c.2-3 2-${r+.4} ${r}-${r}s${r} 2 ${r-.1} ${r}-2 ${r-.6}-${r} ${r-.3}-${r}-1.600-${r-.1}-${r-.1}Z`;
  }),...pieces.slice(1).map((_,i)=>{
    const [x,y]=at(i), [to,down]=at(i+1);
    return `M${x+7} ${y}C${x+12} ${y-4} ${to-12} ${down+4} ${to-7} ${down}`;
  }));
  svg.setAttribute("viewBox","0 28 120 68");
  svg.classList.add("trail");
  [...svg.children].forEach((path,i)=>path.classList.toggle("got",i<many ? pieces[i]!.known : pieces[i-many]!.known && pieces[i-many+1]!.known));
  return svg;
}

function row({known,text,wobble,ending}: Piece) {
  const says=text ?? (ending ? "And then the end. It waits until you know the rest." : "A piece is missing here.");
  const item=make("li",(known ? "" : "missing")+(ending ? " ending" : ""),"",make("p","",says));
  if (known && wobble) item.append(wobbly(wobble));
  return item;
}

/** The leaves of the section on stories. `stamp` is a small drawing of a world. */
export function storyLeaves(worlds: Planet[],stamp: (at: Planet) => Node): Leaf[] {
  return storiesOf(worlds).map(({id,name,question,worlds: on,pieces: here,overhead})=>{
    const pieces=[...here,...Array.from({length:overhead},(): Piece=>({known:false}))], have=told(pieces).length, all=have===pieces.length, last=pieces.filter(piece=>piece.ending).filter((piece,i)=>!i || piece.known || piece.text), sorted=[...pieces.filter(piece=>!piece.ending),...last];
    const list=(some: Piece[])=>make("ol","story","",...some.map(row));
    return {id,title:name,about:`${names(on.map(at=>at.name))}. ${all ? "All of it" : counted(pieces)}`,
      stamp:()=>storyStamp(id,here) ?? stamp(on[0]!),
      plate:()=>[make("div","frontispiece","",storyPicture(id,here) ?? trail(sorted),make("p","",question),make("p","tally",all ? "You know." : counted(pieces)))],
      // One that is on two worlds is told world by world, and then as one.
      words:()=>on.length>1 ? [...on.flatMap(at=>[make("h4","",inOrOn(at.name).replace(/^./,first=>first.toUpperCase())),list(at.full!.pieces.filter(piece=>!piece.ending))]),make("h4","","Between them"),list(last)]
        : overhead ? [list(here.filter(piece=>!piece.ending)),make("h4","","Overhead"),make("p","",`${plural(overhead,"piece")} of this story lie on the other world, the one in the sky here.`),make("h4","","Between them"),list(last)] : [list(sorted)]};
  });
}
