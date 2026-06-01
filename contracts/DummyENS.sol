// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title DummyENS
/// @notice Test-only resolver. Returns a per-name address when one has been set,
///         otherwise a fixed default. The settable mapping lets tests simulate a
///         name re-pointing to a new address (the case address pinning defends
///         against). Production uses a real ENS + DNSSEC resolver instead.
contract DummyENS {
    address public constant DEFAULT = address(0x70997970C51812dc3A010C7d01b50e0d17dc79C8);

    mapping(bytes32 => address) private _addr;

    function setAddr(string calldata name, address a) external {
        _addr[keccak256(bytes(name))] = a;
    }

    function resolveENS(string calldata name) external view returns (address) {
        address a = _addr[keccak256(bytes(name))];
        return a == address(0) ? DEFAULT : a;
    }
}
