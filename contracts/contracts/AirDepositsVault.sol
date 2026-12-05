// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";

/// @title AirDepositsVault
/// @notice Fixed-term USDC deposits on Arbitrum. Each deposit mints a transferable
///         receipt NFT that records principal, rate and maturity. At maturity the
///         holder redeems principal + simple interest in USDC.
/// @dev    On testnet the vault itself pays interest from a reserve funded by the
///         operator, standing in for the partner bank. In production the operator
///         settles each deposit into a bank term deposit titled to the user, and
///         returns principal + interest to the vault before maturity.
contract AirDepositsVault is ERC721, Ownable, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    uint256 public constant BPS = 10_000;
    uint256 public constant YEAR = 365 days;

    struct Product {
        string bank;        // partner bank display name
        uint32 apyBps;      // fixed annual rate, e.g. 480 = 4.80%
        uint32 termDays;    // lock period
        uint128 minAmount;  // minimum deposit (USDC, 6 decimals)
        bool active;
    }

    struct Position {
        uint128 principal;
        uint32 apyBps;
        uint64 start;
        uint64 maturity;
        uint32 productId;
        bool redeemed;
    }

    IERC20 public immutable usdc;
    Product[] public products;
    mapping(uint256 => Position) public positions;
    uint256 public nextPositionId = 1;

    /// @notice USDC that is owed to depositors (principal + accrued interest at maturity).
    uint256 public totalLiabilities;

    event ProductListed(uint256 indexed productId, string bank, uint32 apyBps, uint32 termDays);
    event ProductUpdated(uint256 indexed productId, uint32 apyBps, bool active);
    event Deposited(address indexed user, uint256 indexed positionId, uint256 indexed productId, uint256 amount, uint64 maturity);
    event Redeemed(address indexed user, uint256 indexed positionId, uint256 principal, uint256 interest);
    event BrokenEarly(address indexed user, uint256 indexed positionId, uint256 principal);
    event ReserveFunded(address indexed from, uint256 amount);

    error InactiveProduct();
    error BelowMinimum();
    error NotOwnerOfPosition();
    error AlreadyRedeemed();
    error NotMatured();
    error InsufficientReserve();
    error AlreadyMatured();

    constructor(IERC20 _usdc, address _owner) ERC721("Air Deposits Receipt", "AIRD") Ownable(_owner) {
        usdc = _usdc;
    }

    // ---------- operator ----------

    function listProduct(string calldata bank, uint32 apyBps, uint32 termDays, uint128 minAmount)
        external
        onlyOwner
        returns (uint256 id)
    {
        id = products.length;
        products.push(Product(bank, apyBps, termDays, minAmount, true));
        emit ProductListed(id, bank, apyBps, termDays);
    }

    function updateProduct(uint256 id, uint32 apyBps, bool active) external onlyOwner {
        Product storage p = products[id];
        p.apyBps = apyBps;
        p.active = active;
        emit ProductUpdated(id, apyBps, active);
    }

    function fundReserve(uint256 amount) external {
        usdc.safeTransferFrom(msg.sender, address(this), amount);
        emit ReserveFunded(msg.sender, amount);
    }

    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    // ---------- users ----------

    function deposit(uint256 productId, uint128 amount) external nonReentrant whenNotPaused returns (uint256 id) {
        Product memory p = products[productId];
        if (!p.active) revert InactiveProduct();
        if (amount < p.minAmount || amount == 0) revert BelowMinimum();

        usdc.safeTransferFrom(msg.sender, address(this), amount);

        id = nextPositionId++;
        uint64 start = uint64(block.timestamp);
        uint64 maturity = start + uint64(p.termDays) * 1 days;
        positions[id] = Position(amount, p.apyBps, start, maturity, uint32(productId), false);
        totalLiabilities += amount + _interest(amount, p.apyBps, uint64(p.termDays) * 1 days);

        _safeMint(msg.sender, id);
        emit Deposited(msg.sender, id, productId, amount, maturity);
    }

    /// @notice Redeem principal + interest after maturity.
    function redeem(uint256 id) external nonReentrant {
        Position storage pos = _ownedOpen(id);
        if (block.timestamp < pos.maturity) revert NotMatured();

        uint256 interest = _interest(pos.principal, pos.apyBps, pos.maturity - pos.start);
        uint256 payout = uint256(pos.principal) + interest;
        if (usdc.balanceOf(address(this)) < payout) revert InsufficientReserve();

        pos.redeemed = true;
        totalLiabilities -= payout;
        _burn(id);
        usdc.safeTransfer(msg.sender, payout);
        emit Redeemed(msg.sender, id, pos.principal, interest);
    }

    /// @notice Break a deposit before maturity: principal back, interest forfeited.
    function breakEarly(uint256 id) external nonReentrant {
        Position storage pos = _ownedOpen(id);
        if (block.timestamp >= pos.maturity) revert AlreadyMatured(); // use redeem instead

        uint256 owed = uint256(pos.principal) + _interest(pos.principal, pos.apyBps, pos.maturity - pos.start);
        pos.redeemed = true;
        totalLiabilities -= owed;
        _burn(id);
        usdc.safeTransfer(msg.sender, pos.principal);
        emit BrokenEarly(msg.sender, id, pos.principal);
    }

    // ---------- views ----------

    function productCount() external view returns (uint256) {
        return products.length;
    }

    function getProducts() external view returns (Product[] memory) {
        return products;
    }

    /// @notice Interest earned so far (linear accrual, capped at maturity).
    function accrued(uint256 id) public view returns (uint256) {
        Position memory pos = positions[id];
        uint256 end = block.timestamp < pos.maturity ? block.timestamp : pos.maturity;
        if (end <= pos.start) return 0;
        return _interest(pos.principal, pos.apyBps, end - pos.start);
    }

    function quote(uint256 productId, uint256 amount) external view returns (uint256 interest, uint64 maturity) {
        Product memory p = products[productId];
        interest = _interest(amount, p.apyBps, uint64(p.termDays) * 1 days);
        maturity = uint64(block.timestamp) + uint64(p.termDays) * 1 days;
    }

    /// @notice Reserve above what is owed to depositors.
    function surplus() external view returns (int256) {
        return int256(usdc.balanceOf(address(this))) - int256(totalLiabilities);
    }

    // ---------- internal ----------

    function _ownedOpen(uint256 id) internal view returns (Position storage pos) {
        if (_ownerOf(id) != msg.sender) revert NotOwnerOfPosition();
        pos = positions[id];
        if (pos.redeemed) revert AlreadyRedeemed();
    }

    function _interest(uint256 principal, uint256 apyBps, uint256 duration) internal pure returns (uint256) {
        return (principal * apyBps * duration) / (BPS * YEAR);
    }
}
