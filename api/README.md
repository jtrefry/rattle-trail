# Rattle Trail API

The private records service, in Rattle, built with [rattle-framework-api](https://github.com/jtrefry/rattle-framework-api). Only the trail server calls it. Everything except `/health` and `/ready` needs `Authorization: Bearer KEY`. With the key, `/openapi.json` describes every route.

| Route | Use |
|---|---|
| `GET /newborns` | Every unclaimed newborn. The trail reads it at start. |
| `POST /newborns` | Create one or two, with looks no other snake has. |
| `POST /claims` | Give a newborn to an account. |
| `GET /snakes/{id}`, `GET /owners/{account}/snakes` | Read one claimed snake, or all of an account's, newest first. |
| `GET /accounts/{account}`, `PUT /accounts/{account}/username` | Read an account, or take a unique username. |
| `POST /accounts/{account}/passkeys`, `.../passkeys/remove`, `.../sign-out` | Add or remove a passkey, or end every session. |
| `POST /passkeys/owner` | Find the account a passkey opens. |
| `POST /scores`, `GET /totals` | Add a score, read the all-time totals. |
| `GET`, `PUT /hikers/{account}` | Read and save a hiker look. |
| `GET /season` | The current season. |

Claims and scores can be sent again safely. A repeat returns the first result and counts once.

## Build and run

Rattle needs x86-64 Linux. Run `sh dev/setup.sh` from the repo root to put Rattle and its libraries beside this repo. [The main README](../README.md#run-it-yourself) lists what to install first. Then, from `api/`:

```
bazel test //:trail_api_test
bazel build //:trail_api
API_KEYS=trail:only-for-development DATA_DIR=data ./bazel-bin/trail_api
```

- `API_KEYS` says who may call the API: `NAME:KEY`, with commas between several. A key has at least 16 characters. One without a name is the trail server's, because the key on the live server is older than the names.
- `DATA_DIR` is where the records are, one JSON file each. [rattle-framework-store-files](https://github.com/jtrefry/rattle-framework-store-files) keeps them.
- `PORT` is 8080 if nothing else is set.

To run the trail server against a fresh API, from the repo root after `npm ci`:

```
node server/tests/connected.mjs api/bazel-bin/trail_api server/bazel-bin/trail_server
```

## The stock

`POST /stock` chooses traits for new snakes and lists them for drawing. `PUT /stock/{id}` keeps the names of a snake's three pictures, and only then can `POST /newborns` bring it to life. [`tools/snakes/stock.mjs`](../tools/snakes/stock.mjs) does the drawing.

## Deploy

See [`deploy/README.md`](../deploy/README.md). Records live in `/var/lib/rattle-trail-api`.
