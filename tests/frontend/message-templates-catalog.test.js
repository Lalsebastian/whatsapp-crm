import { describe, it, expect } from 'vitest';
import { CUSTOMER_TEMPLATES, PARTNER_TEMPLATES, SAMPLE_BOOKING, SAMPLE_PARTNER, SAMPLE_QUOTATIONS, SIGN_OFF, SYSTEM_TEMPLATES } from '@/lib/messageTemplates/catalog';
import { composeMessage } from '@/lib/messageTemplates/compose';
import { extractVariables, validateTemplate } from '@/lib/messageTemplates/render';
import { AUTO_VARIABLE_KEYS, LANGUAGE_CODES, PARTNER_SAFE_KEYS, STAGES } from '@/lib/messageTemplates/variables';
import { BOOKING_STATUS } from '@/lib/status';

const CONFIG = {
  brand: 'Joboy',
  supportPhone: '+91 86066 22277',
  supportEmail: 'help@joboy.in',
  defaultCountryCode: '91',
  termsUrl: 'https://joboy.in/terms-conditions',
  cancellationPolicyUrl: 'https://joboy.in/cancellation-policy',
  rateCardUrl: 'https://joboy.in/rates',
};
const STAGE_KEYS = new Set(STAGES.map((stage) => stage.key));
const STATUSES = new Set(Object.keys(BOOKING_STATUS));
const QUOTATION_STATUSES = new Set(['none', 'draft', 'sent', 'approved', 'declined', 'expired']);

describe('built-in order message templates', () => {
  it('ships 31 customer and 19 service-partner templates with unique keys', () => {
    expect(CUSTOMER_TEMPLATES).toHaveLength(31);
    expect(PARTNER_TEMPLATES).toHaveLength(19);
    const keys = SYSTEM_TEMPLATES.map((template) => template.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const template of CUSTOMER_TEMPLATES) expect(template.key).toMatch(/^customer\.[a-z_]+$/);
    for (const template of PARTNER_TEMPLATES) expect(template.key).toMatch(/^partner\.[a-z_]+$/);
  });

  it('covers the scenarios Joboy operations asked for', () => {
    const keys = new Set(SYSTEM_TEMPLATES.map((template) => template.key));
    for (const key of [
      'customer.booking_confirmed', 'customer.partner_assigned', 'customer.partner_on_the_way', 'customer.partner_running_late',
      'customer.quotation_booking_confirmed', 'customer.quotation_shared', 'customer.quotation_approved',
      'customer.rate_chart', 'customer.terms_and_conditions', 'customer.job_completed_payment', 'customer.feedback_request',
      'partner.availability_request', 'partner.job_assigned', 'partner.quotation_needed', 'partner.job_cancelled',
    ]) {
      expect(keys.has(key), key).toBe(true);
    }
  });

  it.each(SYSTEM_TEMPLATES.map((template) => [template.key, template]))('%s is valid in English, Malayalam and Hindi', (_key, template) => {
    expect(validateTemplate(template)).toEqual([]);
    expect(STAGE_KEYS.has(template.stage)).toBe(true);
    for (const status of template.statuses) expect(STATUSES.has(status), status).toBe(true);
    for (const status of template.quotationStatuses ?? []) expect(QUOTATION_STATUSES.has(status), status).toBe(true);

    const english = extractVariables(template.body.en).sort();
    const inputKeys = new Set(template.inputs.map((input) => input.key));
    for (const language of LANGUAGE_CODES) {
      expect(template.body[language]?.trim(), language).toBeTruthy();
      // Every translation uses exactly the same variables as the English copy.
      expect(extractVariables(template.body[language]).sort(), language).toEqual(english);
    }
    for (const name of english) expect(AUTO_VARIABLE_KEYS.has(name) || inputKeys.has(name), name).toBe(true);
    if (template.scope === 'partner_safe') {
      for (const name of english) expect(PARTNER_SAFE_KEYS.has(name) || inputKeys.has(name), `${name} leaks customer data`).toBe(true);
    }
  });

  it('follows the house style: subject line, formal greeting and signature in every language', () => {
    const greeting = {
      customer: { en: 'Dear {{customer_name}},', ml: 'പ്രിയ {{customer_name}},', hi: 'प्रिय {{customer_name}},' },
      partner: { en: 'Dear {{partner_name}},', ml: 'പ്രിയ {{partner_name}},', hi: 'प्रिय {{partner_name}},' },
    };
    for (const template of SYSTEM_TEMPLATES) {
      for (const language of LANGUAGE_CODES) {
        const body = template.body[language];
        const lines = body.split('\n');
        expect(lines[0], `${template.key} ${language} subject`).toMatch(/^\*[^*]+\*/);
        expect(lines[2], `${template.key} ${language} greeting`).toBe(greeting[template.audience][language]);
        expect(body.endsWith(`\n\n${SIGN_OFF[template.audience][language]}`), `${template.key} ${language} signature`).toBe(true);
      }
    }
  });

  it('keeps Malayalam word endings off English values', () => {
    // e.g. "{{service_name}} നായി" renders as "AC Repair നായി". Values must sit on
    // labelled lines, in brackets or before a separate word.
    const glued = /\{\{[a-z0-9_?|]+\}\}\s?(?:ന്|ൽ|ലെ|ന്റെ|നായി|നുള്ള|ക്ക്|നെ|ലേക്ക്)(?=[\s.,;:)]|$)/mu;
    for (const template of SYSTEM_TEMPLATES) expect(template.body.ml, template.key).not.toMatch(glued);
  });

  it('renders every template for a sample order without leftover placeholders', () => {
    for (const template of SYSTEM_TEMPLATES) {
      for (const language of LANGUAGE_CODES) {
        const values = Object.fromEntries(template.inputs.map((input) => [input.key, input.placeholder]));
        const message = composeMessage({ template, order: SAMPLE_BOOKING, partner: SAMPLE_PARTNER, quotations: SAMPLE_QUOTATIONS, config: CONFIG, language, values });
        expect(message.missing, `${template.key} ${language}`).toEqual([]);
        expect(message.blocked, `${template.key} ${language}`).toEqual([]);
        expect(message.text).not.toMatch(/\{\{/);
        expect(message.text.length).toBeLessThan(4096);
      }
    }
  });

  it('never puts customer contact details in partner-safe messages', () => {
    const safe = PARTNER_TEMPLATES.filter((template) => template.scope === 'partner_safe');
    expect(safe.map((template) => template.key)).toEqual(expect.arrayContaining(['partner.availability_request', 'partner.urgent_job_request']));
    expect(SYSTEM_TEMPLATES.find((template) => template.key === 'partner.availability_request').body.en).toContain('{{area}}');
    for (const template of safe) {
      const message = composeMessage({ template, order: SAMPLE_BOOKING, partner: SAMPLE_PARTNER, config: CONFIG, values: { reply_within: '15 minutes' } });
      expect(message.text).not.toContain(SAMPLE_BOOKING.customer.name);
      expect(message.text).not.toContain('9847012345');
      expect(message.text).not.toContain('Olive Courtyard');
      if (template.key.endsWith('availability_request') || template.key.endsWith('job_request')) expect(message.text).toContain(SAMPLE_BOOKING.property.area);
    }
  });
});
