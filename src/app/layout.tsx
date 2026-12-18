import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import { Suspense } from "react";
import { NavigationPending } from "@/components/ui/NavigationPending";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TrueCheck: check a product before you buy",
  description:
    "Photo-based product checks for Nigerian shoppers. Compares your photos with reference packaging and shows the evidence, never a verdict it can't back up.",
};

export const viewport: Viewport = {
  themeColor: "#0F2E22",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <Suspense fallback={null}>
          <NavigationPending />
        </Suspense>
      </body>
    </html>
  );
}
