import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "PolyM — Polymarket Intelligence",
  description:
    "Premium analytics dashboard for Polymarket prediction markets. Browse markets, detect opportunities, and gain an information edge.",
  keywords: ["polymarket", "prediction markets", "analytics", "crypto", "trading"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="app-container">
          <Navbar />
          {children}
        </div>
      </body>
    </html>
  );
}
