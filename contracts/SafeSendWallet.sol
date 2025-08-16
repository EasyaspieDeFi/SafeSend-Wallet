// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IWhitelistManager {
    function isWhitelisted(address sender, address recipient) external view returns (bool);
}

interface IENSResolver {
    function resolveENS(string calldata name) external view returns (address);
}

contract SafeSendWallet {
    address public owner;
    IWhitelistManager public whitelistManager;
    IENSResolver public ensResolver;

    event Sent(address indexed to, uint256 amount);
    event WhitelistCheckFailed(string reason);

    constructor(address _whitelistManager, address _ensResolver) {
        owner = msg.sender;
        whitelistManager = IWhitelistManager(_whitelistManager);
        ensResolver = IENSResolver(_ensResolver);
    }

    function sendToENS(string calldata recipientENS) external payable {
        require(msg.sender == owner, "Only owner can send");
        address recipient = ensResolver.resolveENS(recipientENS);
        require(recipient != address(0), "Invalid ENS");

        if (!whitelistManager.isWhitelisted(owner, recipient)) {
            emit WhitelistCheckFailed("Recipient not whitelisted");
            revert("Recipient not whitelisted");
        }

        (bool success,) = recipient.call{value: msg.value}("");
        require(success, "Transfer failed");

        emit Sent(recipient, msg.value);
    }

    receive() external payable {}
}
