// SPDX-License-Identifier: MIT
// Copyright 2026 James Trefry
pragma solidity ^0.8.24;

import {RattlePlay} from "../contracts/RattlePlay.sol";
import {RattleSnakes} from "../contracts/RattleSnakes.sol";
import {SnakeArt} from "../contracts/SnakeArt.sol";
import {MockUsdc} from "./Trading.t.sol";

interface Vm {
    function deal(address account, uint256 balance) external;
    function prank(address sender) external;
    function expectRevert(bytes calldata reason) external;
    function warp(uint256 time) external;
    function chainId(uint256 id) external;
    function etch(address target, bytes calldata code) external;
    function addr(uint256 key) external pure returns (address);
    function sign(uint256 key, bytes32 digest) external pure returns (uint8, bytes32, bytes32);
}

contract Collection is RattleSnakes {
    constructor(address host, address signer_, address token, address feed, address art_)
        RattleSnakes("Test", host, signer_, token, feed, art_) {}
    function skipTo(uint256 minted) external { totalMinted = minted; }
}

/// A smart wallet that needs more than the 2,300 gas `transfer` gives.
contract SmartWallet {
    uint256 public received;
    receive() external payable { received += msg.value; }
    function mint(RattleSnakes snakes, bytes32 id, uint256 traits, bytes32[3] calldata pictures, uint256 expiry, bytes calldata pass, uint256 value) external {
        snakes.mint{value: value}(id, traits, pictures, expiry, pass);
    }
    function attest(RattlePlay play, uint256 value) external { play.attest{value: value}("run"); }
}

/// Tries to mint the same newborn again while its change is being returned.
contract Greedy {
    RattleSnakes snakes; bytes32 id; uint256 traits; bytes32[3] pictures; uint256 expiry; bytes pass; bool public again;
    function mint(RattleSnakes s, bytes32 i, uint256 t, bytes32[3] calldata c, uint256 e, bytes calldata p) external {
        (snakes, id, traits, expiry, pass) = (s, i, t, e, p);
        pictures = c;
        s.mint{value: address(this).balance}(i, t, c, e, p);
    }
    receive() external payable {
        try snakes.mint{value: msg.value}(id, traits, pictures, expiry, pass) { again = true; } catch {}
    }
}

contract OtherArt {
    function tokenURI(uint256, uint256, uint256, bytes32[3] calldata) external pure returns (string memory) { return "new art"; }
}

contract SnakesTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    uint256 constant KEY = 0x4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318;
    address constant HOST = address(0x1111);
    address constant PLAYER = address(0x2222);
    address constant OTHER = address(0x3333);
    uint256 constant BORN = 1_800_000_000;
    uint256 constant FEE = 0.0005 ether;
    /// olive, hue 7, chevron, high, stout, band, gray, green, double, bold, skyPit, crown, seed 654321.
    uint256 constant TRAITS = 0x6b49d20009fbf102060905010803020202040302060702;
    bytes32 constant ID = keccak256("newborn-7");

    MockUsdc token;
    SnakeArt art;
    Collection snakes;
    uint256 price = 2000 * 1e8;

    function decimals() external pure returns (uint8) { return 8; }
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80) {
        return (1, int256(price), block.timestamp, block.timestamp, 1);
    }

    function setUp() public {
        vm.warp(BORN + 1 hours);
        token = new MockUsdc();
        art = new SnakeArt("https://pictures.test/");
        snakes = new Collection(HOST, vm.addr(KEY), address(token), address(this), address(art));
        vm.deal(PLAYER, 1 ether);
    }

    function sign(bytes memory packed) internal pure returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) =
            vm.sign(KEY, keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", keccak256(packed))));
        return abi.encodePacked(r, s, v);
    }

    function pass(bytes32 id, uint256 traits, address wallet, uint256 expiry) internal view returns (bytes memory) {
        return sign(abi.encodePacked(block.chainid, address(snakes), id, traits, pictures(), wallet, expiry));
    }

    function badgePass(uint256 tokenId, uint256 badges, uint256 expiry) internal view returns (bytes memory) {
        return sign(abi.encodePacked("badges", block.chainid, address(snakes), tokenId, badges, expiry));
    }

    /// Names a base64url reader can check by eye: A, then the two odd letters.
    function pictures() internal pure returns (bytes32[3] memory) {
        return [bytes32(uint256(1)), bytes32(uint256(0xfb) << 248), bytes32(type(uint256).max)];
    }

    function later() internal view returns (uint256) { return block.timestamp + 120; }

    function mintOne(bytes32 id) internal {
        bytes memory signature = pass(id, TRAITS, PLAYER, later());
        vm.prank(PLAYER);
        snakes.mint{value: FEE}(id, TRAITS, pictures(), later(), signature);
    }

    // ---- Minting ----

    function testMintWithEthReturnsTheChange() public {
        bytes memory signature = pass(ID, TRAITS, PLAYER, later());
        vm.prank(PLAYER);
        snakes.mint{value: FEE + 5}(ID, TRAITS, pictures(), later(), signature);
        require(HOST.balance == FEE && PLAYER.balance == 1 ether - FEE && address(snakes).balance == 0);
        require(snakes.ownerOf(1) == PLAYER && snakes.balanceOf(PLAYER) == 1 && snakes.tokenForNewborn(ID) == 1);
        require(snakes.traitsOf(1) == TRAITS | (block.timestamp << 192));
    }

    function testMintWithUsdc() public {
        token.fund(PLAYER, 1_000_000);
        bytes memory signature = pass(ID, TRAITS, PLAYER, later());
        vm.prank(PLAYER);
        snakes.mintWithUsdc(ID, TRAITS, pictures(), later(), signature);
        require(token.balanceOf(HOST) == 1_000_000 && token.balanceOf(PLAYER) == 0 && snakes.ownerOf(1) == PLAYER);
        // The next one cannot be paid for, so it is not minted.
        signature = pass("b", TRAITS, PLAYER, later());
        vm.expectRevert("usdc");
        vm.prank(PLAYER);
        snakes.mintWithUsdc("b", TRAITS, pictures(), later(), signature);
        require(snakes.totalMinted() == 1 && snakes.tokenForNewborn("b") == 0);
    }

    function testAShortFeeMintsNothing() public {
        bytes memory signature = pass(ID, TRAITS, PLAYER, later());
        vm.expectRevert("fee");
        vm.prank(PLAYER);
        snakes.mint{value: FEE - 1}(ID, TRAITS, pictures(), later(), signature);
        require(snakes.totalMinted() == 0 && !snakes.newbornUsed(ID));
    }

    function testAPassWorksOnceForOneWalletAndOneSnake() public {
        uint256 expiry = later();
        bytes memory signature = pass(ID, TRAITS, PLAYER, expiry);
        vm.deal(OTHER, 1 ether);
        vm.expectRevert("sig");
        vm.prank(OTHER);
        snakes.mint{value: FEE}(ID, TRAITS, pictures(), expiry, signature);
        // The same pass with a rarer trait, another newborn, or more time.
        vm.expectRevert("sig");
        vm.prank(PLAYER);
        snakes.mint{value: FEE}(ID, TRAITS ^ (3 << 88), pictures(), expiry, signature);
        vm.expectRevert("sig");
        vm.prank(PLAYER);
        snakes.mint{value: FEE}("b", TRAITS, pictures(), expiry, signature);
        vm.expectRevert("sig");
        vm.prank(PLAYER);
        snakes.mint{value: FEE}(ID, TRAITS, pictures(), expiry + 1, signature);
        vm.prank(PLAYER);
        snakes.mint{value: FEE}(ID, TRAITS, pictures(), expiry, signature);
        vm.expectRevert("claimed");
        vm.prank(PLAYER);
        snakes.mint{value: FEE}(ID, TRAITS, pictures(), expiry, signature);
        vm.warp(expiry + 1);
        signature = pass("c", TRAITS, PLAYER, expiry);
        vm.expectRevert("expired");
        vm.prank(PLAYER);
        snakes.mint{value: FEE}("c", TRAITS, pictures(), expiry, signature);
    }

    function testAPassForAnotherContractIsRefused() public {
        Collection next = new Collection(HOST, vm.addr(KEY), address(token), address(this), address(art));
        bytes memory signature = pass(ID, TRAITS, PLAYER, later());
        vm.expectRevert("sig");
        vm.prank(PLAYER);
        next.mint{value: FEE}(ID, TRAITS, pictures(), later(), signature);
    }

    function testAPassCannotSetTheMintTime() public {
        uint256 traits = TRAITS | (uint256(1) << 192);
        bytes memory signature = pass(ID, traits, PLAYER, later());
        vm.expectRevert("traits");
        vm.prank(PLAYER);
        snakes.mint{value: FEE}(ID, traits, pictures(), later(), signature);
    }

    function testNeverMoreThanTenThousand() public {
        snakes.skipTo(9_999);
        mintOne(ID);
        require(snakes.ownerOf(10_000) == PLAYER);
        bytes memory signature = pass("b", TRAITS, PLAYER, later());
        vm.expectRevert("cap");
        vm.prank(PLAYER);
        snakes.mint{value: FEE}("b", TRAITS, pictures(), later(), signature);
    }

    function testASmartWalletCanMintAndAttest() public {
        SmartWallet wallet = new SmartWallet();
        vm.deal(address(wallet), 1 ether);
        wallet.mint(snakes, ID, TRAITS, pictures(), later(), pass(ID, TRAITS, address(wallet), later()), 0.01 ether);
        require(snakes.ownerOf(1) == address(wallet) && wallet.received() == 0.01 ether - FEE);
        RattlePlay play = new RattlePlay(HOST, address(token), address(this));
        wallet.attest(play, 0.01 ether);
        require(play.attested("run"));
    }

    function testChangeCannotBeUsedToMintTwice() public {
        Greedy greedy = new Greedy();
        vm.deal(address(greedy), 1 ether);
        greedy.mint(snakes, ID, TRAITS, pictures(), later(), pass(ID, TRAITS, address(greedy), later()));
        require(!greedy.again() && snakes.totalMinted() == 1 && address(snakes).balance == 0);
    }

    /// The trail server signs this same pass in server/src/chain.rt's test.
    function testTheServersPassIsAccepted() public {
        vm.chainId(84532);
        RattleSnakes there = RattleSnakes(address(0x2A2a2a2a2a2A2A2a2a2a2A2a2A2A2A2a2A2A2a2a));
        vm.etch(address(there), address(snakes).code);
        address signer = there.recover(
            ID, TRAITS, pictures(), address(0x1B1b1B1B1B1B1B1B1b1b1B1B1b1b1B1B1b1b1B1b), 4_000_000_000,
            hex"de4ebf41da6d7ba9200fbf8e60cc7c373287e5e209bf298d8812acb3c51727975cc6c1ce0fbc8132195cc18895066912b46d5ab023157a9985d0c981238949ca1c"
        );
        require(signer == vm.addr(KEY));
    }

    // ---- What may change, and what may not ----

    function testBadgesAreOnlyAddedByTheGame() public {
        mintOne(ID);
        bytes memory first = badgePass(1, 1, later());
        bytes memory second = badgePass(1, 2, later());
        snakes.award(1, 1, later(), first);
        snakes.award(1, 2, later(), second);
        snakes.award(1, 1, later(), first);
        require(snakes.badgesOf(1) == 3);
        vm.expectRevert("sig");
        snakes.award(1, 4, later(), first);
        bytes memory missing = badgePass(2, 1, later());
        vm.expectRevert("missing");
        snakes.award(2, 1, later(), missing);
        require(snakes.traitsOf(1) == TRAITS | (block.timestamp << 192));
    }

    function testOnlyTheAdminReplacesTheKeyAndTheArt() public {
        mintOne(ID);
        address newArt = address(new OtherArt());
        vm.expectRevert("admin");
        vm.prank(PLAYER);
        snakes.setSigner(PLAYER);
        vm.expectRevert("admin");
        vm.prank(PLAYER);
        snakes.setArt(newArt);
        vm.expectRevert("art");
        snakes.setArt(PLAYER);
        vm.expectRevert("signer");
        snakes.setSigner(address(0));
        uint256 traits = snakes.traitsOf(1);
        snakes.setArt(newArt);
        require(keccak256(bytes(snakes.tokenURI(1))) == keccak256("new art"));
        require(snakes.traitsOf(1) == traits && snakes.ownerOf(1) == PLAYER);
        // A stolen key stops working once it is replaced.
        snakes.setSigner(OTHER);
        bytes memory signature = pass("b", TRAITS, PLAYER, later());
        vm.expectRevert("sig");
        vm.prank(PLAYER);
        snakes.mint{value: FEE}("b", TRAITS, pictures(), later(), signature);
    }

    function testPauseStopsMintsAndBadges() public {
        mintOne(ID);
        snakes.pause(true);
        bytes memory signature = pass("b", TRAITS, PLAYER, later());
        vm.expectRevert("paused");
        vm.prank(PLAYER);
        snakes.mint{value: FEE}("b", TRAITS, pictures(), later(), signature);
        signature = badgePass(1, 1, later());
        vm.expectRevert("paused");
        snakes.award(1, 1, later(), signature);
    }

    function testInterfaces() public view {
        require(snakes.supportsInterface(0x80ac58cd) && snakes.supportsInterface(0x5b5e139f));
        require(snakes.supportsInterface(0x49064906) && !snakes.supportsInterface(0xffffffff));
    }

    // ---- The art ----

    function testAMissingSnakeHasNoDetails() public {
        vm.expectRevert("missing");
        snakes.tokenURI(1);
    }

    /// The picture changes with age alone, and the addresses never change.
    function testThePictureFollowsTheAge() public {
        mintOne(ID);
        shows("https://pictures.test/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAE");
        vm.warp(BORN + 1 days);
        shows("https://pictures.test/-wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");
        vm.warp(BORN + 8 days);
        shows("https://pictures.test/__________________________________________8");
        require(keccak256(abi.encode(snakes.picturesOf(1))) == keccak256(abi.encode(pictures())));
    }

    function testEveryTraitIsNamed() public {
        mintOne(ID);
        bytes memory about = unbase64(bytes(snakes.tokenURI(1)));
        string[6] memory named = ['"Rare","value":"crown"', '"Pupil","value":"galaxy"', '"Birthplace","value":"northernLights"', '"Fangs","value":"golden"', '"Epic","value":"stardust"', '"Palette","value":"olive"'];
        for (uint256 i = 0; i < named.length; i++) require(contains(about, bytes(named[i])), named[i]);
    }

    /// The details hold this image address, written in base64 like the rest.
    function shows(string memory image) internal view {
        string memory uri = snakes.tokenURI(1);
        bytes memory about = unbase64(bytes(uri));
        require(contains(about, abi.encodePacked('"image":"', image, '"')), image);
    }

    function unbase64(bytes memory uri) internal pure returns (bytes memory out) {
        uint256 start = 29; // after "data:application/json;base64,"
        out = new bytes((uri.length - start) / 4 * 3);
        for (uint256 i = 0; i < out.length; i++) {
            uint256 at = start + i / 3 * 4;
            uint256 group = value(uri[at]) << 18 | value(uri[at + 1]) << 12 | value(uri[at + 2]) << 6 | value(uri[at + 3]);
            out[i] = bytes1(uint8(group >> (16 - 8 * (i % 3))));
        }
    }

    function value(bytes1 letter) internal pure returns (uint256) {
        uint8 c = uint8(letter);
        if (c >= 97) return c - 71;
        if (c >= 65) return c - 65;
        if (c >= 48) return c + 4;
        return c == 43 ? 62 : c == 47 ? 63 : 0;
    }

    function contains(bytes memory text, bytes memory part) internal pure returns (bool) {
        for (uint256 i = 0; i + part.length <= text.length; i++) {
            uint256 k = 0;
            while (k < part.length && text[i + k] == part[k]) k++;
            if (k == part.length) return true;
        }
        return false;
    }

    function testAPassBindsThePictures() public {
        bytes memory signature = pass(ID, TRAITS, PLAYER, later());
        bytes32[3] memory other = pictures();
        other[2] = bytes32(uint256(2));
        vm.expectRevert("sig");
        vm.prank(PLAYER);
        snakes.mint{value: FEE}(ID, TRAITS, other, later(), signature);
        other[2] = 0;
        vm.expectRevert("pictures");
        vm.prank(PLAYER);
        snakes.mint{value: FEE}(ID, TRAITS, other, later(), signature);
    }

    /// Whatever numbers a pass carries, a snake can always be shown.
    function testFuzzEverySnakeCanBeShown(uint256 traits, uint256 tokenId, uint256 badges) public view {
        require(bytes(art.tokenURI(tokenId, traits, badges, pictures())).length > 1000);
    }
}
