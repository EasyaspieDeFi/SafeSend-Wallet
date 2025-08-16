// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract DummyENS {
    function resolveENS(string memory) public pure returns (address) {
        return address(0x70997970C51812dc3A010C7d01b50e0d17dc79C8);
    }
}

