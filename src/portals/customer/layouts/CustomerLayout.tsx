 
import Header from "@/portals/customer/components/Header";
import Footer from "@/portals/customer/components/Footer";
import FloatingContact from "@/portals/customer/components/FloatingContact";
import ProtectiveHandCursor from "@/portals/customer/components/ProtectiveHandCursor";
import "@/styles/customer-redesign.css";
import "@/styles/services-premium.css";
 
export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <ProtectiveHandCursor />
      <Header />
      <main>{children}</main>
      <Footer />
      <FloatingContact />
    </>
  );
}
 
 