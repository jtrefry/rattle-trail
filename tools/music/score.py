# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT

"""The music of Rattle Trail. Every piece is at 80 beats a minute, in F major and D minor,
and a whole number of 8-bar phrases long, so any one can fade into any other in time."""

import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from functools import cache
from itertools import repeat
from pathlib import Path

import numpy as np
from scipy.signal import resample_poly

from instruments import RATE, Instrument, band, midi, recording, SAMPLES
from mix import BAR, BEAT, Loop, master, room

V = "vsco/"
KIT = {
    "guitar": ("spanish-classical-guitar/samples", r"^([A-G]#?\d)\.flac"),
    "piano": ("upright-piano-KW/samples", r"^([A-G]#?\d)vL"),
    "hang": ("hang-D-minor/samples", r"^([A-G]b?\d)_", 0, False),
    "harp": (V + "Strings/Harp", r"_([A-G]#?\d)_"),
    "violins": (V + "Strings/Violin Section/susVib", r"_([A-G]#?\d)_v1", 1),
    "violas": (V + "Strings/Viola Section/susvib", r"_([A-G]#?\d)_v1", 1),
    "cellos": (V + "Strings/Cello Section/susvib", r"_([A-G]#?\d)_v1", 1),
    "tremolo": (V + "Strings/Cello Section/trem", r"_([A-G]#?\d)_v1", 1),
    "short": (V + "Strings/Cello Section/spic", r"_([A-G]#?\d)_v1", 1),
    "pizzicato": (V + "Strings/Solo Contrabass/Pizz", r"_([A-G]#?\d)_v1", 1),
    "bass": (V + "Strings/Solo Contrabass/SusVib", r"_([A-G]#?\d)_v1", 1),
    "flute": (V + "Woodwinds/Flute/susvib", r"_([A-G]#?\d)_v1", 1),
    "clarinet": (V + "Woodwinds/Clarinet/susLong", r"_([A-G]#?\d)_v1", 1),
    "horn": (V + "Brass/F Horn/sus", r"_([A-G]#?\d)_v1", 1),
    "marimba": (V + "Percussion/Marimba", r"_([A-G]#?\d)", 1),
    "glock": (V + "Percussion/Glock", r"_([A-G]#?\d)", 1),
}


@cache
def kit(name):
    return Instrument(*KIT[name])


@cache
def hits(folder, pick):
    found = [p for p in sorted((SAMPLES / folder).glob("*")) if pick in p.name and p.suffix in (".flac", ".wav")]
    if not found:
        raise SystemExit(f"no hits {pick} in {folder}")
    return found


GIANT = V + "VSCO 1 Percussion/drums/other/ethnic/giant/"

# Each chord: the thumb's two notes, then three for the fingers.
CHORDS = {
    "F": ("F2", "C3", "A3", "C4", "F4"),
    "C/E": ("E2", "C3", "G3", "C4", "E4"),
    "Dm7": ("D3", "A2", "F3", "C4", "F4"),
    "Dm": ("D3", "A2", "F3", "A3", "D4"),
    "Bbmaj7": ("A#2", "F2", "F3", "A3", "D4"),
    "Bbadd9": ("A#2", "F2", "F3", "C4", "D4"),
    "F/A": ("A2", "C3", "F3", "C4", "F4"),
    "C": ("C3", "G2", "G3", "C4", "E4"),
    "Csus": ("C3", "G2", "G3", "C4", "F4"),
    "Gm7": ("G2", "D3", "F3", "A#3", "D4"),
    "Dm/F": ("F2", "D3", "A3", "D4", "F4"),
    "Am7": ("A2", "E3", "G3", "C4", "E4"),
    "Dm9": ("D3", "A2", "F3", "C4", "E4"),
}
VERSE = ["F", "C/E", "Dm7", "Bbmaj7", "F/A", "C", "Bbadd9", ("Csus", "C")]
CHORUS = ["Dm", "Bbmaj7", "F", "C", "Gm7", "Dm/F", "Bbadd9", ("Csus", "C")]
BRIDGE = ["Bbmaj7", "C", "Am7", "Dm7", "Gm7", "F/A", "Bbadd9", ("Csus", "C")]

# Tunes: (beat, length, note), counted from the start of the phrase.
VERSE_TUNE = [
    (1, .5, "A4"), (1.5, .5, "C5"), (2, 1.5, "F5"), (3.5, .5, "E5"),
    (4, 1.5, "D5"), (5.5, .5, "C5"), (6, 1.75, "G4"),
    (9, .5, "A4"), (9.5, .5, "C5"), (10, 1.5, "D5"), (11.5, .5, "F5"),
    (12, .5, "E5"), (12.5, .5, "D5"), (13, .9, "C5"), (14, 1.75, "D5"),
    (17, .5, "A4"), (17.5, .5, "C5"), (18, 1.5, "F5"), (19.5, .5, "G5"),
    (20, 1.5, "E5"), (21.5, .5, "D5"), (22, 1.75, "C5"),
    (24.5, .5, "D5"), (25, .5, "F5"), (25.5, .5, "D5"), (26, 1, "C5"), (27, 1, "A#4"),
    (28, 1, "C5"), (29, .5, "A#4"), (29.5, 2, "G4"),
]
CHORUS_TUNE = [
    (0, 1.5, "A5"), (1.5, .5, "G5"), (2, 1, "F5"), (3, 1, "D5"),
    (4, 1, "F5"), (5, .5, "E5"), (5.5, .5, "D5"), (6, 2, "D5"),
    (8, 1, "C5"), (9, 1, "F5"), (10, 1.5, "A5"), (11.5, .5, "G5"),
    (12, 3, "G5"),
    (16, 1.5, "A#5"), (17.5, .5, "A5"), (18, 1, "G5"), (19, 1, "F5"),
    (20, 1.5, "A5"), (21.5, .5, "F5"), (22, 2, "D5"),
    (24, 1, "D5"), (25, 1, "F5"), (26, 1, "G5"), (27, 1, "F5"),
    (28, 2, "F5"), (30, 1.9, "E5"),
]
BRIDGE_TUNE = [
    (0, 3, "D4"), (3, 1, "F4"), (4, 3.5, "E4"), (8, 2, "G4"), (10, 2, "E4"), (12, 3.5, "F4"),
    (16, 2, "A#4"), (18, 2, "A4"), (20, 3, "C5"), (23, 1, "A4"), (24, 2, "A#4"), (26, 2, "D5"), (28, 3.6, "C5"),
]


def halves(chord):
    """The chord at beat 0 and at beat 2 of a bar."""
    return chord if isinstance(chord, tuple) else (chord, chord)


def picking(loop, start, chords, strength=1.0, busy=True, part="guitar"):
    """Fingerpicking: the thumb on the beat, and the fingers between."""
    for bar, chord in enumerate(chords):
        first, second = (CHORDS[name] for name in halves(chord))
        steps = [(0, first[0], 1.0), (.5, first[2], .6), (1, first[3], .72), (1.5, first[4], .8),
                 (2, second[1], .85), (2.5, second[3], .62), (3, second[4], .76), (3.5, second[2], .55)]
        if busy and bar % 2:
            steps += [(1.75, first[3], .42), (3.25, second[3], .4)]
        if busy and bar % 4 == 3:
            steps += [(3.75, second[4], .45)]
        for beat, note, force in steps:
            force *= strength * loop.rand.uniform(.86, 1.08)
            low = midi(note) < 53
            sound = kit("guitar").play(midi(note), 2.6 if low else 1.7, .5)
            sound = band(sound, None, 2600 + 5200 * force, 1)
            loop.add(part, sound, start + bar * 4 + beat, force, -.12 if low else .16, .007)


def tune(loop, name, start, notes, part=None, shift=0, gain=1.0, pan=0.0, early=.0, release=.22, attack=.02, long=1.04):
    for beat, length, note in notes:
        sound = kit(name).play(midi(note) + shift, length * BEAT * long, release, attack)
        swell = .82 + .18 * min(1, length / 1.5) + .1 * (midi(note) - 72) / 12
        loop.add(part or name, sound, start + beat - early / BEAT, gain * swell, pan, .01)


def strings(loop, start, chords, gain=1.0, high=True, hold=1):
    """Long chords, each player moving as little as they can."""
    last = {"violas": 60, "violins": 67, "violins2": 72}
    for bar in range(0, len(chords), hold):
        for half, chord in enumerate(halves(chords[bar])):
            if half and not isinstance(chords[bar], tuple):
                continue
            span = 2 if isinstance(chords[bar], tuple) else 4 * hold
            notes = CHORDS[chord]
            at = start + bar * 4 + half * 2
            root = midi(notes[0]) + (12 if midi(notes[0]) < 40 else 0)
            loop.add("cellos", kit("cellos").play(root, span * BEAT * 1.05, .7, .25), at - .15, gain, .3, .012)
            tones = {midi(n) % 12 for n in notes[2:]}
            for desk in ("violas", "violins", "violins2") if high else ("violas",):
                near = min((n for n in range(last[desk] - 7, last[desk] + 8) if n % 12 in tones and n != last.get("used")),
                           key=lambda n: abs(n - last[desk]) + .3 * abs(n - {"violas": 60, "violins": 67, "violins2": 72}[desk]))
                last[desk] = last["used"] = near
                name = desk.rstrip("2")
                loop.add(name, kit(name).play(near, span * BEAT * 1.05, .8, .3), at - .18, gain * .8,
                         {"violas": .15, "violins": -.35, "violins2": -.2}[desk], .012)


def plucked_bass(loop, start, chords, gain=1.0):
    for bar, chord in enumerate(chords):
        first, second = halves(chord)
        for beat, note, force in ((0, CHORDS[first][0], 1), (2.5, CHORDS[second][0], .55), (3, CHORDS[second][1], .7)):
            n = midi(note)
            loop.add("pizzicato", kit("pizzicato").play(n - 12 if n > 45 else n, 1.3, .3), start + bar * 4 + beat, gain * force, 0, .008)


def shaker(loop, start, bars, gain=1.0):
    soft = hits("world-percussion/samples/EggShaker", "")
    for step in range(bars * 8):
        force = (1, .45, .7, .5)[step % 4] * loop.rand.uniform(.8, 1.1)
        sound = recording(soft[int(loop.rand.integers(len(soft)))])[:int(.3 * RATE)]
        loop.add("shaker", sound / np.abs(sound).max(), start + step / 2, gain * force, .35, .006)


def drum(loop, part, folder, pick, beat, gain, pan=0.0, seconds=2.5):
    takes = hits(folder, pick)
    sound = recording(takes[int(loop.rand.integers(len(takes)))])[:int(seconds * RATE)]
    # The big drum sounds a C and a quarter. Bend it up to D, like everybody else.
    sound = resample_poly(sound, 1000, 1106, axis=0)
    sound = sound * np.linspace(1, 0, len(sound))[:, None] ** .5
    loop.add(part, sound / np.abs(sound).max(), beat, gain, pan, .006)


def soft_drums(loop, start, bars, gain=1.0):
    for bar in range(bars):
        at = start + bar * 4
        drum(loop, "drum", GIANT + "hand", "_p", at, gain, -.05)
        drum(loop, "drum", GIANT + "hand", "_pp", at + 2.5, gain * .55, .05)
        if bar % 4 == 3:
            drum(loop, "drum", GIANT + "hand", "_pp", at + 3.5, gain * .5, .1)


def day():
    """Walking: six phrases, from a lone guitar to everybody and back."""
    loop = Loop(48, 11)
    picking(loop, 0, VERSE, .8, busy=False)
    picking(loop, 32, VERSE)
    picking(loop, 64, VERSE)
    picking(loop, 96, CHORUS, 1.05)
    picking(loop, 128, BRIDGE, .8, busy=False)
    picking(loop, 160, VERSE, .92)
    # The tune: flute, then guitar and flute, then violins, a horn for the bridge, and the guitar alone.
    tune(loop, "flute", 32, VERSE_TUNE, pan=-.15, early=.05, attack=.04)
    tune(loop, "guitar", 64, VERSE_TUNE, part="lead", pan=.05, release=.6, long=1.6, attack=0)
    tune(loop, "flute", 64, [n for n in VERSE_TUNE if n[0] >= 16], shift=0, gain=.7, pan=-.15, early=.05, attack=.04)
    tune(loop, "violins", 96, CHORUS_TUNE, part="singing", pan=-.25, early=.13, release=.35, attack=.08, long=1.12)
    tune(loop, "flute", 96, [n for n in CHORUS_TUNE if n[0] >= 16], gain=.55, pan=-.1, early=.05, attack=.05)
    tune(loop, "horn", 128, BRIDGE_TUNE, pan=.25, early=.06, release=.4, attack=.05, long=1.08)
    tune(loop, "guitar", 160, VERSE_TUNE, part="lead", pan=.05, release=.6, long=1.6, attack=0)
    strings(loop, 32, VERSE, .6, high=False)
    strings(loop, 64, VERSE, .8)
    strings(loop, 96, CHORUS, 1.05)
    strings(loop, 128, BRIDGE, .85)
    strings(loop, 160, VERSE, .5, high=False)
    for start, chords, gain in ((64, VERSE, .9), (96, CHORUS, 1.1), (128, BRIDGE, .7)):
        plucked_bass(loop, start, chords, gain)
    shaker(loop, 64, 8, .7)
    shaker(loop, 96, 8, 1)
    soft_drums(loop, 80, 4, .6)
    soft_drums(loop, 96, 8, 1)
    # A harp climbs through each chord of the bridge.
    for bar, chord in enumerate(BRIDGE):
        for i, note in enumerate(CHORDS[halves(chord)[0]][2:] + ("C5",)):
            if note != "C5" or chord in ("C", "Am7", "Dm7"):
                loop.add("harp", kit("harp").play(midi(note) + 12, 2.5, .8), 128 + bar * 4 + 1 + i / 2, .8 - .1 * i, -.4)
    for part, level in {"guitar": -22.5, "lead": -19.5, "flute": -20.5, "singing": -20, "horn": -21.5, "cellos": -26,
                        "violas": -29, "violins": -28.5, "pizzicato": -25, "shaker": -36, "drum": -28, "harp": -29}.items():
        loop.level(part, level)
    loop.shape("violins", 200, 6500)
    loop.shape("singing", 200, 6500)
    loop.shape("shaker", 2500, 9000)
    sends = {"guitar": .16, "lead": .24, "flute": .36, "singing": .38, "horn": .42, "cellos": .3, "violas": .35,
             "violins": .38, "pizzicato": .1, "shaker": .12, "drum": .25, "harp": .4}
    return loop, sends, room(2.3)


def night():
    """After dark: the same tune at half the pace, with room around every note."""
    loop = Loop(32, 23)
    chords = ["Dm9", "Bbmaj7", "F/A", "C", "Gm7", "Dm/F", "Bbadd9", "Am7"] * 2
    for i, chord in enumerate(chords):
        at, notes = i * 8, CHORDS[chord]
        strings(loop, at, [chord, chord], .8, high=i >= 4, hold=2)
        for beat, n, force in ((0, 0, .9), (1, 2, .5), (2.5, 3, .6), (4, 4, .7), (5.5, 3, .42)):
            loop.add("guitar", band(kit("guitar").play(midi(notes[n]), 3.4, .8), None, 3200, 1), at + beat, force * loop.rand.uniform(.85, 1.05), .1 * (n - 2), .014)
        if i % 2:
            for k, n in enumerate((4, 3)):
                loop.add("glock", kit("glock").play(midi(notes[n]) + 24, 3, .9), at + 6 + k * .75, .7 - .2 * k, -.45 + .9 * (i % 4 > 1), .012)
    slow = [(2 * b, 2 * d, n) for b, d, n in VERSE_TUNE if b < 16]
    tune(loop, "clarinet", 32, [(b, d, n) for b, d, n in slow], shift=-12, pan=.2, early=.05, release=.5, attack=.1)
    tune(loop, "flute", 96, [(b, d, n) for b, d, n in slow], shift=0, gain=.9, pan=-.2, early=.05, release=.5, attack=.1)
    for bar in range(0, 32, 4):
        drum(loop, "drum", GIANT + "hand", "_ppp", bar * 4, .8)
    for part, level in {"guitar": -24, "cellos": -27, "violas": -29, "violins": -30, "clarinet": -22.5, "flute": -23,
                        "glock": -35, "drum": -31}.items():
        loop.level(part, level)
    loop.shape("violins", 200, 4500)
    sends = {"guitar": .4, "cellos": .4, "violas": .5, "violins": .6, "clarinet": .5, "flute": .6, "glock": .8, "drum": .4}
    return loop, sends, room(3.8, 2, 3600, .035)


HANG = [  # Threes against the beat. Rows of (eighth note, note).
    [(0, "D4"), (3, "A4"), (6, "F4"), (8, "E4"), (11, "A4"), (14, "C5")],
    [(0, "D4"), (3, "A4"), (6, "G4"), (8, "F4"), (11, "C5"), (13, "A4"), (14, "G4")],
    [(0, "A3"), (3, "E4"), (6, "G4"), (8, "A4"), (11, "E4"), (14, "C5")],
    [(0, "A3"), (3, "F4"), (6, "Bb4"), (8, "A4"), (11, "F4"), (14, "D5"), (15, "C5")],
]


def mine():
    """Underground: a hang, its echoes, and something large that breathes below."""
    loop = Loop(32, 37)
    for bar in range(0, 32, 2):
        phrase = bar // 8
        row = HANG[(bar // 2) % 4]
        for step, note in row:
            if phrase in (0, 2) and step in (6, 13, 15):
                continue
            force = (1 if step == 0 else .62) * loop.rand.uniform(.8, 1.05)
            loop.add("hang", kit("hang").play(midi(note), 2.4, .5), bar * 4 + step / 2, force, .25 * np.sin(step), .008)
    lows = ["D2", "D2", "A#1", "C2", "D2", "D2", "G1", "A1"]
    for i, note in enumerate(lows):
        loop.add("bass", kit("bass").play(midi(note), 4.1 * BAR, 1.6, 1.2), i * 16, 1, 0)
        loop.add("cellos", kit("cellos").play(midi(note) + 19, 4 * BAR, 1.6, 1.8), i * 16 + 2, .6, .3)
        if i % 2:
            loop.add("tremolo", kit("tremolo").play(midi(note) + 24, 1.9 * BAR, 1.8, 2.6), i * 16 + 6, 1, -.35)
    for bar, notes in ((8, ("D3", "F3", "A3")), (12, ("A2", "C3", "E3")), (22, ("D3", "A3", "F3")), (24, ("G2", "A#2", "D3")), (28, ("A2", "E3", "C3"))):
        for i, note in enumerate(notes):
            loop.add("marimba", kit("marimba").play(midi(note), 2, .5), bar * 4 + 1 + i * 1.5, .9 - .15 * i, -.3 + .3 * i, .01)
    tune(loop, "clarinet", 64, [(2, 3, "D4"), (5, 1, "F4"), (6, 5, "E4"), (14, 2, "C4"), (16, 6, "D4"), (26, 2, "A3"), (28, 1.5, "C4"), (29.5, 6, "D4")], pan=.3, release=.8, attack=.2)
    for bar in range(0, 32, 4):
        drum(loop, "drum", GIANT + "mallet", "_pp", bar * 4, 1)
        drum(loop, "drum", GIANT + "hand", "_pp", bar * 4 + 10.5, .5)
    for part, level in {"hang": -21.5, "bass": -25, "cellos": -30, "tremolo": -32, "marimba": -28, "clarinet": -25.5, "drum": -28}.items():
        loop.level(part, level)
    loop.echo("hang", .75, .42)
    loop.echo("marimba", 1.5, .5)
    sends = {"hang": .4, "bass": .15, "cellos": .5, "tremolo": .8, "marimba": .7, "clarinet": .8, "drum": .6}
    return loop, sends, room(4.6, 3, 3000, .045)


def camp():
    """By the fire: piano and guitar, and then a cello has the tune."""
    loop = Loop(32, 53)
    for start, chords, force in ((0, VERSE, .8), (32, VERSE, .9), (64, CHORUS, .95), (96, VERSE, .8)):
        picking(loop, start, chords, force, busy=start in (32, 64))
    def piano(start, notes, gain=1.0):
        tune(loop, "piano", start, notes, gain=gain, pan=-.2, release=.5, long=1.5, attack=0)
    piano(0, VERSE_TUNE)
    tune(loop, "cellos", 32, [(b, d, n) for b, d, n in VERSE_TUNE], part="singing", shift=-12, pan=.2, early=.12, release=.4, attack=.08, long=1.1)
    piano(32, [(b * 4 + 2 + i / 2, 1.5, CHORDS[halves(c)[1]][2 + i]) for b, c in enumerate(VERSE) for i in range(3)], .5)
    piano(64, CHORUS_TUNE, 1)
    tune(loop, "cellos", 64, [(0, 4, "F3"), (4, 4, "D3"), (8, 4, "C3"), (12, 4, "E3"), (16, 4, "D3"), (20, 4, "A3"), (24, 4, "F3"), (28, 2, "F3"), (30, 2, "E3")], part="singing", gain=.7, pan=.2, early=.12, release=.5, attack=.15)
    piano(96, [n for n in VERSE_TUNE if n[0] < 16] + [(16, 4, "F4"), (20, 4, "E4"), (24, 4, "D4"), (28, 3, "C4")], .85)
    strings(loop, 64, CHORUS, .7)
    strings(loop, 96, VERSE, .5, high=False)
    for part, level in {"guitar": -24, "piano": -20.5, "singing": -20.5, "cellos": -28, "violas": -30, "violins": -30}.items():
        loop.level(part, level)
    loop.shape("violins", 200, 5500)
    sends = {"guitar": .16, "piano": .25, "singing": .35, "cellos": .3, "violas": .35, "violins": .4}
    return loop, sends, room(2.0, 4)


def danger():
    """Laid over any of the others while a snake is after you. It keeps to D and A, which suit every chord."""
    loop = Loop(8, 71)
    for bar in range(8):
        at = bar * 4
        for beat, force in ((0, 1), (.75, .6), (2, .85), (2.75, .5)):
            drum(loop, "heart", GIANT + "mallet", "_pp" if force < .8 else "_mf", at + beat, force, 0, 1.6)
        for step in range(8):
            note = ("D2", "D2", "A2", "D2", "D2", "D3", "A2", "D2")[step] if bar % 4 < 3 else ("D2", "D2", "A2", "D2", "E2", "E2", "A2", "A2")[step]
            loop.add("short", kit("short").play(midi(note), .3, .12), at + step / 2, (1, .5, .75, .5)[step % 4] * loop.rand.uniform(.9, 1.05), .2, .004)
        if bar % 4 == 2:
            loop.add("tremolo", kit("tremolo").play(midi("A3"), 1.8 * BAR, .5, 1.8), at, 1, -.3)
    for part, level in {"heart": -21, "short": -24, "tremolo": -29}.items():
        loop.level(part, level)
    loop.shape("short", 60, 3000)
    # Its overtones are not notes of this key. Keep the thump.
    loop.shape("heart", None, 125)
    loop.level("heart", -21)
    return loop, {"heart": .2, "short": .18, "tremolo": .5}, room(1.8, 5, 3000)


# ---- Songs a player can choose, which play wherever they are. ----

SADDLE_A = ["F", "Bbadd9", "F", "C", "Dm7", "Bbmaj7", ("Csus", "C"), "F"]
SADDLE_B = ["Dm", "Bbmaj7", "F", "C", "Gm7", "Dm/F", "Bbadd9", ("Csus", "C")]
SADDLE_TUNE = [
    (0, .75, "C5"), (.75, .25, "D5"), (1, .5, "F5"), (1.5, 1.4, "A5"), (3, .5, "G5"), (3.5, .5, "F5"),
    (4, 1.5, "D5"), (5.5, .5, "F5"), (6, 1.6, "D5"),
    (8, .75, "C5"), (8.75, .25, "D5"), (9, .5, "F5"), (9.5, 1.4, "G5"), (11, .5, "A5"), (11.5, .5, "F5"),
    (12, 2.6, "G5"), (15, .5, "E5"), (15.5, .5, "G5"),
    (16, .75, "A5"), (16.75, .25, "G5"), (17, .5, "F5"), (17.5, 1.4, "C5"), (19, .5, "D5"), (19.5, .5, "F5"),
    (20, 1.5, "D5"), (21.5, .5, "C5"), (22, 1.6, "A#4"),
    (24, .5, "C5"), (24.5, .5, "D5"), (25, .5, "F5"), (25.5, 1.4, "G5"), (27, .5, "E5"), (27.5, .5, "D5"),
    (28, 3, "F5"),
]
SADDLE_RIDE = [
    (0, 1, "A5"), (1, .5, "F5"), (1.5, 1.4, "D5"), (3, .5, "E5"), (3.5, .5, "F5"),
    (4, 1.5, "F5"), (5.5, .5, "D5"), (6, 1.6, "A#4"),
    (8, 1, "C5"), (9, .5, "F5"), (9.5, 1.9, "A5"), (11.5, .5, "G5"), (12, 3, "G5"),
    (16, 1, "A#5"), (17, .5, "A5"), (17.5, 1.4, "G5"), (19, .5, "F5"), (19.5, .5, "G5"),
    (20, 1.5, "A5"), (21.5, .5, "F5"), (22, 1.6, "D5"),
    (24, .5, "D5"), (24.5, .5, "F5"), (25, 1, "A#5"), (26, .5, "A5"), (26.5, 1.4, "F5"),
    (28, 1.5, "G5"), (29.5, .5, "E5"), (30, 1.7, "C5"),
]
WORLD = "world-percussion/samples/"


def tap(loop, part, folder, pick, beat, gain, pan=0.0, seconds=.6):
    """One stroke of a small drum. Its pitch is too short to matter."""
    takes = hits(WORLD + folder, pick)
    sound = recording(takes[int(loop.rand.integers(len(takes)))])[:int(seconds * RATE)]
    sound = sound * np.linspace(1, 0, len(sound))[:, None] ** .5
    loop.add(part, sound / np.abs(sound).max(), beat, gain * loop.rand.uniform(.88, 1.06), pan, .005)


def strum(loop, start, chords, gain=1.0):
    """An easy canter: long, short-short, long."""
    for bar, chord in enumerate(chords):
        for beat, span, force, down in ((0, 1.1, 1, True), (1, .5, .55, True), (1.5, .5, .5, False),
                                        (2, 1.1, .85, True), (3, .5, .6, True), (3.5, .5, .55, False)):
            notes = CHORDS[halves(chord)[beat >= 2]][1:]
            for i, note in enumerate(notes if down else notes[::-1][:3]):
                sound = band(kit("guitar").play(midi(note), span * BEAT, .25), 110, 4200, 1)
                loop.add("strum", sound, start + bar * 4 + beat + i * .018, gain * force * (.9 if i else 1), .22, .005)


def saddle():
    """A canter in the sun, with a tune to whistle."""
    loop = Loop(32, 91)
    for start, chords, gain in ((0, SADDLE_A, .85), (32, SADDLE_A, 1), (64, SADDLE_B, 1.05), (96, SADDLE_A, 1)):
        strum(loop, start, chords, gain)
        plucked_bass(loop, start, chords, 1)
    tune(loop, "guitar", 0, SADDLE_TUNE, part="lead", pan=-.12, release=.5, long=1.5, attack=0)
    tune(loop, "flute", 32, SADDLE_TUNE, pan=-.15, early=.05, attack=.04)
    tune(loop, "violins", 64, SADDLE_RIDE, part="singing", pan=-.25, early=.13, release=.35, attack=.08, long=1.1)
    tune(loop, "guitar", 96, SADDLE_TUNE, part="lead", pan=-.12, release=.5, long=1.5, attack=0)
    tune(loop, "flute", 96, [n for n in SADDLE_TUNE if n[0] >= 16], gain=.75, pan=-.2, early=.05, attack=.04)
    strings(loop, 64, SADDLE_B, .8)
    strings(loop, 96, SADDLE_A, .55, high=False)
    # Two notes of marimba answer the end of each line.
    for start in (32, 96):
        for bar, notes in ((3, ("E5", "G5")), (7, ("A5", "C6"))):
            for i, note in enumerate(notes):
                loop.add("marimba", kit("marimba").play(midi(note), 1, .3), start + bar * 4 + 2.5 + i * .5, 1 - .2 * i, .4, .006)
    for bar in range(32):
        at = bar * 4
        if bar >= 4:
            tap(loop, "cajon", "CajonFlamenco", "10", at, 1)
            tap(loop, "cajon", "CajonFlamenco", "10", at + 2.5, .7)
            for beat in (1, 3):
                tap(loop, "cajon", "CajonFlamenco", "20", at + beat, .6, .05)
        if 16 <= bar < 24:
            for beat in (1, 3):
                tap(loop, "clap", "Tambourine", "", at + beat, .8, .3, .4)
    shaker(loop, 32, 24, .9)
    for part, level in {"strum": -24, "lead": -19.5, "flute": -20.5, "singing": -20.5, "cellos": -28, "violas": -30, "violins": -30,
                        "pizzicato": -24, "marimba": -27, "cajon": -26, "clap": -36, "shaker": -36}.items():
        loop.level(part, level)
    loop.shape("singing", 200, 6500)
    loop.shape("violins", 200, 6500)
    loop.shape("shaker", 2500, 9000)
    sends = {"strum": .14, "lead": .22, "flute": .34, "singing": .36, "cellos": .3, "violas": .35, "violins": .38, "pizzicato": .08,
             "marimba": .3, "cajon": .12, "clap": .25, "shaker": .1}
    return loop, sends, room(2.0, 6)


CREEK = ["F", "Am7", "Bbmaj7", "C", "Dm7", "F/A", "Gm7", ("Csus", "C")]
CREEK_TUNE = [
    (0, 3, "C5"), (3, 1, "D5"), (4, 3.4, "E5"), (8, 2, "D5"), (10, 1, "F5"), (11, 1, "A5"), (12, 3.4, "G5"),
    (16, 2, "F5"), (18, 1, "E5"), (19, 1, "D5"), (20, 3.4, "C5"), (24, 2, "A#4"), (26, 2, "D5"), (28, 2, "C5"), (30, 1.6, "G4"),
]


def creek():
    """Water over stones: a harp that never stops, and slow voices above it."""
    loop = Loop(32, 113)
    wave = (0, 1, 2, 3, 4, 3, 2, 3)
    for turn in range(4):
        for bar, chord in enumerate(CREEK):
            for step in range(8):
                notes = CHORDS[halves(chord)[step >= 4]]
                n = midi(notes[wave[(step + 2 * (turn % 2)) % 8]]) + 12
                force = (1 if step == 0 else .55 + .12 * (step % 2)) * loop.rand.uniform(.86, 1.06)
                loop.add("harp", kit("harp").play(n, 2.2, .7), turn * 32 + bar * 4 + step / 2, force, -.25 + .07 * wave[step], .009)
            if turn:
                root = midi(CHORDS[halves(chord)[0]][0])
                loop.add("bass", kit("bass").play(root - 12 if root > 45 else root, 3.9 * BEAT, .5, .15), turn * 32 + bar * 4, 1, 0, .01)
    tune(loop, "clarinet", 32, CREEK_TUNE, shift=-12, pan=.2, early=.05, release=.4, attack=.07)
    tune(loop, "flute", 64, CREEK_TUNE, pan=-.2, early=.05, release=.4, attack=.06)
    tune(loop, "clarinet", 64, [(b, d, {"C5": "A4", "D5": "F4", "E5": "C5", "F5": "D5", "A5": "F5", "G5": "E5", "A#4": "G4", "G4": "E4"}[n]) for b, d, n in CREEK_TUNE],
         gain=.6, pan=.25, early=.05, release=.4, attack=.08)
    tune(loop, "cellos", 96, CREEK_TUNE, part="singing", shift=-12, pan=.2, early=.12, release=.5, attack=.1, long=1.1)
    strings(loop, 64, CREEK, .8)
    strings(loop, 96, CREEK, .55)
    for turn, bar, note in ((1, 3, "C7"), (2, 1, "E7"), (2, 5, "C7"), (3, 3, "G6"), (3, 7, "C7")):
        loop.add("glock", kit("glock").play(midi(note) - 12, 3, .9), turn * 32 + bar * 4 + 3, .8, .45, .01)
    for part, level in {"harp": -21, "bass": -26, "clarinet": -22, "flute": -21.5, "singing": -21, "cellos": -28, "violas": -30,
                        "violins": -30, "glock": -36}.items():
        loop.level(part, level)
    loop.shape("violins", 200, 5500)
    sends = {"harp": .3, "bass": .12, "clarinet": .4, "flute": .45, "singing": .4, "cellos": .35, "violas": .4, "violins": .45, "glock": .7}
    return loop, sends, room(3.0, 7, 4200)


STARS = ["Dm9", "Bbmaj7", "F/A", "C/E", "Gm7", "Dm/F", "Bbadd9", ("Csus", "C")]
STARS_TUNE = [
    (0, 1.5, "A5"), (1.5, .5, "F5"), (2, 2, "E5"), (4, 3, "D5"), (7, 1, "C5"), (8, 1.5, "C5"), (9.5, .5, "F5"), (10, 2, "A5"),
    (12, 3.5, "G5"), (16, 1.5, "F5"), (17.5, .5, "G5"), (18, 2, "A#5"), (20, 3, "A5"), (23, 1, "F5"),
    (24, 2, "D5"), (26, 2, "F5"), (28, 2, "G5"), (30, 1.7, "E5"),
]


def stars():
    """A piano by itself, late, until the others come and sit with it."""
    loop = Loop(32, 131)
    for turn in range(4):
        for bar, chord in enumerate(STARS):
            for beat, n, force in ((0, 0, .8), (1, 2, .42), (1.5, 3, .4), (2, 1, .55), (3, 3, .42), (3.5, 2, .34)):
                note = midi(CHORDS[halves(chord)[beat >= 2]][n])
                sound = band(kit("piano").play(note, 2.4, .7), None, 3000, 1)
                loop.add("left", sound, turn * 32 + bar * 4 + beat, force * loop.rand.uniform(.88, 1.06), .12, .012)
    def right(start, notes, gain=1.0):
        tune(loop, "piano", start, notes, part="right", gain=gain, pan=-.15, release=.7, long=1.7, attack=0)
    right(0, STARS_TUNE, .9)
    right(32, STARS_TUNE)
    tune(loop, "cellos", 32, [(0, 4, "F3"), (4, 4, "D3"), (8, 4, "C3"), (12, 4, "G3"), (16, 4, "A#3"), (20, 4, "A3"), (24, 4, "F3"), (28, 4, "E3")],
         part="singing", gain=.7, pan=.25, early=.12, release=.7, attack=.2)
    tune(loop, "cellos", 64, STARS_TUNE, part="singing", shift=-12, pan=.2, early=.12, release=.5, attack=.1, long=1.1)
    right(64, [(b * 4 + 2 + i / 2, 1.6, CHORDS[halves(c)[1]][4 - i]) for b, c in enumerate(STARS) for i in range(3)], .55)
    right(96, [n for n in STARS_TUNE if n[0] < 16] + [(16, 4, "D5"), (20, 4, "C5"), (24, 4, "A#4"), (28, 3.6, "G4")], .85)
    strings(loop, 64, STARS, .8)
    strings(loop, 96, STARS, .5, high=False)
    for part, level in {"left": -24.5, "right": -20.5, "singing": -21.5, "cellos": -29, "violas": -31, "violins": -31}.items():
        loop.level(part, level)
    loop.shape("violins", 200, 4500)
    sends = {"left": .3, "right": .38, "singing": .42, "cellos": .4, "violas": .45, "violins": .5}
    return loop, sends, room(3.2, 8, 4000)


CANYON = ["Dm", "Dm", "Bbmaj7", "C", "Dm", "F/A", "Gm7", "Am7"]
CANYON_TUNE = [
    (0, 1.5, "D5"), (1.5, .5, "E5"), (2, .5, "F5"), (2.5, 1.4, "A5"), (4, 1, "G5"), (5, .5, "F5"), (5.5, 1.9, "D5"),
    (8, 1.5, "D5"), (9.5, .5, "F5"), (10, .5, "A5"), (10.5, 1.4, "A#5"), (12, 1, "G5"), (13, .5, "E5"), (13.5, 1.9, "C5"),
    (16, 1.5, "D5"), (17.5, .5, "F5"), (18, .5, "A5"), (18.5, 1.4, "C6"), (20, 1, "A5"), (21, .5, "G5"), (21.5, 1.9, "F5"),
    (24, 1, "D5"), (25, .5, "F5"), (25.5, 1.4, "G5"), (27, 1, "A#5"), (28, 2, "A5"), (30, 1.6, "E5"),
]


def canyon():
    """Riding hard through red rock: hand drums, a hang, and a horn that answers."""
    loop = Loop(32, 151)
    for bar in range(32):
        at = bar * 4
        full = bar >= 8 and bar % 16 != 15
        for beat, pick, force in ((0, "doom", 1), (1.5, "tak", .5), (2, "doom", .8), (2.75, "tak", .4), (3, "tak", .6), (3.5, "tak", .42)):
            if full or pick == "doom":
                tap(loop, pick, "Darbuka", pick, at + beat, force, .1 if pick == "tak" else 0, .8)
        if bar >= 16 and bar % 2:
            for beat, force in ((2.25, .5), (2.5, .7), (3.25, .5), (3.75, .8)):
                tap(loop, "bongo", "Bongos", "1_0", at + beat, force, -.35, .5)
        chord = CHORDS[CANYON[bar % 8]]
        for step, n in enumerate((0, 2, 1, 2, 0, 3, 1, 2)):
            note = midi(chord[n])
            loop.add("short", kit("short").play(note - 12 if note > 52 else note, .3, .12), at + step / 2, (1, .5, .7, .5)[step % 4] * loop.rand.uniform(.9, 1.05), .2, .004)
    for bar in range(0, 32, 2):
        if bar // 8 in (0, 2):
            for step, note in ((0, "D4"), (3, "A4"), (6, "F4"), (8, "D4"), (11, "A4"), (13, "C5"), (14, "A4")):
                loop.add("hang", kit("hang").play(midi(note), 1.8, .4), bar * 4 + step / 2, (1 if step == 0 else .65) * loop.rand.uniform(.85, 1.05), -.25, .007)
    tune(loop, "clarinet", 32, CANYON_TUNE, shift=-12, pan=.2, early=.05, attack=.04)
    tune(loop, "horn", 64, [(0, 4, "D4"), (4, 3.6, "A4"), (8, 4, "A#4"), (12, 3.6, "G4"), (16, 4, "A4"), (20, 3.6, "C5"), (24, 4, "A#4"), (28, 3.6, "A4")],
         pan=.3, early=.06, release=.4, attack=.06, long=1.06)
    tune(loop, "violins", 96, CANYON_TUNE, part="singing", pan=-.25, early=.13, release=.3, attack=.07, long=1.1)
    tune(loop, "horn", 96, [(12, 3.6, "E4"), (20, 3.6, "A4"), (28, 3.6, "C5")], gain=.8, pan=.3, early=.06, release=.4, attack=.06)
    strings(loop, 64, CANYON, .7)
    strings(loop, 96, CANYON, .8)
    for bar in range(0, 32, 8):
        drum(loop, "drum", GIANT + "mallet", "_mf", bar * 4, 1)
    for part, level in {"doom": -24, "tak": -28, "bongo": -31, "short": -26, "hang": -23.5, "clarinet": -21, "horn": -21.5, "singing": -20.5,
                        "cellos": -29, "violas": -31, "violins": -31, "drum": -28}.items():
        loop.level(part, level)
    loop.shape("short", 60, 3200)
    loop.shape("singing", 200, 6500)
    loop.shape("violins", 200, 6000)
    loop.echo("hang", .75, .3, 3)
    sends = {"doom": .15, "tak": .2, "bongo": .25, "short": .18, "hang": .35, "clarinet": .35, "horn": .45, "singing": .38,
             "cellos": .3, "violas": .35, "violins": .4, "drum": .35}
    return loop, sends, room(2.6, 9)


PIECES = {"camp": (camp, -20), "day": (day, -20), "night": (night, -23), "mine": (mine, -22), "danger": (danger, -22),
          "saddle": (saddle, -20), "creek": (creek, -21), "stars": (stars, -21), "canyon": (canyon, -20)}


def render(name):
    act, lufs = PIECES[name]
    loop, sends, place = act()
    return master(loop.mix(sends, place), lufs), loop


# Each file holds a little of the end before the start, and a little of the start after the end.
# So the player can loop anywhere in it, whatever silence a decoder adds.
LEAD = 0.5


def save(name, folder):
    sound, _ = render(name)
    edge = round(LEAD * RATE)
    whole = np.concatenate([sound[-edge:], sound, sound[:edge]]).astype(np.float32)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-",
                    "-ar", "44100", "-c:a", "libmp3lame", "-q:a", "5", "-map_metadata", "-1", str(Path(folder) / f"{name}.mp3")],
                   input=whole.tobytes(), check=True)
    return f"{name}: {len(sound) / RATE:.0f} s"


if __name__ == "__main__":
    with ProcessPoolExecutor() as pool:
        for line in pool.map(save, sys.argv[2:] or PIECES, repeat(sys.argv[1])):
            print(line)
