import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "UTPCARES360 - Digital Giving Platform",
  description:
    "Universiti Teknologi PETRONAS (UTP) digital giving platform — contribute to Yayasan UTP (YUTP) scholarships, research, endowed chairs and student affairs; fulfil your Zakat through Tabung Amanah Zakat UTP (TAZU); reconnect via the UTP Alumni Portal; and manage your privacy, data and AI preferences through the Trust & Compliance Centre.",
  keywords: [
    "UTP",
    "Universiti Teknologi PETRONAS",
    "Yayasan Universiti Teknologi PETRONAS",
    "YUTP",
    "digital giving",
    "contribution platform",
    "donation",
    "Zakat",
    "TAZU",
    "Tabung Amanah Zakat UTP",
    "alumni portal",
    "Trust & Compliance Centre",
    "privacy",
    "cookies",
    "PDPA Act 709",
    "tax-deductible receipt",
    "Energising Futures",
    "changemakers",
  ],
  authors: [{ name: "Kamarularifin Azman" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "UTPCARES360 - Digital Giving Platform",
    description:
      "Universiti Teknologi PETRONAS (UTP) digital giving platform — contribute to Yayasan UTP (YUTP), fulfil your Zakat through TAZU, reconnect via the Alumni Portal, and manage your privacy through the Trust & Compliance Centre.",
    url: "https://utpcares360.com",
    siteName: "UTPCARES360",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "UTPCARES360",
    description: "Digital Giving Platform — UTP contributions, Zakat (TAZU), Alumni Portal and Trust & Compliance Centre.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
