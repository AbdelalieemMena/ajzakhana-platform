// The support contact is configured in the database (kind "contact" in
// `business_payment_methods`) and edited from the admin panel. These defaults
// are the last resort only: the contact route has to survive the very outage
// that makes it worth showing — AC-01 offers it when the entitlement check or
// the plans page has already failed — so a database read can never be the only
// way to reach a human.
export const DEFAULT_SUPPORT_PHONE = "201154061733";
export const DEFAULT_SUPPORT_EMAIL = "abmena333@gmail.com";

export type SupportContact = {
  phone: string;
  email: string;
  whatsappUrl: string;
  telUrl: string;
  displayPhone: string;
};

// Stored in the international form WhatsApp needs ("201154061733"); Egyptian
// readers expect the local form ("01154061733") on screen.
export function toLocalPhone(international: string) {
  const digits = international.replace(/\D/g, "");
  if (digits.startsWith("20") && digits.length > 10) return `0${digits.slice(2)}`;
  return digits;
}

export function buildSupportContact(input?: { phone?: string | null; email?: string | null }): SupportContact {
  const phone = input?.phone?.replace(/\D/g, "") || DEFAULT_SUPPORT_PHONE;
  const email = input?.email?.trim() || DEFAULT_SUPPORT_EMAIL;
  return {
    phone,
    email,
    whatsappUrl: `https://wa.me/${phone}`,
    telUrl: `tel:+${phone}`,
    displayPhone: toLocalPhone(phone),
  };
}

export const DEFAULT_SUPPORT_CONTACT = buildSupportContact();
