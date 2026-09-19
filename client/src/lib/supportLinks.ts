import { DEFAULT_SUPPORT_CONTACT, type SupportContact } from "@shared/support";

export { DEFAULT_SUPPORT_CONTACT } from "@shared/support";

// The contact itself comes from configuration (`useSupportContact`); this only
// wraps a message around it, so it takes the contact rather than reaching for a
// number of its own.
export function buildSupportLinks(name: string, suggestion: string, contact: SupportContact = DEFAULT_SUPPORT_CONTACT) {
  const message = `اقتراح تحسين جديد من أجزخانة\n\nالاسم: ${name || "مستخدم أجزخانة"}\nالاقتراح: ${suggestion}`;
  const encodedMessage = encodeURIComponent(message);

  return {
    message,
    whatsappUrl: `https://wa.me/${contact.phone}?text=${encodedMessage}`,
    emailUrl: `mailto:${contact.email}?subject=${encodeURIComponent("اقتراح تحسين لأجزخانة")}&body=${encodedMessage}`,
  };
}
