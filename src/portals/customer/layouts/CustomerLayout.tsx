
import Header from "../components/Header";
import Footer from "../components/Footer";
import FloatingContact from "../components/FloatingContact";
import ProtectiveHandCursor from "@/components/ProtectiveHandCursor";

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
