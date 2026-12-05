import { ethers, network } from "hardhat";

// Deploys MockUSDC (testnet only) + AirDepositsVault and lists demo products.
// Usage: DEPLOYER_PRIVATE_KEY=0x... npx hardhat run scripts/deploy.ts --network arbitrumSepolia
// On Arbitrum One set USDC_ADDRESS to native USDC: 0xaf88d065e77c8cC2239327C5EDb3A432268e5831
async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Deploying from ${deployer.address} on ${network.name}`);

  let usdcAddress = process.env.USDC_ADDRESS;
  if (!usdcAddress) {
    const usdc = await (await ethers.getContractFactory("MockUSDC")).deploy();
    await usdc.waitForDeployment();
    usdcAddress = await usdc.getAddress();
    console.log(`MockUSDC: ${usdcAddress}`);
  }

  const vault = await (await ethers.getContractFactory("AirDepositsVault")).deploy(usdcAddress, deployer.address);
  await vault.waitForDeployment();
  const vaultAddress = await vault.getAddress();
  console.log(`AirDepositsVault: ${vaultAddress}`);

  // Illustrative products for the testnet demo.
  const products: [string, number, number][] = [
    ["Morgan Stanley", 480, 365],
    ["FV Bank", 510, 365],
    ["Morgan Stanley", 455, 180],
    ["FV Bank", 420, 90],
  ];
  for (const [bank, apy, days] of products) {
    await (await vault.listProduct(bank, apy, days, 10_000_000)).wait(); // min 10 USDC
  }

  if (!process.env.USDC_ADDRESS) {
    const usdc = await ethers.getContractAt("MockUSDC", usdcAddress);
    await (await usdc.mint(deployer.address, 1_000_000n * 10n ** 6n)).wait();
    await (await usdc.approve(vaultAddress, ethers.MaxUint256)).wait();
    await (await vault.fundReserve(500_000n * 10n ** 6n)).wait();
    console.log("Funded interest reserve with 500,000 test USDC");
  }

  const fs = await import("fs");
  const out = "../web/lib/deployments.json";
  const all = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, "utf8")) : {};
  all[String(network.config.chainId)] = { usdc: usdcAddress, vault: vaultAddress, block: await ethers.provider.getBlockNumber() };
  fs.writeFileSync(out, JSON.stringify(all, null, 2));
  console.log("\nAdd to web/.env.local:");
  console.log(`NEXT_PUBLIC_USDC_ADDRESS=${usdcAddress}`);
  console.log(`NEXT_PUBLIC_VAULT_ADDRESS=${vaultAddress}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
