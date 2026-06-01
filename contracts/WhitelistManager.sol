// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

interface ISafetyToken {
    function balanceOf(address account) external view returns (uint256);
    function burnForAck(address from, uint256 amount) external;
}

/// @title WhitelistManager
/// @notice Registry of approved recipients for SafeSend accounts. A recipient
///         is identified by the hash of its *normalized* ENS name (ENSIP-15
///         normalization is performed off-chain by the frontend) and pinned to
///         a specific address. Funds can only ever move to a recipient that is
///         Verified, whose pinned address still matches live resolution, and
///         within the per-contact limits configured here.
///
///         Verification happens through the Safety-token handshake: the account
///         sends 1 Safety token to the recipient, the recipient signs an
///         acknowledgment off-chain, and a relayer submits it here gaslessly.
contract WhitelistManager is EIP712 {
    enum Status {
        None, // never added
        Pending, // added, awaiting Safety-token acknowledgment
        Verified, // acknowledged — sends allowed (after cooldown)
        Suspended // pinned address changed or manually frozen — sends blocked
    }

    struct Entry {
        address pinnedAddress; // #2 the address this name MUST resolve to
        Status status;
        uint128 perTxCap; // #3 max per single transfer (0 = wallet default)
        uint128 dailyCap; // #3 max per rolling day (0 = wallet default)
        uint64 cooldownUntil; // sends blocked until this time after verifying
        bytes32 normalizedNameHash; // keccak256 of the ENSIP-15-normalized name
        string label; // human note: "Mom", "Payroll", "Vendor"
    }

    /// @notice account (the human wallet owner) => nameHash => entry
    mapping(address => mapping(bytes32 => Entry)) private _entries;

    /// @notice Replay-protection nonce per recipient address.
    mapping(address => uint256) public ackNonce;

    /// @notice Admins may manage an account's whitelist (institutional control).
    ///         account => operator => allowed
    mapping(address => mapping(address => bool)) public isAdmin;

    ISafetyToken public immutable safetyToken;

    /// @notice Cooldown applied after a contact is verified before funds may
    ///         move to it — a deliberate speed bump against rushed first sends.
    uint64 public constant COOLDOWN_PERIOD = 1 hours;

    bytes32 private constant ACK_TYPEHASH =
        keccak256("AcknowledgeSafety(address account,bytes32 nameHash,uint256 nonce)");

    event ContactAdded(address indexed account, bytes32 indexed nameHash, address pinnedAddress, string label);
    event SafetyAcknowledged(address indexed account, bytes32 indexed nameHash, address recipient);
    event ContactSuspended(address indexed account, bytes32 indexed nameHash, string reason);
    event ContactRemoved(address indexed account, bytes32 indexed nameHash);
    event LimitsUpdated(address indexed account, bytes32 indexed nameHash, uint128 perTxCap, uint128 dailyCap);
    event AdminUpdated(address indexed account, address indexed operator, bool allowed);

    constructor(address _safetyToken) EIP712("SafeSendWhitelist", "1") {
        safetyToken = ISafetyToken(_safetyToken);
    }

    // ---------------------------------------------------------------------
    // Access control
    // ---------------------------------------------------------------------

    /// @dev An account always controls itself; admins are added explicitly for
    ///      the institutional / delegated-management case.
    modifier onlyManager(address account) {
        require(msg.sender == account || isAdmin[account][msg.sender], "Not authorized");
        _;
    }

    function setAdmin(address operator, bool allowed) external {
        isAdmin[msg.sender][operator] = allowed;
        emit AdminUpdated(msg.sender, operator, allowed);
    }

    // ---------------------------------------------------------------------
    // Contact management
    // ---------------------------------------------------------------------

    /// @notice Add a contact in the Pending state. It cannot receive funds until
    ///         the Safety-token acknowledgment completes.
    /// @param account       The wallet owner the contact belongs to.
    /// @param nameHash      keccak256 of the ENSIP-15-normalized ENS name.
    /// @param pinnedAddress The address the name currently resolves to (#2 pin).
    /// @param label         Human-readable note.
    function addContact(
        address account,
        bytes32 nameHash,
        address pinnedAddress,
        string calldata label
    ) external onlyManager(account) {
        require(pinnedAddress != address(0), "Zero address");
        Entry storage e = _entries[account][nameHash];
        require(e.status == Status.None, "Contact exists");

        e.pinnedAddress = pinnedAddress;
        e.status = Status.Pending;
        e.normalizedNameHash = nameHash;
        e.label = label;

        emit ContactAdded(account, nameHash, pinnedAddress, label);
    }

    /// @notice Complete the Safety-token handshake gaslessly.
    /// @dev Anyone (typically a relayer) may submit, but the signature must come
    ///      from the pinned recipient address, and that address must actually
    ///      hold a Safety token — which is then burned.
    function acknowledgeSafety(
        address account,
        bytes32 nameHash,
        bytes calldata signature
    ) external {
        Entry storage e = _entries[account][nameHash];
        require(e.status == Status.Pending, "Not pending");

        address recipient = e.pinnedAddress;
        uint256 nonce = ackNonce[recipient];

        bytes32 structHash = keccak256(abi.encode(ACK_TYPEHASH, account, nameHash, nonce));
        address signer = ECDSA.recover(_hashTypedDataV4(structHash), signature);
        require(signer == recipient, "Bad signature");

        require(safetyToken.balanceOf(recipient) >= 1, "No Safety token");
        safetyToken.burnForAck(recipient, 1);

        ackNonce[recipient] = nonce + 1;
        e.status = Status.Verified;
        e.cooldownUntil = uint64(block.timestamp) + COOLDOWN_PERIOD;

        emit SafetyAcknowledged(account, nameHash, recipient);
    }

    /// @notice Freeze a contact — used by the off-chain monitor when a name's
    ///         live resolution no longer matches its pinned address (#2), or
    ///         manually by an admin/owner.
    function suspendContact(
        address account,
        bytes32 nameHash,
        string calldata reason
    ) external onlyManager(account) {
        Entry storage e = _entries[account][nameHash];
        require(e.status == Status.Verified || e.status == Status.Pending, "Nothing to suspend");
        e.status = Status.Suspended;
        emit ContactSuspended(account, nameHash, reason);
    }

    function removeContact(address account, bytes32 nameHash) external onlyManager(account) {
        require(_entries[account][nameHash].status != Status.None, "No contact");
        delete _entries[account][nameHash];
        emit ContactRemoved(account, nameHash);
    }

    function setLimits(
        address account,
        bytes32 nameHash,
        uint128 perTxCap,
        uint128 dailyCap
    ) external onlyManager(account) {
        Entry storage e = _entries[account][nameHash];
        require(e.status != Status.None, "No contact");
        e.perTxCap = perTxCap;
        e.dailyCap = dailyCap;
        emit LimitsUpdated(account, nameHash, perTxCap, dailyCap);
    }

    // ---------------------------------------------------------------------
    // Views consumed by SafeSendWallet
    // ---------------------------------------------------------------------

    /// @notice The single gate the wallet checks before sending. Confirms the
    ///         contact is Verified, off cooldown, and — critically — that the
    ///         address resolved at send-time still equals the pinned address.
    /// @return ok          Whether the send is permitted.
    /// @return perTxCap    Per-transfer cap for this contact (0 = use default).
    /// @return dailyCap    Daily cap for this contact (0 = use default).
    function checkSend(
        address account,
        bytes32 nameHash,
        address resolvedAddress
    ) external view returns (bool ok, uint128 perTxCap, uint128 dailyCap) {
        Entry storage e = _entries[account][nameHash];
        ok =
            e.status == Status.Verified &&
            block.timestamp >= e.cooldownUntil &&
            resolvedAddress == e.pinnedAddress &&
            resolvedAddress != address(0);
        return (ok, e.perTxCap, e.dailyCap);
    }

    function getContact(address account, bytes32 nameHash) external view returns (Entry memory) {
        return _entries[account][nameHash];
    }

    function statusOf(address account, bytes32 nameHash) external view returns (Status) {
        return _entries[account][nameHash].status;
    }
}
