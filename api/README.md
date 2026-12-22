# Rattle Trail API

The private records service, in Rattle, on the [rattle-tiny-api](https://github.com/jtrefry/rattle-tiny-api) framework. Only the trail server calls it. Everything except `/health`, `/ready`, and `/openapi.json` needs `Authorization: Bearer KEY`.

| Route | Use |
|---|---|
| `GET /newborns` | Every unclaimed newborn. The trail reads it at start. |
| `POST /newborns` | Create one or two, with looks no other snake has. `chainTraits` is the number the mint pass carries. |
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

To run the trail server against a fresh API, with a stand-in for the chain, from the repo root after `npm ci`:

```
node server/tests/connected.mjs api/bazel-bin/trail_api server/bazel-bin/trail_server
```

## The stock

`POST /stock` chooses traits for new snakes and lists them for drawing. `PUT /stock/{id}` keeps the addresses of a snake's three pictures, and only then can `POST /newborns` bring it to life. [`tools/snakes/stock.mjs`](../tools/snakes/stock.mjs) does the drawing.

## Deploy

See [`deploy/README.md`](../deploy/README.md). Records live in `/var/lib/rattle-trail-api`.
