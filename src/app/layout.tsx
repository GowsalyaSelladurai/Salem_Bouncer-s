
import type { Metadata } from "next";
import "@/styles/globals.css";
import { ApplicationsProvider } from "@/context/ApplicationsContext";
import { Cinzel, Montserrat, Playfair_Display } from "next/font/google";

// PREMIUM BRAND FONTS
const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-cinzel",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-montserrat",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-playfair",
});

// WEBSITE METADATA
export const metadata: Metadata = {
  title: "Salem Bouncers – Bouncers & Event Management in Salem",
  description:
    "Book celebrity & VIP bouncers, lady bouncers, welcome girls, PSO, wedding events and stage decoration in Salem, Tamil Nadu.",
};
// ROOT LAYOUT
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${cinzel.variable} ${montserrat.variable} ${playfair.variable}`}>
        <ApplicationsProvider>
          {children}
        </ApplicationsProvider>
      </body>
    </html>
  );
}
