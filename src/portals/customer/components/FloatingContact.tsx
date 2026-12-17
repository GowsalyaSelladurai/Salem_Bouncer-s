"use client";

import { BUSINESS_PHONE_TEL, BUSINESS_WHATSAPP_URL } from "@/config/site";
import { FaWhatsapp, FaPhoneAlt } from "react-icons/fa";

export default function FloatingContact() {
  if (!BUSINESS_WHATSAPP_URL && !BUSINESS_PHONE_TEL) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-3">
      {BUSINESS_WHATSAPP_URL && (
        <a
          href={BUSINESS_WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
          className="grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_5px_20px_rgba(37,211,102,0.4)] transition-all duration-300 hover:scale-110 hover:shadow-[0_5px_30px_rgba(37,211,102,0.65)]"
        >
          <FaWhatsapp size={30} />
        </a>
      )}

      {BUSINESS_PHONE_TEL && (
        <a
          href={BUSINESS_PHONE_TEL}
          aria-label="Call us"
          className="grid h-14 w-14 place-items-center rounded-full bg-[#D6A62C] text-black shadow-[0_5px_20px_rgba(214,166,44,0.4)] transition-all duration-300 hover:scale-110 hover:bg-[#F5D477] hover:shadow-[0_5px_30px_rgba(214,166,44,0.6)]"
        >
          <FaPhoneAlt size={23} />
        </a>
      )}
    </div>
  );
}