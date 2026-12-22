# Rattle Trail API

The private records service, in Rattle, on the [rattle-tiny-api](https://github.com/jtrefry/rattle-tiny-api) framework. Only the trail server calls it. Everything except `/health`, `/ready`, and `/openapi.json` needs `Authorization: Bearer KEY`.

| Route | Use |
|---|---|
| `GET /newborns` | Every unclaimed newborn. The trail reads it at start. |
| `POST /newborns` | Create one or two, with looks no other snake has. |
| `POST /newborns/metadata` | Attach the Arweave ids. |
| `POST /claims`, `POST /gem-claims` | Record a confirmed mint. |
| `GET /snakes/{id}`, `GET /owners/{wallet}/snake` | Read a claimed snake, by id or by owner. |
| `POST /scores`, `GET /totals` | Add a score, read the all-time totals. |
| `GET`, `PUT /hikers/{wallet}` | Read and save a hiker look. |
| `GET /season` | The current season. |

Claims, gem claims, and scores can be sent again safely. A repeat returns the first result and counts once.

## Build and run

Rattle needs x86-64 Linux. Clone `rattle` and the `rattle-*` libraries next to this repo, then, from `api/`:

```
bazel test //:trail_api_test
bazel build //:trail_api
API_KEYS=dev-key DATA_DIR=data ./bazel-bin/trail_api
```

`PORT` defaults to 8080. Set `PGHOST`, `PGUSER`, `PGPASSWORD`, and `PGDATABASE` to keep the records in PostgreSQL instead of files.

To run the game's own tests against a fresh server, from the repo root:

```
TRAIL_API_URL=http://127.0.0.1:8080 TRAIL_API_KEY=dev-key node --test test/live.test.mjs
```

## Deploy

On the build VM, from merged `main`: `deploy/deploy-api.sh api/bazel-bin/trail_api`. Records live in `/var/lib/rattle-trail-api`.
