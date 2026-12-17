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
        <a href="#fund" className="hover:text-ink">Add money</a>
        <a href="#rates" className="hover:text-ink">Rates</a>
        <a href="#stellar" className="hover:text-ink">Stellar</a>
        <a href="#faq" className="hover:text-ink">Questions</a>
      </nav>
      <div className="flex items-center gap-5">
        <Link href="/app" className="hidden text-[15px] text-ink-soft hover:text-ink sm:block">Sign in</Link>
        <Link href="/signup" className="btn-primary !py-2.5">Open an account</Link>
      </div>
    </header>
  );
}
