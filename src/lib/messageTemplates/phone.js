/*
 * WhatsApp click-to-chat (wa.me) needs the full international number without
 * "+" or leading zeros. Phones in the CRM come from two places:
 *
 *   - the chatbot, which stores WhatsApp's own international number, and
 *   - people typing them in (technicians, quick-created bookings), which are
 *     often local ("98470 00001", "050 111 0001").
 *
 * A local number is completed with the configured default country code. When
 * no code is configured the function refuses to guess and returns null, so
 * the UI disables "Open in WhatsApp" instead of opening a chat with a stranger.
 */
const MIN_INTERNATIONAL = 8;
const MAX_INTERNATIONAL = 15;

function valid(digits) {
  return digits.length >= MIN_INTERNATIONAL && digits.length <= MAX_INTERNATIONAL ? digits : null;
}

export function normalizeWhatsappNumber(phone, defaultCountryCode) {
  const raw = String(phone ?? '').trim();
  if (!raw) return null;
  let digits = raw.replace(/\D/g, '');
  if (!digits) return null;

  if (raw.startsWith('+')) return valid(digits.replace(/^0+/, ''));
  if (digits.startsWith('00')) return valid(digits.slice(2));
  // 11+ digits without a trunk zero is already international (971…, 91…).
  if (digits.length >= 11 && !digits.startsWith('0')) return valid(digits);

  const countryCode = String(defaultCountryCode ?? '').replace(/\D/g, '');
  if (!countryCode) return null;
  digits = digits.replace(/^0+/, '');
  if (digits.length < 6) return null;
  return valid(`${countryCode}${digits}`);
}

/** "+919847000001" for display in message text, or the raw value. */
export function displayPhone(phone, defaultCountryCode) {
  const normalized = normalizeWhatsappNumber(phone, defaultCountryCode);
  return normalized ? `+${normalized}` : String(phone ?? '').trim();
}
