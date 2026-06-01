import { ethers } from "hardhat";

/**
 * Deploys the SafeSend security core and wires it together:
 *   SafetyToken  -> verification token (burned on acknowledgment)
 *   WhitelistManager -> pinned/verified contact registry + EIP-712 ack
 *   DummyENS     -> test resolver (replace with a real ENS/DNSSEC resolver)
 *   SafeSendWallet   -> owner wallet with caps, escrow, and token shield
 */
async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  const SafetyToken = await ethers.getContractFactory("SafetyToken");
  const token = await SafetyToken.deploy();
  await token.waitForDeployment();
  console.log("SafetyToken:     ", await token.getAddress());

  const WhitelistManager = await ethers.getContractFactory("WhitelistManager");
  const manager = await WhitelistManager.deploy(await token.getAddress());
  await manager.waitForDeployment();
  console.log("WhitelistManager:", await manager.getAddress());

  // Authorize the manager to burn Safety tokens during acknowledgment.
  await (await token.setVerifier(await manager.getAddress())).wait();
  console.log("  verifier set -> WhitelistManager");

  const DummyENS = await ethers.getContractFactory("DummyENS");
  const ens = await DummyENS.deploy();
  await ens.waitForDeployment();
  console.log("ENS resolver:    ", await ens.getAddress(), "(DummyENS — replace in prod)");

  const SafeSendWallet = await ethers.getContractFactory("SafeSendWallet");
  const wallet = await SafeSendWallet.deploy(
    await manager.getAddress(),
    await ens.getAddress()
  );
  await wallet.waitForDeployment();
  console.log("SafeSendWallet:  ", await wallet.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
