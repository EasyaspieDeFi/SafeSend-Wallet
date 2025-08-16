import { ethers } from "hardhat";

async function main() {
  const SafetyToken = await ethers.getContractFactory("SafetyToken");
  const token = await SafetyToken.deploy();

  await token.waitForDeployment(); // ✅ Replaces `.deployed()`

  console.log("SafetyToken deployed to:", await token.getAddress()); // ✅ Replaces `.address`
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
