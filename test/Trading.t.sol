// SPDX-License-Identifier: MIT
// Copyright 2026 James Trefry
pragma solidity ^0.8.24;

import {TrailTrading} from "../contracts/TrailTrading.sol";
import {RattlePlay} from "../contracts/RattlePlay.sol";
import {RattleSnakes} from "../contracts/RattleSnakes.sol";
import {RattleGems} from "../contracts/RattleGems.sol";

interface Vm {
    function deal(address account, uint256 balance) external;
    function prank(address sender) external;
    function expectRevert() external;
}

contract MockUsdc {
    mapping(address => uint256) public balanceOf;
    function fund(address to, uint256 amount) external { balanceOf[to] = amount; }
    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        if (balanceOf[from] < amount) return false;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

// Seed only the test collections. No keys, network, or live mint required.
contract Gems is RattleGems {
    constructor(address host, address token, address seller)
        RattleGems(host, msg.sender, token, msg.sender, 100, "") {
        ownerOf[1] = seller;
        balanceOf[seller] = 1;
    }
}

contract Snakes is RattleSnakes {
    constructor(address host, address token, address seller)
        RattleSnakes("Test", host, msg.sender, token, msg.sender, msg.sender) {
        ownerOf[1] = seller;
        balanceOf[seller] = 1;
    }
}

contract TradingTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address constant HOST = address(0x1111);
    address constant SELLER = address(0x2222);
    address constant BUYER = address(0x3333);
    MockUsdc token;
    Gems gems;
    Snakes snakes;

    function setUp() public {
        token = new MockUsdc();
        gems = new Gems(HOST, address(token), SELLER);
        snakes = new Snakes(HOST, address(token), SELLER);
        vm.deal(BUYER, 2 ether);
    }

    function list(TrailTrading t, uint256 price, bool inUsdc) internal returns (uint256) {
        vm.prank(SELLER);
        return t.list(1, price, inUsdc);
    }

    function testSnakeEth() public {
        uint256 id = list(snakes, 1 ether, false);
        vm.prank(SELLER);
        snakes.approve(HOST, 1);
        vm.prank(BUYER);
        snakes.buy{value: 1 ether}(1, id);
        require(HOST.balance == 0.025 ether && SELLER.balance == 0.975 ether);
        require(snakes.ownerOf(1) == BUYER && snakes.getApproved(1) == address(0));
        require(snakes.balanceOf(BUYER) == 1 && snakes.balanceOf(SELLER) == 0);
        vm.expectRevert();
        vm.prank(BUYER);
        snakes.buy{value: 1 ether}(1, id);
    }

    function testGemUsdcRollbackThenSuccess() public {
        uint256 id = list(gems, 20_000_000, true);
        token.fund(BUYER, 19_000_000);
        vm.expectRevert();
        vm.prank(BUYER);
        gems.buy(1, id);
        require(token.balanceOf(HOST) == 0 && gems.ownerOf(1) == SELLER);
        token.fund(BUYER, 20_000_000);
        vm.prank(BUYER);
        gems.buy(1, id);
        require(token.balanceOf(HOST) == 500_000 && token.balanceOf(SELLER) == 19_500_000);
        require(gems.ownerOf(1) == BUYER);
    }

    function testWrongPriceAndStaleListing() public {
        uint256 first = list(gems, 1 ether, false);
        vm.expectRevert();
        vm.prank(BUYER);
        gems.buy{value: 1}(1, first);
        list(gems, 1 ether, true);
        vm.expectRevert();
        vm.prank(BUYER);
        gems.buy{value: 1 ether}(1, first);
        vm.prank(SELLER);
        gems.transferFrom(SELLER, BUYER, 1);
        (uint256 id,,) = gems.listings(1);
        require(id == 0 && HOST.balance == 0);
    }

    function testPauseCancelAndTreasury() public {
        uint256 id = list(gems, 1 ether, false);
        gems.pause(true);
        vm.expectRevert();
        vm.prank(BUYER);
        gems.buy{value: 1 ether}(1, id);
        vm.prank(SELLER);
        gems.cancel(1);
        vm.expectRevert();
        gems.setTreasury(address(0));
        vm.expectRevert();
        vm.prank(SELLER);
        gems.setTreasury(SELLER);
        gems.setTreasury(address(0x4444));
        (address payee, uint256 fee) = gems.royaltyInfo(1, 101);
        require(payee == address(0x4444) && fee == 2 && gems.supportsInterface(0x2a55205a));
    }

    function testRejectedTreasuryRollsBackSale() public {
        gems.setTreasury(address(token));
        uint256 id = list(gems, 1 ether, false);
        vm.expectRevert();
        vm.prank(BUYER);
        gems.buy{value: 1 ether}(1, id);
        require(gems.ownerOf(1) == SELLER && BUYER.balance == 2 ether);
    }

    function testFuzzFee(uint256 price) public view {
        (address payee, uint256 fee) = snakes.royaltyInfo(1, price);
        require(payee == HOST && fee == price / 40);
    }

    function decimals() external pure returns (uint8) { return 8; }
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80) {
        return (1, 2000 * 1e8, block.timestamp, block.timestamp, 1);
    }

    function testFreeEntryHasNoCreditSaleOrSpend() public {
        RattlePlay play = new RattlePlay(HOST, address(token), address(this));
        (bool bought,) = address(play).call{value: play.ethFee(10)}(abi.encodeWithSignature("buy(uint256)", 1));
        (bool spent,) = address(play).call(abi.encodeWithSignature("spend(bytes32)", bytes32("run")));
        require(!bought && !spent && play.credits(address(this)) == 0 && !play.spent(bytes32("run")));
    }

    function testDollarConversion() public {
        RattlePlay play = new RattlePlay(HOST, address(token), address(this));
        require(play.ethFee(10) == 0.00005 ether);
        require(snakes.ethFee(100) == 0.0005 ether && gems.ethFee(100) == 0.0005 ether);
    }
}
