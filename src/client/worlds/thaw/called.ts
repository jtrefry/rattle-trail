// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// What things on Thaw are called at this moment. Half of what stands here is
// gone for half of the year, and in summer a bed is not somebody asleep. The
// words are in `looks.rt`, and each of them is only asked for while it is true.
import type { There } from "../../api.ts";
import type { Painter } from "../painter.ts";
import { early, isFrozen, season, sprungAt, X } from "./seasons.ts";
import { firstFlower } from "./secrets.ts";
import { bedAfter, bedNow } from "./sleepers.ts";

const WINTER=new Set(["drift","hoar","hummock","snow-house"]), SUMMER=new Set(["giant-flower","flowers","grass","daisies","pinks","bells","lichen"]);
/** Less of something than this is only something small on the ground. */
const ENOUGH=.25;

const asleep=(there: There)=>!there.scenes.some(({id})=>id==="wake");
/** The bed of one of the Sleepers. In winter somebody may have woken them too early. */
function bed(x: number,z: number) {
  const {x: ex,y: ez,z: reach,w}=early.value, now=bedNow(season.minute);
  return w>0 && now==="sleeper" ? bedAfter(reach-Math.hypot(x-X-ex,z-ez)) : now;
}

export const called: NonNullable<Painter["called"]>=(kind,x,z,there)=>{
  if (WINTER.has(kind) || SUMMER.has(kind)) {
    const {snow,bloom}=season, grown=WINTER.has(kind) ? Math.min(snow.value,1-sprungAt(x,z)) : Math.max(bloom.value,sprungAt(x,z,kind==="giant-flower" || kind==="flowers" ? 16 : 10));
    return grown>ENOUGH ? [kind,grown] : null;
  }
  switch (kind) {
    case "sleeper": return [bed(x,z),1];
    case "mound": return [asleep(there) ? kind : "woken-mound",1];
    case "first-flower": return firstFlower.up>ENOUGH ? [kind,firstFlower.up] : null;
    // A block of ice melts, and what is left of it dries up.
    case "source": case "empty-source": return isFrozen() ? [kind==="source" ? kind : "spent-ice",1] : season.bloom.value<.9 ? ["puddle",.3] : null;
    default: return [kind,1];
  }
};
