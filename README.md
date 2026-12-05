# Air Deposits

Bank CDs and term deposits for your USDC. Deposit stablecoins on Arbitrum, earn a fixed rate from partner banks, and get principal plus interest back at maturity. Each deposit sits in an account in the user's own name; Air Deposits never pools customer funds.

**Website:** https://airdeposits.xyz

## What's in this repo

| Folder | What it is |
| --- | --- |
| `web/` | Landing page and deposit app (Next.js 14, Tailwind, wagmi + viem, Framer Motion) |
| `contracts/` | `AirDepositsVault` on Arbitrum: fixed-term USDC deposits with transferable receipt NFTs, plus a test USDC faucet (Hardhat, OpenZeppelin 5) |

## How it works

1. **Deposit.** A user picks a bank and term and deposits USDC. The vault mints a receipt NFT recording principal, rate and maturity.
2. **Earn.** Interest accrues at a fixed rate (simple interest, linear accrual shown live in the app).
3. **Redeem.** At maturity the receipt holder redeems principal plus interest in USDC. Breaking early returns principal only.

On testnet the vault pays interest from an operator-funded reserve that stands in for the partner bank. In production the operator settles each deposit into a bank term deposit titled to the user (USDC converted through a licensed partner) and returns principal plus interest before maturity.

Next: deposit receipts as tokenized real-world assets on Robinhood Chain, so deposits can be held, transferred or used as collateral.

## Run the app

```bash
cd web
npm install --legacy-peer-deps
npm run dev
```

Without contract addresses the app runs in **demo mode** (balances simulated in the browser, with a "skip to maturity" button). To use a real wallet, deploy the contracts and set `NEXT_PUBLIC_VAULT_ADDRESS` and `NEXT_PUBLIC_USDC_ADDRESS` in `web/.env.local` (see `web/.env.example`).

## Contracts

```bash
cd contracts
npm install --legacy-peer-deps
npx hardhat test                      # 7 tests
DEPLOYER_PRIVATE_KEY=0x... npx hardhat run scripts/deploy.ts --network arbitrumSepolia
```

The deploy script deploys test USDC (unless `USDC_ADDRESS` is set), the vault, four example products, and funds the interest reserve. It prints the two env lines for the web app. On Arbitrum One, set `USDC_ADDRESS=0xaf88d065e77c8cC2239327C5EDb3A432268e5831` (native USDC).

## Status

Pre-launch testnet demo. Rates shown are examples, not offers of deposits.
