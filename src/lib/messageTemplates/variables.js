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
  { key: 'customer_name', label: 'Customer name', source: "Customer's name (customers.name); when unknown: 'Customer' / ഉപഭോക്താവേ / ग्राहक after the greeting in customer messages, 'Customer' / Customer / ग्राहक in partner messages", sample: 'Anu', partnerSafe: false },
  { key: 'customer_phone', label: 'Customer phone', source: "Customer's WhatsApp number in international format (customers.phone)", sample: '+919847012345', partnerSafe: false },
  { key: 'booking_ref', label: 'Booking ID', source: 'Order reference (bookings.reference)', sample: 'BK-AC1001', partnerSafe: true },
  { key: 'service_name', label: 'Service', source: 'Service name (services.name)', sample: 'AC Service & Repair', partnerSafe: true },
  { key: 'service_date', label: 'Visit date', source: "Visit date (bookings.scheduled_date) as weekday, day and month, e.g. 'Sat, 30 Nov' (English format in English and Malayalam messages, Hindi names in Hindi)", sample: 'Sat, 30 Nov', partnerSafe: true },
  { key: 'service_time', label: 'Visit time', source: "Visit time (bookings.scheduled_time) in 12-hour format, e.g. '11:00 am'", sample: '11:00 am', partnerSafe: true },
  { key: 'address', label: 'Full address', source: 'Service address: label, address line, area, city, state and PIN code (properties)', sample: 'Flat 4B, Olive Courtyard, Kakkanad, Kochi 682030', partnerSafe: false },
  { key: 'area', label: 'Area', source: 'Area of the service address, or the city when no area is known (properties.area / properties.city)', sample: 'Kakkanad', partnerSafe: true },
  { key: 'maps_link', label: 'Google Maps link', source: 'Google Maps link to the exact pin (properties.latitude/longitude), or an address search', sample: 'https://www.google.com/maps/search/?api=1&query=10.01,76.34', partnerSafe: false },
  { key: 'price', label: 'Order value', source: 'Order value (bookings.price) in the business currency', sample: '₹1,499', partnerSafe: true },
  { key: 'issue_notes', label: 'Customer issue notes', source: "Customer's description of the problem (bookings.notes; never internal agent notes)", sample: 'AC not cooling', partnerSafe: false },
  { key: 'partner_name', label: 'Partner name', source: "Service partner's name (technicians.name): the assigned partner in customer messages, the recipient in partner messages", sample: 'Ravi K', partnerSafe: true },
  { key: 'partner_phone', label: 'Partner phone', source: "Service partner's phone in international format (technicians.phone)", sample: '+919847000001', partnerSafe: false },
  { key: 'brand', label: 'Brand name', source: 'Setting: brand name (Joboy)', sample: 'Joboy', partnerSafe: true },
  { key: 'support_phone', label: 'Support phone', source: 'Setting: support phone', sample: '+91 86066 22277', partnerSafe: true },
  { key: 'support_email', label: 'Support email', source: 'Setting: support email', sample: 'help@joboy.in', partnerSafe: true },
  { key: 'visit_charge', label: 'Visit / inspection charge', source: "Service's visit / inspection charge (services.visit_charge)", sample: '₹199', partnerSafe: true },
  { key: 'rate_chart_link', label: 'Rate chart link', source: "Service's rate chart link (services.rate_chart_url), else the general rate card link setting", sample: 'https://joboy.in/rates/ac', partnerSafe: true },
  { key: 'rate_summary', label: 'Rate summary', source: "Service's short rate summary, 3–5 lines (services.rate_summary)", sample: 'Service: ₹599 · Gas refill: from ₹2,500', partnerSafe: true },
  { key: 'terms_link', label: 'Terms & conditions link', source: 'Setting: terms & conditions link', sample: 'https://joboy.in/terms-conditions', partnerSafe: true },
  { key: 'cancellation_policy_link', label: 'Cancellation policy link', source: 'Setting: cancellation policy link', sample: 'https://joboy.in/cancellation-policy', partnerSafe: true },
  { key: 'quotation_items', label: 'Quotation items', source: "Latest quotation's lines, one per line as '• item × qty — amount', then discount and tax lines (crm_quotations.items)", sample: '• Gas refill — ₹2,500\n• Labour — ₹500', partnerSafe: false },
  { key: 'quotation_total', label: 'Quotation total', source: "Latest quotation's total including tax (crm_quotations.total)", sample: '₹3,000', partnerSafe: false },
  { key: 'previous_quotation_total', label: 'Previous quotation total', source: "Total of the quotation version before the latest one (crm_quotations.total)", sample: '₹3,400', partnerSafe: false },
  { key: 'quotation_valid_until', label: 'Quotation valid until', source: "Latest quotation's validity date (crm_quotations.valid_until), formatted like the visit date", sample: 'Fri, 6 Dec', partnerSafe: false },
  { key: 'quotation_link', label: 'Quotation PDF link', source: "Latest quotation's document link (crm_quotations.document_url)", sample: 'https://example.com/quote.pdf', partnerSafe: false },
  { key: 'quotation_version', label: 'Quotation version', source: 'Latest quotation version number (crm_quotations.version)', sample: '2', partnerSafe: false },
];

export const AUTO_VARIABLE_KEYS = new Set(AUTO_VARIABLES.map((variable) => variable.key));
export const PARTNER_SAFE_KEYS = new Set(AUTO_VARIABLES.filter((variable) => variable.partnerSafe).map((variable) => variable.key));

/** Friendly stand-ins when a name is unknown, per audience and language. */
export const NAME_FALLBACKS = {
  // Used after "Dear" / "പ്രിയ" / "प्रिय": "Dear Customer", "പ്രിയ ഉപഭോക്താവേ", "प्रिय ग्राहक".
  customer: { en: 'Customer', ml: 'ഉപഭോക്താവേ', hi: 'ग्राहक' },
  // Malayalam messages keep common English words in English (see catalog.js).
  partner: { en: 'Customer', ml: 'Customer', hi: 'ग्राहक' },
  partnerGreeting: { en: 'Partner', ml: 'Partner', hi: 'पार्टनर' },
};

// Malayalam messages show dates and times the English way (Mon, 30 Nov,
// 11:00 am), as Kerala businesses do; Hindi uses Hindi month and day names.
export const DATE_LOCALES = { en: 'en-IN', ml: 'en-IN', hi: 'hi-IN' };
