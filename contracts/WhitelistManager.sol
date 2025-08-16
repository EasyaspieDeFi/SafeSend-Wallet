// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract WhitelistManager {
    mapping(address => mapping(address => bool)) public whitelist;

    event Whitelisted(address indexed sender, address indexed recipient);

    function addToWhitelist(address sender, address recipient) external {
        whitelist[sender][recipient] = true;
        emit Whitelisted(sender, recipient);
    }

    function isWhitelisted(address sender, address recipient) external view returns (bool) {
        return whitelist[sender][recipient];
    }
}
