// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT
//
// The package builds an animal in several workers. But to know how many, it first
// shapes the whole body in the page, which stands still meanwhile: for a hen that
// took ten seconds on a busy computer. Here one worker does all of it.

import { Animal, createAnimal as createHere, loadSpecies } from "procedural-animals";
import type { CreateAnimalOptions } from "procedural-animals";
import { animalWorker } from "./workers.ts";

type Said = { type: "progress" } | { type: "done"; data: object } | { type: "error"; message: string };
/** The package's types do not say that somebody else may hand over the shape. */
type Hatched = new (species: object, shape: object, options: CreateAnimalOptions) => Animal;

/** Every shape that was built. Those who look the same share it. */
const shapes = new Map<string, Promise<object>>();

const build = (species: string, opts: CreateAnimalOptions) => new Promise<object>((done, failed) => {
  const worker = animalWorker();
  worker.onmessage = ({ data }: MessageEvent<Said>) => {
    if (data.type === "progress") return;
    worker.terminate();
    if (data.type === "done") done(data.data); else failed(new Error(data.message));
  };
  worker.onerror = event => {
    worker.terminate();
    failed(new Error(event.message || `no ${species} could be built`));
  };
  worker.postMessage({ task: "all", species, opts });
});

/** The same as the package's own, but the page goes on meanwhile. */
export async function createAnimal(species: string, options: CreateAnimalOptions): Promise<Animal> {
  if (typeof Worker === "undefined") return createHere(species, options);
  // This much says what it looks like. The rest is where it stands.
  const { seed, quality, sex, age, variant, overrides } = options, wanted = { seed, quality, sex, age, variant, overrides }, key = species + JSON.stringify(wanted);
  let shape = shapes.get(key);
  if (!shape) {
    shapes.set(key, shape = build(species, wanted));
    shape.catch(() => shapes.delete(key));
  }
  return new (Animal as unknown as Hatched)(await loadSpecies(species), await shape, options);
}
