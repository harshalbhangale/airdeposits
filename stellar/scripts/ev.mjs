import { rpc, Address, scValToNative } from "@stellar/stellar-sdk";
import cfg from "../../web/lib/stellar.json" with { type: "json" };
const s = new rpc.Server(cfg.rpc);
const latest = (await s.getLatestLedger()).sequence;
const me = new Address("GDGD5Z2ESDHWBI27HJKHWF5TWYBISMFW3F4UPJANJ2TOLS75EUADNV5Z").toScVal().toXDR("base64");
for (const back of [110000, 17000, 1000]) {
  try {
    const r = await s.getEvents({ startLedger: latest - back, filters: [{ type: "contract", contractIds: [cfg.vault, cfg.usdc], topics: [["*", me]] }], limit: 200 });
    console.log(back, r.events.length, r.events.map(e => scValToNative(e.topic[0])));
  } catch (e) { console.log(back, "ERR", e.message.slice(0, 200)); }
}
