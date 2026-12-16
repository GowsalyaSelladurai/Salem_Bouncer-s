import { parsePhoneNumberFromString } from "libphonenumber-js/max";

export interface EnquiryEmailData {
  referenceNumber: string;
  fullName: string;
  normalizedPhone: string;
  email: string | null;
  message: string | null;
  submittedAt: Date;
}

export interface BuiltEmail {
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatPhone(e164: string): string {
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164;
}

function formatSubmittedAt(date: Date): string {
  return `${new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date)} IST`;
}

/**
 * The subject contains ONLY the reference number (never customer-supplied text), which also
 * rules out header-injection through names or messages. Every customer value in the HTML body
 * is escaped.
 */
export function buildEnquiryEmail(data: EnquiryEmailData, businessName: string): BuiltEmail {
  const phone = formatPhone(data.normalizedPhone);
  const submitted = formatSubmittedAt(data.submittedAt);
  const subject = `New website enquiry ${data.referenceNumber}`;

  const text = [
    `New enquiry received on the ${businessName} website`,
    "",
    `Reference:  ${data.referenceNumber}`,
    `Received:   ${submitted}`,
    `Name:       ${data.fullName}`,
    `Mobile:     ${phone}`,
    `Email:      ${data.email ?? "Not provided"}`,
    "",
    "Message:",
    data.message ?? "Not provided",
    "",
    data.email ? "You can reply to this email to reach the customer directly." : "No email was provided: please call the customer.",
  ].join("\n");

  const row = (label: string, valueHtml: string) =>
    `<tr><td style="padding:8px 14px 8px 0;color:#6b6252;font-size:13px;white-space:nowrap;vertical-align:top;">${label}</td>` +
    `<td style="padding:8px 0;color:#171411;font-size:15px;vertical-align:top;">${valueHtml}</td></tr>`;

  const emailHtml = data.email
    ? `<a href="mailto:${escapeHtml(data.email)}" style="color:#8f630a;">${escapeHtml(data.email)}</a>`
    : '<span style="color:#8a8170;">Not provided</span>';

  const messageHtml = data.message
    ? `<div style="white-space:pre-wrap;">${escapeHtml(data.message)}</div>`
    : '<span style="color:#8a8170;">Not provided</span>';

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f5f1e8;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e6d8bd;border-radius:12px;">
      <tr><td style="background:#080706;color:#e6b325;padding:16px 22px;border-radius:12px 12px 0 0;font-size:16px;font-weight:bold;">
        ${escapeHtml(businessName)} – New enquiry
      </td></tr>
      <tr><td style="padding:20px 22px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
          ${row("Reference", `<strong>${escapeHtml(data.referenceNumber)}</strong>`)}
          ${row("Received", escapeHtml(submitted))}
          ${row("Name", escapeHtml(data.fullName))}
          ${row("Mobile", `<a href="tel:${escapeHtml(data.normalizedPhone)}" style="color:#8f630a;">${escapeHtml(phone)}</a>`)}
          ${row("Email", emailHtml)}
          ${row("Message", messageHtml)}
        </table>
        <p style="margin:18px 0 0;color:#6b6252;font-size:12px;">
          ${data.email ? "Reply to this email to reach the customer directly." : "No email was provided – please call the customer."}
        </p>
      </td></tr>
    </table>
  </body>
</html>`;

  return { subject, text, html, replyTo: data.email ?? undefined };
}
