import { BookingDraftProvider } from "@/context/BookingDraftContext";
import FloatingContact from "@/portals/customer/components/FloatingContact";
import Footer from "@/portals/customer/components/Footer";
import Header from "@/portals/customer/components/Header";
import ProtectiveHandCursor from "@/portals/customer/components/ProtectiveHandCursor";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <BookingDraftProvider>
      <ProtectiveHandCursor />
      <Header />
      <main>{children}</main>
      <Footer />
      <FloatingContact />
    </BookingDraftProvider>
  );
}
