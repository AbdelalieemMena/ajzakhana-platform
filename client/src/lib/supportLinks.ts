import { SUPPORT_EMAIL, SUPPORT_PHONE } from "@shared/support";

export { SUPPORT_EMAIL, SUPPORT_PHONE } from "@shared/support";

export function buildSupportLinks(name: string, suggestion: string) {
  const message = `اقتراح تحسين جديد من أجزخانة\n\nالاسم: ${name || "مستخدم أجزخانة"}\nالاقتراح: ${suggestion}`;
  const encodedMessage = encodeURIComponent(message);

  return {
    message,
    whatsappUrl: `https://wa.me/${SUPPORT_PHONE}?text=${encodedMessage}`,
    emailUrl: `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("اقتراح تحسين لأجزخانة")}&body=${encodedMessage}`,
  };
}
