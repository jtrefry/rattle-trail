// SPDX-License-Identifier: MIT
// Copyright 2026 James Trefry
pragma solidity ^0.8.24;

import {TrailTrading, IUsdc} from "./TrailTrading.sol";

/// @notice Base gem collection. One gem id mints once. Gem fee stays unset until the dollar amount is chosen.
contract RattleGems is TrailTrading {
    string public name = "Rattle Trail Gems";
    string public symbol = "GEM";
    uint256 public constant MAX_PRICE_AGE = 2 hours;
    address public signer;
    address public ethUsdFeed;
    string public metadataUri;
    uint256 public totalMinted;
    uint256 public immutable feeUsdCents;
    mapping(bytes32 => bool) public gemUsed;
    mapping(bytes32 => uint256) public tokenForGem;

    constructor(
        address treasury_,
        address signer_,
        address usdc_,
        address ethUsdFeed_,
        uint256 feeUsdCents_,
        string memory metadataUri_
    ) TrailTrading(treasury_, usdc_) {
        require(feeUsdCents_ > 0, "fee");
        require(signer_ != address(0), "signer");
        signer = signer_;
        ethUsdFeed = ethUsdFeed_;
        feeUsdCents = feeUsdCents_;
        metadataUri = metadataUri_;
    }

    function mint(bytes32 gemId, uint256 expiry, bytes calldata signature) external payable {
        _ready(gemId, expiry, signature);
        require(msg.value >= ethFee(feeUsdCents), "fee");
        _mint(gemId);
        uint256 fee = ethFee(feeUsdCents);
        payable(treasury).transfer(fee);
        if (msg.value > fee) payable(msg.sender).transfer(msg.value - fee);
    }

    function mintWithUsdc(bytes32 gemId, uint256 expiry, bytes calldata signature) external {
        _ready(gemId, expiry, signature);
        _mint(gemId);
        require(IUsdc(usdc).transferFrom(msg.sender, treasury, feeUsdCents * 10_000), "usdc");
    }

    function tokenURI(uint256 tokenId) external view returns (string memory) {
        require(ownerOf[tokenId] != address(0), "missing");
        return string(abi.encodePacked(metadataUri, _toString(tokenId)));
    }

    function setMetadataUri(string calldata value) external {
        require(msg.sender == admin, "admin");
        metadataUri = value;
    }

    function ethFee(uint256 usdCents) public view returns (uint256) {
        (, int256 price, , uint256 updatedAt, ) = IFeed(ethUsdFeed).latestRoundData();
        require(price > 0, "price");
        require(block.timestamp - updatedAt <= MAX_PRICE_AGE, "stale price");
        // Convert cents to dollars once. The feed reports dollars scaled by its own decimals.
        uint256 scale = 10 ** uint256(IFeed(ethUsdFeed).decimals());
        return (usdCents * 1e16 * scale) / uint256(price);
    }

    function recover(bytes32 gemId, address wallet, uint256 expiry, bytes calldata signature) public view returns (address) {
        bytes32 digest = keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", keccak256(abi.encodePacked(block.chainid, address(this), gemId, wallet, expiry))));
        require(signature.length == 65, "sig");
        bytes32 r;
        bytes32 s;
        uint8 v;
        assembly {
            r := calldataload(signature.offset)
            s := calldataload(add(signature.offset, 32))
            v := byte(0, calldataload(add(signature.offset, 64)))
        }
        if (v < 27) v += 27;
        address recovered = ecrecover(digest, v, r, s);
        require(recovered != address(0), "sig");
        return recovered;
    }

    function _ready(bytes32 gemId, uint256 expiry, bytes calldata signature) private view {
        require(!paused, "paused");
        require(block.timestamp <= expiry, "expired");
        require(!gemUsed[gemId], "claimed");
        require(recover(gemId, msg.sender, expiry, signature) == signer, "sig");
    }

    function _mint(bytes32 gemId) private {
        gemUsed[gemId] = true;
        totalMinted += 1;
        tokenForGem[gemId] = totalMinted;
        ownerOf[totalMinted] = msg.sender;
        balanceOf[msg.sender] += 1;
        emit Transfer(address(0), msg.sender, totalMinted);
    }

    function _toString(uint256 value) private pure returns (string memory) {
        if (value == 0) return "0";
        uint256 digits;
        uint256 n = value;
        while (n != 0) {
            digits += 1;
            n /= 10;
        }
        bytes memory buffer = new bytes(digits);
        while (value != 0) {
            digits -= 1;
            buffer[digits] = bytes1(uint8(48 + (value % 10)));
            value /= 10;
        }
        return string(buffer);
    }
}

interface IFeed {
    function decimals() external view returns (uint8);
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80);
}
