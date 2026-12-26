// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
import test from "node:test";
import { stillTrue } from "../tools/drawings/still.mjs";

test("the frog still looks like its drawing",()=>stillTrue(["valley-frog"]));
