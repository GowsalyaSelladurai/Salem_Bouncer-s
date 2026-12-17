"use client";
 
import {
  BUSINESS_PHONE_DISPLAY,
  BUSINESS_PHONE_TEL,
  BUSINESS_WHATSAPP_URL,
} from "@/config/site";
import { CONTACT } from "@/data/mock";
import { FaEnvelope, FaPhoneAlt, FaWhatsapp } from "react-icons/fa";
 
export default function Footer() {
  return (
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
          <h3 className="mb-3 text-brand">Reach us</h3>
 
          <a
            href={`mailto:${CONTACT.email}`}
            className="mb-3 flex items-center gap-3 transition hover:text-brand"
          >
            <FaEnvelope size={16} />
            {CONTACT.email}
          </a>
 
          {BUSINESS_PHONE_TEL ? (
            <a
              href={BUSINESS_PHONE_TEL}
              className="mb-3 flex items-center gap-3 transition hover:text-brand"
            >
              <FaPhoneAlt size={16} />
              {BUSINESS_PHONE_DISPLAY}
            </a>
          ) : (
            <p className="mb-3 flex items-center gap-3 text-stone-500">
              <FaPhoneAlt size={16} />
              Phone number coming soon
            </p>
          )}

          {BUSINESS_WHATSAPP_URL && (
            <a
              href={BUSINESS_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-3 flex items-center gap-3 text-green-500 transition hover:text-green-400"
            >
              <FaWhatsapp size={19} />
              WhatsApp Us
            </a>
          )}
 
          <p>Instagram · Google Reviews</p>
        </div>
      </div>
 
      <p className="mx-auto mt-6 max-w-6xl px-4 text-xs">
        © Salem Bouncers · UI prototype with dummy data · Client, VIP and event photos are published only with permission.
      </p>
    </footer>
  );
}