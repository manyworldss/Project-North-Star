import type { Metadata } from "next";
import { Special_Gothic, Special_Gothic_Expanded_One } from "next/font/google";
import "./globals.css";

const body = Special_Gothic({ variable: "--font-gothic", subsets: ["latin"] });
const title = Special_Gothic_Expanded_One({ variable: "--font-gothic-wide", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: "North Star",
  description: "Three calls at work, with an AI that always sounds sure.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${body.variable} ${title.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
