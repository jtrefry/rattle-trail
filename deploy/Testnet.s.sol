// SPDX-License-Identifier: MIT
// Copyright 2026 James Trefry
pragma solidity ^0.8.24;

import {RattlePlay} from "../contracts/RattlePlay.sol";
import {RattleSnakes} from "../contracts/RattleSnakes.sol";
import {SnakeArt} from "../contracts/SnakeArt.sol";
import {SnakePicture} from "../contracts/SnakePicture.sol";

interface Vm {
    function envAddress(string calldata name) external view returns (address);
    function envString(string calldata name) external view returns (string memory);
    function envUint(string calldata name) external view returns (uint256);
    function startBroadcast(uint256 key) external;
    function stopBroadcast() external;
}

/// @notice Puts a new test collection on Base Sepolia. Run it with
/// `deploy/testnet-contracts.mjs`, never by hand.
contract Testnet {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address constant USDC = 0x036CbD53842c5426634e7929541eC2318f3dCF7e;
    address constant ETH_USD_FEED = 0x4aDC67696bA383F43DD60A9e78F2C97Fbbfc7cb1;

    function run() external {
        require(block.chainid == 84532, "this is only for the test network");
        address treasury = vm.envAddress("TREASURY");
        vm.startBroadcast(vm.envUint("DEPLOYER_KEY"));
        SnakeArt art = new SnakeArt(address(new SnakePicture()));
        new RattleSnakes(vm.envString("COLLECTION"), treasury, vm.envAddress("SIGNER"), USDC, ETH_USD_FEED, address(art));
        new RattlePlay(treasury, USDC, ETH_USD_FEED);
        vm.stopBroadcast();
    }
}
