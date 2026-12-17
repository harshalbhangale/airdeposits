// Test-only signer for E2E runs: signs Stellar testnet transactions with a throwaway key.
import http from "node:http";
import fs from "node:fs";
import { Keypair, TransactionBuilder, Networks } from "@stellar/stellar-sdk";
const F = "/home/claude/.stellar_testuser2";
if (!fs.existsSync(F)) fs.writeFileSync(F, Keypair.random().secret(), { mode: 0o600 });
const kp = Keypair.fromSecret(fs.readFileSync(F, "utf8").trim());
http.createServer(async (req, res) => {
  res.setHeader("access-control-allow-origin", "*");
  let b = ""; for await (const c of req) b += c;
  if (req.url === "/address") return res.end(kp.publicKey());
  const tx = TransactionBuilder.fromXDR(b, Networks.TESTNET); tx.sign(kp);
  console.log("signed", tx.operations[0].func?.switch?.().name ?? tx.operations[0].type);
  res.end(tx.toXDR());
}).listen(8798, () => console.log("stellar signer", kp.publicKey()));
