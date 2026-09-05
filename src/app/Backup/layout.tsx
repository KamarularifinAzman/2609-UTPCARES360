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
  description: "Modern Next.js Built with TypeScript, Tailwind CSS, and shadcn/ui.",
  keywords: ["KA", "Next.js", "TypeScript", "Tailwind CSS", "shadcn/ui", "AI development", "React"],
  authors: [{ name: "Kamarularifin Azman" }],
  icons: {
    icon: "/logo.png",
  },
  openGraph: {
    title: "UTPCARES360 - Digital Giving Platform",
    description: "Modern Next.js Built with TypeScript, Tailwind CSS, and shadcn/ui.",
    url: "https://utpcares360.com",
    siteName: "UTPCARES360",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "UTPCARES360",
    description: "Digital Giving Platform",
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
