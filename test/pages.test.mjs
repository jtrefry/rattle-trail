// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PAGES } from "../src/client/worlds/hall/pages.ts";

const flat=text=>text.split("\n").map(line=>line.trim()).join("\n");

test("the screen in the hallway shows the code as it really is",()=>{
  for (const {file,code} of PAGES) {
    const real=readFileSync(new URL("../"+file,import.meta.url),"utf8");
    assert.ok(flat(real).includes(flat(code)),file+" has changed: copy the page again");
  }
});
