// Deploys Test USDC + Air Deposits vault to Stellar testnet and writes web/lib/stellar.json.
import fs from "node:fs";
import crypto from "node:crypto";
import { Keypair, rpc, TransactionBuilder, Networks, Operation, Address, nativeToScVal, scValToNative, Contract, BASE_FEE, Friendbot } from "@stellar/stellar-sdk";

const RPC = "https://soroban-testnet.stellar.org";
const server = new rpc.Server(RPC);
const KEYF = "/home/claude/.stellar_admin";
if (!fs.existsSync(KEYF)) fs.writeFileSync(KEYF, Keypair.random().secret(), { mode: 0o600 });
const admin = Keypair.fromSecret(fs.readFileSync(KEYF, "utf8").trim());
console.log("admin", admin.publicKey());
try { await server.getAccount(admin.publicKey()); } catch { await server.requestAirdrop(admin.publicKey()); console.log("funded by friendbot"); }

async function send(op) {
  const acct = await server.getAccount(admin.publicKey());
  let tx = new TransactionBuilder(acct, { fee: String(BASE_FEE * 100), networkPassphrase: Networks.TESTNET }).addOperation(op).setTimeout(60).build();
  tx = await server.prepareTransaction(tx);
  tx.sign(admin);
  const r = await server.sendTransaction(tx);
  if (r.status === "ERROR") throw new Error(JSON.stringify(r.errorResult));
  for (let i = 0; i < 40; i++) {
    const g = await server.getTransaction(r.hash);
    if (g.status === "SUCCESS") return { hash: r.hash, ret: g.returnValue ? scValToNative(g.returnValue) : undefined };
    if (g.status === "FAILED") throw new Error("failed " + r.hash);
    await new Promise((s) => setTimeout(s, 1500));
  }
  throw new Error("timeout " + r.hash);
}
async function deploy(file) {
  const wasm = fs.readFileSync(file);
  await send(Operation.uploadContractWasm({ wasm }));
  const hash = crypto.createHash("sha256").update(wasm).digest();
  const r = await send(Operation.createCustomContract({ address: new Address(admin.publicKey()), wasmHash: hash, salt: crypto.randomBytes(32) }));
  return r.ret; // contract id (C...)
}
const W = "/home/claude/airdeposits/stellar/target/wasm32v1-none/release/";
const usdc = await deploy(W + "ad_usdc.wasm"); console.log("usdc", usdc);
const vault = await deploy(W + "ad_vault.wasm"); console.log("vault", vault);
const v = new Contract(vault), t = new Contract(usdc);
await send(v.call("init", new Address(admin.publicKey()).toScVal(), new Address(usdc).toScVal()));
const PRODUCTS = [["Morgan Stanley", 480, 365], ["FV Bank", 510, 365], ["Morgan Stanley", 455, 180], ["FV Bank", 420, 90]];
for (const [bank, bps, days] of PRODUCTS)
  await send(v.call("add_product", nativeToScVal(bank, { type: "string" }), nativeToScVal(bps, { type: "u32" }), nativeToScVal(days * 86400, { type: "u64" }), nativeToScVal(10n * 10_000_000n, { type: "i128" })));
for (let i = 0; i < 5; i++) await send(t.call("mint", new Address(vault).toScVal(), nativeToScVal(10_000n * 10_000_000n, { type: "i128" })));
const out = { network: "testnet", rpc: RPC, passphrase: Networks.TESTNET, vault, usdc, admin: admin.publicKey() };
fs.writeFileSync("/home/claude/airdeposits/web/lib/stellar.json", JSON.stringify(out, null, 2) + "\n");
console.log(out);
