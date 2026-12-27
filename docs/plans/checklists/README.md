# Checklists

**Spoilers.** These list everything in the new worlds. What each word in the last columns means, and how a row passes, is in [the finish line](../finish-line.md).

| State | Meaning | Who sets it |
|---|---|---|
| `todo` | Not built, or sent back | Anybody |
| `built` | Ready to be checked | The builder |
| `pass` | Played, seen, and right | A reviewer who did not build it |
| `blocked` | Cannot be done from here. The last column says why | The reviewer |

**The last column is the proof:** the name of a picture, a strip, or a test. A `pass` without one does not count.


`node tools/checklists/count.mjs` adds everything up.
