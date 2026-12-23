// SPDX-License-Identifier: MIT
// Copyright 2026 James Trefry
pragma solidity ^0.8.24;

import {ISnakeArt} from "./RattleSnakes.sol";

/// @notice Names each snake's traits, works out its age, and shows its picture
/// for that age. No transaction is needed when a snake grows.
/// `RattleSnakes.setArt` can point at a newer one.
///
/// Each list below is in the order of the numbers the game packs, which is
/// the order in `api/src/traits.rt`. test/traits.test.mjs compares them. Only
/// ever add to the end of a list: minted snakes keep their numbers.
contract SnakeArt is ISnakeArt {
    string private constant PALETTES =
        "sand,rust,olive,slate,cream,charcoal,copper,moss,clay,ash,gold,pine,dusk,bone,brick,kelp,smoke,honey,iron,sage";
    string private constant PATTERNS = "diamond,banded,blotched,speckled,striped,hex,chevron,chain";
    string private constant CONTRASTS = "low,medium,high,sharp";
    string private constant BUILDS = "slender,medium,heavy,stout";
    string private constant HEAD_MARKS = "plain,mask,stripe,blotch,band";
    string private constant BELLIES = "cream,yellow,gray,rose";
    string private constant EYES = "gold,copper,green,red,silver";
    string private constant TAIL_BANDS = "none,single,double";
    string private constant TEMPERS = "calm,curious,shy,bold";
    string private constant HOMAGES =
        "claySpark,ivoryInk,backslash,antSpeck,contractPair,x86Angle,hhhBands,proofLine,skyPit,oliveScale,skillStar,openGoal";
    // 0 is no rare trait.
    string private constant RARES =
        "none,crown,albino,melanistic,goldenRattle,splitRattle,heterochromia,clayCrown,slashMark,ivoryGhost,proofSeal,skyEyes,oliveCrest";
    string private constant PUPILS = "slit,wide,round,star,ember,galaxy";
    string private constant BIRTHPLACES =
        "fernForest,riverFord,pineRidge,campfire,goldenAspens,mistyDawn,gemMine,thunderstorm,firstSnow,northernLights,meteorShower";
    string private constant FANGS = "ivory,long,chipped,double,venom,obsidian,golden,crystal";
    // 0 is no epic set.
    string private constant EPICS =
        "none,emberheart,stardust,auroraborn,gemheart,stormcaller,goldenHour,frostbite,dreamveil,jungleVenom,riverGhost,ridgeKing";

    /// Where pictures are read from, ending in a slash. A picture's name is its
    /// 32-byte address in unpadded base64url, which is how Arweave writes one.
    string public base;

    constructor(string memory base_) {
        require(bytes(base_).length != 0, "base");
        base = base_;
    }

    function tokenURI(uint256 tokenId, uint256 traits, uint256 badges, bytes32[3] calldata pictures)
        external view returns (string memory) {
        string memory about = string.concat(
            '{"name":"Rattle Trail Snake #', _number(tokenId),
            '","description":"A rattlesnake found on the Rattle Trail. Its birth traits never change, and it grows with age.",'
            '"image":"', base, _name(pictures[_stage(traits)]),
            '","attributes":[', _attributes(tokenId, traits, badges), "]}"
        );
        return string.concat("data:application/json;base64,", _base64(bytes(about)));
    }

    // ---- Traits ----

    function _attributes(uint256 tokenId, uint256 traits, uint256 badges) private view returns (string memory out) {
        out = string.concat(_looks(traits), _nature(traits), _scene(traits), _life(traits));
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

    function _scene(uint256 traits) private pure returns (string memory) {
        return string.concat(
            _word("Pupil", _pick(PUPILS, _byte(traits, 12))),
            _word("Birthplace", _pick(BIRTHPLACES, _byte(traits, 13))),
            _word("Fangs", _pick(FANGS, _byte(traits, 14))),
            _word("Epic", _pick(EPICS, _byte(traits, 15)))
        );
    }

    function _life(uint256 traits) private view returns (string memory) {
        return string.concat(
            _word("Stage", _stageName(_stage(traits))),
            _count("Age in days", _days(traits)),
            _date("Born", _time(traits, 152)),
            _date("Claimed", _time(traits, 192))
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
        uint256 born = _time(traits, 152);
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

    function _slice(bytes memory text, uint256 start, uint256 end) private pure returns (string memory) {
        bytes memory out = new bytes(end - start);
        for (uint256 i = start; i < end; i++) out[i - start] = text[i];
        return string(out);
    }

    function _number(uint256 value) private pure returns (string memory) {
        if (value == 0) return "0";
        uint256 digits = 0;
        for (uint256 n = value; n != 0; n /= 10) digits++;
        bytes memory out = new bytes(digits);
        for (; value != 0; value /= 10) out[--digits] = bytes1(uint8(48 + value % 10));
        return string(out);
    }

    /// 32 bytes as 43 letters of unpadded base64url.
    function _name(bytes32 id) private pure returns (string memory) {
        bytes memory letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
        bytes memory out = new bytes(43);
        for (uint256 i = 0; i < 42; i++) out[i] = letters[(uint256(id) >> (250 - 6 * i)) & 63];
        out[42] = letters[(uint256(id) << 2) & 63];
        return string(out);
    }

    /// Base64, three bytes into four letters at a time.
    function _base64(bytes memory data) private pure returns (string memory out) {
        uint256 length = data.length;
        if (length == 0) return "";
        bytes memory table = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        out = new string(4 * ((length + 2) / 3));
        assembly {
            let letters := add(table, 1)
            let to := add(out, 32)
            let end := add(add(data, 32), length)
            // The last group may read past the data, so make that zeros.
            let after := mload(end)
            mstore(end, 0)
            for { let from := add(data, 32) } lt(from, end) { from := add(from, 3) } {
                let group := shr(232, mload(from))
                mstore8(to, mload(add(letters, shr(18, group))))
                mstore8(add(to, 1), mload(add(letters, and(shr(12, group), 63))))
                mstore8(add(to, 2), mload(add(letters, and(shr(6, group), 63))))
                mstore8(add(to, 3), mload(add(letters, and(group, 63))))
                to := add(to, 4)
            }
            mstore(end, after)
            switch mod(length, 3)
            case 1 {
                mstore8(sub(to, 2), 61)
                mstore8(sub(to, 1), 61)
            }
            case 2 { mstore8(sub(to, 1), 61) }
            mstore(out, sub(to, add(out, 32)))
        }
    }
}
