import type { Metadata } from "next";
import { Anybody, Special_Gothic } from "next/font/google";
import "./globals.css";

const body = Special_Gothic({ variable: "--font-gothic", subsets: ["latin"] });
const title = Anybody({ variable: "--font-anybody", subsets: ["latin"], axes: ["wdth"] });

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
