// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// A visiting snake turns paler or darker, and every marking on it still shows.
import assert from "node:assert/strict";
import test from "node:test";
import { shadeOf } from "../src/snake-model/shade.ts";

const gray = light => ({ r:light, g:light, b:light });
const after = (light, shade) => light*shadeOf(gray(light),shade);
/** As a screen shows it, where equal steps look equal. */
const seen = light => light**(1/2.2);

test("its own color stays as it is at home", () => {
  for (const light of [.004,.02,.2,.9]) assert.equal(shadeOf(gray(light),0),1);
});

test("heat only ever makes a snake paler, and cold darker", () => {
  for (let light=.004; light<.9; light+=.01) {
    assert.ok(shadeOf(gray(light),1)>=1);
    assert.ok(shadeOf(gray(light),-1)<=1);
  }
});

test("light stays lighter than dark at every shade", () => {
  for (const shade of [-1,-.5,.5,1]) {
    for (let light=.005; light<.89; light+=.005) assert.ok(after(light+.005,shade)>after(light,shade)-1e-9,`${light} at ${shade}`);
  }
});

test("markings keep at least half of their contrast, on a black snake too", () => {
  // Scales and markings of a melanistic, a middling and a pale snake.
  for (const [dark,light] of [[.008,.035],[.03,.2],[.12,.55]]) {
    for (const shade of [-1,1]) {
      const own=seen(light)-seen(dark), now=seen(after(light,shade))-seen(after(dark,shade));
      assert.ok(now>own*.5,`${dark} beside ${light} at ${shade}: ${own.toFixed(3)} became ${now.toFixed(3)}`);
    }
  }
});
