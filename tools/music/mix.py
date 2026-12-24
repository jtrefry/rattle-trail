# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT

"""A loop with no seam. Everything is written around a circle, so a note or an echo that
passes the end carries on at the start, and the last sample leads into the first."""

import numpy as np
from scipy.signal import sosfilt

from instruments import RATE, WEIGHT, band

BEAT = 0.75  # 80 beats a minute, so a bar is 3 seconds
BAR = 4 * BEAT


def loudness(sound):
    """How loud the sounding parts are, in LUFS."""
    heard = sosfilt(WEIGHT, sound, axis=0)
    step = int(0.4 * RATE)
    blocks = [np.sum(np.mean(heard[i:i + step] ** 2, axis=0)) for i in range(0, len(heard) - step, step // 2)]
    level = -0.691 + 10 * np.log10(np.array(blocks) + 1e-12)
    level = level[level > max(-70, level.max() - 20)]
    return 10 * np.log10(np.mean(10 ** (level / 10)))


class Loop:
    def __init__(self, bars, seed):
        self.length = round(bars * BAR * RATE)
        self.rand = np.random.default_rng(seed)
        self.parts = {}

    def silence(self):
        return np.zeros((self.length, 2))

    def add(self, part, sound, beat, gain=1.0, pan=0.0, loose=0.008):
        """Put a sound at a beat, about as exactly as a person would."""
        bus = self.parts.setdefault(part, self.silence())
        at = round((beat * BEAT + self.rand.normal(0, loose)) * RATE)
        angle = (pan + 1) * np.pi / 4
        placed = sound * gain * np.array([np.cos(angle), np.sin(angle)]) * np.sqrt(2)
        where = np.arange(at, at + len(placed)) % self.length
        np.add.at(bus, where, placed) if len(placed) > self.length else self._put(bus, where, placed)

    @staticmethod
    def _put(bus, where, placed):
        bus[where] += placed

    def level(self, part, lufs):
        """Set how loud a part is."""
        self.parts[part] *= 10 ** ((lufs - loudness(self.parts[part])) / 20)

    def shape(self, part, low=None, high=None):
        self.parts[part] = around(self.parts[part], lambda sound: band(sound, low, high))

    def ride(self, part, points):
        """Turn a part up and down. Points are (bar, gain), and go round the loop."""
        bars = np.arange(self.length) / (BAR * RATE)
        total = self.length / (BAR * RATE)
        points = sorted(points)
        xs = [p[0] for p in points] + [points[0][0] + total]
        ys = [p[1] for p in points] + [points[0][1]]
        self.parts[part] *= np.interp(bars, xs, ys, period=total)[:, None]

    def echo(self, part, beats, back, times=5):
        """Repeats that cross from side to side, each softer and darker."""
        sound, out = self.parts[part], self.parts[part].copy()
        for n in range(1, times + 1):
            sound = around(sound, lambda s: band(s, 150, 2600, 1))[:, ::-1] * back
            out += np.roll(sound, round(n * beats * BEAT * RATE), axis=0)
        self.parts[part] = out

    def mix(self, sends, room):
        """All the parts together, each with its share of the room."""
        dry = sum(self.parts.values())
        wet = sum(self.parts[name] * share for name, share in sends.items())
        size = self.length
        padded = np.zeros((size, 2))
        for start in range(0, len(room), size):
            piece = room[start:start + size]
            padded[:len(piece)] += piece
        heard = np.fft.irfft(np.fft.rfft(wet, axis=0) * np.fft.rfft(padded, axis=0), size, axis=0)
        return dry + heard


def around(sound, act):
    """Do something to a loop as if it had always been playing."""
    lead = min(len(sound), 2 * RATE)
    return act(np.concatenate([sound[-lead:], sound, sound[:lead]]))[lead:lead + len(sound)]


def room(seconds, seed=1, dark=5200, early=0.02):
    """The sound of a place: soft noise that fades, its high notes first."""
    rand = np.random.default_rng(seed)
    n = int(seconds * 1.3 * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((n, 2))
    edges = [(None, 400, 1.0), (400, 1400, 0.95), (1400, dark, 0.6), (dark, 11000, 0.3)]
    for low, high, share in edges:
        noise = band(rand.normal(size=(n, 2)), low, high)
        out += noise * np.exp(-6.9 * t / (seconds * share))[:, None]
    rise = int(early * RATE)
    out = np.concatenate([np.zeros((rise, 2)), out])
    out[rise:rise + int(0.03 * RATE)] *= np.linspace(0.2, 1, int(0.03 * RATE))[:, None]
    out = band(out, 180, None)
    return out / np.sqrt((out ** 2).sum(axis=0).mean())


def master(sound, lufs, ceiling=-1.5):
    """Even out the loud and soft, set the level, and keep every peak under the ceiling."""
    def press(s):
        power = np.convolve((s ** 2).mean(axis=1), np.ones(RATE // 8) / (RATE // 8), "same")
        level = 10 * np.log10(power + 1e-10)
        over = np.maximum(0, level - (np.percentile(level, 70)))
        cut = np.convolve(over * 0.35, np.hanning(RATE // 4) / np.hanning(RATE // 4).sum(), "same")
        return s * 10 ** (-cut / 20)[:, None]
    sound = around(sound, lambda s: press(band(s, 32, None)))
    top = 10 ** (ceiling / 20)
    for _ in range(3):
        sound = sound * 10 ** ((lufs - loudness(sound)) / 20)
        def limit(s):
            peak = np.abs(s).max(axis=1)
            from scipy.ndimage import maximum_filter1d, uniform_filter1d
            wanted = np.minimum(1, top / np.maximum(maximum_filter1d(peak, 481), 1e-9))
            return s * uniform_filter1d(wanted, 481)[:, None]
        sound = around(sound, limit)
    return sound
