import { describe, it, expect } from 'vitest';
import { composeMessage, hasPlaceholder } from '@/lib/messageTemplates/compose';
import { envMessagingDefaults, getMessagingConfig } from '@/lib/messageTemplates/config';
import { appendLinks, availableLinks } from '@/lib/messageTemplates/links';
import { allowedVariables, buildTemplateContext, extractVariables, inputDefault, pickLanguage, renderTemplate, resolveBody, validateTemplate } from '@/lib/messageTemplates/render';

const money = (value) => `₹${value}`;
const CONFIG = { brand: 'Joboy', supportPhone: '+91 86066 22277', supportEmail: 'help@joboy.in', defaultCountryCode: '91', termsUrl: 'https://joboy.in/terms-conditions', cancellationPolicyUrl: '', rateCardUrl: '' };

const ORDER = {
  reference: 'BK-1',
  scheduled_date: '2026-11-30',
  scheduled_time: '09:30:00',
  price: 1499,
  notes: 'AC not cooling',
  service: { name: 'AC Repair', visit_charge: 199, rate_chart_url: 'https://joboy.in/rates/ac' },
  customer: { name: '', phone: '9847012345' },
  property: { address_line: 'Flat 4B', area: 'Kakkanad', city: 'Kochi', latitude: 10.01, longitude: 76.34 },
};

describe('renderTemplate', () => {
  it('fills variables, keeps missing required ones visible and reports them', () => {
    const result = renderTemplate('Hi {{name}}, ETA {{eta}}', { name: 'Anu' });
    expect(result.text).toBe('Hi Anu, ETA {{eta}}');
    expect(result.missing).toEqual(['eta']);
  });

  it('drops the whole line of an empty optional variable and collapses blank lines', () => {
    const body = 'Total: {{total}}\n\n*Pay online:* {{link?}}\n\nThanks';
    expect(renderTemplate(body, { total: '₹500' }).text).toBe('Total: ₹500\n\nThanks');
    expect(renderTemplate(body, { total: '₹500', link: 'https://pay' }).text).toContain('*Pay online:* https://pay');
  });

  it('uses a fallback when the value is empty', () => {
    expect(renderTemplate('{{partner_name|Our expert}} will start', {}).text).toBe('Our expert will start');
    expect(renderTemplate('{{partner_name|Our expert}} will start', { partner_name: 'Ravi' }).text).toBe('Ravi will start');
  });

  it('blocks variables outside the allow-list', () => {
    const result = renderTemplate('Call {{customer_phone}} in {{area}}', { customer_phone: '+91…', area: 'Kakkanad' }, { allowed: new Set(['area']) });
    expect(result.blocked).toEqual(['customer_phone']);
    expect(result.text).toContain('{{customer_phone}}');
  });

  it('extracts variable names once, in order', () => {
    expect(extractVariables('{{a}} {{b?}} {{a}} {{c|x}}')).toEqual(['a', 'b', 'c']);
  });
});

describe('languages', () => {
  it('maps stored customer preferences to a template language', () => {
    expect(pickLanguage('ml')).toBe('ml');
    expect(pickLanguage('hi')).toBe('hi');
    for (const value of ['en', 'manglish', 'hinglish', 'mixed', null, 'fr']) expect(pickLanguage(value)).toBe('en');
  });

  it('falls back to English when a translation is blank', () => {
    const template = { body: { en: 'Hello', ml: '  ', hi: 'नमस्ते' } };
    expect(resolveBody(template, 'ml')).toEqual({ language: 'en', body: 'Hello', fallback: true });
    expect(resolveBody(template, 'hi')).toEqual({ language: 'hi', body: 'नमस्ते', fallback: false });
  });
});

describe('buildTemplateContext', () => {
  it('builds order, partner, link and quotation variables', () => {
    const vars = buildTemplateContext(ORDER, {
      partner: { name: 'Ravi K', phone: '9847000001' },
      quotations: [{ version: 2, total: 3000, items: [{ description: 'Gas refill', qty: 1, unit_price: 2500 }, { description: 'Labour', qty: 1, unit_price: 500 }], valid_until: '2026-12-06' }, { version: 1, total: 3400, items: [] }],
      config: CONFIG,
      formatMoney: money,
    });
    expect(vars).toEqual(expect.objectContaining({
      customer_name: 'Customer',
      customer_phone: '+919847012345',
      booking_ref: 'BK-1',
      area: 'Kakkanad',
      address: 'Flat 4B, Kakkanad, Kochi',
      price: '₹1499',
      issue_notes: 'AC not cooling',
      partner_name: 'Ravi K',
      partner_phone: '+919847000001',
      visit_charge: '₹199',
      rate_chart_link: 'https://joboy.in/rates/ac',
      terms_link: 'https://joboy.in/terms-conditions',
      quotation_total: '₹3000',
      previous_quotation_total: '₹3400',
      quotation_version: '2',
      quotation_items: '• Gas refill — ₹2500\n• Labour — ₹500',
    }));
    expect(vars.maps_link).toContain('10.01,76.34');
    expect(vars.service_date).toBe(new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(2026, 10, 30)));
    expect(vars.service_time).toBe(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(2000, 0, 1, 9, 30)));
    expect(vars.cancellation_policy_link).toBeUndefined();
  });

  it('uses audience-specific name fallbacks and the general rate card', () => {
    const order = { ...ORDER, service: { name: 'Plumbing' } };
    expect(buildTemplateContext(order, { audience: 'partner', config: CONFIG, language: 'hi' })).toEqual(expect.objectContaining({ customer_name: 'ग्राहक', partner_name: 'पार्टनर' }));
    expect(buildTemplateContext(order, { config: { ...CONFIG, rateCardUrl: 'https://joboy.in/rates' } }).rate_chart_link).toBe('https://joboy.in/rates');
    expect(buildTemplateContext({ reference: 'X' }, { config: CONFIG })).toEqual(expect.objectContaining({ booking_ref: 'X', customer_name: 'Customer' }));
  });
});

describe('inputs and validation', () => {
  it('prefills inputs from order values, then localised defaults', () => {
    const vars = { price: '₹1,499' };
    expect(inputDefault({ prefill: 'quotation_total', prefillFallback: 'price' }, vars, 'en')).toBe('₹1,499');
    expect(inputDefault({ prefill: 'quotation_total' }, { quotation_total: '₹3,000' }, 'en')).toBe('₹3,000');
    expect(inputDefault({ default: { en: '15 minutes', ml: '15 മിനിറ്റ്' } }, {}, 'ml')).toBe('15 മിനിറ്റ്');
    expect(inputDefault({ default: '30' }, {}, 'hi')).toBe('30');
  });

  it('reports unknown variables, unclosed placeholders and unsafe partner messages', () => {
    const errors = validateTemplate({ key: 'custom.x', title: 'X', body: { en: 'Hi {{nope}} {{area', ml: '', hi: '' }, inputs: [] });
    expect(errors.join(' ')).toMatch(/not a known variable/);
    expect(errors.join(' ')).toMatch(/not closed/);
    const unsafe = validateTemplate({ key: 'custom.y', title: 'Y', scope: 'partner_safe', body: { en: 'Call {{customer_phone}}' }, inputs: [] });
    expect(unsafe.join(' ')).toMatch(/haven't accepted/);
    expect(validateTemplate({ key: 'Bad Key', title: '', body: { en: '' } })).toHaveLength(3);
    expect(allowedVariables({ scope: 'full' })).toBeNull();
  });
});

describe('composeMessage', () => {
  const template = {
    key: 'customer.test',
    audience: 'customer',
    inputs: [{ key: 'eta', label: 'ETA', required: true }],
    body: { en: 'Hi {{customer_name}}, arriving {{eta}}. Visit charge {{visit_charge}}.\n– Team {{brand}}', ml: '', hi: '' },
  };

  it('asks for fill-ins only for order values that are missing, and keeps them while typed', () => {
    const order = { ...ORDER, service: { name: 'AC Repair' } };
    const first = composeMessage({ template, order, config: CONFIG, formatMoney: money });
    expect(first.fillIns).toEqual(['visit_charge']);
    expect(first.missing).toEqual(['eta', 'visit_charge']);
    const typed = composeMessage({ template, order, config: CONFIG, formatMoney: money, values: { eta: '10 min', visit_charge: '₹99' } });
    expect(typed.fillIns).toEqual(['visit_charge']);
    expect(typed.missing).toEqual([]);
    expect(typed.text).toBe('Hi Customer, arriving 10 min. Visit charge ₹99.\n– Team Joboy');
  });

  it('attaches selected links before the sign-off for customer messages', () => {
    const message = composeMessage({ template, order: ORDER, config: CONFIG, formatMoney: money, values: { eta: 'soon' }, links: { rateChart: true, terms: true, cancellation: true } });
    expect(message.text).toBe('Hi Customer, arriving soon. Visit charge ₹199.\n\n*Rate chart:* https://joboy.in/rates/ac\n*Terms & conditions:* https://joboy.in/terms-conditions\n– Team Joboy');
    expect(message.usedLanguage).toBe('en');
    expect(composeMessage({ template, order: ORDER, config: CONFIG, language: 'ml', values: { eta: 'x' } }).fallback).toBe(true);
  });

  it('detects placeholders left in hand-edited text', () => {
    expect(hasPlaceholder('Hi {{eta}}')).toBe(true);
    expect(hasPlaceholder('Hi there')).toBe(false);
  });
});

describe('links', () => {
  it('adds localised link lines once and skips unconfigured ones', () => {
    const vars = { rate_chart_link: 'https://r', terms_link: 'https://t' };
    expect(availableLinks(vars).map((option) => option.key)).toEqual(['rateChart', 'terms']);
    expect(appendLinks('Hello\n– ടീം Joboy', { rateChart: true, cancellation: true }, vars, 'ml')).toBe('Hello\n\n*Rate chart:* https://r\n– ടീം Joboy');
    expect(appendLinks('See https://r\n– Team Joboy', { rateChart: true }, vars, 'en')).toBe('See https://r\n– Team Joboy');
    // The built-in multi-line signature keeps its blank line above it.
    expect(appendLinks('Body\n\nസ്നേഹപൂർവ്വം,\nTeam Joboy\n📞 Customer care: +91', { terms: true }, vars, 'ml'))
      .toBe('Body\n\n*Terms & conditions:* https://t\n\nസ്നേഹപൂർവ്വം,\nTeam Joboy\n📞 Customer care: +91');
    expect(appendLinks('Body\n\nWarm regards,\nTeam Joboy', { rateChart: true, terms: true }, vars, 'en'))
      .toBe('Body\n\n*Rate chart:* https://r\n*Terms & conditions:* https://t\n\nWarm regards,\nTeam Joboy');
    expect(appendLinks('No sign-off', { terms: true }, vars, 'hi')).toBe('No sign-off\n\n*नियम और शर्तें:* https://t');
  });
});

describe('messaging config', () => {
  it('lets settings rows override env defaults and ignores blanks', () => {
    const defaults = envMessagingDefaults({ VITE_SUPPORT_PHONE: '+971 4 000 0000' });
    expect(defaults).toEqual(expect.objectContaining({ brand: 'Joboy', supportPhone: '+971 4 000 0000', defaultCountryCode: '', termsUrl: 'https://joboy.in/terms-conditions' }));
    const config = getMessagingConfig([
      { key: 'default_country_code', value: '+91' },
      { key: 'support_email', value: '  ' },
      { key: 'rate_card_url', value: 'https://joboy.in/rates' },
    ], defaults);
    expect(config).toEqual(expect.objectContaining({ defaultCountryCode: '91', supportEmail: 'help@joboy.in', rateCardUrl: 'https://joboy.in/rates' }));
  });
});
