import type { Metadata } from "next";
import { Caveat, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { StatusBanner } from "@/components/status-banner";

// One family for everything, plus a red-pen hand for the grade marks only.
const sans = Schibsted_Grotesk({ variable: "--font-geist", subsets: ["latin"] });
const hand = Caveat({ variable: "--font-caveat", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: "Signal Trainer",
  description: "Grade your resume on signal, agency, ownership. Then fix it.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${hand.variable}`}>
      <body className="font-sans antialiased">
        <StatusBanner />
        {children}
      </body>
    </html>
  );
}
