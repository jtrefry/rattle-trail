# Trail server

The Rattle Trail game server, in Rattle. It serves the page, gives each browser its account, and runs the live trail over WebSockets. It is built with [rattle-framework-web](https://github.com/jtrefry/rattle-framework-web), and with a small library each for [sessions](https://github.com/jtrefry/rattle-framework-session), [passkeys](https://github.com/jtrefry/rattle-framework-passkey), [WebSockets](https://github.com/jtrefry/rattle-framework-websocket) and [the browser's TypeScript](https://github.com/jtrefry/rattle-framework-typescript).

| Part | What it holds |
|---|---|
| `src/game/` | The rules. No clock, socket, or network of their own, so tests can replay them. |
| `src/world.rt` | The one live trail, its sockets, and the threads that keep time, save, and talk to the API. |
| `src/routes.rt`, `src/pages.rt` | What the browser may ask for. |
| `src/page/` | The page, one function for each part. |
| `src/game/shapes.rt` | Every message the live trail takes and sends, as types. |

The rules run under one lock and never wait for anything. Calls to the API, the disk, and slow browsers happen outside it.

A panic would stop the process, and everyone's game with it. So `#![never_panics]` at the top of `main.rt` has the build prove that nothing here can panic, from `main` down. Write ordinary code. If something can panic, such as `items[i]`, `unwrap()`, or a division by zero, the build names the function and the line. For locks, threads, maps, clocks, and logging, use the ones in `axum`, which are proved: its README lists them.

## Change what the browser and server say

The types in `routes.rt` and `shapes.rt` are the only description of the API. The browser's copy, `../src/client/api.ts`, is made from them. It checks every answer and message as it arrives.

To add a route:

1. Write its types with `#[derive(FromJson, ToJson, Schema)]`. Doc comments go below the derive, and become the browser's comments.
2. Write the handler, and add a line for it to `web::routes!` in `routes.rt`, with a `///` summary. A handler that starts with a `Player` is for signed-in players. Any other route must say `public`, or the build fails.
3. Run `bazel build //:trail_server`, then `npm run api` in the repo's folder.
4. Call it from the browser: `await api("PUT /me/username", {username})`. A wrong path, body, or field is now a type error.
5. Run `npm run types` and `npm run build`. Commit `api.ts` and `public/game.js` with the change.

The page works the same way. `src/page/` writes it, and escapes every word. `npm run api` also writes `../src/client/page.ts`, which gives `$("some-id")` the type of that element. An id that is gone is a type error.

A live message works the same way, through `shapes.rt` and `connect("/ws", hear)`. The tests check what the game sends against its type. CI makes both files again and fails if they differ.

## Build and test

Use the [development container](../dev/README.md), or x86-64 Linux after `sh dev/setup.sh`, which puts Rattle and its libraries beside this repo. [The main README](../README.md#run-it-yourself) lists what to install first.

```
cd server
bazel test //:trail_server_test //:trail_server //:trail_replay
node tests/golden.mjs bazel-bin/trail_replay
node tests/map.mjs bazel-bin/trail_replay
```

- `//:trail_server` and `//:trail_replay` are proved, which takes several minutes. `//:trail_server_unproved` and `//:trail_replay_unproved` are the same programs without the proofs, for quick work. Only deploy `//:trail_server`.
- `tests/golden.mjs` replays recorded sessions and compares everything each player is sent. After changing a rule on purpose, run it with `update` and commit the new recordings.
- `tests/connected.mjs API SERVER` runs the server with the real API.
- `tests/page.mjs SERVER` plays the page in headless Chrome, as a hiker and as a snake. Any script error fails it. It also takes the address of a running local practice, such as `http://localhost:8787`. Set `CHROME_BIN` if Chrome is outside its default location.
- `tests/screen.mjs SERVER` measures what covers the screen: in the valley and on a far world, in calm and in danger, at four sizes. A folder as the second argument gets pictures.
- `tests/map.mjs` checks that the browser's map (`src/layout.ts`, `src/mines.ts`) and the server's agree at 230,000 points.
- `tests/load.mjs` crowds a practice trail and reports how long players wait to see their own steps. Give it a list of far worlds, and the players go through the rings and spread out over those.

## What is saved

Each record is one JSON file in `DATA_DIR`, named by its key. Most hold one account's things, such as `look:ACCOUNT`.

A release that is not healthy is replaced by the last one, which then writes to the same files. So a new server must leave nothing where an old one would lose it:

- **A record's shape never changes.** An older server refuses a record with a field it does not know. Put a new thing in a record of its own.
- **A profile is two records.** `legend:ACCOUNT` holds the fields of the first release, which drops any other. `journey:ACCOUNT` holds everything newer. Add a field to `Profile` in `legend.rt`, and it goes to the right one.
- **Other things have a record of their own.** `story:SNAKE` is what a snake has done, `margins:ACCOUNT` is what somebody with a pencil has noticed about a player, and `firsts` is who was first to understand each creature. A server that does not know them leaves them alone.
- **What this server cannot read, it keeps.** Unknown fields of a profile and unknown rows of a list are written back as they were. A whole record of another shape is put aside under `aside:KEY`.

**Nobody loses a run because the server stops.** Once a second, `paused` gets a row for everybody who is playing: the place, the pack, the finds, the air, the bites, the nerve, both forms. It is written in the same step as everything else that changed, and a step with more than one record goes to `unfinished.json` first. So a crash loses one second at most, and a find is always in one place, never in two or none. At a polite stop the server saves once more, and then closes every socket with code 1012, on which the page waits and joins again. Whoever joins next goes on from their row (`paused.rt`), and so does the great event that was on (`omen`, in `omen_kept.rt`). A dropped connection or a reload is not a stop. The whole run waits for ten minutes in `left:ACCOUNT`, far away and in the valley, with the bites and what a medicine is doing, so nobody gets well by reloading. Each form has a run of its own there, so whoever comes back as a snake begins in the valley, and the hiker still waits where they were. If the old connection is still open, the new one takes over, and closes it. [The rules](../docs/architecture/worlds.md#whoever-drops-out) are in `absent.rt`. `tests/restart.mjs SERVER` proves all of it with a real stop, a real kill, and connections that nobody closes.

**The land of the far worlds takes seconds to work out.** Threads do it at a start, without the game's lock, and whoever joins waits for it. `/health` does not.

`tests/rollback.mjs OLD NEW` proves it with two real servers and the real `deploy/update.sh`, all in one folder on your machine: it goes forward, back, and forward, and compares everything.

## Run

```
RATTLE_ENV=local TRAIL_FAST=1 ./bazel-bin/trail_server
```

Then open <http://127.0.0.1:8787>. This is local practice, with no API. Records go in `data/`.

| Variable | Default | Meaning |
|---|---|---|
| `RATTLE_ENV` | `local` | `local`, `test`, or `production` |
| `TRAIL_FAST` | | `1` turns on practice, for `local` with no API |
| `WORLDS` | | `on` opens the stone rings to [other worlds](../docs/architecture/worlds.md). Without it there are none. `all` opens those that are not ready as well, in practice only |
| `TRAIL_AT` | | Start the practice clock at a moment of a world's year, such as `vesper 0.25`. The page can move it later. A trail that is not practice refuses to start with it |
| `BIND_ADDRESS`, `PORT` | `127.0.0.1`, `8787` | Where to listen |
| `PUBLIC_DIR`, `DATA_DIR` | `../public`, `data` | The page's files, and the trail's own records |
| `API_URL`, `API_KEY` | | The private API |
| `SESSION_SECRET` | | At least 32 random bytes. Keep it: a new one signs every player out, and guests without a passkey lose their snakes. |
| `SITE_ORIGIN` | `http://localhost:PORT` when local | Where players open the page, such as `https://testnet.rattletrail.com`. Passkeys belong to that host. Required unless local. |
