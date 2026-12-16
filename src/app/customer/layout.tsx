import { BookingDraftProvider } from "@/context/BookingDraftContext";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <BookingDraftProvider>
      {children}
    </BookingDraftProvider>
  );
}