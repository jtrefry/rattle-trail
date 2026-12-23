// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import { readFileSync } from "node:fs";
import { verifySpawn } from "./spawn-proof.ts";
import type { Proof } from "./client/api.ts";

const [before,after]=process.argv.slice(2);
if (!before || !after) throw new Error("Supply a saved commitment list and a later reveal list.");
const {commitments}: {commitments: string[]}=JSON.parse(readFileSync(before,"utf8"));
const {reveals}: {reveals: Proof[]}=JSON.parse(readFileSync(after,"utf8"));
if (!Array.isArray(commitments) || !commitments.length || !Array.isArray(reveals)) {
  throw new Error("Missing commitments or reveal list.");
}
const matched=reveals.filter(r=>commitments.includes(r.commitment));
if (!matched.length) throw new Error("No completed draws match your earlier list.");
for (const record of matched) {
  if (!verifySpawn(record,commitments.find(c=>c===record.commitment))) throw new Error("Invalid birth draw");
  console.log("Verified birth draw for",record.id);
}
