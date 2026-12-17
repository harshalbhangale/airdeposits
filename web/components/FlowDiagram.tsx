const STEPS = [
  { title: "Sign up and verify", body: "Email, a few questions and an ID check. About two minutes.", where: "2 minutes" },
  { title: "Your account, your name", body: "You get a USD account at the partner bank, titled to you. Not pooled, not ours.", where: "Partner bank" },
  { title: "Add money", body: "Send a bank transfer, or USDC from your wallet. Stablecoins convert 1:1 into your account.", where: "Any bank or chain" },
  { title: "Open a CD", body: "Pick a bank and a term. The rate is fixed on day one and you get a CD confirmation.", where: "Fixed rate" },
  { title: "Get paid at maturity", body: "Principal plus interest: roll it over, take USDC, or send dollars to your bank.", where: "Your choice" },
];

export function FlowDiagram() {
  return (
    <div className="mt-14">
      <ol className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-5">
        {STEPS.map((s, i) => (
          <li key={s.title} className="relative bg-card p-7">
            <div className="flex items-center justify-between">
              <span className="num flex h-9 w-9 items-center justify-center rounded-full border border-ink font-display text-sm font-semibold">
                {i + 1}
              </span>
              <span className={`text-sm ${i === 1 ? "font-medium text-engrave" : "text-ink-faint"}`}>{s.where}</span>
            </div>
            <h3 className="mt-10 font-display text-xl font-semibold">{s.title}</h3>
            <p className="mt-2 leading-relaxed text-ink-soft">{s.body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-ink-soft">
        <svg width="120" height="14" viewBox="0 0 120 14" aria-hidden="true">
          <path d="M2 7h112" stroke="#CCFF00" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M110 2l6 5-6 5" fill="none" stroke="#CCFF00" strokeWidth="1.5" />
        </svg>
        Money moves only between your wallet or bank, the conversion partner, and the account in your name.
      </div>
    </div>
  );
}
