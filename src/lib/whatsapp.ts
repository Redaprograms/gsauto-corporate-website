/** Build a wa.me deep link with a pre-filled message. `number` in E.164 (+86…). */
export function whatsappLink(number: string, message?: string): string {
  const digits = number.replace(/[^\d]/g, "");
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
