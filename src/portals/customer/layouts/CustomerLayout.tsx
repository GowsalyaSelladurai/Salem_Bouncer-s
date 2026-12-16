import { BookingDraftProvider } from "@/context/BookingDraftContext";
import { CONTACT } from "@/data/mock";
import Header from "../components/Header";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <BookingDraftProvider>
      <Header />
      <main>{children}</main>
      <footer className="bg-ink-deep py-10 text-sm text-stone-400">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:grid-cols-3">
          <div>
            <h3 className="mb-2 text-brand">Salem Bouncers</h3>
            Professional bouncers and event management across Salem and Tamil Nadu.
          </div>
          <div>
            <h3 className="mb-2 text-brand">Visit</h3>
            {CONTACT.address}
          </div>
          <div>
            <h3 className="mb-2 text-brand">Reach us</h3>
            ✉ {CONTACT.email}
            <br />
            ☎ {CONTACT.phone}
            <br />
            Instagram · Google Reviews
          </div>
        </div>
        <p className="mx-auto mt-6 max-w-6xl px-4 text-xs">
          © Salem Bouncers · UI prototype with dummy data · Client, VIP and event photos are published only with permission.
        </p>
      </footer>
      <div className="fixed bottom-4 right-4 z-30 flex flex-col gap-2">
        <a
          href="https://wa.me/910000000000"
          className="grid h-12 w-12 place-items-center rounded-full bg-green-600 text-xl shadow-lg"
          aria-label="WhatsApp"
        >
          💬
        </a>
        <a
          href="tel:+910000000000"
          className="grid h-12 w-12 place-items-center rounded-full bg-blue-600 text-xl shadow-lg"
          aria-label="Call"
        >
          📞
        </a>
      </div>
    </BookingDraftProvider>
  );
}
