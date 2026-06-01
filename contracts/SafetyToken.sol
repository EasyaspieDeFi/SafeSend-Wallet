// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title SafetyToken
/// @notice Non-monetary ERC-20 used to verify control of a recipient address
///         before real funds are whitelisted. A single test "Safety" transfer
///         proves the recipient is reachable and willing; it is then burned on
///         acknowledgment so it leaves only an on-chain trust trail.
contract SafetyToken is ERC20, Ownable {
    /// @notice Contract trusted to burn a recipient's Safety token during a
    ///         gasless acknowledgment (the WhitelistManager). Lets the relayer
    ///         flow burn without the recipient pre-approving an allowance.
    address public verifier;

    event VerifierUpdated(address indexed verifier);

    constructor() ERC20("Safety", "SAFE") Ownable(msg.sender) {
        _mint(msg.sender, 1_000_000 * 10 ** decimals());
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    function burn(address from, uint256 amount) external onlyOwner {
        _burn(from, amount);
    }

    /// @notice Set the WhitelistManager allowed to burn tokens on acknowledgment.
    function setVerifier(address _verifier) external onlyOwner {
        verifier = _verifier;
        emit VerifierUpdated(_verifier);
    }

    /// @notice Burn a recipient's Safety token as part of acknowledgment.
    /// @dev Restricted to the trusted verifier so no ETH/allowance is needed
    ///      from the recipient — enabling the gasless meta-tx flow.
    function burnForAck(address from, uint256 amount) external {
        require(msg.sender == verifier, "Only verifier");
        _burn(from, amount);
    }
}
