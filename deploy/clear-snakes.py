# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT
#
# Forget every snake, when a new test collection replaces the old one. Scores,
# hiker looks, and gems stay. Stop both services and back up first:
# testnet-contracts.mjs does all of it.
#
#   clear-snakes.py API_RECORDS TRAIL_RECORDS
import json, pathlib, sys

api, trail = map(pathlib.Path, sys.argv[1:])


def change(path, **values):
    """Write in place, so the file keeps its owner."""
    if path.exists():
        path.write_text(json.dumps({**json.loads(path.read_text()), **values}))


def forget(folder, *patterns):
    found = [path for pattern in patterns for path in folder.glob(pattern)]
    for path in found:
        path.unlink()
    return len(found)


# Ids keep counting up, so an old score never meets a new snake.
change(api / "index", claimed=0, unclaimed=[])
gone = forget(api, "stock", "snake-*", "owner-*", "newborn-*", "glance-*", "rare-*")

world = trail / "world.json"
if world.exists():
    holds = json.loads(world.read_text())["reservations"]
    # The first snakes hatch as soon as some are drawn: npm run snakes.
    change(world, newborns=[], claimed=0, reveals=[], next_spawn_at=1,
           reservations=[hold for hold in holds if hold["kind"] != "snake"])
gone += forget(trail, "life.*.json", "snakes.*.json", "individuals.json")
print(f"cleared {gone} snake records")
