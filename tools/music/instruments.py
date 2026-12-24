# Copyright 2026 James Trefry
# SPDX-License-Identifier: MIT

"""Play notes from recordings of real instruments. All the recordings are CC0: see README.md."""

import re
import subprocess
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy.signal import butter, resample_poly, sosfilt, sosfiltfilt

RATE = 48000
# The K weighting of ITU-R BS.1770: how loud a sound seems.
WEIGHT = np.array([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1, -1.69065929318241, 0.73248077421585],
                   [1.0, -2.0, 1.0, 1, -1.99004745483398, 0.99007225036621]])
NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
SAMPLES = Path(__file__).resolve().parents[3] / "music-samples"


def midi(name):
    """The number of a note such as C#4, where C4 is middle C."""
    letter, sign, octave = re.fullmatch(r"([A-G])([#b]?)(-?\d)", name).groups()
    return NAMES[letter] + {"#": 1, "b": -1, "": 0}[sign] + 12 * (int(octave) + 1)


@lru_cache(maxsize=None)
def recording(path):
    """One recording, as two channels at RATE, from where its sound starts."""
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(path), "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-"],
                         capture_output=True, check=True).stdout
    sound = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    level = np.abs(sound).max(axis=1)
    loud = np.nonzero(level > level.max() * 0.02)[0]
    return sound[max(0, loud[0] - int(0.004 * RATE)):]


def evenness(sound, first=0.9):
    """What makes a note about as loud as the next, as a player would."""
    heard = sosfilt(WEIGHT, sound[:int(first * RATE)], axis=0)
    step = int(0.1 * RATE)
    power = np.array([np.sum(np.mean(heard[i:i + step] ** 2, axis=0)) for i in range(0, max(1, len(heard) - step), step)])
    return (0.1 / np.sqrt(np.mean(np.sort(power)[-4:]) + 1e-12)) ** 0.9


def pitch(sound, near):
    """The pitch of a recording in hertz, looked for within two semitones of `near`."""
    start = min(int(0.25 * RATE), len(sound) // 4)
    part = sound[start:start + int(1.0 * RATE)].mean(axis=1)
    size = 1 << 18
    power = np.abs(np.fft.rfft(part * np.hanning(len(part)), size)) ** 2
    match = np.fft.irfft(power)
    lags = np.arange(int(RATE / (near * 2 ** (2 / 12))), int(RATE / (near * 2 ** (-2 / 12))) + 2)
    best = lags[np.argmax(match[lags])]
    left, middle, right = match[best - 1], match[best], match[best + 1]
    shift = 0.5 * (left - right) / (left - 2 * middle + right)
    return RATE / (best + shift)


class Instrument:
    """Recordings of single notes. The nearest one is bent to the note that is asked for."""

    def __init__(self, folder, pattern, octave=0, tuned=True, pick=None):
        self.notes = {}
        for path in sorted((SAMPLES / folder).glob("*")):
            found = re.search(pattern, path.name)
            if found and (pick is None or re.search(pick, path.name)):
                self.notes.setdefault(midi(found.group(1)) + 12 * octave, []).append(path)
        if not self.notes:
            raise SystemExit(f"no recordings in {folder}")
        self.tuned = tuned
        self.turn = 0

    @lru_cache(maxsize=None)
    def base(self, note, path):
        want = 440 * 2 ** ((note - 69) / 12)
        found = pitch(recording(path), want) if self.tuned else want
        # A far-off answer is a mistake in the measuring, not a badly tuned instrument.
        return found if abs(12 * np.log2(found / want)) < 0.4 else want

    @lru_cache(maxsize=None)
    def bent(self, note, path, target):
        """A recording, at the pitch of `target`."""
        ratio = 440 * 2 ** ((target - 69) / 12) / self.base(note, path)
        sound = recording(path)
        sound = sound * evenness(sound)
        down = round(ratio * 2000)
        return resample_poly(sound, 2000, down, axis=0) if down != 2000 else sound

    def play(self, target, seconds, release=0.25, attack=0.0):
        """`target` held for `seconds`, then let go."""
        near = min(self.notes, key=lambda note: (abs(note - target), note))
        takes = self.notes[near]
        self.turn += 1
        sound = self.bent(near, takes[self.turn % len(takes)], target)
        held, fade = int(seconds * RATE), int(release * RATE)
        if len(sound) < held + fade:
            sound = extend(sound, held + fade)
        out = sound[:held + fade].copy()
        out[held:] *= np.cos(np.linspace(0, np.pi / 2, len(out) - held))[:, None] ** 2
        if attack:
            rise = min(int(attack * RATE), len(out))
            out[:rise] *= np.sin(np.linspace(0, np.pi / 2, rise))[:, None] ** 2
        return out


def extend(sound, length):
    """Hold a bowed or blown note for longer, by blending its middle into itself."""
    start, end = int(len(sound) * 0.35), int(len(sound) * 0.75)
    blend = (end - start) // 3
    out = sound[:end].copy()
    up = np.sin(np.linspace(0, np.pi / 2, blend))[:, None]
    while len(out) < length:
        out[-blend:] = out[-blend:] * up[::-1] + sound[start:start + blend] * up
        out = np.concatenate([out, sound[start + blend:end]])
    return out[:length]


def band(sound, low=None, high=None, order=2):
    if low:
        sound = sosfiltfilt(butter(order, low, "high", fs=RATE, output="sos"), sound, axis=0)
    if high:
        sound = sosfiltfilt(butter(order, high, "low", fs=RATE, output="sos"), sound, axis=0)
    return sound
