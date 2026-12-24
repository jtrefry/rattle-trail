# The snakes

Every snake is drawn from its birth traits, by the same code in the game and in its pictures. It has three pictures: newborn, juvenile, and adult. The one for its age is under **Portrait** at camp.

![Four snakes, each as a newborn, a juvenile, and an adult](images/snake-stages.webp)

The scene is the snake's birthplace, one of eleven. Most pupils are slits. The rarest are galaxies. Most fangs are ivory. The rarest are gold and crystal.

Eleven epic sets, one for each birthplace, bring matching traits together. At most 10 snakes get each.

![The eleven epic sets](images/snake-epics.webp)

![The eleven birthplaces, the six kinds of pupil, and the eight kinds of fang](images/snake-traits.webp)

- We draw the pictures before a snake is born, from the game's own 3D snake: see [`tools/snakes`](../tools/snakes/stock.mjs). No player's browser takes part.
- Our own server keeps the pictures. A picture's name is the hash of its contents, so nobody can find one before its snake is born.
- The API chooses the traits: see `api/src/traits.rt`. `npm test` checks that the game can paint each one.
- Local practice snakes have no pictures.

An earlier version kept snakes as tokens on the Base blockchain, with their pictures on Arweave. It was never released. The work is kept on the [`onchain-snakes`](https://github.com/jtrefry/rattle-trail/tree/onchain-snakes) branch.
