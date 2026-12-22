// SPDX-License-Identifier: MIT
// Copyright 2026 James Trefry
pragma solidity ^0.8.24;

/// @notice Draws a snake as an SVG image from its traits and stage alone.
///
/// The picture is 4,000 units wide. The body is one curve: up to the rattle,
/// around the coil, and up the neck. It is drawn a few points at a time from
/// the tail, so each loop covers the one below it. In the templates, ~ ^ | !
/// stand for the four colors given with them.
contract SnakePicture {
    string private constant PALETTES =
        "c2b280,b7410e,6b8e23,708090,f3ecc4,36454f,b87333,8a9a5b,b66a50,b2beb5,d4af37,01796f,4b3f72,e3dac9,cb4154,4b5320,848884,eb9605,434b4d,9caf88";
    string private constant BELLIES = "fff3d6,f2d675,c9ccd0,e3a7a1";
    string private constant EYES = "e2b21b,b8632a,4c9a46,c8322b,c9d1d6";
    // Sky top, sky bottom, far hills, near hills, trees, ground, shadow, sun.
    string private constant SCENES =
        "cfe8d4,f6f3d9,a9cfae,7fb58a,5c9a70,b9a06d,8d7748,fffbe0,8ecbe8,e4f3df,7fb0a0,4f8f74,2f6e55,a88a55,7a6238,fff6c4,3d3563,f2935c,7a4a68,4b3554,2b2440,8a5f42,563a2b,ffd98a";
    string private constant CROWN =
        '<path d="M-10-150L-225-170-150-85-250 0-150 85-225 170-10 150Q30 0-10-150Z" fill="#~" stroke="#5e4522" stroke-width="16"/><path d="M-45-105Q-15 0-45 105" stroke="#fff6d8" stroke-width="16" opacity=".7"/>';
    string private constant SEAL =
        '<circle cx="-110" r="112" fill="#fbf6e9" stroke="#2f7d4f" stroke-width="24"/><path d="M-160 4L-122 46-58-42" stroke="#2f7d4f" stroke-width="28"/>';
    string private constant SPARK =
        '<g stroke="#fff4e0" stroke-width="58"><path id="c" d="M-110-105V105M-215 0H-5M-184-74L-36 74M-36-74L-184 74"/></g><use href="#c" stroke="#d97757" stroke-width="32"/>';
    string private constant STAR =
        '<path d="M10 178L26 214 64 218 36 244 44 282 10 263-24 282-16 244-44 218-6 214Z" transform="translate(-60-20)" fill="#ffd166" stroke="#5e4522" stroke-width="9"/>';
    string private constant SKULL =
        '<path d="M340 0H480L560-46M480 0L566 34" stroke="#c22f3d" stroke-width="20"/><path d="M-290 0C-330-130-260-262-120-262C30-262 190-200 300-110Q372-50 372 0T300 110C190 200 30 262-120 262C-260 262-330 130-290 0Z" fill="#|" stroke="#~" stroke-width="20"/><path d="M-280 40C-250 190-130 236-60 232C80 224 230 150 330 60C260 200 60 262-120 262C-240 262-310 160-280 40Z" fill="#^"/>';
    string private constant SHINE =
        '<path d="M-240-150C-160-214-20-206 120-150L60-120C-40-160-150-160-240-150Z" fill="#fff" opacity=".3"/>';
    string private constant EYES_AT =
        '<g transform="translate(105-138)"><ellipse rx="62" ry="50" fill="#~"/><ellipse rx="48" ry="38" fill="#|"/><ellipse rx="11" ry="34" fill="#120b07"/><circle cx="-16" cy="-14" r="10" fill="#fff"/><path d="M-78-26Q0-84 84-20" stroke="#^" stroke-width="30"/></g><g transform="translate(105 138)"><ellipse rx="62" ry="50" fill="#~"/><ellipse rx="48" ry="38" fill="#!"/><ellipse rx="11" ry="34" fill="#120b07"/><circle cx="-16" cy="-14" r="10" fill="#fff"/><path d="M-78 26Q0 84 84 20" stroke="#^" stroke-width="30"/></g>';
    string private constant NOSE =
        '<g fill="#~"><circle cx="300" cy="-44" r="13"/><circle cx="300" cy="44" r="13"/></g>';
    string private constant PITS =
        '<g fill="#~"><ellipse cx="226" cy="-92" rx="20" ry="13"/><ellipse cx="226" cy="92" rx="20" ry="13"/></g>';
    string private constant SKY_PITS =
        '<g fill="#6a9bcc" stroke="#17324a" stroke-width="8"><ellipse cx="222" cy="-92" rx="36" ry="25"/><ellipse cx="222" cy="92" rx="36" ry="25"/></g>';
    string private constant FRONT =
        '<g fill="#~"><use href="#g" transform="translate(260 3860)scale(4)"/><use href="#g" transform="translate(3700 3900)scale(5)"/><use href="#g" transform="translate(3380 3960)scale(3)"/></g><g fill="#^"><use href="#l" transform="translate(700 3720)rotate(20)"/><use href="#l" transform="translate(1080 3850)rotate(-30)"/><use href="#l" transform="translate(3050 3800)rotate(12)"/><use href="#l" transform="translate(480 3150)rotate(-15)"/></g></svg>';
    string private constant DEFS =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4000 4000"><defs><linearGradient id="k" x2="0" y2="1"><stop stop-color="#~"/><stop offset=".75" stop-color="#^"/></linearGradient><path id="p" d="M0-100L30-50H18L42-10H24L54 40H8V60H-8V40H-54L-24-10H-42L-18-50H-30Z"/><path id="g" d="M-40 0Q-50-60-80-90Q-30-70-20 0Q-20-80 0-130Q20-80 16 0Q30-60 74-100Q50-50 40 0Z"/><path id="l" d="M-90 0Q0-70 100 0Q0 70-90 0H70" stroke="#!" stroke-width="10"/><pattern id="s" width="64" height="48" patternUnits="userSpaceOnUse"><path d="M0 0Q32 44 64 0M-32 24Q0 68 32 24T96 24" fill="none" stroke="#|" stroke-width="7" opacity=".28"/></pattern><g id="m">';

    // Rare traits and homages, as SnakeArt numbers them.
    uint256 private constant CROWNED = 1;
    uint256 private constant ALBINO = 2;
    uint256 private constant MELANISTIC = 3;
    uint256 private constant GOLDEN_RATTLE = 4;
    uint256 private constant SPLIT_RATTLE = 5;
    uint256 private constant HETEROCHROMIA = 6;
    uint256 private constant CLAY_CROWN = 7;
    uint256 private constant SLASH_MARK = 8;
    uint256 private constant IVORY_GHOST = 9;
    uint256 private constant PROOF_SEAL = 10;
    uint256 private constant SKY_EYES = 11;
    uint256 private constant OLIVE_CREST = 12;
    uint256 private constant CLAY_SPARK = 0;
    uint256 private constant IVORY_INK = 1;
    uint256 private constant BACKSLASH = 2;
    uint256 private constant CONTRACT_PAIR = 4;
    uint256 private constant HHH_BANDS = 6;
    uint256 private constant PROOF_LINE = 7;
    uint256 private constant SKY_PIT = 8;
    uint256 private constant SKILL_STAR = 10;
    uint256 private constant OPEN_GOAL = 11;

    /// Text being written.
    struct Ink {
        bytes text;
        uint256 length;
    }

    struct Snake {
        uint256 stage;
        uint256 pattern;
        uint256 homage;
        uint256 rare;
        int256 seed;
        // Colors
        bytes base;
        bytes mark;
        bytes light;
        bytes shade;
        bytes line;
        bytes belly;
        bytes eye;
        // Sizes for the stage
        int256 outer;
        int256 inner;
        int256 width;
        int256 rise;
        int256 ground;
        int256 headSize;
        int256 segments;
        // Places
        int256 centerX;
        int256 tailX;
        int256 tailY;
        int256 headX;
        int256 headY;
        int256 lean;
        uint256 coil;
        // The body's curve: points, half-widths, and unit normals
        uint256 count;
        int256[] x;
        int256[] y;
        int256[] half;
        int256[] normalX;
        int256[] normalY;
        bool[] marked;
    }

    /// `stage` is 0 for a newborn, 1 for a juvenile, 2 for an adult. `traits`
    /// is packed as in RattleSnakes.
    function draw(uint256 traits, uint256 stage) external pure returns (string memory) {
        Snake memory s;
        s.stage = stage % 3;
        s.pattern = _byte(traits, 2) % 8;
        s.homage = _byte(traits, 10) % 12;
        s.rare = _byte(traits, 11);
        s.seed = int256(uint256(uint24(traits >> 96)));
        _color(s, traits);
        _size(s, _byte(traits, 4) % 4);
        _curve(s);

        Ink memory ink;
        ink.text = new bytes(60_000);
        _scenery(ink, s);
        bool mirrored = (s.seed / 3) % 2 == 1;
        _add(ink, '<g fill="none" stroke-linecap="round" stroke-linejoin="round"');
        _add(ink, mirrored ? ' transform="matrix(-1 0 0 1 4000 0)">' : ">");
        if (s.rare == SPLIT_RATTLE) {
            _rattle(ink, s, -20);
            _rattle(ink, s, 24);
        } else {
            _rattle(ink, s, 6);
        }
        _body(ink, s);
        _bands(ink, s, _byte(traits, 8) % 3);
        _head(ink, s, _byte(traits, 5) % 5);
        _add(ink, "</g>");
        _fill(ink, FRONT, _scene(s, 4), _scene(s, 6), "", "");
        bytes memory out = ink.text;
        uint256 length = ink.length;
        assembly {
            mstore(out, length)
        }
        return string(out);
    }

    // ---- Colors, sizes, and the curve ----

    function _color(Snake memory s, uint256 traits) private pure {
        bytes memory base = _pick(PALETTES, _byte(traits, 0) % 20);
        base = _mix(base, bytes.concat(_part(base, 2), _part(base, 4), _part(base, 0)), (_byte(traits, 1) % 10) * 3);
        if (s.rare == ALBINO) base = "f7e9e0";
        if (s.rare == MELANISTIC) base = "26252d";
        if (s.rare == IVORY_GHOST) base = "fbf6e9";
        if (s.homage == IVORY_INK && s.rare != ALBINO && s.rare != MELANISTIC) base = _mix(base, "faf4e4", 72);
        bool dim = _hex(base, 0) * 3 + _hex(base, 2) * 6 + _hex(base, 4) < 950;
        bytes memory toward = dim ? bytes("f0dfb0") : bytes("2b1c12");
        if (s.rare == ALBINO) toward = "e08a78";
        if (s.rare == MELANISTIC) toward = "8b86a0";
        if (s.rare == IVORY_GHOST) toward = "8f8878";
        if (s.homage == IVORY_INK) toward = "3f4a56";
        s.base = base;
        s.mark = _mix(base, toward, 40 + (_byte(traits, 3) % 4) * 16);
        s.light = dim ? _mix(base, "120d0a", 45) : _mix(base, "fff6dc", 55);
        s.shade = _mix(base, "1a120c", 34);
        s.line = _mix(base, "120b07", 74);
        s.belly = _pick(BELLIES, _byte(traits, 6) % 4);
        s.eye = _pick(EYES, _byte(traits, 7) % 5);
        if (s.rare == ALBINO) s.eye = "e0443c";
        if (s.rare == SKY_EYES) s.eye = "6a9bcc";
    }

    function _size(Snake memory s, uint256 build) private pure {
        if (s.stage == 0) {
            (s.outer, s.inner, s.width, s.rise, s.coil) = (760, 470, 125, 230, 54);
            (s.ground, s.headSize, s.segments) = (3110, 680, 1);
        } else if (s.stage == 1) {
            (s.outer, s.inner, s.width, s.rise, s.coil) = (1090, 680, 180, 360, 54);
            (s.ground, s.headSize, s.segments) = (3080, 920, 4);
        } else {
            (s.outer, s.inner, s.width, s.rise, s.coil) = (1370, 660, 212, 760, 90);
            (s.ground, s.headSize, s.segments) = (3120, 1140, 8);
        }
        int256 percent = build == 0 ? int256(86) : build == 1 ? int256(95) : build == 2 ? int256(104) : int256(116);
        s.width = (s.width * percent) / 100;
        s.centerX = 1960 + s.seed % 60;
    }

    function _curve(Snake memory s) private pure {
        uint256 most = 9 + s.coil + 14;
        s.x = new int256[](most);
        s.y = new int256[](most);
        _tail(s);
        for (uint256 i = 1; i <= s.coil; i++) {
            int256 step = int256(i);
            int256 coil = int256(s.coil);
            int256 radius = s.outer - ((s.outer - s.inner) * step) / coil;
            _point(
                s,
                s.centerX + (radius * _cos(step * 10)) / 1000,
                s.ground + (radius * _sin(step * 10) * 42) / 100_000 - (s.rise * step) / coil
            );
        }
        _neck(s);
        _widths(s);
        _spots(s);
    }

    function _tail(Snake memory s) private pure {
        int256 reach = s.stage == 0 ? int256(430) : s.stage == 1 ? int256(680) : int256(820);
        int256 start = s.centerX + s.outer;
        s.tailX = start + s.outer / 9 + (s.seed / 60) % 80;
        s.tailY = s.ground - reach;
        int256[8] memory p =
            [s.tailX, s.tailY, s.tailX + 30, s.tailY + reach / 2, start, s.ground - reach / 2, start, s.ground];
        _bezier(s, p, 8, 0);
    }

    function _neck(Snake memory s) private pure {
        (int256 right, int256 up) =
            s.stage == 0 ? (int256(260), int256(900)) : s.stage == 1 ? (int256(330), int256(1120)) : (int256(380), int256(1080));
        int256 x = s.x[s.count - 1];
        int256 y = s.y[s.count - 1];
        s.lean = 20 + (s.seed / 90) % 12;
        s.headX = s.centerX + right + (s.seed / 5000) % 120;
        s.headY = y - up + (s.seed / 700) % 90;
        int256[8] memory p = [
            x, y, x - up / 9, y - (up * 62) / 100,
            s.headX - (up * 78 * _cos(s.lean)) / 100_000, s.headY - (up * 78 * _sin(s.lean)) / 100_000,
            s.headX, s.headY
        ];
        _bezier(s, p, 14, 1);
    }

    function _bezier(Snake memory s, int256[8] memory p, int256 n, int256 from) private pure {
        for (int256 i = from; i <= n; i++) {
            _point(s, _along(p, 0, i, n), _along(p, 1, i, n));
        }
    }

    /// One coordinate of a curve, `i` steps of `n` along it.
    function _along(int256[8] memory p, uint256 axis, int256 i, int256 n) private pure returns (int256) {
        int256 u = n - i;
        int256 sum = p[axis] * u * u * u + p[axis + 2] * 3 * u * u * i;
        sum += p[axis + 4] * 3 * u * i * i + p[axis + 6] * i * i * i;
        return sum / (n * n * n);
    }

    function _point(Snake memory s, int256 x, int256 y) private pure {
        s.x[s.count] = x;
        s.y[s.count] = y;
        s.count += 1;
    }

    /// Thin at the tail and the neck.
    function _widths(Snake memory s) private pure {
        uint256 n = s.count;
        s.half = new int256[](n);
        s.normalX = new int256[](n);
        s.normalY = new int256[](n);
        for (uint256 i = 0; i < n; i++) {
            int256 percent = i < 20 ? 38 + (62 * int256(i)) / 20 : int256(100);
            uint256 left = n - 1 - i;
            if (left < 16) percent = 62 + (38 * int256(left)) / 16;
            s.half[i] = (s.width * percent) / 100;
            uint256 a = i == 0 ? 0 : i - 1;
            uint256 b = left == 0 ? i : i + 1;
            int256 length = _distance(s, a, b);
            if (length == 0) length = 1;
            s.normalX[i] = (-(s.y[b] - s.y[a]) * 1000) / length;
            s.normalY[i] = ((s.x[b] - s.x[a]) * 1000) / length;
        }
    }

    /// Where the pattern's marks go, evenly along the body.
    function _spots(Snake memory s) private pure {
        uint8[8] memory gaps = [205, 170, 185, 175, 150, 180, 150, 190];
        int256 gap = int256(uint256(gaps[s.pattern]));
        int256 gone = 0;
        s.marked = new bool[](s.count);
        for (uint256 i = 1; i < s.count - 1; i++) {
            gone += _distance(s, i - 1, i);
            if (gone * 100 >= gap * s.half[i] && i > 4) {
                s.marked[i] = true;
                gone = 0;
            }
        }
    }

    function _distance(Snake memory s, uint256 a, uint256 b) private pure returns (int256) {
        int256 x = s.x[b] - s.x[a];
        int256 y = s.y[b] - s.y[a];
        return _root(x * x + y * y);
    }

    // ---- The forest ----

    function _scene(Snake memory s, uint256 color) private pure returns (bytes memory) {
        return _pick(SCENES, s.stage * 8 + color);
    }

    function _scenery(Ink memory ink, Snake memory s) private pure {
        _fill(ink, DEFS, _scene(s, 0), _scene(s, 1), s.line, _scene(s, 5));
        _fill(ink, _mark(s.pattern), s.mark, s.light, "", "");
        _add(ink, _small(s.homage));
        _fill(ink, '</g></defs><path d="M0 0H4000V4000H0Z" fill="url(#k)"/><g fill="#~">', _scene(s, 7), "", "", "");
        string memory sun = s.stage == 0 ? '<circle cx="860" cy="820" r="'
            : s.stage == 1 ? '<circle cx="3150" cy="760" r="' : '<circle cx="900" cy="1500" r="';
        _add(ink, sun);
        _add(ink, '640" opacity=".25"/>');
        _add(ink, sun);
        _fill(
            ink,
            '330"/></g><path d="M0 2100Q700 1500 1400 1950T2700 1800T4000 2000V4000H0Z" fill="#~"/><g fill="#^">',
            _scene(s, 2), _scene(s, 3), "", ""
        );
        int256 shift = s.seed % 300;
        _pine(ink, 100 + shift, 2000, 9);
        _pine(ink, 650 + shift, 2080, 7);
        _pine(ink, 1200 + shift, 2030, 8);
        _pine(ink, 2600 + shift, 2020, 8);
        _pine(ink, 3100 + shift, 2060, 10);
        _pine(ink, 3610 + shift, 2000, 8);
        _fill(ink, '<path d="M0 2450Q1000 2200 2000 2400T4000 2350V4000H0Z"/></g><g fill="#~">', _scene(s, 4), "", "", "");
        _pine(ink, 250 - shift / 3, 2250, 17);
        _pine(ink, 3800 - shift / 3, 2300, 19);
        _fill(ink, '</g><path d="M0 2780Q1000 2600 2000 2680T4000 2720V4000H0Z" fill="#~"/>', _scene(s, 5), "", "", "");
        _add(ink, '<ellipse cx="');
        _number(ink, s.centerX + 40);
        _add(ink, '" cy="');
        _number(ink, s.ground + (s.width * 85) / 100);
        _add(ink, '" rx="');
        _number(ink, s.outer + (s.width * 13) / 10);
        _add(ink, '" ry="');
        _number(ink, (s.outer * 42) / 100 + (s.width * 6) / 10);
        _fill(ink, '" fill="#~" opacity=".75"/>', _scene(s, 6), "", "", "");
    }

    function _pine(Ink memory ink, int256 x, int256 y, int256 size) private pure {
        _add(ink, '<use href="#p" transform="translate(');
        _pair(ink, x, y);
        _add(ink, ")scale(");
        _number(ink, size);
        _add(ink, ')"/>');
    }

    // ---- The snake ----

    function _body(Ink memory ink, Snake memory s) private pure {
        for (uint256 from = 0; from < s.count - 1; from += 6) {
            uint256 to = from + 7 < s.count ? from + 7 : s.count - 1;
            // Each layer starts a little earlier, to hide the last one's end.
            uint256 back = from == 0 ? 0 : from - 1;
            uint256 further = back == 0 ? 0 : back - 1;
            _strip(ink, s, from, to, [int256(100), 0, 0, 16], s.line);
            _strip(ink, s, from, to, [int256(100), 0, 0, 0], s.belly);
            _strip(ink, s, back, to, [int256(88), -4, -12, 0], s.shade);
            _strip(ink, s, further, to, [int256(72), -8, -22, 0], s.base);
            for (uint256 i = further == 0 ? 1 : further - 1; i <= to; i++) {
                if (s.marked[i]) _place(ink, s, i, 70, '<use href="#m"/>');
            }
            if (s.rare == OLIVE_CREST) {
                _strip(ink, s, further, to, [int256(30), -8, -20, 0], "3f5414");
                _strip(ink, s, further, to, [int256(19), -8, -20, 0], "8fae4a");
            }
            if (s.homage == PROOF_LINE) _strip(ink, s, further, to, [int256(9), -8, -18, 0], "f4ffe9");
            _outline(ink, s, further, to, [int256(88), -4, -12, 0]);
            _add(ink, 'url(#s)"/>');
            _outline(ink, s, further, to, [int256(17), -26, -52, 0]);
            _add(ink, '#fff" opacity=".3"/>');
        }
    }

    function _bands(Ink memory ink, Snake memory s, uint256 tailBands) private pure {
        int256[4] memory whole = [int256(100), 0, 0, 0];
        uint256 n = s.count;
        if (tailBands > 0) _strip(ink, s, 2, 3, whole, "1d1511");
        if (tailBands > 1) _strip(ink, s, 4, 5, whole, "f4ead2");
        if (s.homage == CONTRACT_PAIR) {
            _strip(ink, s, 7, 8, whole, "6a9bcc");
            _strip(ink, s, n - 7, n - 6, whole, "6a9bcc");
        }
        if (s.homage == HHH_BANDS) {
            for (uint256 i = 0; i < 3; i++) _strip(ink, s, n - 13 + i * 2, n - 12 + i * 2, whole, "fff4e0");
        }
        if (s.homage == BACKSLASH) {
            _place(ink, s, n - 10, 100, '<path d="M-84-84L84 84" stroke="#fff4e0" stroke-width="66"/><path d="M-84-84L84 84" stroke="#d97757" stroke-width="42"/>');
        }
        if (s.rare == SLASH_MARK) {
            _place(ink, s, s.coil - 1, 100, '<path d="M-70-92L70 92" stroke="#120b07" stroke-width="76"/><path d="M-70-92L70 92" stroke="#fff" stroke-width="50"/>');
        }
    }

    function _strip(Ink memory ink, Snake memory s, uint256 from, uint256 to, int256[4] memory shape, bytes memory color)
        private pure
    {
        _outline(ink, s, from, to, shape);
        _letter(ink, 35);
        _addBytes(ink, color);
        _add(ink, '"/>');
    }

    /// Part of the body. `shape` is its share of the width, how far it moves
    /// right and down as shares of the width, and what to add on each side.
    function _outline(Ink memory ink, Snake memory s, uint256 from, uint256 to, int256[4] memory shape) private pure {
        _add(ink, '<path d="');
        for (uint256 i = from; i <= to; i++) {
            _letter(ink, i == from ? 77 : 32);
            _edge(ink, s, i, shape, 1);
        }
        for (uint256 i = to + 1; i > from; i--) {
            _letter(ink, 32);
            _edge(ink, s, i - 1, shape, -1);
        }
        _add(ink, 'Z" fill="');
    }

    /// One corner. Every number here is far below the point of overflow.
    function _edge(Ink memory ink, Snake memory s, uint256 i, int256[4] memory shape, int256 side) private pure {
        unchecked {
            int256 half = s.half[i];
            int256 out = (half * shape[0]) / 100 + shape[3];
            _pair(
                ink, s.x[i] + (half * shape[1]) / 100 + side * ((s.normalX[i] * out) / 1000),
                s.y[i] + (half * shape[2]) / 100 + side * ((s.normalY[i] * out) / 1000)
            );
        }
    }

    /// Something on the snake's back, turned the way the body runs.
    function _place(Ink memory ink, Snake memory s, uint256 i, int256 percent, string memory thing) private pure {
        int256 size = (s.half[i] * percent) / 100;
        int256 a = (s.normalY[i] * size) / 100;
        int256 b = (-s.normalX[i] * size) / 100;
        _add(ink, '<g transform="matrix(');
        _decimal(ink, a);
        _letter(ink, 32);
        _decimal(ink, b);
        _letter(ink, 32);
        _decimal(ink, -b);
        _letter(ink, 32);
        _decimal(ink, a);
        _letter(ink, 32);
        _pair(ink, s.x[i] - (s.half[i] * 8) / 100, s.y[i] - (s.half[i] * 14) / 100);
        _add(ink, ')">');
        _add(ink, thing);
        _add(ink, "</g>");
    }

    /// A button at birth, and more segments with each stage.
    function _rattle(Ink memory ink, Snake memory s, int256 angle) private pure {
        bool gold = s.rare == GOLDEN_RATTLE;
        _add(ink, '<g transform="translate(');
        _pair(ink, s.tailX, s.tailY);
        _add(ink, ")rotate(");
        _number(ink, angle);
        _add(ink, gold ? ')" fill="#ffd23f">' : ')" fill="#c9a76a">');
        int256 w = s.width;
        for (int256 i = s.segments - 1; i >= 0; i--) {
            int256 half = (w * (62 - i * 4)) / 100;
            int256 y = -((i * w * 46) / 100) - (w * 20) / 100;
            _add(ink, '<rect x="');
            _number(ink, -half);
            _add(ink, '" y="');
            _number(ink, y - (w * 36) / 100);
            _add(ink, '" width="');
            _number(ink, 2 * half);
            _add(ink, '" height="');
            _number(ink, (w * 62) / 100);
            _add(ink, '" rx="');
            _number(ink, (w * 26) / 100);
            _add(ink, gold ? '" stroke="#b57f0a" stroke-width="14"/><path d="M' : '" stroke="#7d5f35" stroke-width="14"/><path d="M');
            _pair(ink, -((half * 6) / 10), y - (w * 12) / 100);
            _add(ink, "H");
            _number(ink, (half * 2) / 10);
            _add(ink, '" stroke="#fff" stroke-width="16" opacity=".5"/>');
        }
        if (s.homage == OPEN_GOAL) {
            _add(ink, '<path d="M');
            _pair(ink, -((w * 82) / 100), -((w * 20) / 100));
            _add(ink, "A");
            _pair(ink, (w * 82) / 100, (w * 34) / 100);
            _add(ink, " 0 1 0 ");
            _pair(ink, (w * 30) / 100, -((w * 52) / 100));
            _add(ink, '" stroke="#fff4e0" stroke-width="30"/>');
        }
        _add(ink, "</g>");
    }

    function _head(Ink memory ink, Snake memory s, uint256 mark) private pure {
        _add(ink, '<g transform="translate(');
        _pair(ink, s.headX + (_cos(s.lean) * s.headSize) / 5000, s.headY + (_sin(s.lean) * s.headSize) / 5000);
        _add(ink, ")rotate(");
        _number(ink, s.lean + 14);
        _add(ink, ")scale(");
        _decimal(ink, s.headSize);
        _add(ink, ')">');
        _fill(ink, SKULL, s.line, s.shade, s.base, "");
        if (s.rare == CROWNED) {
            _fill(ink, CROWN, "ffd23f", "", "", "");
        } else if (s.rare == CLAY_CROWN) {
            _fill(ink, CROWN, "c96442", "", "", "");
        } else if (s.rare == PROOF_SEAL) {
            _add(ink, SEAL);
        } else {
            _fill(ink, _headMark(mark), s.mark, "", "", "");
            if (s.homage == CLAY_SPARK) _add(ink, SPARK);
        }
        if (s.homage == SKILL_STAR) _add(ink, STAR);
        _add(ink, SHINE);
        _fill(ink, EYES_AT, s.line, s.shade, s.eye, s.rare == HETEROCHROMIA ? bytes("57b8ff") : s.eye);
        _fill(ink, NOSE, s.line, "", "", "");
        _fill(ink, s.homage == SKY_PIT ? SKY_PITS : PITS, s.line, "", "", "");
        _add(ink, "</g>");
    }

    // ---- The marks ----

    function _mark(uint256 pattern) private pure returns (string memory) {
        if (pattern == 0) return
            '<path d="M-95 0L0-86 95 0 0 86Z" fill="#^"/><path d="M-74 0L0-66 74 0 0 66Z" fill="#~"/><path d="M-32 0L0-28 32 0 0 28Z" fill="#^"/>';
        if (pattern == 1) return
            '<path d="M-34-97Q-6 0-34 97L34 97Q62 0 34-97Z" fill="#~"/>';
        if (pattern == 2) return
            '<path d="M-70-10C-66-70-10-84 30-66S86 0 62 40-20 84-50 56-72 20-70-10Z" fill="#^"/><path d="M-54-8C-50-54-8-66 24-52S68 0 48 30-16 66-38 44-56 16-54-8Z" fill="#~"/>';
        if (pattern == 3) return
            '<g fill="#~"><circle cx="-40" cy="-46" r="17"/><circle cx="26" cy="-58" r="12"/><circle r="19"/><circle cx="52" cy="10" r="13"/><circle cx="-46" cy="38" r="13"/><circle cx="18" cy="52" r="16"/></g>';
        if (pattern == 4) return
            '<path d="M-90-52H90V-24H-90ZM-90 24H90V52H-90Z" fill="#~"/><path d="M-90-9H90V9H-90Z" fill="#^"/>';
        if (pattern == 5) return
            '<path d="M-72 0L-36-66H36L72 0 36 66H-36Z" fill="#~"/><path d="M-42 0L-21-38H21L42 0 21 38H-21Z" fill="#^"/><path d="M-20 0L-10-18H10L20 0 10 18H-10Z" fill="#~"/>';
        if (pattern == 6) return
            '<path d="M-62-94L18 0-62 94H-8L72 0-8-94Z" fill="#~"/>';
        return '<ellipse rx="66" ry="50" stroke="#~" stroke-width="26"/><path d="M50-11H110V11H50Z" fill="#~"/>';
    }

    function _small(uint256 homage) private pure returns (string memory) {
        if (homage == 3) return
            '<g fill="#120b07"><circle cx="88" cy="-34" r="11"/><circle cx="104" cy="-34" r="8"/><circle cx="119" cy="-34" r="12"/><circle cx="84" cy="42" r="11"/><circle cx="100" cy="42" r="8"/><circle cx="115" cy="42" r="12"/></g>';
        if (homage == 5) return
            '<path d="M66 0L98-46 130 0 98 46Z" fill="#fff2cc" stroke="#120b07" stroke-width="9"/>';
        if (homage == 9) return
            '<path d="M70-40Q98-76 126-40 98-4 70-40ZM70 40Q98 4 126 40 98 76 70 40Z" fill="#788c5d" stroke="#2f3a22" stroke-width="7"/>';
        return '';
    }

    function _headMark(uint256 mark) private pure returns (string memory) {
        if (mark == 1) return
            '<path d="M20-235Q90-120 90 0T20 235L-60 200Q0 90 0 0T-60-200Z" fill="#~"/>';
        if (mark == 2) return
            '<path d="M-250-34Q60-46 330-14V14Q60 46-250 34Z" fill="#~"/>';
        if (mark == 3) return
            '<path d="M-190 0C-190-90-60-110 0-70S70 40 0 80-190 90-190 0Z" fill="#~"/>';
        if (mark == 4) return
            '<path d="M-215-190Q-130 0-215 190L-120 215Q-40 0-120-215Z" fill="#~"/>';
        return '';
    }

    // ---- Writing ----

    function _add(Ink memory ink, string memory more) private pure {
        _addBytes(ink, bytes(more));
    }

    function _addBytes(Ink memory ink, bytes memory more) private pure {
        _copy(ink, more, 0, more.length);
    }

    function _copy(Ink memory ink, bytes memory from, uint256 start, uint256 end) private pure {
        bytes memory text = ink.text;
        uint256 at = ink.length;
        uint256 size = end - start;
        require(at + size <= text.length, "too long");
        assembly {
            mcopy(add(add(text, 32), at), add(add(from, 32), start), size)
        }
        ink.length = at + size;
    }

    /// Write a template with its four colors.
    function _fill(
        Ink memory ink, string memory template, bytes memory a, bytes memory b, bytes memory c, bytes memory d
    ) private pure {
        bytes memory text = bytes(template);
        uint256 start = 0;
        uint256 length = text.length;
        for (uint256 i = 0; i < length;) {
            uint256 letter;
            assembly {
                letter := byte(0, mload(add(add(text, 32), i)))
                i := add(i, 1)
            }
            // Only ! ^ | ~ are at 33, 94, 124, and 126.
            if (letter < 94 && letter != 33) continue;
            if (letter != 33 && letter != 94 && letter != 124 && letter != 126) continue;
            _copy(ink, text, start, i - 1);
            _addBytes(ink, letter == 126 ? a : letter == 94 ? b : letter == 124 ? c : d);
            start = i;
        }
        _copy(ink, text, start, text.length);
    }

    function _pair(Ink memory ink, int256 x, int256 y) private pure {
        _number(ink, x);
        _letter(ink, 32);
        _number(ink, y);
    }

    function _letter(Ink memory ink, uint256 code) private pure {
        bytes memory text = ink.text;
        uint256 at = ink.length;
        require(at < text.length, "too long");
        assembly {
            mstore8(add(add(text, 32), at), code)
        }
        ink.length = at + 1;
    }

    function _number(Ink memory ink, int256 value) private pure {
        if (value < 0) {
            _letter(ink, 45);
            value = -value;
        }
        uint256 left = uint256(value);
        uint256 digits = 1;
        assembly {
            for { let n := div(left, 10) } n { n := div(n, 10) } { digits := add(digits, 1) }
        }
        _digits(ink, left, digits);
    }

    /// A number of thousandths.
    function _decimal(Ink memory ink, int256 value) private pure {
        if (value < 0) {
            _letter(ink, 45);
            value = -value;
        }
        _number(ink, value / 1000);
        _letter(ink, 46);
        _digits(ink, uint256(value) % 1000, 3);
    }

    function _digits(Ink memory ink, uint256 value, uint256 count) private pure {
        bytes memory text = ink.text;
        uint256 end = ink.length + count;
        require(end <= text.length, "too long");
        assembly {
            let first := add(add(text, 32), mload(add(ink, 32)))
            for { let at := add(add(text, 32), end) } gt(at, first) {} {
                at := sub(at, 1)
                mstore8(at, add(48, mod(value, 10)))
                value := div(value, 10)
            }
        }
        ink.length = end;
    }

    // ---- Colors as six hex digits ----

    /// One color from a list. Each takes seven letters with its comma.
    function _pick(string memory list, uint256 index) private pure returns (bytes memory out) {
        out = new bytes(6);
        for (uint256 i = 0; i < 6; i++) out[i] = bytes(list)[index * 7 + i];
    }

    function _part(bytes memory color, uint256 at) private pure returns (bytes memory) {
        return abi.encodePacked(color[at], color[at + 1]);
    }

    function _hex(bytes memory color, uint256 at) private pure returns (uint256) {
        return _digit(color[at]) * 16 + _digit(color[at + 1]);
    }

    function _digit(bytes1 letter) private pure returns (uint256) {
        uint256 code = uint8(letter);
        return code < 58 ? code - 48 : code - 87;
    }

    function _mix(bytes memory a, bytes memory b, uint256 percent) private pure returns (bytes memory out) {
        bytes16 digits = "0123456789abcdef";
        out = new bytes(6);
        for (uint256 i = 0; i < 6; i += 2) {
            uint256 value = (_hex(a, i) * (100 - percent) + _hex(b, i) * percent) / 100;
            out[i] = digits[value >> 4];
            out[i + 1] = digits[value & 15];
        }
    }

    // ---- Numbers ----

    function _byte(uint256 traits, uint256 place) private pure returns (uint256) {
        return (traits >> (place * 8)) & 0xff;
    }

    /// A sine in thousandths, by Bhaskara's rule. It is off by 2 at most.
    function _sin(int256 degree) private pure returns (int256) {
        int256 angle = ((degree % 360) + 360) % 360;
        int256 sign = angle >= 180 ? int256(-1) : int256(1);
        angle %= 180;
        int256 part = angle * (180 - angle);
        return sign * ((4000 * part) / (40_500 - part));
    }

    function _cos(int256 degree) private pure returns (int256) {
        return _sin(degree + 90);
    }

    function _root(int256 value) private pure returns (int256) {
        if (value < 2) return value;
        int256 guess = value;
        int256 next = (value + 1) / 2;
        while (next < guess) {
            guess = next;
            next = (guess + value / guess) / 2;
        }
        return guess;
    }
}
