// SPDX-License-Identifier: MIT
// Copyright 2026 James Trefry
pragma solidity ^0.8.24;

import {TrailTrading, IUsdc} from "./TrailTrading.sol";

/// @notice Base snake collection. One newborn id mints once. Deploy on Base Sepolia before mainnet.
contract RattleSnakes is TrailTrading {
    string public name = "Rattle Trail Snakes";
    string public symbol = "RATTLE";
    uint256 public constant MAX_SUPPLY = 10_000;
    uint256 public constant FEE_USD_CENTS = 100;
    uint256 public constant MAX_PRICE_AGE = 2 hours;
    address public signer;
    address public ethUsdFeed;
    string public metadataUri;
    uint256 public totalMinted;
    mapping(bytes32 => bool) public newbornUsed;
    mapping(bytes32 => uint256) public tokenForNewborn;

    constructor(address treasury_, address signer_, address usdc_, address ethUsdFeed_, string memory metadataUri_) TrailTrading(treasury_, usdc_) {
        require(signer_ != address(0), "signer");
        signer = signer_;
        ethUsdFeed = ethUsdFeed_;
        metadataUri = metadataUri_;
    }

    function mint(bytes32 newbornId, uint256 expiry, bytes calldata signature) external payable {
        _ready(newbornId, expiry, signature);
        require(msg.value >= ethFee(FEE_USD_CENTS), "fee");
        _mint(newbornId);
        _payEth();
    }

    function mintWithUsdc(bytes32 newbornId, uint256 expiry, bytes calldata signature) external {
        _ready(newbornId, expiry, signature);
        _mint(newbornId);
        _payUsdc(FEE_USD_CENTS);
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

    function recover(bytes32 newbornId, address wallet, uint256 expiry, bytes calldata signature) public view returns (address) {
        bytes32 digest = keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", keccak256(abi.encodePacked(block.chainid, address(this), newbornId, wallet, expiry))));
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

    function _ready(bytes32 newbornId, uint256 expiry, bytes calldata signature) private view {
        require(!paused, "paused");
        require(block.timestamp <= expiry, "expired");
        require(totalMinted < MAX_SUPPLY, "cap");
        require(!newbornUsed[newbornId], "claimed");
        require(recover(newbornId, msg.sender, expiry, signature) == signer, "sig");
    }

    function _mint(bytes32 newbornId) private {
        newbornUsed[newbornId] = true;
        totalMinted += 1;
        tokenForNewborn[newbornId] = totalMinted;
        ownerOf[totalMinted] = msg.sender;
        balanceOf[msg.sender] += 1;
        emit Transfer(address(0), msg.sender, totalMinted);
    }

    function _payEth() private {
        uint256 fee = ethFee(FEE_USD_CENTS);
        payable(treasury).transfer(fee);
        if (msg.value > fee) payable(msg.sender).transfer(msg.value - fee);
    }

    function _payUsdc(uint256 usdCents) private {
        uint256 amount = usdCents * 10_000;
        require(IUsdc(usdc).transferFrom(msg.sender, treasury, amount), "usdc");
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
