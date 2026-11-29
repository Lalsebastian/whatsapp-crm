/*
 * Languages and the variables a template can use without the agent typing
 * them. Kept apart from the (large) catalog so the renderer, the Control
 * Centre editor and tests can import it cheaply.
 */

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'EN' },
  { code: 'ml', label: 'Malayalam', native: 'മലയാളം' },
  { code: 'hi', label: 'Hindi', native: 'हिंदी' },
];

export const LANGUAGE_CODES = LANGUAGES.map((language) => language.code);

export const AUDIENCES = {
  customer: { label: 'Customer' },
  partner: { label: 'Service partner' },
};

export const STAGES = [
  { key: 'booking', label: 'Booking' },
  { key: 'assignment', label: 'Expert assignment' },
  { key: 'dispatch', label: 'Dispatch' },
  { key: 'visit', label: 'Visit day' },
  { key: 'quotation', label: 'Quotation' },
  { key: 'completion', label: 'Completion & payment' },
  { key: 'changes', label: 'Reschedule & cancel' },
  { key: 'issues', label: 'Issues & warranty' },
  { key: 'quality', label: 'Quality' },
  { key: 'info', label: 'Rates & terms' },
];

/**
 * Filled from the order, the partner, the latest quotation and the messaging
 * settings. `partnerSafe` variables are the only auto variables allowed in
 * partner_safe templates (availability requests go to partners who have not
 * accepted the job, so they must not carry customer contact or address).
 */
export const AUTO_VARIABLES = [
  { key: 'customer_name', label: 'Customer name', sample: 'Anu', partnerSafe: false },
  { key: 'customer_phone', label: 'Customer phone', sample: '+919847012345', partnerSafe: false },
  { key: 'booking_ref', label: 'Booking ID', sample: 'BK-AC1001', partnerSafe: true },
  { key: 'service_name', label: 'Service', sample: 'AC Service & Repair', partnerSafe: true },
  { key: 'service_date', label: 'Visit date', sample: 'Sat, 30 Nov', partnerSafe: true },
  { key: 'service_time', label: 'Visit time', sample: '11:00 am', partnerSafe: true },
  { key: 'address', label: 'Full address', sample: 'Flat 4B, Olive Courtyard, Kakkanad, Kochi 682030', partnerSafe: false },
  { key: 'area', label: 'Area', sample: 'Kakkanad', partnerSafe: true },
  { key: 'maps_link', label: 'Google Maps link', sample: 'https://www.google.com/maps/search/?api=1&query=10.01,76.34', partnerSafe: false },
  { key: 'price', label: 'Order value', sample: '₹1,499', partnerSafe: true },
  { key: 'issue_notes', label: 'Customer issue notes', sample: 'AC not cooling', partnerSafe: false },
  { key: 'partner_name', label: 'Partner name', sample: 'Ravi K', partnerSafe: true },
  { key: 'partner_phone', label: 'Partner phone', sample: '+919847000001', partnerSafe: false },
  { key: 'brand', label: 'Brand name', sample: 'Joboy', partnerSafe: true },
  { key: 'support_phone', label: 'Support phone', sample: '+91 86066 22277', partnerSafe: true },
  { key: 'support_email', label: 'Support email', sample: 'help@joboy.in', partnerSafe: true },
  { key: 'visit_charge', label: 'Visit / inspection charge', sample: '₹199', partnerSafe: true },
  { key: 'rate_chart_link', label: 'Rate chart link', sample: 'https://joboy.in/rates/ac', partnerSafe: true },
  { key: 'rate_summary', label: 'Rate summary', sample: 'Service: ₹599 · Gas refill: from ₹2,500', partnerSafe: true },
  { key: 'terms_link', label: 'Terms & conditions link', sample: 'https://joboy.in/terms-conditions', partnerSafe: true },
  { key: 'cancellation_policy_link', label: 'Cancellation policy link', sample: 'https://joboy.in/cancellation-policy', partnerSafe: true },
  { key: 'quotation_items', label: 'Quotation items', sample: '• Gas refill — ₹2,500\n• Labour — ₹500', partnerSafe: false },
  { key: 'quotation_total', label: 'Quotation total', sample: '₹3,000', partnerSafe: false },
  { key: 'previous_quotation_total', label: 'Previous quotation total', sample: '₹3,400', partnerSafe: false },
  { key: 'quotation_valid_until', label: 'Quotation valid until', sample: 'Fri, 6 Dec', partnerSafe: false },
  { key: 'quotation_link', label: 'Quotation PDF link', sample: 'https://example.com/quote.pdf', partnerSafe: false },
  { key: 'quotation_version', label: 'Quotation version', sample: '2', partnerSafe: false },
];

export const AUTO_VARIABLE_KEYS = new Set(AUTO_VARIABLES.map((variable) => variable.key));
export const PARTNER_SAFE_KEYS = new Set(AUTO_VARIABLES.filter((variable) => variable.partnerSafe).map((variable) => variable.key));

/** Friendly stand-ins when a name is unknown, per audience and language. */
export const NAME_FALLBACKS = {
  customer: { en: 'there', ml: 'സുഹൃത്തേ', hi: 'जी' },
  partner: { en: 'Customer', ml: 'കസ്റ്റമർ', hi: 'ग्राहक' },
  partnerGreeting: { en: 'Partner', ml: 'പാർട്ണർ', hi: 'पार्टनर' },
};

export const DATE_LOCALES = { en: 'en-IN', ml: 'ml-IN', hi: 'hi-IN' };
