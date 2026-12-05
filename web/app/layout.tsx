import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/geist";
import "./globals.css";
import type { Metadata } from "next";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "Air Deposits: fixed deposits for your USDC",
  description:
    "Put idle USDC to work in fixed-rate bank deposits. Deposit on Arbitrum, earn a fixed rate, get USDC back at maturity.",
  metadataBase: new URL("https://airdeposits.xyz"),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
