// SPDX-License-Identifier: MIT
// Copyright 2026 James Trefry
pragma solidity ^0.8.24;

import {TrailTrading, IUsdc} from "./TrailTrading.sol";

/// @notice Shows a snake's picture for its age and lists its traits. Replaceable,
/// so the details can improve without touching anyone's snake.
interface ISnakeArt {
    function tokenURI(uint256 tokenId, uint256 traits, uint256 badges, bytes32[3] calldata pictures)
        external view returns (string memory);
}

/// @notice Who owns each snake, the traits it was born with, and where its
/// pictures are. This part is permanent: none of it can ever be reset, and
/// there are never more than 10,000. One newborn mints once.
///
/// `traitsOf` packs one byte for each trait, lowest first: palette, hue,
/// pattern, contrast, build, head mark, belly, eye, tail band, temperament,
/// homage, rare, pupil, birthplace, fangs, epic set. Then a 24-bit mark seed, and 40-bit
/// Unix times of birth and mint. `ISnakeArt` gives the numbers their names.
contract RattleSnakes is TrailTrading {
    string public name;
    string public constant symbol = "RATTLE";
    uint256 public constant MAX_SUPPLY = 10_000;
    uint256 public constant FEE_USD_CENTS = 100;
    uint256 public constant MAX_PRICE_AGE = 2 hours;
    /// Where the mint time sits in `traitsOf`. A pass must leave it empty.
    uint256 private constant MINTED_AT = 192;

    /// Signs mints and badges for the game.
    address public signer;
    address public immutable ethUsdFeed;
    ISnakeArt public art;
    uint256 public totalMinted;
    mapping(bytes32 => bool) public newbornUsed;
    mapping(bytes32 => uint256) public tokenForNewborn;
    mapping(uint256 => uint256) public traitsOf;
    /// Where each snake's newborn, juvenile, and adult pictures are stored.
    mapping(uint256 => bytes32[3]) private _pictures;
    /// One bit for each badge. The game can add badges, never remove them.
    mapping(uint256 => uint256) public badgesOf;

    event SignerChanged(address indexed signer);
    event ArtChanged(address indexed art);
    // ERC-4906: tells wallets to read a snake's picture and traits again.
    event MetadataUpdate(uint256 _tokenId);
    event BatchMetadataUpdate(uint256 _fromTokenId, uint256 _toTokenId);

    constructor(string memory name_, address treasury_, address signer_, address usdc_, address ethUsdFeed_, address art_)
        TrailTrading(treasury_, usdc_)
    {
        name = name_;
        ethUsdFeed = ethUsdFeed_;
        _setSigner(signer_);
        _setArt(art_);
    }

    /// Mint with ETH. Anything over the fee is sent back.
    function mint(bytes32 newbornId, uint256 traits, bytes32[3] calldata pictures, uint256 expiry, bytes calldata signature)
        external payable
    {
        _mint(newbornId, traits, pictures, expiry, signature);
        uint256 fee = ethFee(FEE_USD_CENTS);
        require(msg.value >= fee, "fee");
        _send(treasury, fee);
        if (msg.value > fee) _send(msg.sender, msg.value - fee);
    }

    /// Mint with USDC, after approving this contract for the fee.
    function mintWithUsdc(bytes32 newbornId, uint256 traits, bytes32[3] calldata pictures, uint256 expiry, bytes calldata signature)
        external
    {
        _mint(newbornId, traits, pictures, expiry, signature);
        require(IUsdc(usdc).transferFrom(msg.sender, treasury, FEE_USD_CENTS * 10_000), "usdc");
    }

    /// Add badges the game has signed for. Anyone may pay for the update.
    function award(uint256 tokenId, uint256 badges, uint256 expiry, bytes calldata signature) external {
        require(!paused, "paused");
        require(block.timestamp <= expiry, "expired");
        require(ownerOf[tokenId] != address(0), "missing");
        bytes32 pass = keccak256(abi.encodePacked("badges", block.chainid, address(this), tokenId, badges, expiry));
        require(_signerOf(pass, signature) == signer, "sig");
        badgesOf[tokenId] |= badges;
        emit MetadataUpdate(tokenId);
    }

    function tokenURI(uint256 tokenId) external view returns (string memory) {
        require(ownerOf[tokenId] != address(0), "missing");
        return art.tokenURI(tokenId, traitsOf[tokenId], badgesOf[tokenId], _pictures[tokenId]);
    }

    function picturesOf(uint256 tokenId) external view returns (bytes32[3] memory) {
        return _pictures[tokenId];
    }

    /// Replace the game's key, if it is ever lost or stolen.
    function setSigner(address value) external {
        require(msg.sender == admin, "admin");
        _setSigner(value);
    }

    /// Replace the picture and the trait names.
    function setArt(address value) external {
        require(msg.sender == admin, "admin");
        _setArt(value);
        emit BatchMetadataUpdate(1, type(uint256).max);
    }

    function supportsInterface(bytes4 id) public pure override returns (bool) {
        return id == 0x49064906 || super.supportsInterface(id);
    }

    function ethFee(uint256 usdCents) public view returns (uint256) {
        (, int256 price, , uint256 updatedAt, ) = IFeed(ethUsdFeed).latestRoundData();
        require(price > 0, "price");
        require(block.timestamp - updatedAt <= MAX_PRICE_AGE, "stale price");
        // Convert cents to dollars once. The feed reports dollars scaled by its own decimals.
        uint256 scale = 10 ** uint256(IFeed(ethUsdFeed).decimals());
        return (usdCents * 1e16 * scale) / uint256(price);
    }

    /// Who signed a pass to mint. It binds the traits and pictures, so nobody
    /// can mint a rarer snake than the one they found, or choose its picture.
    function recover(bytes32 newbornId, uint256 traits, bytes32[3] calldata pictures, address wallet, uint256 expiry, bytes calldata signature)
        public view returns (address)
    {
        return _signerOf(
            keccak256(abi.encodePacked(block.chainid, address(this), newbornId, traits, pictures, wallet, expiry)), signature
        );
    }

    function _mint(bytes32 newbornId, uint256 traits, bytes32[3] calldata pictures, uint256 expiry, bytes calldata signature)
        private
    {
        require(!paused, "paused");
        require(block.timestamp <= expiry, "expired");
        require(totalMinted < MAX_SUPPLY, "cap");
        require(!newbornUsed[newbornId], "claimed");
        require(traits >> MINTED_AT == 0, "traits");
        require(pictures[0] != 0 && pictures[1] != 0 && pictures[2] != 0, "pictures");
        require(recover(newbornId, traits, pictures, msg.sender, expiry, signature) == signer, "sig");
        uint256 tokenId = ++totalMinted;
        newbornUsed[newbornId] = true;
        tokenForNewborn[newbornId] = tokenId;
        traitsOf[tokenId] = traits | (uint256(uint40(block.timestamp)) << MINTED_AT);
        _pictures[tokenId] = pictures;
        ownerOf[tokenId] = msg.sender;
        balanceOf[msg.sender] += 1;
        emit Transfer(address(0), msg.sender, tokenId);
    }

    function _setSigner(address value) private {
        require(value != address(0), "signer");
        signer = value;
        emit SignerChanged(value);
    }

    function _setArt(address value) private {
        require(value.code.length != 0, "art");
        art = ISnakeArt(value);
        emit ArtChanged(value);
    }

    function _signerOf(bytes32 pass, bytes calldata signature) private pure returns (address) {
        require(signature.length == 65, "sig");
        bytes32 r = bytes32(signature[0:32]);
        bytes32 s = bytes32(signature[32:64]);
        uint8 v = uint8(signature[64]);
        if (v < 27) v += 27;
        address recovered = ecrecover(keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", pass)), v, r, s);
        require(recovered != address(0), "sig");
        return recovered;
    }
}

interface IFeed {
    function decimals() external view returns (uint8);
    function latestRoundData() external view returns (uint80, int256, uint256, uint256, uint80);
}
