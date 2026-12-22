// SPDX-License-Identifier: MIT
// Copyright 2026 James Trefry
pragma solidity ^0.8.24;

/// @notice Optional clean crossing attestations for Rattle Trail.
contract RattlePlay {
    address public admin;
    address public treasury;
    address public usdc;
    address public ethUsdFeed;
    // Retain the legacy ledger layout. Free entry never writes credits or spent.
    mapping(address => uint256) public credits;
    mapping(bytes32 => bool) public attested;
    mapping(bytes32 => bool) public spent;

    /// Oldest ETH/USD price accepted for a fee.
    uint256 public constant MAX_PRICE_AGE = 2 hours;

    constructor(address treasury_, address usdc_, address ethUsdFeed_) {
        admin = msg.sender;
        treasury = treasury_;
        usdc = usdc_;
        ethUsdFeed = ethUsdFeed_;
    }

    function attest(bytes32 key) external payable {
        require(!attested[key], "attested");
        uint256 fee = ethFee(10);
        require(msg.value >= fee, "fee");
        attested[key] = true;
        _send(treasury, fee);
        if (msg.value > fee) _send(msg.sender, msg.value - fee);
    }

    // `call`, because a smart wallet needs more gas than `transfer` allows.
    function _send(address to, uint256 amount) private {
        (bool sent, ) = payable(to).call{value: amount}("");
        require(sent, "payment");
    }

    function attestWithUsdc(bytes32 key) external {
        require(!attested[key], "attested");
        require(IERC20(usdc).transferFrom(msg.sender, treasury, 10 * 10_000), "usdc");
        attested[key] = true;
    }

    function setTreasury(address value) external {
        require(msg.sender == admin, "admin");
        treasury = value;
    }

    function ethFee(uint256 usdCents) public view returns (uint256) {
        (, int256 price, , uint256 updatedAt, ) = IFeed(ethUsdFeed).latestRoundData();
        require(price > 0, "price");
        require(block.timestamp - updatedAt <= MAX_PRICE_AGE, "stale price");
        // Convert cents to dollars once. The feed reports dollars scaled by its own decimals.
        uint256 scale = 10 ** uint256(IFeed(ethUsdFeed).decimals());
        return (usdCents * 1e16 * scale) / uint256(price);
    }
}

interface IFeed {
    function decimals() external view returns (uint8);
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80);
}

interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}
