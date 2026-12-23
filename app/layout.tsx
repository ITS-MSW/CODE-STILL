import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { AppearanceScript } from "@/components/providers/appearance";
import "./global.css";

const fontSans = Inter({ subsets: ["latin"], variable: "--font-sans" });
const fontMono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: { default: "CODE-STILL", template: "%s · CODE-STILL" },
  description: "A design system and component library for back-office apps.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html className={`${fontSans.variable} ${fontMono.variable}`} lang="en" suppressHydrationWarning>
      <head>
        <AppearanceScript />
      </head>
      <body>{children}</body>
    </html>
  );
}
