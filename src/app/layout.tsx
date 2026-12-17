import type {Metadata} from "next";import "@/styles/globals.css";
export const metadata:Metadata={title:"Salem Bouncers – Bouncers & Event Management in Salem",description:"Book celebrity & VIP bouncers, lady bouncers, welcome girls, PSO, wedding events and stage decoration in Salem, Tamil Nadu."};
export default function RootLayout({children}:{children:React.ReactNode}){return(<html lang="en"><body>{children}</body></html>);}
