// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import { stillTrue } from "../tools/drawings/still.mjs";

test("the trout still looks like its drawing",()=>stillTrue(["valley-trout"]));
