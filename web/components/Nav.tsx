import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 font-display text-[19px] font-semibold tracking-tight">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/airdeposits-icon.png" alt="" width={30} height={30} className="rounded-[8px]" />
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
