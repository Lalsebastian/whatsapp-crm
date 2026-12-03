/*
 * "Attach links" in the composer: any customer message can carry the rate
 * chart, terms & conditions and cancellation policy as links (a full rate
 * chart is too long for a WhatsApp message).
 */
export const LINK_OPTIONS = [
  { key: 'rateChart', variable: 'rate_chart_link', label: { en: 'Rate chart', ml: 'Rate chart', hi: 'रेट चार्ट' } },
  { key: 'terms', variable: 'terms_link', label: { en: 'Terms & conditions', ml: 'Terms & conditions', hi: 'नियम और शर्तें' } },
  { key: 'cancellation', variable: 'cancellation_policy_link', label: { en: 'Cancellation policy', ml: 'Cancellation policy', hi: 'कैंसलेशन पॉलिसी' } },
];

/** Link options that have a URL configured for this order. */
export function availableLinks(vars) {
  return LINK_OPTIONS.filter((option) => String(vars?.[option.variable] ?? '').trim());
}

// A closing line such as "Warm regards," / "സ്നേഹപൂർവ്വം," / "सादर," (the built-in
// signature), or an older one-line "– Team Joboy" sign-off.
const CLOSING = /^\s*(?:warm regards|kind regards|best regards|regards|thank you|thanks|സ്നേഹപൂർവ്വം|ആശംസകളോടെ|सादर|धन्यवाद)\s*,\s*$/i;
const DASH_SIGN_OFF = /^\s*[–—-]\s+\S/;

/**
 * Inserts the selected links before the signature ("Warm regards, …" or
 * "– Team Joboy"). Links already present in the text, or not configured,
 * are skipped.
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
  let closing = false;
  for (let i = lines.length - 1; i > 0; i -= 1) {
    if (CLOSING.test(lines[i])) {
      index = i;
      closing = true;
      break;
    }
    if (DASH_SIGN_OFF.test(lines[i])) {
      index = i;
      break;
    }
  }
  const before = lines.slice(0, index);
  const after = lines.slice(index);
  if (before.length && before[before.length - 1].trim()) before.push('');
  // A multi-line signature keeps its blank line above it.
  return [...before, ...additions, ...(closing ? [''] : []), ...after].join('\n');
}
