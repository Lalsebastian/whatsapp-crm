/*
 * "Attach links" in the composer: any customer message can carry the rate
 * chart, terms & conditions and cancellation policy as links (a full rate
 * chart is too long for a WhatsApp message).
 */
export const LINK_OPTIONS = [
  { key: 'rateChart', variable: 'rate_chart_link', label: { en: 'Rate chart', ml: 'റേറ്റ് ചാർട്ട്', hi: 'रेट चार्ट' } },
  { key: 'terms', variable: 'terms_link', label: { en: 'Terms & conditions', ml: 'നിബന്ധനകളും വ്യവസ്ഥകളും', hi: 'नियम और शर्तें' } },
  { key: 'cancellation', variable: 'cancellation_policy_link', label: { en: 'Cancellation policy', ml: 'റദ്ദാക്കൽ നയം', hi: 'कैंसलेशन पॉलिसी' } },
];

/** Link options that have a URL configured for this order. */
export function availableLinks(vars) {
  return LINK_OPTIONS.filter((option) => String(vars?.[option.variable] ?? '').trim());
}

const SIGN_OFF = /^\s*[–—-]\s+\S/;

/**
 * Inserts the selected links before the sign-off line ("– Team Joboy").
 * Links already present in the text, or not configured, are skipped.
 */
export function appendLinks(text, selected = {}, vars = {}, language = 'en') {
  const additions = LINK_OPTIONS
    .filter((option) => selected[option.key])
    .map((option) => ({ option, url: String(vars[option.variable] ?? '').trim() }))
    .filter(({ url }) => url && !text.includes(url))
    .map(({ option, url }) => `*${option.label[language] ?? option.label.en}:* ${url}`);
  if (!additions.length) return text;

  const lines = text.split('\n');
  let index = lines.length;
  for (let i = lines.length - 1; i > 0; i -= 1) {
    if (SIGN_OFF.test(lines[i])) {
      index = i;
      break;
    }
  }
  const before = lines.slice(0, index);
  const after = lines.slice(index);
  if (before.length && before[before.length - 1].trim()) before.push('');
  return [...before, ...additions, ...after].join('\n');
}
