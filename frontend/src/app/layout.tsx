import type { Metadata, Viewport } from "next";
import { Anybody, Special_Gothic } from "next/font/google";
import "./globals.css";

const body = Special_Gothic({ variable: "--font-gothic", subsets: ["latin"] });
const title = Anybody({ variable: "--font-anybody", subsets: ["latin"], axes: ["wdth"] });

const about = {
  title: "North Star",
  description: "A short game about trusting AI at work. Pick your job, then make three calls with an AI that always sounds sure.",
};

export const metadata: Metadata = {
  ...about,
  metadataBase: new URL("https://north-star-prototype.up.railway.app"),
  openGraph: { ...about, type: "website", siteName: "North Star", url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0b0a0d" };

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
