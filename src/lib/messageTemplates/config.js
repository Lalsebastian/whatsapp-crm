/*
 * Contact details and links that message templates insert ({{support_phone}},
 * {{terms_link}} …). The owner edits them in Control Centre ▸ Templates
 * (crm_message_settings); VITE_* variables are the fallback for environments
 * where that table is not installed yet.
 *
 * Pure: callers pass the settings rows and, optionally, the env object, so
 * tests never depend on the developer's .env.local.
 */

/** Editable settings, in display order. `field` is the config property. */
export const MESSAGING_SETTINGS = [
  { key: 'brand_name', field: 'brand', label: 'Brand name', placeholder: 'Joboy' },
  { key: 'support_phone', field: 'supportPhone', label: 'Support phone', placeholder: '+91 86066 22277' },
  { key: 'support_email', field: 'supportEmail', label: 'Support email', placeholder: 'help@joboy.in' },
  {
    key: 'default_country_code',
    field: 'defaultCountryCode',
    label: 'Default country code',
    placeholder: '91',
    hint: 'Added to local 10-digit numbers before opening WhatsApp. Leave empty to require full international numbers.',
  },
  {
    key: 'rate_card_url',
    field: 'rateCardUrl',
    label: 'General rate card link',
    placeholder: 'https://joboy.in/rates',
    hint: 'Used when a service has no rate chart link of its own.',
  },
  { key: 'terms_url', field: 'termsUrl', label: 'Terms & conditions link', placeholder: 'https://joboy.in/terms-conditions' },
  {
    key: 'cancellation_policy_url',
    field: 'cancellationPolicyUrl',
    label: 'Cancellation policy link',
    placeholder: 'https://joboy.in/cancellation-policy',
  },
];

function digits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

/** Defaults from VITE_* variables, falling back to Joboy's public details. */
export function envMessagingDefaults(env = import.meta.env ?? {}) {
  return {
    brand: env.VITE_BRAND_NAME || 'Joboy',
    supportPhone: env.VITE_SUPPORT_PHONE || '+91 86066 22277',
    supportEmail: env.VITE_SUPPORT_EMAIL || 'help@joboy.in',
    // Never guessed: without a configured code, local numbers cannot be opened
    // in WhatsApp (Copy still works).
    defaultCountryCode: digits(env.VITE_DEFAULT_COUNTRY_CODE),
    rateCardUrl: env.VITE_RATE_CARD_URL || '',
    termsUrl: env.VITE_TERMS_URL || 'https://joboy.in/terms-conditions',
    cancellationPolicyUrl: env.VITE_CANCELLATION_POLICY_URL || 'https://joboy.in/cancellation-policy',
  };
}

/**
 * Settings rows override the defaults; a blank value means "use the default".
 */
export function getMessagingConfig(settingsRows = [], defaults = envMessagingDefaults()) {
  const config = { ...defaults };
  const byKey = new Map((settingsRows ?? []).map((row) => [row.key, row.value]));
  for (const setting of MESSAGING_SETTINGS) {
    const value = String(byKey.get(setting.key) ?? '').trim();
    if (value) config[setting.field] = setting.field === 'defaultCountryCode' ? digits(value) : value;
  }
  return config;
}

export function isHttpUrl(value) {
  return /^https?:\/\/\S+$/i.test(String(value ?? '').trim());
}
