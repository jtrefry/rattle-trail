// SPDX-License-Identifier: MIT

// Twice in 25 minutes the sun of Vesper flashes white, by the real clock, and
// the sky is full of color for two minutes after that. A test that looked at
// Vesper just then failed, and passed the next time. So whoever imports this
// has the clock of a quiet hour: no flare for the next quarter of an hour.
import {flare} from "../src/client/worlds/vesper/flare.ts";

const real=Date.now, now=real();
let ahead=0;
while (flare(now+ahead)>-15*60) ahead+=5000;
Date.now=()=>real()+ahead;

/** The same for a page, before its first script. */
export const QUIET=`<script>{const real=Date.now;Date.now=()=>real()+${ahead}}</script>`;
