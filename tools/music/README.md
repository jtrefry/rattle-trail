# The music

`score.py` is the music of Rattle Trail, written as notes. It plays them on recordings of real instruments and makes the loops in `public/music/`.

| Piece | Where it plays | Length |
|---|---|---|
| `camp` | Before the trail, in the cabin basement, and at the end of a run | 96 s |
| `day` | On the trail | 144 s |
| `night` | On the trail, after dark | 96 s |
| `mine` | Underground | 96 s |
| `danger` | On top of the others, after a rattle nearby | 24 s |

All five keep to 80 beats a minute, in F major and D minor, so any one can follow or join any other on a bar line.

## No seam

- A loop is written around a circle. A note or an echo that passes the end carries on at the start.
- An MP3 adds a little silence at both ends, which would be heard as a gap. So each file holds half a second of the end before its start, and half a second of the start after its end. The player loops between two points that hold the same moment of the music.

## Make it again

You need `ffmpeg`, Python 3 with `numpy` and `scipy`, and the recordings in a folder named `music-samples` beside this repo:

```sh
mkdir -p ../music-samples && cd ../music-samples
for name in spanish-classical-guitar hang-D-minor world-percussion upright-piano-KW; do
  git clone --depth 1 https://github.com/freepats/$name
done
git clone --depth 1 https://github.com/sgossner/VSCO-2-CE vsco
cd ../rattle-trail && python3 tools/music/score.py public/music
```

Name pieces after the folder to make only those, such as `python3 tools/music/score.py public/music day`.

## Credits

The music was written for this game, and is under its MIT license. The recordings are in the public domain (CC0), so they ask for no credit. They deserve it:

- [FreePats](https://freepats.zenvoid.org/): Spanish classical guitar, hang, upright piano, and egg shaker
- [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) by Versilian Studios: strings, harp, flute, clarinet, horn, marimba, glockenspiel, and the large drum
