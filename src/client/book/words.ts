// SPDX-License-Identifier: MIT

// How the journal says things that more than one of its pages say.
export const plural=(n: number,one: string)=>n+" "+one+(n===1 ? "" : "s");
export const names=(all: string[])=>all.length<2 ? all.join("") : all.slice(0,-1).join(", ")+" and "+all.at(-1);
/** The name of many, for one of them: "crossings" is "crossing", and "stretches of ground" is "stretch of ground". */
export const single=(many: string)=>many.replace(/(?<=ch)es\b|s\b/,"");
/** How many there are of how many, which stays on one line. */
export const share=(some: string | number,all: string | number)=>some+"\u00a0of\u00a0"+all;
