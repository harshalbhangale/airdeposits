const STEPS = [
  { title: "Deposit USDC", body: "Send USDC or USDT to your personal deposit address on Arbitrum, or make a bank transfer.", where: "Your wallet" },
  { title: "Converted 1:1", body: "A licensed partner turns stablecoins into dollars and sends them straight to your account.", where: "Conversion partner" },
  { title: "Booked in your name", body: "The partner bank opens a fixed deposit in an account titled to you, at the rate you chose.", where: "Partner bank" },
  { title: "Paid back at maturity", body: "Principal plus interest returns as USDC to your wallet, as dollars to your bank, or rolls over.", where: "Your wallet" },
];

export function FlowDiagram() {
  return (
    <div className="mt-14">
      <ol className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-4">
        {STEPS.map((s, i) => (
          <li key={s.title} className="relative bg-white p-7">
            <div className="flex items-center justify-between">
              <span className="num flex h-9 w-9 items-center justify-center rounded-full border border-ink font-display text-sm font-semibold">
                {i + 1}
              </span>
              <span className={`text-sm ${i === 2 ? "font-medium text-engrave" : "text-ink-faint"}`}>{s.where}</span>
            </div>
            <h3 className="mt-10 font-display text-xl font-semibold">{s.title}</h3>
            <p className="mt-2 leading-relaxed text-ink-soft">{s.body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-ink-soft">
        <svg width="120" height="14" viewBox="0 0 120 14" aria-hidden="true">
          <path d="M2 7h112" stroke="#13795B" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M110 2l6 5-6 5" fill="none" stroke="#13795B" strokeWidth="1.5" />
        </svg>
        Money moves only between your wallet, the conversion partner and your own bank account.
      </div>
    </div>
  );
}
