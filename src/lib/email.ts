import { Resend } from "resend";
import { SITE_CONFIG, getSiteUrl } from "./site-config";

const resendApiKey = process.env.RESEND_API_KEY?.trim();
const fromEmail =
  process.env.RESEND_FROM_EMAIL?.trim() || `${SITE_CONFIG.brandName} <${SITE_CONFIG.email}>`;
const businessEmail = process.env.BUSINESS_NOTIFICATION_EMAIL?.trim() || SITE_CONFIG.email;

const resend = resendApiKey ? new Resend(resendApiKey) : null;

export async function sendEmail(options: {
  to: string | string[];
  subject: string;
  html: string;
}): Promise<{ skipped: boolean; id?: string; error?: string }> {
  if (!resend) {
    return { skipped: true };
  }
  try {
    const res = await resend.emails.send({
      from: fromEmail,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
    if (res.error) {
      return { skipped: false, error: res.error.message };
    }
    return { skipped: false, id: res.data?.id };
  } catch (err) {
    return {
      skipped: false,
      error: err instanceof Error ? err.message : "Email send failed",
    };
  }
}

export async function sendBookingEmails(params: {
  bookingRef: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  addressArea: string;
  itemName: string;
  preferredDate?: string | null;
  timeSlot?: string | null;
  requestType: string;
  notes?: string | null;
}) {
  const siteUrl = getSiteUrl();
  const customerHtml = `
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#1C2321;line-height:1.6;">
      <h2 style="color:#C84B31;">Booking Received — ${params.bookingRef}</h2>
      <p>Hello ${params.customerName},</p>
      <p>Thank you for choosing <strong>${SITE_CONFIG.brandName}</strong> (“${SITE_CONFIG.slogan}”). We have received your ${params.requestType.replace("_", " ")} request for <strong>${params.itemName}</strong>.</p>
      <div style="background:#FAF7F2;padding:16px;border-radius:12px;border:1px solid #E6DFD5;">
        <p style="margin:4px 0;"><strong>Reference:</strong> ${params.bookingRef}</p>
        <p style="margin:4px 0;"><strong>Service / Product:</strong> ${params.itemName}</p>
        <p style="margin:4px 0;"><strong>Area:</strong> ${params.addressArea}</p>
        ${params.preferredDate ? `<p style="margin:4px 0;"><strong>Preferred Date:</strong> ${params.preferredDate} ${params.timeSlot || ""}</p>` : ""}
      </div>
      <p>Our Lapzone service desk will call you on <strong>${params.phone}</strong> shortly to confirm the slot.</p>
      ${siteUrl ? `<p><a href="${siteUrl}/account">View your bookings online</a></p>` : ""}
      <p style="font-size:12px;color:#666;">${SITE_CONFIG.brandName} • ${SITE_CONFIG.address} • ${SITE_CONFIG.phoneDisplay}</p>
    </div>
  `;

  const businessHtml = `
    <div style="font-family:sans-serif;max-width:560px;color:#1C2321;">
      <h3>New ${params.requestType} (${params.bookingRef})</h3>
      <p><strong>Customer:</strong> ${params.customerName} (${params.phone}, ${params.customerEmail})</p>
      <p><strong>Item:</strong> ${params.itemName}</p>
      <p><strong>Address / Area:</strong> ${params.addressArea}</p>
      <p><strong>Preferred Slot:</strong> ${params.preferredDate || "Flexible"} ${params.timeSlot || ""}</p>
      ${params.notes ? `<p><strong>Notes:</strong> ${params.notes}</p>` : ""}
    </div>
  `;

  await Promise.all([
    sendEmail({
      to: params.customerEmail,
      subject: `Booking confirmation ${params.bookingRef} — ${SITE_CONFIG.brandName}`,
      html: customerHtml,
    }),
    sendEmail({
      to: businessEmail,
      subject: `[${params.bookingRef}] New ${params.requestType} from ${params.customerName}`,
      html: businessHtml,
    }),
  ]);
}

export async function sendTicketEmails(params: {
  ticketRef: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  ticketType: string;
}) {
  const siteUrl = getSiteUrl();
  const trackLink = siteUrl ? `${siteUrl}/support?ref=${encodeURIComponent(params.ticketRef)}` : "";

  await Promise.all([
    sendEmail({
      to: params.customerEmail,
      subject: `Support Ticket ${params.ticketRef} Received — ${SITE_CONFIG.brandName}`,
      html: `
        <div style="font-family:sans-serif;max-width:560px;color:#1C2321;line-height:1.6;">
          <h2 style="color:#C84B31;">Ticket Received — ${params.ticketRef}</h2>
          <p>Hello ${params.customerName},</p>
          <p>We have logged your ${params.ticketType.replace("_", " ")} under reference <strong>${params.ticketRef}</strong>.</p>
          <p><strong>Subject:</strong> ${params.subject}</p>
          <p>Our customer care desk typically responds within 4 business hours.</p>
          ${trackLink ? `<p><a href="${trackLink}">Track status & reply</a></p>` : ""}
        </div>
      `,
    }),
    sendEmail({
      to: businessEmail,
      subject: `[${params.ticketRef}] New support ticket: ${params.subject}`,
      html: `<p>New ticket <strong>${params.ticketRef}</strong> from ${params.customerName} (${params.customerEmail}) — ${params.subject}</p>`,
    }),
  ]);
}

export async function sendBackInStockEmails(params: {
  productName: string;
  productSlug: string;
  priceInr: number;
  recipients: string[];
}) {
  if (params.recipients.length === 0) return { sentCount: 0, skipped: !resend };
  const siteUrl = getSiteUrl();
  const productLink = siteUrl ? `${siteUrl}/products/${params.productSlug}` : `/products/${params.productSlug}`;

  const results = await Promise.all(
    params.recipients.map((email) =>
      sendEmail({
        to: email,
        subject: `Back in stock: ${params.productName} — ${SITE_CONFIG.brandName}`,
        html: `
          <div style="font-family:sans-serif;max-width:560px;color:#1C2321;line-height:1.6;">
            <h2 style="color:#2D6A4F;">Good news — it's back in stock!</h2>
            <p><strong>${params.productName}</strong> (₹${params.priceInr.toLocaleString("en-IN")}) is now available for dispatch across Chennai.</p>
            <p><a href="${productLink}" style="display:inline-block;padding:10px 18px;background:#C84B31;color:#fff;text-decoration:none;border-radius:8px;">View product</a></p>
          </div>
        `,
      })
    )
  );
  return {
    sentCount: results.filter((r) => !r.skipped && !r.error).length,
    skipped: !resend,
  };
}
