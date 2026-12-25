# The far worlds: a report

Status: being written while the work goes on.

## Decisions

Each was the smaller, simpler choice, and each can be changed.

**Worlds**

- All worlds share one set of coordinates, each on ground of its own, 3,000 meters apart. `worlds::of(at)` is the only way to ask where somebody is.
- A world is plain data, and a `match` for what must be worked out. Function pointers would be shorter, but Rattle cannot prove through them.
- A world has two switches: `WORLDS=on` for the server, and `open` for itself. Both are needed.
- Heights are only for show. The server's ground is flat.

**Trips**

- Only hikers go through a ring. Become a snake at the camp on the other side.
- A ring always comes out at a camp. Finds count once they are home.
- Three bites on a far world end the run, and what was gathered for a tonic is lost. Finds that fell can be fetched.
- The way home on the gauge is worked out for the worst hour, in four-meter squares, and for what the hiker packed. It says too much rather than too little: a careful first trip turns back a little before halfway.
- Twenty seconds of bad air leaves a mark for two minutes.

**The valley**

- The old leaderboards stay, as "Old records". Experience is the one score that counts.
- Pay for a find is three times what it was, because about a third as many lie about.
- Charms from before are packed, not lost.

**Vesper**

- The sunrise can be seen by one player alone. The plan wanted one on every step, which a quiet server might never have.
- Left out: the flare, the river that freezes and thaws, Glass Flats, Furnace Gate, Where the River Ends, and four creatures. The heat follows the light more slowly than the light moves, so the bells near the edge can be reached.
