import Link from "next/link";
import { Nav, Logo } from "@/components/Nav";
import { Certificate } from "@/components/Certificate";
import { FlowDiagram } from "@/components/FlowDiagram";

const RATES = [
  { bank: "Morgan Stanley", region: "United States", term: "12 months", apy: 4.8, min: "$1,000" },
  { bank: "FV Bank", region: "United States", term: "12 months", apy: 5.1, min: "$10,000" },
  { bank: "Morgan Stanley", region: "United States", term: "6 months", apy: 4.55, min: "$1,000" },
  { bank: "FV Bank", region: "United States", term: "3 months", apy: 4.2, min: "$5,000" },
];

const FAQ = [
  {
    q: "Who holds my money?",
    a: "Your deposit sits in an account opened in your own name at the partner bank. Air Deposits sends instructions and shows you where your money is; it never pools or holds customer funds.",
  },
  {
    q: "How do USDC and USDT get into a bank deposit?",
    a: "You send stablecoins to your personal deposit address. A licensed conversion partner turns them into dollars and sends them to your named account, where the CD or term deposit is booked.",
  },
  {
    q: "What happens at maturity?",
    a: "Principal plus interest comes back to you. Choose to roll it over, receive dollars in your bank account, or get USDC back in your wallet.",
  },
  {
    q: "Can I withdraw early?",
    a: "Yes. Breaking a deposit early returns your full principal; the interest for that deposit is forfeited, the same as breaking a bank CD.",
  },
  {
    q: "What does it cost?",
    a: "Nothing from us. Partner banks pay Air Deposits a placement fee for bringing them deposits. Conversion partners charge a small fee to move between stablecoins and dollars, shown before you confirm.",
  },
];

export default function Home() {
  return (
    <main className="overflow-x-hidden">
      <div className="relative">
        <Nav />
        <section className="mx-auto grid max-w-page items-center gap-14 px-6 pb-24 pt-10 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
          <div>
            <h1 className="font-display text-[44px] font-semibold leading-[1.02] tracking-[-0.03em] sm:text-[64px] lg:text-[76px]">
              Earn bank CD rates on your idle USDC.
            </h1>
            <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-ink-soft">
              Bank CDs and term deposits at the best-paying banks, without opening a bank account yourself. Deposit USDC or USDT, or
              send a bank transfer. Your money stays in an account in your own name.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/app" className="btn-primary">Try the testnet app</Link>
              <a href="#demo" className="btn-quiet">Watch the demo</a>
            </div>
            <ul className="mt-12 grid max-w-[34rem] grid-cols-3 gap-6 border-t border-line pt-6 text-sm text-ink-soft">
              <li><span className="block font-display text-2xl font-semibold text-ink">Fixed</span>rate, locked on day one</li>
              <li><span className="block font-display text-2xl font-semibold text-ink">Yours</span>account in your name</li>
              <li><span className="block font-display text-2xl font-semibold text-ink">$0</span>fees from us</li>
            </ul>
          </div>
          <Certificate />
        </section>
      </div>

      <section id="demo" className="mx-auto max-w-page px-6 pb-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">See it in 46 seconds</h2>
          <p className="text-ink-soft">From USDC in your wallet to a bank CD, and back with interest.</p>
        </div>
        <div className="overflow-hidden rounded-[22px] border border-line bg-black shadow-[0_40px_120px_-50px_rgba(204,255,0,.3)]">
          <video
            className="block aspect-video w-full"
            src="/video/air-deposits-stellar.mp4"
            poster="/video/poster-stellar.jpg"
            controls
            playsInline
            preload="metadata"
          />
        </div>
      </section>

      <section id="how" className="border-y border-line bg-card">
        <div className="mx-auto max-w-page px-6 py-24">
          <div className="max-w-[40rem]">
            <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Where your money goes</h2>
            <p className="mt-4 text-lg text-ink-soft">
              Four steps from your wallet to a bank CD, and back again at maturity. At no point does Air Deposits hold your funds.
            </p>
          </div>
          <FlowDiagram />
        </div>
      </section>

      <section id="rates" className="mx-auto max-w-page px-6 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[36rem]">
            <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Compare fixed rates</h2>
            <p className="mt-4 text-lg text-ink-soft">USDC in a wallet earns nothing. The same dollars in a bank CD earn a rate you know in advance.</p>
          </div>
          <p className="text-sm text-ink-faint">Rates shown are illustrative.</p>
        </div>
        <div className="mt-10 overflow-x-auto rounded-3xl border border-line bg-card">
          <table className="w-full min-w-[640px] text-left">
            <thead className="text-sm text-ink-faint">
              <tr className="border-b border-line">
                <th className="px-6 py-4 font-normal">Bank</th>
                <th className="px-6 py-4 font-normal">Term</th>
                <th className="px-6 py-4 font-normal">Minimum</th>
                <th className="px-6 py-4 text-right font-normal">Fixed rate a year</th>
              </tr>
            </thead>
            <tbody className="num">
              <tr className="border-b border-line bg-black/40 text-ink-faint">
                <td className="px-6 py-5">USDC held in a wallet</td>
                <td className="px-6 py-5">Any time</td>
                <td className="px-6 py-5">None</td>
                <td className="px-6 py-5 text-right font-display text-2xl">0.00%</td>
              </tr>
              {RATES.map((r) => (
                <tr key={r.bank + r.term} className="border-b border-line last:border-0">
                  <td className="px-6 py-5">
                    <span className="font-medium">{r.bank}</span>
                    <span className="block text-sm text-ink-faint">{r.region}</span>
                  </td>
                  <td className="px-6 py-5">{r.term}</td>
                  <td className="px-6 py-5">{r.min}</td>
                  <td className="px-6 py-5 text-right font-display text-2xl font-semibold text-engrave">{r.apy.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="stellar" className="border-y border-line bg-card">
        <div className="mx-auto grid max-w-page gap-14 px-6 py-24 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="text-lg text-ink-soft">Building on</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brands/stellar-white.svg" alt="Stellar" className="mt-4 h-14 w-auto" />
            <p className="mt-8 max-w-[32rem] text-lg leading-relaxed text-ink-soft">
              Stellar is a payments network built for moving dollars. USDC is issued on it natively, and companies called
              anchors connect it to local bank accounts, so someone in India can go from rupees to a US bank CD and back.
            </p>
            <p className="mt-4 max-w-[32rem] text-lg leading-relaxed text-ink-soft">
              Each deposit is recorded on Soroban, Stellar&rsquo;s smart contract platform, with the amount, rate and maturity
              date. The vault is live on Stellar testnet today.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/app" className="btn-primary">Try it on Stellar testnet</Link>
              <a href="https://stellar.expert/explorer/testnet/contract/CCEBNIFA5NLTAK5NEG6KUUP33A5PJID6Z5ZHKC2ELKHJCMM6X7MNXLNB" target="_blank" rel="noreferrer" className="btn-quiet">View the vault contract</a>
            </div>
          </div>
          <ul className="divide-y divide-line self-center border-y border-line">
            {[
              ["USDC is native", "Issued directly on Stellar by Circle, not bridged."],
              ["Fees under a cent", "Moving $50 or $5M costs a fraction of a cent."],
              ["Settles in seconds", "Payments confirm in about five seconds."],
              ["Anchors to local banks", "Regulated on and off-ramps for local currencies."],
            ].map(([t, d]) => (
              <li key={t} className="flex items-start gap-5 py-6">
                <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-lime" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 7.3l2.6 2.6L11 4.5" fill="none" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                <span>
                  <span className="block font-display text-2xl font-semibold tracking-tight">{t}</span>
                  <span className="mt-1 block text-ink-soft">{d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-page px-6 py-24">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Questions</h2>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium">
                  {f.q}
                  <span className="text-2xl text-ink-faint transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-3 max-w-[40rem] leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-page px-6 pb-24">
        <div className="relative overflow-hidden rounded-[32px] bg-lime px-8 py-16 text-black sm:px-14">
          <h2 className="relative max-w-[36rem] font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Your stablecoins can earn a fixed rate today.
          </h2>
          <p className="relative mt-4 max-w-[32rem] text-lg text-black/70">
            Try the full deposit flow with test USDC. No real money needed.
          </p>
          <div className="relative mt-8 flex flex-wrap gap-3">
            <Link href="/app" className="btn bg-black text-white hover:bg-[#1a1a1a]">Try the testnet app</Link>
            <a href="https://t.me/Buddyharshal" className="btn border border-black/30 text-black hover:border-black">
              Get early access
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-ink-faint">
          <Logo />
          <p>© 2026 Air Deposits</p>
        </div>
      </footer>
    </main>
  );
}
