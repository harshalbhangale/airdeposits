import { rpc, Address, scValToNative } from "@stellar/stellar-sdk";
import cfg from "../../web/lib/stellar.json" with { type: "json" };
const s = new rpc.Server(cfg.rpc);
const latest = (await s.getLatestLedger()).sequence;
const me = new Address("GDGD5Z2ESDHWBI27HJKHWF5TWYBISMFW3F4UPJANJ2TOLS75EUADNV5Z").toScVal().toXDR("base64");
const filters = [{ type: "contract", contractIds: [cfg.vault, cfg.usdc], topics: [["*", me]] }];
let r = await s.getEvents({ startLedger: latest - 20000, filters, limit: 200 }); let n = 1;
console.log(Object.keys(r), r.latestLedger, r.oldestLedger, r.cursor);
while (n < 15) { const ev = r.events.length; if (ev) console.log("page", n, ev); r = await s.getEvents({ cursor: r.cursor, filters, limit: 200 }); n++; if (r.events.length) { console.log("found at page", n, r.events.length); break; } }
console.log(n);
