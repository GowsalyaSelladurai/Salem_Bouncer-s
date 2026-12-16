
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";

// @ts-expect-error CSS imports are handled by Next.js.
import "@/styles/globals.css";
import { ApplicationsProvider } from "@/context/ApplicationsContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Salem Bouncers – Bouncers & Event Management in Salem",
  description:
    "Book celebrity & VIP bouncers, lady bouncers, welcome girls, PSO, wedding events and stage decoration in Salem, Tamil Nadu.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className={inter.className}>
        <ApplicationsProvider>{children}</ApplicationsProvider>
      </body>
    </html>
  );
}
