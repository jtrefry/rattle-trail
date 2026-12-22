// SPDX-License-Identifier: MIT
// Copyright 2026 James Trefry
pragma solidity ^0.8.24;

interface IUsdc {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

interface IReceiver {
    function onERC721Received(address operator, address from, uint256 id, bytes calldata data)
        external returns (bytes4);
}

/// @notice Sales are settled in full or reverted. Direct gifts remain free.
abstract contract TrailTrading {
    address public immutable admin;
    address public treasury;
    address public immutable usdc;
    bool public paused;
    uint256 public constant HOSTING_FEE_BPS = 250;
    uint256 private nextId;
    bool private settling;

    struct Listing {
        uint256 id;
        uint256 price;
        bool inUsdc;
    }
    mapping(uint256 => Listing) public listings;
    mapping(uint256 => address) public ownerOf;
    mapping(address => uint256) public balanceOf;
    mapping(uint256 => address) public getApproved;
    mapping(address => mapping(address => bool)) public isApprovedForAll;

    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event Approval(address indexed owner, address indexed approved, uint256 indexed tokenId);
    event ApprovalForAll(address indexed owner, address indexed operator, bool approved);

    event Listed(uint256 indexed tokenId, uint256 indexed listingId, address indexed seller, uint256 price, bool inUsdc);
    event Canceled(uint256 indexed tokenId, uint256 indexed listingId);
    event Sold(uint256 indexed tokenId, address indexed seller, address indexed buyer,
        uint256 listingId, uint256 price, bool inUsdc, address treasury, uint256 hostingFee);
    event TreasuryChanged(address indexed treasury);

    constructor(address treasury_, address usdc_) {
        admin = msg.sender;
        _setTreasury(treasury_);
        require(usdc_ != address(0), "usdc");
        usdc = usdc_;
    }

    function pause(bool value) external {
        require(msg.sender == admin, "admin");
        paused = value;
    }

    function setTreasury(address value) external {
        require(msg.sender == admin, "admin");
        _setTreasury(value);
    }

    function _setTreasury(address value) private {
        require(value != address(0) && value != address(this), "treasury");
        treasury = value;
        emit TreasuryChanged(value);
    }

    function supportsInterface(bytes4 id) public pure virtual returns (bool) {
        return id == 0x2a55205a || id == 0x80ac58cd || id == 0x5b5e139f || id == 0x01ffc9a7;
    }

    // ERC-2981 quotes the same share for marketplaces that honor royalties.
    function royaltyInfo(uint256, uint256 price) public view returns (address, uint256) {
        // Split before multiplying to avoid overflow on full-width quotes.
        return (treasury, (price / 10000) * HOSTING_FEE_BPS + (price % 10000) * HOSTING_FEE_BPS / 10000);
    }

    function list(uint256 tokenId, uint256 price, bool inUsdc) external returns (uint256 id) {
        require(!paused && ownerOf[tokenId] == msg.sender, "not allowed");
        (, uint256 fee) = royaltyInfo(tokenId, price);
        require(fee != 0, "price too low");
        id = ++nextId;
        listings[tokenId] = Listing(id, price, inUsdc);
        emit Listed(tokenId, id, msg.sender, price, inUsdc);
    }

    function cancel(uint256 tokenId) external {
        require(ownerOf[tokenId] == msg.sender && listings[tokenId].id != 0, "no listing");
        _cancel(tokenId);
    }

    function _cancel(uint256 tokenId) private {
        emit Canceled(tokenId, listings[tokenId].id);
        delete listings[tokenId];
    }

    // Buyers commit to the exact quote they saw, including currency and seller.
    function buy(uint256 tokenId, uint256 listingId) external payable {
        require(!paused && !settling, "unavailable");
        Listing memory sale = listings[tokenId];
        require(listingId != 0 && sale.id == listingId, "stale listing");
        require(msg.value == (sale.inUsdc ? 0 : sale.price), "payment");
        address seller = ownerOf[tokenId];
        require(seller != msg.sender, "self sale");
        (address receiver, uint256 fee) = royaltyInfo(tokenId, sale.price);
        settling = true;
        delete listings[tokenId];
        _transfer(seller, msg.sender, tokenId);
        if (sale.inUsdc) {
            require(IUsdc(usdc).transferFrom(msg.sender, receiver, fee), "hosting fee");
            require(IUsdc(usdc).transferFrom(msg.sender, seller, sale.price - fee), "proceeds");
        } else {
            (bool paid, ) = payable(receiver).call{value: fee}("");
            require(paid, "hosting fee");
            (bool sent, ) = payable(seller).call{value: sale.price - fee}("");
            require(sent, "proceeds");
        }
        _checkReceiver(seller, msg.sender, tokenId, "");
        emit Sold(tokenId, seller, msg.sender, listingId, sale.price, sale.inUsdc, receiver, fee);
        settling = false;
    }

    function approve(address to, uint256 tokenId) external {
        require(msg.sender == ownerOf[tokenId] || isApprovedForAll[ownerOf[tokenId]][msg.sender], "owner");
        getApproved[tokenId] = to;
        emit Approval(ownerOf[tokenId], to, tokenId);
    }

    function setApprovalForAll(address operator, bool approved) external {
        isApprovedForAll[msg.sender][operator] = approved;
        emit ApprovalForAll(msg.sender, operator, approved);
    }

    function transferFrom(address from, address to, uint256 tokenId) public {
        require(ownerOf[tokenId] == from, "from");
        require(msg.sender == from || msg.sender == getApproved[tokenId] || isApprovedForAll[from][msg.sender], "auth");
        require(to != address(0), "to");
        _transfer(from, to, tokenId);
    }

    function _transfer(address from, address to, uint256 tokenId) private {
        // A gift or third-party transfer must also invalidate the seller's quote.
        if (listings[tokenId].id != 0) _cancel(tokenId);
        ownerOf[tokenId] = to;
        balanceOf[from] -= 1;
        balanceOf[to] += 1;
        getApproved[tokenId] = address(0);
        emit Transfer(from, to, tokenId);
    }

    function safeTransferFrom(address from, address to, uint256 tokenId) external {
        safeTransferFrom(from, to, tokenId, "");
    }

    function safeTransferFrom(address from, address to, uint256 tokenId, bytes memory data) public {
        transferFrom(from, to, tokenId);
        _checkReceiver(from, to, tokenId, data);
    }

    // `call`, because a smart wallet needs more gas than `transfer` allows.
    // Record everything before sending.
    function _send(address to, uint256 amount) internal {
        (bool sent, ) = payable(to).call{value: amount}("");
        require(sent, "payment");
    }

    function _checkReceiver(address from, address to, uint256 tokenId, bytes memory data) private {
        if (to.code.length != 0) {
            require(IReceiver(to).onERC721Received(msg.sender, from, tokenId, data)
                == IReceiver.onERC721Received.selector, "unsafe recipient");
        }
    }
}
