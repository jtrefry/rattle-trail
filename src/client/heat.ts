// SPDX-License-Identifier: MIT

// How much heat a player's snake has left. It takes the place of the gauge for
// air, which a snake does not need. The same news is in words.
import type { There } from "./api.ts";
import { $ } from "./dom.ts";

/** Under this it is stiff. `visitor.rt` has the same number. */
const STIFF=.22;

/** What to do with it, in words. They change only when it matters, for a screen reader. */
export function warmth(share: number,gains: boolean): [words: string, more: string] {
  if (share>=.985) return ["Full of sun","Quick, and quick to strike again"];
  if (gains) return ["Warming up",share<STIFF ? "Stiff · Stay where it is warm" : "Lie still, and it goes faster"];
  if (share<STIFF) return ["Stiff with cold","Find the sun, or a flat black stone"];
  return share<.5 ? ["Cooling down","Slower to strike again"] : ["Warm","Quick, and quick to strike again"];
}

/** Whether there was any heat to show. */
export function drawHeat(there: There | null | undefined): boolean {
  const heat=there?.marks?.find(one=>one.kind==="heat");
  if (!heat) return false;
  const percent=Math.round(100*heat.value), [words,more]=warmth(heat.value,heat.which===1), numbers="Heat "+percent+"% · "+more;
  $("gauge").hidden=false;
  $("gauge").className=heat.value<STIFF ? "warmth near" : "warmth";
  $("gauge-air").style.width=percent+"%";
  $("gauge-home").hidden=true;
  if ($("gauge-words").textContent!==words) $("gauge-words").textContent=words;
  if ($("gauge-numbers").textContent!==numbers) $("gauge-numbers").textContent=numbers;
  const bar=$("gauge-bar");
  bar.setAttribute("aria-valuemax","100");
  bar.setAttribute("aria-valuenow",String(percent));
  bar.setAttribute("aria-valuetext","Heat, "+percent+" percent. "+words+".");
  return true;
}
