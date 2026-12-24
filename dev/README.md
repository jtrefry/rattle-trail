# Development container

Play and change the game on any computer with Docker. Nothing else is needed: no Node.js, Rattle, or Linux.

```
docker compose up
```

Open <http://localhost:8787> when it says `play at http://localhost:8787`. This is local practice, with no API. Only your own computer can reach it. Press Ctrl+C to stop.

The first start downloads the tools and builds everything. On an M1 MacBook that took about four minutes. After that, a start takes seconds unless the server changed.

## Change the game

Edit files as usual. The container notices when you save.

| What you change | What happens |
|---|---|
| Browser code in `src/` | Built in about a second. Refresh the page. |
| Pictures, models, or the style sheet in `public/` | Refresh the page. |
| Server code in `server/src/`, which holds the page too | Built in about 10 seconds, or a minute the first time after a start. The server restarts, and the page reconnects or needs a refresh. |

If a server change does not build, the error is in the terminal and the last working server keeps running.

`public/game.js` and `public/animal-worker.js` are built files that belong in the repo. Commit them with the change that made them.

## Check your work

With the game running, in a second terminal:

```
docker compose exec game game check
```

This runs the type checks, the browser tests, the server's tests, the recorded sessions, and the map comparison. It takes about two minutes. GitHub runs the same checks on every pull request, and also proves the server, plays it against the API, and plays the page in Chrome.

## Other commands

| Command | Use |
|---|---|
| `docker compose up --build` | After pulling a change to `dev/` or `.github/actions/rattle/` |
| `docker compose exec game bash` | A shell in the container |
| `docker compose down` | Remove the container. Builds and practice records are kept. |
| `docker compose down -v` | Also delete builds and practice records |

## Good to know

- Allow about 5 GB of disk space, and give Docker at least 4 GB of memory.
- The Rattle compiler is for Intel and AMD, so Docker translates it on Apple silicon. In Docker Desktop, turn on **Use Rosetta for x86_64/amd64 emulation** for the best speed.
- The tools and library versions come from [CI's own list](../.github/actions/rattle/action.yml), so the container and CI always match.
- To work on x86-64 Linux without Docker, `sh dev/setup.sh` puts the same tools beside this repo. See [the main README](../README.md#run-it-yourself).
- The container skips the server's proofs to start quickly. Never deploy a server built in it.
