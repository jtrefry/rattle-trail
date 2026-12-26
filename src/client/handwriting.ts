// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Notes in the margin, by somebody with a pencil and no hands. The letters
// lean and stray, the same way every time. Read aloud, they are plain words.
import { speck } from "./worlds/painter.ts";

export function wobbly(text: string): HTMLElement {
  const note=document.createElement("p"), plain=document.createElement("span"), drawn=document.createElement("span");
  note.className="wobble";
  note.dataset.says=text;
  plain.className="aloud";
  plain.textContent=text;
  drawn.setAttribute("aria-hidden","true");
  // Whole words, so that a line never breaks inside one.
  drawn.append(...text.split(" ").flatMap((word,i)=>{
    const box=document.createElement("span");
    box.className="word";
    box.append(...[...word].map((letter,k)=>{
      const one=document.createElement("i"), roll=(use: number)=>speck(i*31+k,use+text.length)-.5;
      one.textContent=letter;
      one.style.transform=`translateY(${(roll(1)*.24).toFixed(2)}em) rotate(${(roll(2)*22).toFixed(1)}deg) scale(${(1+roll(3)*.22).toFixed(2)})`;
      return one;
    }));
    return [box,document.createTextNode(" ")];
  }));
  note.append(plain,drawn);
  return note;
}
