// SPDX-License-Identifier: MIT
//
// The package builds an animal in several workers. But to know how many, it first
// shapes the whole body in the page, which stands still meanwhile: for a hen that
// took ten seconds on a busy computer. Here one worker does all of it.

import { Animal, createAnimal as createHere, loadSpecies } from "procedural-animals";
import type { CreateAnimalOptions } from "procedural-animals";
import { BufferAttribute } from "three";
import type { Mesh } from "three";
import { addVersions } from "../snake-model/thin.ts";
import type { Built, Range } from "../snake-model/thin.ts";
import type { Thinner } from "../snake-model/worker.ts";
import { animalWorker } from "./workers.ts";

type Said = { type: "progress" } | { type: "done"; data: object } | { type: "error"; message: string };
/** The package's types do not say that somebody else may hand over the shape. */
type Hatched = new (species: object, shape: object, options: CreateAnimalOptions) => Animal;

/** Every shape that was built. Those who look the same share it. */
const shapes = new Map<string, Promise<object>>();

/** What is done to a shape before anybody has it. */
export interface Finish {
  /** What sort of animal this makes. Two with the same name look the same. */
  name: string;
  /** About how many triangles each lighter version has, the finest first. */
  goals: readonly number[];
  /** Give it a coat of its own. */
  paint(shape: Coat): void;
}
/** What a coat is painted on: a few numbers for each corner. */
export type Coat = Built & { nV: number; nrm: Float32Array; tint: Float32Array; coat: Float32Array; comb: Float32Array; skinIndex: Uint16Array; skinWeight: Float32Array; bones: readonly { name: string }[] };

const build = (species: string, opts: CreateAnimalOptions, goals?: readonly number[]) => new Promise<object>((done, failed) => {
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
  worker.postMessage({ task: "all", species, opts, ...(goals ? { goals } : {}) } satisfies Omit<Thinner, "goals"> & Partial<Thinner>);
});

/** The same as the package's own, but the page goes on meanwhile. */
export async function createAnimal(species: string, options: CreateAnimalOptions, finish?: Finish): Promise<Animal> {
  if (typeof Worker === "undefined") {
    const animal = await createHere(species, options);
    if (finish) {
      const shape = (animal as unknown as { data: Coat }).data;
      finish.paint(shape);
      addVersions(shape, finish.goals);
      // It has its meshes already.
      const faces = new BufferAttribute(shape.index, 1);
      for (const layer of animal.object.children) if (layer.name === "base" || layer.name === "shells") (layer as Mesh).geometry.setIndex(faces);
    }
    return animal;
  }
  // This much says what it looks like. The rest is where it stands.
  const { seed, quality, sex, age, variant, overrides } = options, wanted = { seed, quality, sex, age, variant, overrides }, key = (finish?.name ?? "") + species + JSON.stringify(wanted);
  let shape = shapes.get(key);
  if (!shape) {
    shapes.set(key, shape = build(species, wanted, finish?.goals).then(made => {
      finish?.paint(made as Coat);
      return made;
    }));
    shape.catch(() => shapes.delete(key));
  }
  return new (Animal as unknown as Hatched)(await loadSpecies(species), await shape, options);
}

/** Where the versions of an animal with a `Finish` are in its list of faces. The first is the whole one. */
export const versionsOf = (animal: Animal): readonly Range[] => (animal as unknown as { data: Coat }).data.ranges ?? [];
