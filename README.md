<p align="center">
  <img src="docs/brand/banner.jpg" width="100%" alt="Rattle Trail: Cross the forest. Mind the snakes. The picture is of Ridge King, a golden rattlesnake below the mountains.">
</p>

<h1 align="center">Rattle Trail</h1>

<p align="center">
  <b>A free multiplayer 3D game in your browser. Cross the forest as a hiker, or hide in it as a rattlesnake.</b><br>
  Its servers are written in <a href="https://github.com/anthropics/rattle">Rattle</a>, and the compiler proves that they cannot panic.
</p>

<p align="center">
  <a href="https://github.com/jtrefry/rattle-trail/actions/workflows/test.yml"><img src="https://github.com/jtrefry/rattle-trail/actions/workflows/test.yml/badge.svg?branch=main" alt="Tests"></a>
  <img src="https://img.shields.io/badge/servers_never_panic-proved-12a071" alt="The servers never panic: proved">
  <img src="https://img.shields.io/badge/play-rattletrail.com-12a071" alt="Play at rattletrail.com">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="License: MIT"></a>
</p>

<p align="center">
  <a href="https://rattletrail.com"><b>Play it now</b></a> · <a href="docs/playing.md">Player's guide</a> · <a href="docs/snakes.md">The snakes</a> · <a href="#how-it-is-built">How it is built</a> · <a href="#run-it-yourself">Run it yourself</a>
</p>

---

[![A hiker on a forest path at a coiled golden rattlesnake, with a red ring that shows how far it can bite.](docs/images/trail.jpg)](https://rattletrail.com)

**As a hiker,** start in the west and reach any gate in the east. Listen for rattles, and give coiled snakes room: three bites end the run. On the way, fish the river, search two mines for gems, and look for newborn snakes. Claim one and it is yours to play.

**As a snake,** hide in the cover, wait for a hiker to come close, and strike. Own a snake, and you can become it in the middle of a hike, where you stand.

![A red, white, and blue rattlesnake strikes at the hiker, its mouth wide open and its fangs out.](docs/images/bite.jpg)

**Every snake is one of a kind.** At most 10,000 can ever exist, and about 56 are born a day. Each has its own colors, pattern, eyes, and fangs, and it grows up. When one bites you, you can look it up.

![A snake's profile: its picture on the left, and its traits on the right.](docs/images/profile.jpg)

It is all free. There is nothing to buy, and no email or password: you get an account when you arrive, and a passkey saves your snakes for good. Up to 50 people can play at once, which keeps the hosting small.

## How it is built

This is also the reference app for [Rattle Framework](https://github.com/jtrefry/rattle-framework), which is open source and made for building with AI. AI wrote the code, and the compiler checked it.

```mermaid
flowchart LR
    player[Browser]
    cf[Cloudflare]
    trail[Trail server]
    api[Records API]
    disk[Snakes, scores, and passkeys]
    player --> cf --> trail --> api --> disk
```

| Part | What it does | Built on |
|---|---|---|
| [`server/`](server/README.md) | Serves the page, keeps the accounts, and runs the live trail over WebSockets | [Rattle Web](https://github.com/jtrefry/rattle-framework-web) |
| [`api/`](api/README.md) | Keeps the snakes, scores, and passkeys, out of reach of the internet | [Rattle API](https://github.com/jtrefry/rattle-framework-api) |
| [`src/client/`](src/client) | Draws the trail, in strict TypeScript | [three.js](https://threejs.org) |

Some things worth a look:

- **No server can panic.** `#![never_panics]` covers both programs, from `main` down. It is a proof, not a test.
- **The server decides everything.** A browser asks to move or to bite, and learns where a snake or another player is only when they are close enough to see.
- **The browser's API is made from the server's types.** A wrong path, field, or page id is a type error in the editor.
- **The rules can be replayed.** They have no clock or network of their own, so CI plays recorded games again and compares every message.
- **It is light.** With 45 players moving without a rest, the server uses about half of one processor core.

## Run it yourself

With [Docker](https://www.docker.com/products/docker-desktop/) on a Mac, Windows, or Linux computer:

```sh
git clone https://github.com/jtrefry/rattle-trail && cd rattle-trail
docker compose up
```

Wait for `play at http://localhost:8787`, then open it. Changes to the game are built as you save them. [`dev/README.md`](dev/README.md) has the details.

Without Docker, you need x86-64 Linux (we use Ubuntu 24.04), Node.js 22, git, curl, Python 3, and g++ 13. Rattle and its libraries go beside this repo, so start in an empty folder:

```sh
git clone https://github.com/jtrefry/rattle-trail && cd rattle-trail
sh dev/setup.sh
export PATH="$HOME/.local/bin:$PATH"
npm ci --ignore-scripts
npm run dev
```

`dev/setup.sh` downloads Rattle, its compiler, the libraries, and Bazel, at the versions CI uses. Run it again after pulling a change to them. [`server/README.md`](server/README.md) and [`api/README.md`](api/README.md) say how to build and test each part.

The built browser files are in the repo, so `npm run local` skips rebuilding them. Both commands also skip the server's proofs, to start quickly: never deploy that build. `RATTLE_ENV` selects `local`, `test`, or `production`.

Run `TZ=UTC npm test` for the map, rig and sound checks. The game rules are tested in [`server/`](server/README.md). Run `npm run test:hair` with Chrome installed for the WebGL color checks. Set `CHROME_BIN` if Chrome is outside its default location. The test uses a temporary loopback page, both Rocketbox rigs and all six hair colors. It compares the temples, nape, ponytail and skin from both sides at close range and checks the smaller wardrobe view.

## Status and safety

- The game is live at [rattletrail.com](https://rattletrail.com).
- **Rattle is a research preview.** Anthropic says it is not security audited and should not be used in production. That is one reason why this game takes no payments and asks for no personal details.
- **What is kept about you:** a random account number, the username you choose, and each passkey's id, public key, and whether it is backed up. The web server's own log has visitors' addresses for up to 7 days.
- A guest who clears the browser's cookies, or an account that loses every passkey, cannot be restored.

## Docs

| Read | For |
|---|---|
| [The player's guide](docs/playing.md) | Everything a hiker or a snake can do |
| [The snakes](docs/snakes.md) | Their traits, ages, and pictures |
| [The plan](docs/plans/rattle-trail.md) | The rules, and why they are so |
| [Architecture](docs/architecture/README.md), [network](docs/architecture/network.md), [hosting](docs/architecture/hosting.md) | How the live trail is put together, including Cloudflare, Linode, TLS, and cost |
| [Deploying](deploy/README.md) | The server behind the game |
| [AGENTS.md](AGENTS.md) | Notes for AI agents, and for people who work on the game |

## Art and music

The title illustration and the bark, dirt, moss, trees, understory, pack and rock textures were generated for this build with OpenAI image generation. The forest combines textured trunks, layered foliage, solid terrain and instanced plants. The two base hiker rigs use separate clothing colors and a fitted pack.

Hikers use MIT Microsoft Rocketbox avatars. Keep the Microsoft copyright and MIT notice with those assets. Source: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox). The browser files are the low-detail glTF conversions from [rocketbox-threejs](https://github.com/ch-bas/rocketbox-threejs), with `public/avatars/LICENSE-ROCKETBOX.md`. Rattlesnakes, hatchlings, and bullfrogs use MIT three.js Procedural Animals, with `public/LICENSE-PROCEDURAL-ANIMALS.md`. The lizard, mice, birds, fish, and gems are original models.

The music was written for this game, and is played on public domain recordings of real instruments. [`tools/music`](tools/music/README.md) holds the score.

## License

MIT License. See [LICENSE](LICENSE). Copyright 2026 James Trefry. An independent project, not affiliated with Anthropic.

The snake at the top is Ridge King, one of eleven epic sets. At most 10 snakes get each.
