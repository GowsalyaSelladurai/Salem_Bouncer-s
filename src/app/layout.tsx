
import type { Metadata } from "next";
import "@/styles/globals.css";
import { ApplicationsProvider } from "@/context/ApplicationsContext";
import { DM_Sans, Playfair_Display, Geist } from "next/font/google";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Salem Bouncers – Bouncers & Event Management in Salem",
  description:
    "Book celebrity & VIP bouncers, lady bouncers, welcome girls, PSO, wedding events and stage decoration in Salem, Tamil Nadu.",
  icons: {
    icon: "/videos/images/salem-bouncers-logo.png",
    shortcut: "/videos/images/salem-bouncers-logo.png",
    apple: "/videos/images/salem-bouncers-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={cn("font-sans", geist.variable)}>
      <body className={`${dmSans.variable} ${playfair.variable}`}>
        <ApplicationsProvider>
          {children}
        </ApplicationsProvider>
      </body>
    </html>
  );
}
