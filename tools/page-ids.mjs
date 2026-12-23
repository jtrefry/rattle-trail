// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Reads the page, and writes src/client/page.ts: every id in it, and what kind
// of element has it. `npm run api` runs this. A wrong id in the browser code is then a type error.
import {readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

const here=path=>fileURLToPath(new URL(path,import.meta.url));
const KINDS={a:"HTMLAnchorElement",button:"HTMLButtonElement",canvas:"HTMLCanvasElement",dialog:"HTMLDialogElement",
  div:"HTMLDivElement",form:"HTMLFormElement",img:"HTMLImageElement",input:"HTMLInputElement",label:"HTMLLabelElement",
  ol:"HTMLOListElement",p:"HTMLParagraphElement",select:"HTMLSelectElement",span:"HTMLSpanElement",ul:"HTMLUListElement"};

export function pageIds(html) {
  const ids=new Map();
  for (const [,tag,id] of html.replace(/<!--[\s\S]*?-->/g,"").matchAll(/<([a-z][a-z0-9]*)\b[^>]*?\sid="([^"]+)"/g)) {
    if (ids.has(id)) throw new Error("Two elements have the id "+id);
    ids.set(id,KINDS[tag] || "HTMLElement");
  }
  return `// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Written by tools/page-ids.mjs from the page in server/src/page/. Do not edit
// it: run \`npm run api\`.

/** Every element of the page that has an id. */
export interface Ids {
${[...ids].map(([id,kind])=>`  ${JSON.stringify(id)}: ${kind};`).join("\n")}
}
`;
}

if (process.argv[1]===fileURLToPath(import.meta.url))
  writeFileSync(here("../src/client/page.ts"),pageIds(readFileSync(0,"utf8")));
