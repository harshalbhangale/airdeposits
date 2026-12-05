import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";

const usd = (n: number) => BigInt(Math.round(n * 1e6));

describe("AirDepositsVault", () => {
  async function setup() {
    const [owner, alice, bob] = await ethers.getSigners();
    const usdc = await (await ethers.getContractFactory("MockUSDC")).deploy();
    const vault = await (await ethers.getContractFactory("AirDepositsVault")).deploy(await usdc.getAddress(), owner.address);
    await vault.listProduct("Partner Bank A", 480, 365, usd(100)); // 4.80%, 12 months
    await vault.listProduct("Partner Bank B", 450, 90, usd(100)); // 4.50%, 3 months
    for (const s of [owner, alice, bob]) await usdc.connect(s).faucet();
    await usdc.connect(owner).approve(await vault.getAddress(), ethers.MaxUint256);
    await vault.connect(owner).fundReserve(usd(1_000));
    return { owner, alice, bob, usdc, vault };
  }

  it("lists products", async () => {
    const { vault } = await setup();
    const products = await vault.getProducts();
    expect(products.length).to.equal(2);
    expect(products[0].apyBps).to.equal(480);
  });

  it("deposits, mints a receipt and pays principal + interest at maturity", async () => {
    const { alice, usdc, vault } = await setup();
    await usdc.connect(alice).approve(await vault.getAddress(), usd(1_000));
    await vault.connect(alice).deposit(0, usd(1_000));
    expect(await vault.ownerOf(1)).to.equal(alice.address);

    await expect(vault.connect(alice).redeem(1)).to.be.revertedWithCustomError(vault, "NotMatured");

    await time.increase(365 * 24 * 3600);
    const before = await usdc.balanceOf(alice.address);
    await vault.connect(alice).redeem(1);
    const after = await usdc.balanceOf(alice.address);
    expect(after - before).to.equal(usd(1_048)); // 1,000 + 4.8%
    expect(await vault.totalLiabilities()).to.equal(0n);
  });

  it("accrues interest linearly", async () => {
    const { alice, usdc, vault } = await setup();
    await usdc.connect(alice).approve(await vault.getAddress(), usd(1_000));
    await vault.connect(alice).deposit(0, usd(1_000));
    await time.increase(Math.floor(365 * 24 * 3600 / 2));
    const accrued = await vault.accrued(1);
    expect(accrued).to.be.closeTo(usd(24), usd(0.01));
  });

  it("breaking early returns principal only", async () => {
    const { alice, usdc, vault } = await setup();
    await usdc.connect(alice).approve(await vault.getAddress(), usd(500));
    await vault.connect(alice).deposit(1, usd(500));
    const before = await usdc.balanceOf(alice.address);
    await vault.connect(alice).breakEarly(1);
    expect((await usdc.balanceOf(alice.address)) - before).to.equal(usd(500));
    await expect(vault.ownerOf(1)).to.be.reverted;
  });

  it("receipts are transferable and only the holder can redeem", async () => {
    const { alice, bob, usdc, vault } = await setup();
    await usdc.connect(alice).approve(await vault.getAddress(), usd(200));
    await vault.connect(alice).deposit(1, usd(200));
    await vault.connect(alice).transferFrom(alice.address, bob.address, 1);
    await time.increase(90 * 24 * 3600);
    await expect(vault.connect(alice).redeem(1)).to.be.revertedWithCustomError(vault, "NotOwnerOfPosition");
    await vault.connect(bob).redeem(1);
  });

  it("enforces minimums, inactive products and pause", async () => {
    const { owner, alice, usdc, vault } = await setup();
    await usdc.connect(alice).approve(await vault.getAddress(), usd(1_000));
    await expect(vault.connect(alice).deposit(0, usd(50))).to.be.revertedWithCustomError(vault, "BelowMinimum");
    await vault.connect(owner).updateProduct(0, 480, false);
    await expect(vault.connect(alice).deposit(0, usd(500))).to.be.revertedWithCustomError(vault, "InactiveProduct");
    await vault.connect(owner).pause();
    await expect(vault.connect(alice).deposit(1, usd(500))).to.be.reverted;
  });

  it("refuses to pay out when the reserve is short", async () => {
    const [owner, alice] = await ethers.getSigners();
    const usdc = await (await ethers.getContractFactory("MockUSDC")).deploy();
    const vault = await (await ethers.getContractFactory("AirDepositsVault")).deploy(await usdc.getAddress(), owner.address);
    await vault.listProduct("Bank", 1000, 365, 1);
    await usdc.connect(alice).faucet();
    await usdc.connect(alice).approve(await vault.getAddress(), usd(1_000));
    await vault.connect(alice).deposit(0, usd(1_000));
    await time.increase(365 * 24 * 3600);
    await expect(vault.connect(alice).redeem(1)).to.be.revertedWithCustomError(vault, "InsufficientReserve");
  });
});
