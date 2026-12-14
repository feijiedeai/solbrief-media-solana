import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SolanaWalletProvider } from "@/components/SolanaWalletProvider";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SolBrief Studio — Solana Long-Tail Alpha & Research Card Desk",
  description:
    "Discover Solana long-tail turnover anomalies, analyze 4-sector capital rotation, render 1200x675 shareable research cards, and stamp SHA-256 Proof-of-Call memos on Solana Devnet. Data by CoinGecko API.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${jetbrains.variable} dark`}
    >
      <body className="min-h-screen bg-[#080B1A] text-slate-100 font-sans antialiased selection:bg-indigo-500/40 selection:text-sky-100">
        <SolanaWalletProvider>{children}</SolanaWalletProvider>
      </body>
    </html>
  );
}
