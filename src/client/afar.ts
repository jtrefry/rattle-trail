// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// The server tells of hikers farther off only a few times a second. In between
// they are as they were, and the page walks them on as smoothly as anybody.
import type { View } from "./api.ts";

/** The new view, with whoever it leaves out because they are far away. `before` is the last one. */
export function withAfar(data: View,before: View | null): View {
  if (!data.nearOnly || !before || before.you?.there?.id!==data.you.there?.id) return data;
  const here=new Set(data.hikers.map(one=>one.id));
  return {...data,hikers:[...data.hikers,...before.hikers.filter(one=>!here.has(one.id) && one.id!==data.you.id)]};
}
