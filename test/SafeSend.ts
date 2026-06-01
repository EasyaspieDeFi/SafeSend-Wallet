import { ethers } from "hardhat";
import { expect } from "chai";
import { time } from "@nomicfoundation/hardhat-network-helpers";

const NAME = "bob.eth";

async function deploy() {
  const [owner, recipient, attacker, relayer] = await ethers.getSigners();

  const SafetyToken = await ethers.getContractFactory("SafetyToken");
  const token = await SafetyToken.deploy();
  await token.waitForDeployment();

  const WhitelistManager = await ethers.getContractFactory("WhitelistManager");
  const manager = await WhitelistManager.deploy(await token.getAddress());
  await manager.waitForDeployment();

  // Let the manager burn Safety tokens during acknowledgment.
  await token.setVerifier(await manager.getAddress());

  const DummyENS = await ethers.getContractFactory("DummyENS");
  const ens = await DummyENS.deploy();
  await ens.waitForDeployment();

  const SafeSendWallet = await ethers.getContractFactory("SafeSendWallet");
  const wallet = await SafeSendWallet.connect(owner).deploy(
    await manager.getAddress(),
    await ens.getAddress()
  );
  await wallet.waitForDeployment();

  // bob.eth resolves to the recipient.
  await ens.setAddr(NAME, recipient.address);

  const nameHash = ethers.id(NAME); // keccak256(utf8 bytes) — matches keccak256(bytes(name))
  return { owner, recipient, attacker, relayer, token, manager, ens, wallet, nameHash };
}

async function signAck(
  signer: any,
  managerAddr: string,
  account: string,
  nameHash: string,
  nonce: number
) {
  const { chainId } = await ethers.provider.getNetwork();
  const domain = {
    name: "SafeSendWhitelist",
    version: "1",
    chainId,
    verifyingContract: managerAddr,
  };
  const types = {
    AcknowledgeSafety: [
      { name: "account", type: "address" },
      { name: "nameHash", type: "bytes32" },
      { name: "nonce", type: "uint256" },
    ],
  };
  return signer.signTypedData(domain, types, { account, nameHash, nonce });
}

// Walk a fresh contact all the way to Verified + off cooldown.
async function verifyContact(ctx: any) {
  const { owner, recipient, relayer, token, manager, wallet, nameHash } = ctx;
  await manager.connect(owner).addContact(owner.address, nameHash, recipient.address, "Bob");
  await token.mint(recipient.address, 1n); // recipient received a Safety token
  const sig = await signAck(recipient, await manager.getAddress(), owner.address, nameHash, 0);
  await manager.connect(relayer).acknowledgeSafety(owner.address, nameHash, sig); // gasless relay
  await time.increase(3601); // clear the 1h cooldown
}

describe("SafeSend core", function () {
  describe("Safety-token acknowledgment", function () {
    it("verifies a contact via a relayed EIP-712 signature and burns the token", async function () {
      const ctx = await deploy();
      const { owner, recipient, relayer, token, manager, nameHash } = ctx;

      await manager.connect(owner).addContact(owner.address, nameHash, recipient.address, "Bob");
      expect(await manager.statusOf(owner.address, nameHash)).to.equal(1); // Pending

      await token.mint(recipient.address, 1n);
      const sig = await signAck(recipient, await manager.getAddress(), owner.address, nameHash, 0);
      await manager.connect(relayer).acknowledgeSafety(owner.address, nameHash, sig);

      expect(await manager.statusOf(owner.address, nameHash)).to.equal(2); // Verified
      expect(await token.balanceOf(recipient.address)).to.equal(0n); // burned
    });

    it("rejects an acknowledgment signed by anyone but the pinned recipient", async function () {
      const ctx = await deploy();
      const { owner, attacker, token, manager, recipient, nameHash } = ctx;

      await manager.connect(owner).addContact(owner.address, nameHash, recipient.address, "Bob");
      await token.mint(recipient.address, 1n);
      const badSig = await signAck(attacker, await manager.getAddress(), owner.address, nameHash, 0);

      await expect(
        manager.acknowledgeSafety(owner.address, nameHash, badSig)
      ).to.be.revertedWith("Bad signature");
    });
  });

  describe("Sending gate", function () {
    it("blocks sends to a contact that is not yet verified", async function () {
      const ctx = await deploy();
      const { owner, wallet, manager, recipient, nameHash } = ctx;
      await manager.connect(owner).addContact(owner.address, nameHash, recipient.address, "Bob");
      await owner.sendTransaction({ to: await wallet.getAddress(), value: ethers.parseEther("1") });

      await expect(
        wallet.connect(owner).sendETH(NAME, ethers.parseEther("0.1"), false)
      ).to.be.revertedWith("Recipient not verified/pinned");
    });

    it("blocks a send when the name re-points away from the pinned address (#2)", async function () {
      const ctx = await deploy();
      const { owner, wallet, ens, attacker, nameHash } = ctx;
      await verifyContact(ctx);
      await owner.sendTransaction({ to: await wallet.getAddress(), value: ethers.parseEther("1") });

      // Name hijacked to a new address.
      await ens.setAddr(NAME, attacker.address);

      await expect(
        wallet.connect(owner).sendETH(NAME, ethers.parseEther("0.1"), false)
      ).to.be.revertedWith("Recipient not verified/pinned");
    });

    it("only the owner can send", async function () {
      const ctx = await deploy();
      const { wallet, attacker } = ctx;
      await expect(
        wallet.connect(attacker).sendETH(NAME, 1n, false)
      ).to.be.revertedWith("Only owner");
    });
  });

  describe("Grace-period escrow (#4)", function () {
    it("holds the first send in escrow, then settles after the grace period", async function () {
      const ctx = await deploy();
      const { owner, recipient, wallet, nameHash } = ctx;
      await verifyContact(ctx);
      await owner.sendTransaction({ to: await wallet.getAddress(), value: ethers.parseEther("1") });

      const before = await ethers.provider.getBalance(recipient.address);
      await wallet.connect(owner).sendETH(NAME, ethers.parseEther("0.2"), false);

      // Funds are earmarked, not yet delivered.
      expect(await wallet.earmarkedETH()).to.equal(ethers.parseEther("0.2"));
      expect(await ethers.provider.getBalance(recipient.address)).to.equal(before);

      await expect(wallet.claim(0)).to.be.revertedWith("Still in grace period");
      await time.increase(3601);
      await wallet.claim(0);

      expect(await ethers.provider.getBalance(recipient.address)).to.equal(
        before + ethers.parseEther("0.2")
      );
      expect(await wallet.earmarkedETH()).to.equal(0n);
      expect(await wallet.firstSendDone(nameHash)).to.equal(true);
    });

    it("lets the owner cancel a first send before it settles", async function () {
      const ctx = await deploy();
      const { owner, recipient, wallet } = ctx;
      await verifyContact(ctx);
      await owner.sendTransaction({ to: await wallet.getAddress(), value: ethers.parseEther("1") });

      const before = await ethers.provider.getBalance(recipient.address);
      await wallet.connect(owner).sendETH(NAME, ethers.parseEther("0.2"), false);
      await wallet.connect(owner).cancelPending(0);

      expect(await wallet.earmarkedETH()).to.equal(0n);
      await time.increase(3601);
      await expect(wallet.claim(0)).to.be.revertedWith("Not active");
      expect(await ethers.provider.getBalance(recipient.address)).to.equal(before);
    });

    it("sends immediately (no escrow) on subsequent sends", async function () {
      const ctx = await deploy();
      const { owner, recipient, wallet } = ctx;
      await verifyContact(ctx);
      await owner.sendTransaction({ to: await wallet.getAddress(), value: ethers.parseEther("2") });

      await wallet.connect(owner).sendETH(NAME, ethers.parseEther("0.2"), false);
      await time.increase(3601);
      await wallet.claim(0); // first send settles → firstSendDone

      const before = await ethers.provider.getBalance(recipient.address);
      await wallet.connect(owner).sendETH(NAME, ethers.parseEther("0.3"), false);
      expect(await ethers.provider.getBalance(recipient.address)).to.equal(
        before + ethers.parseEther("0.3")
      );
    });
  });

  describe("Value caps & anomaly (#3)", function () {
    it("enforces a per-transfer cap", async function () {
      const ctx = await deploy();
      const { owner, wallet } = ctx;
      await verifyContact(ctx);
      await owner.sendTransaction({ to: await wallet.getAddress(), value: ethers.parseEther("5") });
      await wallet.connect(owner).setGlobalCaps(ethers.parseEther("1"), 0);

      await expect(
        wallet.connect(owner).sendETH(NAME, ethers.parseEther("2"), false)
      ).to.be.revertedWith("Over per-tx cap");
    });

    it("blocks a >10x amount jump unless overridden", async function () {
      const ctx = await deploy();
      const { owner, wallet } = ctx;
      await verifyContact(ctx);
      await owner.sendTransaction({ to: await wallet.getAddress(), value: ethers.parseEther("20") });

      // Establish a baseline (first send → escrow → claim sets lastAmount).
      await wallet.connect(owner).sendETH(NAME, ethers.parseEther("0.1"), false);
      await time.increase(3601);
      await wallet.claim(0);

      await expect(
        wallet.connect(owner).sendETH(NAME, ethers.parseEther("2"), false)
      ).to.be.revertedWith("Amount anomaly: confirm override");

      // Same amount goes through with the override flag.
      await expect(wallet.connect(owner).sendETH(NAME, ethers.parseEther("2"), true)).to.not.be
        .reverted;
    });
  });

  describe("Token allowlist (#6)", function () {
    it("refuses to send a token that is not allowlisted", async function () {
      const ctx = await deploy();
      const { owner, wallet, token } = ctx;
      await verifyContact(ctx);
      await expect(
        wallet.connect(owner).sendToken(await token.getAddress(), NAME, 1n, false)
      ).to.be.revertedWith("Token not allowed");
    });
  });
});
