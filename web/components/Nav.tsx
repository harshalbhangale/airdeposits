import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 font-display text-[19px] font-semibold tracking-tight">
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
        <circle cx="13" cy="13" r="12" fill="none" stroke="#0E2A47" strokeWidth="1.5" />
        <path d="M6 15.5c2.4-3 4.6-3 7 0s4.6 3 7 0" fill="none" stroke="#13795B" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M6 10.5c2.4-3 4.6-3 7 0s4.6 3 7 0" fill="none" stroke="#0E2A47" strokeWidth="1.5" strokeLinecap="round" opacity=".5" />
      </svg>
      Air Deposits
    </Link>
  );
}

export function Nav() {
  return (
    <header className="mx-auto flex max-w-page items-center justify-between px-6 py-6">
      <Logo />
      <nav className="hidden items-center gap-8 text-[15px] text-ink-soft md:flex">
        <a href="#how" className="hover:text-ink">How it works</a>
        <a href="#rates" className="hover:text-ink">Rates</a>
        <a href="#arbitrum" className="hover:text-ink">Arbitrum</a>
        <a href="#faq" className="hover:text-ink">Questions</a>
      </nav>
      <Link href="/app" className="btn-primary !py-2.5">Open the app</Link>
    </header>
  );
}
