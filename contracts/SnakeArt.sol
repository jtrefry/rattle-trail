// SPDX-License-Identifier: MIT
// Copyright 2026 James Trefry
pragma solidity ^0.8.24;

import {ISnakeArt} from "./RattleSnakes.sol";

/// @notice Draws each snake and names its traits, with nothing stored
/// anywhere else. `RattleSnakes.setArt` can point at a newer one.
///
/// Each list below is in the order of the numbers the game packs, which is
/// the order in `api/src/traits.rt`. test/traits.test.mjs compares them. Only
/// ever add to the end of a list: minted snakes keep their numbers.
contract SnakeArt is ISnakeArt {
    string private constant PALETTES =
        "sand,rust,olive,slate,cream,charcoal,copper,moss,clay,ash,gold,pine,dusk,bone,brick,kelp,smoke,honey,iron,sage";
    string private constant COLORS =
        "c2b280,b7410e,6b8e23,708090,f3ecc4,36454f,b87333,8a9a5b,b66a50,b2beb5,d4af37,01796f,4b3f72,e3dac9,cb4154,4b5320,848884,eb9605,434b4d,9caf88";
    string private constant PATTERNS = "diamond,banded,blotched,speckled,striped,hex,chevron,chain";
    // Width as a share of the body, then the dash and the gap.
    string private constant MARKS = "62;3 25,100;12 20,74;1 32,34;1 13,22;1 0,54;10 9,84;5 11,38;19 6";
    string private constant CONTRASTS = "low,medium,high,sharp";
    string private constant BUILDS = "slender,medium,heavy,stout";
    string private constant HEAD_MARKS = "plain,mask,stripe,blotch,band";
    string private constant BELLIES = "cream,yellow,gray,rose";
    string private constant BELLY_COLORS = "fff3d6,f2d675,b9bcc0,e3a7a1";
    string private constant EYES = "gold,copper,green,red,silver";
    string private constant EYE_COLORS = "e2b21b,b8632a,4c9a46,c8322b,c9d1d6";
    string private constant TAIL_BANDS = "none,single,double";
    string private constant TEMPERS = "calm,curious,shy,bold";
    string private constant HOMAGES =
        "claySpark,ivoryInk,backslash,antSpeck,contractPair,x86Angle,hhhBands,proofLine,skyPit,oliveScale,skillStar,openGoal";
    // 0 is no rare trait.
    string private constant RARES =
        "none,crown,albino,melanistic,goldenRattle,splitRattle,heterochromia,clayCrown,slashMark,ivoryGhost,proofSeal,skyEyes,oliveCrest";

    uint256 private constant CROWN = 1;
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

    function tokenURI(uint256 tokenId, uint256 traits, uint256 badges) external view returns (string memory) {
        string memory about = string.concat(
            '{"name":"Rattle Trail Snake #', _number(tokenId),
            '","description":"A rattlesnake found on the Rattle Trail. Its birth traits never change, and it grows with age.",'
            '"image":"data:image/svg+xml;base64,', _base64(bytes(picture(traits))),
            '","attributes":[', _attributes(tokenId, traits, badges), "]}"
        );
        return string.concat("data:application/json;base64,", _base64(bytes(about)));
    }

    // ---- Traits ----

    function _attributes(uint256 tokenId, uint256 traits, uint256 badges) private view returns (string memory out) {
        out = string.concat(_looks(traits), _nature(traits), _life(traits));
        out = string.concat(
            out, _word("Badge", tokenId <= 100 ? "First 100" : tokenId <= 1000 ? "First 1000" : "First 10000")
        );
        if (badges & 1 == 1) out = string.concat(out, _word("Badge", "Clean crossing"));
        // Every entry above ends with a comma. The last must not.
        assembly {
            mstore(out, sub(mload(out), 1))
        }
    }

    function _looks(uint256 traits) private pure returns (string memory) {
        return string.concat(
            _word("Palette", _pick(PALETTES, _byte(traits, 0))),
            _count("Hue", _byte(traits, 1)),
            _word("Pattern", _pick(PATTERNS, _byte(traits, 2))),
            _word("Contrast", _pick(CONTRASTS, _byte(traits, 3))),
            _word("Build", _pick(BUILDS, _byte(traits, 4))),
            _word("Head mark", _pick(HEAD_MARKS, _byte(traits, 5)))
        );
    }

    function _nature(uint256 traits) private pure returns (string memory) {
        return string.concat(
            _word("Belly", _pick(BELLIES, _byte(traits, 6))),
            _word("Eye", _pick(EYES, _byte(traits, 7))),
            _word("Tail band", _pick(TAIL_BANDS, _byte(traits, 8))),
            _word("Temperament", _pick(TEMPERS, _byte(traits, 9))),
            _word("Homage", _pick(HOMAGES, _byte(traits, 10))),
            _word("Rare", _pick(RARES, _byte(traits, 11)))
        );
    }

    function _life(uint256 traits) private view returns (string memory) {
        return string.concat(
            _word("Stage", _stageName(_stage(traits))),
            _count("Age in days", _days(traits)),
            _date("Born", _time(traits, 120)),
            _date("Claimed", _time(traits, 160))
        );
    }

    function _word(string memory kind, string memory value) private pure returns (string memory) {
        return string.concat('{"trait_type":"', kind, '","value":"', value, '"},');
    }

    function _count(string memory kind, uint256 value) private pure returns (string memory) {
        return string.concat('{"trait_type":"', kind, '","value":', _number(value), "},");
    }

    function _date(string memory kind, uint256 value) private pure returns (string memory) {
        return string.concat('{"display_type":"date","trait_type":"', kind, '","value":', _number(value), "},");
    }

    function _byte(uint256 traits, uint256 place) private pure returns (uint256) {
        return (traits >> (place * 8)) & 0xff;
    }

    function _time(uint256 traits, uint256 shift) private pure returns (uint256) {
        return uint40(traits >> shift);
    }

    function _days(uint256 traits) private view returns (uint256) {
        uint256 born = _time(traits, 120);
        return block.timestamp > born ? (block.timestamp - born) / 1 days : 0;
    }

    /// The game's stages: 0 on the first day, 1 through the eighth, then 2.
    function _stage(uint256 traits) private view returns (uint256) {
        uint256 age = _days(traits);
        return age < 1 ? 0 : age < 8 ? 1 : 2;
    }

    function _stageName(uint256 stage) private pure returns (string memory) {
        return stage == 0 ? "newborn" : stage == 1 ? "juvenile" : "adult";
    }

    // ---- The picture ----

    /// A snake as an SVG image.
    function picture(uint256 traits) public view returns (string memory) {
        return string.concat(_scene(traits), _snake(traits), "</g></svg>");
    }

    function _scene(uint256 traits) private pure returns (string memory) {
        return string.concat(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><filter id="h"><feColorMatrix type="hueRotate" values="',
            _number((_byte(traits, 1) % 10) * 4),
            '"/></filter></defs><rect width="400" height="400" fill="#e7d7bf"/><ellipse cx="200" cy="318" rx="170" ry="34" fill="#cdb68f"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"',
            _byte(traits, 11) == IVORY_GHOST ? ' opacity=".6">' : ">"
        );
    }

    function _snake(uint256 traits) private view returns (string memory) {
        uint256 rare = _byte(traits, 11);
        uint256 stage = _stage(traits);
        string memory color = _color(traits, rare);
        // Young snakes are thinner, and each build is thicker than the last.
        string memory body = _body(traits, _path(uint24(traits >> 96)), color, 18 + stage * 6 + (_byte(traits, 4) % 4) * 4);
        return string.concat(body, _rattle(rare, stage), _head(traits, color, rare), _extra(rare));
    }

    /// The body's curve. The mark seed bends it, so no two lie the same way.
    function _path(uint256 seed) private pure returns (string memory) {
        return string.concat(
            "M74 292C", _number(110 + seed % 40), " ", _number(330 + (seed / 40) % 20), " ",
            _number(300 + (seed / 800) % 40), " 340 306 276S",
            _number(90 + (seed / 32_000) % 30), " 250 112 196S250 150 282 108"
        );
    }

    function _color(uint256 traits, uint256 rare) private pure returns (string memory) {
        if (rare == ALBINO) return "f7ece4";
        if (rare == MELANISTIC) return "1d1c21";
        if (rare == IVORY_GHOST) return "fbf6e9";
        return _pick(COLORS, _byte(traits, 0) % 20);
    }

    function _body(uint256 traits, string memory path, string memory color, uint256 width)
        private pure returns (string memory)
    {
        return string.concat(
            _stroke(path, _pick(BELLY_COLORS, _byte(traits, 6) % 4), width + 7, ' transform="translate(0 5)"'),
            _stroke(path, color, width, ' filter="url(#h)"'),
            _pattern(traits, path, width),
            _tailBands(_byte(traits, 8) % 3)
        );
    }

    /// The pattern is the body's own curve again, narrower and dashed.
    function _pattern(uint256 traits, string memory path, uint256 width) private pure returns (string memory) {
        uint256 kind = _byte(traits, 2) % 8;
        (string memory share, string memory dash) = _split(_pick(MARKS, kind));
        string memory more = string.concat(
            ' opacity=".', _number(25 + (_byte(traits, 3) % 4) * 20), '" stroke-dasharray="', dash,
            // Bands, hexes, and chevrons need square ends, or they run together.
            kind == 1 || kind == 5 || kind == 6 ? '" stroke-linecap="butt"' : '"'
        );
        string memory color = _byte(traits, 11) == MELANISTIC ? "6d6a78" : "2b211a";
        return _stroke(path, color, (width * _parse(share)) / 100, more);
    }

    function _stroke(string memory path, string memory color, uint256 width, string memory more)
        private pure returns (string memory)
    {
        return string.concat('<path d="', path, '" stroke="#', color, '" stroke-width="', _number(width), '"', more, "/>");
    }

    function _tailBands(uint256 bands) private pure returns (string memory) {
        if (bands == 0) return "";
        return string.concat(
            '<path d="M86 284L80 306', bands == 2 ? "M98 290L93 314" : "", '" stroke="#2b211a" stroke-width="5"/>'
        );
    }

    /// A button at birth, and more segments with age.
    function _rattle(uint256 rare, uint256 stage) private pure returns (string memory out) {
        uint256 segments = stage == 0 ? 1 : stage == 1 ? 3 : 6;
        string memory fill = rare == GOLDEN_RATTLE ? "ffcf33" : "a8854f";
        for (uint256 i = 0; i < segments; i++) {
            out = string.concat(out, _segment(66 - i * 8, 286 - i * 7, 9 - i / 2, fill));
            if (rare == SPLIT_RATTLE) out = string.concat(out, _segment(62 - i * 9, 298 + i * 3, 9 - i / 2, fill));
        }
    }

    function _segment(uint256 x, uint256 y, uint256 size, string memory fill) private pure returns (string memory) {
        return string.concat(
            '<circle cx="', _number(x), '" cy="', _number(y), '" r="', _number(size), '" fill="#', fill,
            '" stroke="#5e4522" stroke-width="2"/>'
        );
    }

    function _head(uint256 traits, string memory color, uint256 rare) private pure returns (string memory) {
        string memory eye = rare == ALBINO ? "d8413a" : rare == SKY_EYES ? "57b8ff" : _pick(EYE_COLORS, _byte(traits, 7) % 5);
        string memory other = rare == HETEROCHROMIA ? "57b8ff" : eye;
        string memory skull = string.concat(
            '<path d="M322 74l22-14m-10 8l14 2" stroke="#b3262e" stroke-width="3"/><path d="M268 112C262 78 300 56 326 68S318 122 290 126Z" stroke="#2b211a" stroke-width="2" filter="url(#h)" fill="#',
            color, '"/>'
        );
        return string.concat(skull, _headMark(_byte(traits, 5) % 5), _eye(296, 84, eye), _eye(312, 96, other));
    }

    function _headMark(uint256 mark) private pure returns (string memory) {
        if (mark == 0) return "";
        string memory path = mark == 1 ? "M288 76L320 104" : mark == 2 ? "M280 110L322 74" : mark == 3 ? "M285 104l1 1" : "M270 98L294 124";
        return string.concat(
            '<path d="', path, '" stroke="#2b211a" opacity=".55" stroke-width="', mark == 3 ? "16" : mark == 1 ? "13" : "6", '"/>'
        );
    }

    function _eye(uint256 x, uint256 y, string memory color) private pure returns (string memory) {
        string memory at = string.concat('<circle cx="', _number(x), '" cy="', _number(y), '" r="');
        return string.concat(at, '6" fill="#', color, '" stroke="#1a1a1a" stroke-width="1.5"/>', at, '2" fill="#1a1a1a"/>');
    }

    /// The marks of the rare traits that are more than a color.
    function _extra(uint256 rare) private pure returns (string memory) {
        if (rare == CROWN || rare == CLAY_CROWN) {
            return string.concat(
                '<path d="M270 72l-6-30 16 12 8-22 12 20 16-12-4 28Z" stroke="#5e4522" stroke-width="2" fill="#',
                rare == CROWN ? "ffcf33" : "c96442", '"/>'
            );
        }
        if (rare == OLIVE_CREST) return '<path d="M266 92C250 70 262 48 284 46C276 60 280 68 286 70Z" fill="#6b8e23" stroke="#3f5414" stroke-width="2"/>';
        if (rare == SLASH_MARK) return '<path d="M292 256L320 296" stroke="#fff" stroke-width="7"/>';
        if (rare == PROOF_SEAL) return '<circle cx="306" cy="276" r="17" fill="#fff" stroke="#2f7d4f" stroke-width="4"/><path d="M298 276l6 7 11-14" stroke="#2f7d4f" stroke-width="4"/>';
        return "";
    }

    // ---- Text ----

    /// The entry at `index` of a list with commas, or "unknown".
    function _pick(string memory list, uint256 index) private pure returns (string memory) {
        bytes memory text = bytes(list);
        uint256 start = 0;
        for (uint256 i = 0; i <= text.length; i++) {
            if (i != text.length && text[i] != ",") continue;
            if (index == 0) return _slice(text, start, i);
            index -= 1;
            start = i + 1;
        }
        return "unknown";
    }

    function _split(string memory pair) private pure returns (string memory, string memory) {
        bytes memory text = bytes(pair);
        uint256 at = 0;
        while (text[at] != ";") at++;
        return (_slice(text, 0, at), _slice(text, at + 1, text.length));
    }

    function _slice(bytes memory text, uint256 start, uint256 end) private pure returns (string memory) {
        bytes memory out = new bytes(end - start);
        for (uint256 i = start; i < end; i++) out[i - start] = text[i];
        return string(out);
    }

    function _parse(string memory digits) private pure returns (uint256 out) {
        bytes memory text = bytes(digits);
        for (uint256 i = 0; i < text.length; i++) out = out * 10 + uint8(text[i]) - 48;
    }

    function _number(uint256 value) private pure returns (string memory) {
        if (value == 0) return "0";
        uint256 digits = 0;
        for (uint256 n = value; n != 0; n /= 10) digits++;
        bytes memory out = new bytes(digits);
        for (; value != 0; value /= 10) out[--digits] = bytes1(uint8(48 + value % 10));
        return string(out);
    }

    function _base64(bytes memory data) private pure returns (string memory) {
        bytes memory table = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        bytes memory out = new bytes(4 * ((data.length + 2) / 3));
        uint256 at = 0;
        for (uint256 i = 0; i < data.length; i += 3) {
            uint256 left = data.length - i;
            uint256 group = uint256(uint8(data[i])) << 16;
            if (left > 1) group |= uint256(uint8(data[i + 1])) << 8;
            if (left > 2) group |= uint8(data[i + 2]);
            out[at++] = table[group >> 18];
            out[at++] = table[(group >> 12) & 63];
            out[at++] = left > 1 ? table[(group >> 6) & 63] : bytes1("=");
            out[at++] = left > 2 ? table[group & 63] : bytes1("=");
        }
        return string(out);
    }
}
