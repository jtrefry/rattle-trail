# Trail server

The Rattle Trail game server, in Rattle. It serves the page, gives each browser its account, and runs the live trail over WebSockets. It is built on [`rattle-web`](https://github.com/jtrefry/rattle-web).

| Part | What it holds |
|---|---|
| `src/game/` | The rules. No clock, socket, or network of their own, so tests can replay them. |
| `src/world.rt` | The one live trail, its sockets, and the threads that keep time, save, and talk to the API. |
| `src/routes.rt`, `src/pages.rt` | What the browser may ask for. |
| `src/page/` | The page, one function for each part. |
| `src/game/shapes.rt` | Every message the live trail takes and sends, as types. |

The rules run under one lock and never wait for anything. Calls to the API, the disk, and slow browsers happen outside it. A panic stops the process, so the code avoids indexing and `unwrap`.

A function marked `#[never_panics]` is proved not to panic, or the build fails. This covers the page, how a message's fields are read, the map while playing, and much of the rules. The rest calls parts of the standard library that make no such promise: `format!`, `to_string` on a number, `collect`, `==` on an enum, and dropping a JSON value.

Mark a new function when you can. These forms can be proved:

| Instead of | Write |
|---|---|
| `a + b`, `a - b`, `a * b` on whole numbers | `a.saturating_add(b)`, `saturating_sub`, `saturating_mul` |
| `a % b` | `a.checked_rem(b).unwrap_or(0)` |
| `items[i]` | `items.get(i)` |
| `mode == Mode::Hold` | `matches!(mode, Mode::Hold)` |
| `text.to_string()` | `text.to_owned()` |
| `.collect()` | a loop with `push` |

## Change what the browser and server say

The types in `routes.rt` and `shapes.rt` are the only description of the API. The browser's copy, `../src/client/api.ts`, is made from them. It checks every answer and message as it arrives.

To add a route:

1. Write its types with `#[derive(FromJson, ToJson, Schema)]`. Doc comments go below the derive, and become the browser's comments.
2. Write the handler, and add it to the router in `routes.rt` with a summary.
3. Run `bazel build //:trail_server`, then `npm run api` in the repo's folder.
4. Call it from the browser: `await api("PUT /me/username", {username})`. A wrong path, body, or field is now a type error.
5. Run `npm run types` and `npm run build`. Commit `api.ts` and `public/game.js` with the change.

The page works the same way. `src/page/` writes it, and escapes every word. `npm run api` also writes `../src/client/page.ts`, which gives `$("some-id")` the type of that element. An id that is gone is a type error.

A live message works the same way, through `shapes.rt` and `connect("/ws", hear)`. The tests check what the game sends against its type. CI makes both files again and fails if they differ.

## Build and test

Use the [development container](../dev/README.md), or x86-64 Linux with the Rattle libraries cloned beside this repo.

```
cd server
bazel test //:trail_server_test //:trail_server //:trail_replay
node tests/golden.mjs bazel-bin/trail_replay
node tests/map.mjs bazel-bin/trail_replay
```

- `tests/golden.mjs` replays recorded sessions and compares everything each player is sent. After changing a rule on purpose, run it with `update` and commit the new recordings.
- `tests/connected.mjs API SERVER` runs the server with the real API.
- `tests/page.mjs SERVER` plays the page in headless Chrome, as a hiker and as a snake. Any script error fails it. It also takes the address of a running local practice, such as `http://localhost:8787`. Set `CHROME_BIN` if Chrome is outside its default location.
- `tests/map.mjs` checks that the browser's map (`src/layout.ts`, `src/mines.ts`) and the server's agree at 230,000 points.
- `tests/load.mjs` crowds a practice trail and reports how long players wait to see their own steps.

## Run

```
RATTLE_ENV=local TRAIL_FAST=1 ./bazel-bin/trail_server
```

Then open <http://127.0.0.1:8787>. This is local practice, with no API. Records go in `data/`.

| Variable | Default | Meaning |
|---|---|---|
| `RATTLE_ENV` | `local` | `local`, `test`, or `production` |
| `TRAIL_FAST` | | `1` turns on practice, for `local` with no API |
| `BIND_ADDRESS`, `PORT` | `127.0.0.1`, `8787` | Where to listen |
| `PUBLIC_DIR`, `DATA_DIR` | `../public`, `data` | The page's files, and the trail's own records |
| `API_URL`, `API_KEY` | | The private API |
| `SESSION_SECRET` | | At least 32 random bytes. Keep it: a new one signs every player out, and guests without a passkey lose their snakes. |
| `SITE_ORIGIN` | `http://localhost:PORT` when local | Where players open the page, such as `https://testnet.rattletrail.com`. Passkeys belong to that host. Required unless local. |
