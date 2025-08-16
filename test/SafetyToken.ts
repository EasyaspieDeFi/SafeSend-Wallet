import { ethers } from "hardhat";
import { expect } from "chai";

describe("SafetyToken", function () {
  it("should deploy with correct name, symbol, and initial supply", async function () {
    const [owner] = await ethers.getSigners();
    const SafetyToken = await ethers.getContractFactory("SafetyToken");
    const token = await SafetyToken.deploy();
    await token.waitForDeployment(); // ethers v6
    const tokenAddress = await token.getAddress();

    expect(await token.name()).to.equal("Safety");
    expect(await token.symbol()).to.equal("SAFE");
    expect(await token.balanceOf(owner.address)).to.equal(
      ethers.parseUnits("1000000", 18)
    );

    console.log("✅ SafetyToken deployed to:", tokenAddress);
  });
});

