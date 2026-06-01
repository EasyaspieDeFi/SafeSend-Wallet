// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

interface IWhitelistManager {
    function checkSend(address account, bytes32 nameHash, address resolvedAddress)
        external
        view
        returns (bool ok, uint128 perTxCap, uint128 dailyCap);
}

interface IENSResolver {
    function resolveENS(string calldata name) external view returns (address);
}

/// @title SafeSendWallet
/// @notice A single-owner wallet that can only move funds to ENS names that
///         have been verified and pinned in the WhitelistManager. On top of the
///         whitelist gate it enforces value limits, an amount-anomaly speed
///         bump, a grace period on the first send to any contact, and a token
///         allowlist — so a beginner cannot fire funds at the wrong place even
///         by mistake.
///
///         The frontend always passes the ENSIP-15-*normalized* name; this
///         contract derives the nameHash as keccak256(bytes(name)), which must
///         match the hash the contact was registered under.
contract SafeSendWallet {
    using SafeERC20 for IERC20;

    address public owner;
    IWhitelistManager public immutable whitelistManager;
    IENSResolver public immutable ensResolver;

    /// @notice Wallet-wide default limits (0 = unlimited). Per-contact limits in
    ///         the WhitelistManager override these when non-zero.
    uint128 public globalPerTxCap;
    uint128 public globalDailyCap;

    /// @notice Practice mode clamps every transfer to a tiny ceiling so a new
    ///         user can rehearse the full flow with negligible risk (#7).
    bool public practiceMode;
    uint128 public practiceCap = 0.001 ether;

    /// @notice First send to a contact is held in escrow for this long, giving
    ///         the owner a window to cancel a mistake before it settles (#4).
    uint64 public gracePeriod = 1 hours;

    /// @notice ERC-20s the wallet is allowed to send. Anything else is blocked,
    ///         which doubles as an approval/drainer shield (#6).
    mapping(address => bool) public allowedToken;

    struct DayWindow {
        uint64 start;
        uint128 spent;
    }

    DayWindow private _globalDay;
    mapping(bytes32 => DayWindow) private _contactDay; // per name
    mapping(bytes32 => uint256) public lastAmount; // last settled amount per name
    mapping(bytes32 => bool) public firstSendDone; // has a send to this name settled?

    uint256 public earmarkedETH; // ETH committed to pending escrows

    struct Pending {
        address to;
        address token; // address(0) for ETH
        uint256 amount;
        uint64 claimableAt;
        bytes32 nameHash;
        bool settled;
        bool cancelled;
    }

    uint256 public pendingCount;
    mapping(uint256 => Pending) public pending;

    event Sent(bytes32 indexed nameHash, address indexed to, address token, uint256 amount);
    event EscrowCreated(
        uint256 indexed id, bytes32 indexed nameHash, address to, address token, uint256 amount, uint64 claimableAt
    );
    event EscrowClaimed(uint256 indexed id);
    event EscrowCancelled(uint256 indexed id);
    event AllowedTokenUpdated(address indexed token, bool allowed);
    event GlobalCapsUpdated(uint128 perTxCap, uint128 dailyCap);
    event PracticeModeUpdated(bool enabled);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    constructor(address _whitelistManager, address _ensResolver) {
        owner = msg.sender;
        whitelistManager = IWhitelistManager(_whitelistManager);
        ensResolver = IENSResolver(_ensResolver);
    }

    // ---------------------------------------------------------------------
    // Owner configuration
    // ---------------------------------------------------------------------

    function setGlobalCaps(uint128 perTxCap, uint128 dailyCap) external onlyOwner {
        globalPerTxCap = perTxCap;
        globalDailyCap = dailyCap;
        emit GlobalCapsUpdated(perTxCap, dailyCap);
    }

    function setPracticeMode(bool enabled) external onlyOwner {
        practiceMode = enabled;
        emit PracticeModeUpdated(enabled);
    }

    function setGracePeriod(uint64 secondsValue) external onlyOwner {
        gracePeriod = secondsValue;
    }

    function setAllowedToken(address token, bool allowed) external onlyOwner {
        allowedToken[token] = allowed;
        emit AllowedTokenUpdated(token, allowed);
    }

    // ---------------------------------------------------------------------
    // Sending
    // ---------------------------------------------------------------------

    /// @notice Send ETH from the wallet balance to a verified, pinned contact.
    /// @param name            ENSIP-15-normalized ENS name (frontend-normalized).
    /// @param amount          Wei to send from the wallet's own balance.
    /// @param overrideAnomaly Owner ack that an unusually large amount is intended.
    function sendETH(string calldata name, uint256 amount, bool overrideAnomaly) external onlyOwner {
        require(amount > 0, "Zero amount");
        require(address(this).balance - earmarkedETH >= amount, "Insufficient free balance");
        bytes32 nameHash = keccak256(bytes(name));
        address recipient = _gateAndResolve(name, nameHash, amount, overrideAnomaly);
        _commitETH(nameHash, recipient, amount);
    }

    /// @notice Send an allowlisted ERC-20 from the wallet balance to a contact.
    function sendToken(address token, string calldata name, uint256 amount, bool overrideAnomaly)
        external
        onlyOwner
    {
        require(amount > 0, "Zero amount");
        require(allowedToken[token], "Token not allowed"); // #6 approval/drainer shield
        bytes32 nameHash = keccak256(bytes(name));
        address recipient = _gateAndResolve(name, nameHash, amount, overrideAnomaly);

        if (!firstSendDone[nameHash]) {
            _createEscrow(nameHash, recipient, token, amount);
        } else {
            lastAmount[nameHash] = amount;
            IERC20(token).safeTransfer(recipient, amount);
            emit Sent(nameHash, recipient, token, amount);
        }
    }

    /// @notice Settle a matured escrow, pushing funds to the recipient. Callable
    ///         by anyone once the grace period has elapsed.
    function claim(uint256 id) external {
        Pending storage p = pending[id];
        require(!p.settled && !p.cancelled, "Not active");
        require(block.timestamp >= p.claimableAt, "Still in grace period");

        p.settled = true;
        firstSendDone[p.nameHash] = true;
        lastAmount[p.nameHash] = p.amount;

        if (p.token == address(0)) {
            earmarkedETH -= p.amount;
            (bool ok,) = p.to.call{value: p.amount}("");
            require(ok, "ETH transfer failed");
        } else {
            IERC20(p.token).safeTransfer(p.to, p.amount);
        }

        emit EscrowClaimed(id);
        emit Sent(p.nameHash, p.to, p.token, p.amount);
    }

    /// @notice Cancel a still-maturing escrow and release the funds back to the
    ///         wallet's free balance. Owner only — this is the "undo" (#4).
    function cancelPending(uint256 id) external onlyOwner {
        Pending storage p = pending[id];
        require(!p.settled && !p.cancelled, "Not active");
        require(block.timestamp < p.claimableAt, "Already claimable");

        p.cancelled = true;
        if (p.token == address(0)) {
            earmarkedETH -= p.amount;
        }
        emit EscrowCancelled(id);
    }

    // ---------------------------------------------------------------------
    // Internal gate + accounting
    // ---------------------------------------------------------------------

    /// @dev Resolves the name, enforces the whitelist/pin gate, value caps,
    ///      and the amount-anomaly speed bump. Returns the resolved recipient.
    function _gateAndResolve(string calldata name, bytes32 nameHash, uint256 amount, bool overrideAnomaly)
        internal
        returns (address recipient)
    {
        recipient = ensResolver.resolveENS(name);
        require(recipient != address(0), "Invalid ENS");

        (bool ok, uint128 perTxCap, uint128 dailyCap) = whitelistManager.checkSend(owner, nameHash, recipient);
        require(ok, "Recipient not verified/pinned");

        _enforceAnomaly(nameHash, amount, overrideAnomaly);
        _enforceValueCaps(nameHash, amount, perTxCap, dailyCap);
    }

    function _commitETH(bytes32 nameHash, address recipient, uint256 amount) internal {
        if (!firstSendDone[nameHash]) {
            _createEscrow(nameHash, recipient, address(0), amount);
        } else {
            lastAmount[nameHash] = amount;
            (bool ok,) = recipient.call{value: amount}("");
            require(ok, "ETH transfer failed");
            emit Sent(nameHash, recipient, address(0), amount);
        }
    }

    function _createEscrow(bytes32 nameHash, address to, address token, uint256 amount) internal {
        if (token == address(0)) {
            require(address(this).balance - earmarkedETH >= amount, "Insufficient free balance");
            earmarkedETH += amount;
        }
        uint256 id = pendingCount++;
        uint64 claimableAt = uint64(block.timestamp) + gracePeriod;
        pending[id] = Pending({
            to: to,
            token: token,
            amount: amount,
            claimableAt: claimableAt,
            nameHash: nameHash,
            settled: false,
            cancelled: false
        });
        emit EscrowCreated(id, nameHash, to, token, amount, claimableAt);
    }

    function _enforceValueCaps(bytes32 nameHash, uint256 amount, uint128 perTxCap, uint128 dailyCap) internal {
        // Per-transfer cap: contact override wins, else global, then practice clamp.
        uint256 effPerTx = perTxCap != 0 ? perTxCap : globalPerTxCap;
        if (practiceMode) effPerTx = effPerTx == 0 ? practiceCap : _min(effPerTx, practiceCap);
        require(effPerTx == 0 || amount <= effPerTx, "Over per-tx cap");

        // Daily cap (per contact, then global), rolling 24h windows.
        uint256 effContactDaily = dailyCap != 0 ? dailyCap : globalDailyCap;
        if (practiceMode) {
            effContactDaily = effContactDaily == 0 ? practiceCap : _min(effContactDaily, practiceCap);
        }
        if (effContactDaily != 0) {
            DayWindow storage cd = _contactDay[nameHash];
            uint128 spent = _rolled(cd) ? 0 : cd.spent;
            require(spent + amount <= effContactDaily, "Over contact daily cap");
            cd.start = _rolled(cd) ? uint64(block.timestamp) : cd.start;
            cd.spent = uint128(spent + amount);
        }
        if (globalDailyCap != 0) {
            DayWindow storage gd = _globalDay;
            uint128 spent = _rolled(gd) ? 0 : gd.spent;
            require(spent + amount <= globalDailyCap, "Over global daily cap");
            gd.start = _rolled(gd) ? uint64(block.timestamp) : gd.start;
            gd.spent = uint128(spent + amount);
        }
    }

    /// @dev Blocks a transfer more than 10x the last settled amount unless the
    ///      owner explicitly overrides — catches fat-finger errors (#3).
    function _enforceAnomaly(bytes32 nameHash, uint256 amount, bool overrideAnomaly) internal view {
        uint256 last = lastAmount[nameHash];
        if (last != 0 && amount > last * 10) {
            require(overrideAnomaly, "Amount anomaly: confirm override");
        }
    }

    function _rolled(DayWindow storage w) internal view returns (bool) {
        return block.timestamp >= w.start + 1 days;
    }

    function _min(uint256 a, uint256 b) internal pure returns (uint256) {
        return a < b ? a : b;
    }

    receive() external payable {}
}
