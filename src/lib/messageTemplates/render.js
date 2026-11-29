import { parseISO, isValid } from 'date-fns';
import { formatCurrency } from '@/lib/utils';
import { formatServiceAddress, mapsUrl } from '@/lib/location';
import { formatQuotationItems, latestQuotation, previousQuotation } from '@/lib/quotations';
import { displayPhone } from '@/lib/messageTemplates/phone';
import {
  AUTO_VARIABLE_KEYS,
  DATE_LOCALES,
  LANGUAGE_CODES,
  NAME_FALLBACKS,
  PARTNER_SAFE_KEYS,
} from '@/lib/messageTemplates/variables';

/*
 * Template rendering.
 *
 *   {{name}}           required: reported as missing when empty
 *   {{name?}}          optional: the whole line is dropped when empty
 *   {{name|fallback}}  uses the fallback text when empty
 */
const PLACEHOLDER = /\{\{\s*([a-z0-9_]+)\s*(\?)?\s*(?:\|([^}]*))?\}\}/gi;
const MAX_MESSAGE_LENGTH = 4096;

export function pickLanguage(preferred) {
  const value = String(preferred ?? '').trim().toLowerCase();
  if (value === 'ml' || value === 'malayalam') return 'ml';
  if (value === 'hi' || value === 'hindi') return 'hi';
  // en, manglish, hinglish, mixed and unknown read best in English.
  return 'en';
}

/** The body for `language`, falling back to English when it is blank. */
export function resolveBody(template, language) {
  const body = template?.body ?? {};
  const requested = LANGUAGE_CODES.includes(language) ? language : 'en';
  if (String(body[requested] ?? '').trim()) return { language: requested, body: body[requested], fallback: false };
  return { language: 'en', body: body.en ?? '', fallback: requested !== 'en' };
}

export function extractVariables(body) {
  const names = [];
  for (const match of String(body ?? '').matchAll(PLACEHOLDER)) {
    const name = match[1].toLowerCase();
    if (!names.includes(name)) names.push(name);
  }
  return names;
}

/** Variables a template may use, or null when any variable is allowed. */
export function allowedVariables(template) {
  if (template?.scope !== 'partner_safe') return null;
  return new Set([...PARTNER_SAFE_KEYS, ...(template.inputs ?? []).map((input) => input.key)]);
}

function filled(value) {
  return value !== undefined && value !== null && String(value).trim() !== '';
}

export function renderTemplate(body, vars = {}, { allowed = null } = {}) {
  const missing = [];
  const blocked = [];
  const lines = [];
  for (const line of String(body ?? '').split('\n')) {
    let drop = false;
    const text = line.replace(PLACEHOLDER, (whole, rawName, optional, fallback) => {
      const name = rawName.toLowerCase();
      if (allowed && !allowed.has(name)) {
        if (!blocked.includes(name)) blocked.push(name);
        return whole;
      }
      const value = vars[name];
      if (filled(value)) return String(value);
      if (fallback !== undefined && fallback.trim()) return fallback.trim();
      if (optional) {
        drop = true;
        return '';
      }
      if (!missing.includes(name)) missing.push(name);
      return whole;
    });
    if (!drop) lines.push(text.replace(/\s+$/, ''));
  }
  const text = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return { text, missing, blocked };
}

function formatVisitDate(value, language) {
  if (!value) return '';
  const date = typeof value === 'string' ? parseISO(value) : new Date(value);
  if (!isValid(date)) return '';
  return new Intl.DateTimeFormat(DATE_LOCALES[language] ?? 'en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).format(date);
}

function formatVisitTime(value, language) {
  const match = String(value ?? '').match(/^(\d{1,2}):(\d{2})/);
  if (!match) return '';
  const date = new Date(2000, 0, 1, Number(match[1]), Number(match[2]));
  return new Intl.DateTimeFormat(DATE_LOCALES[language] ?? 'en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).format(date);
}

function money(value, formatMoney) {
  if (value === null || value === undefined || value === '') return '';
  const n = Number(value);
  return Number.isFinite(n) ? formatMoney(n) : '';
}

/**
 * Auto variables for one order and one recipient.
 *
 * `audience` picks the name fallback ("Hi there" for customers; "Customer"
 * inside partner messages). `partner` is the assigned partner for customer
 * messages, or the partner being messaged for partner messages.
 */
export function buildTemplateContext(booking, {
  audience = 'customer',
  partner = null,
  quotations = [],
  config = {},
  language = 'en',
  formatMoney = formatCurrency,
} = {}) {
  const service = booking?.service ?? {};
  const property = booking?.property ?? null;
  const customer = booking?.customer ?? {};
  const latest = latestQuotation(quotations);
  const previous = previousQuotation(quotations);
  const customerFallback = (audience === 'partner' ? NAME_FALLBACKS.partner : NAME_FALLBACKS.customer)[language] ?? 'there';
  const countryCode = config.defaultCountryCode;

  const vars = {
    customer_name: String(customer.name ?? '').trim() || customerFallback,
    customer_phone: customer.phone ? displayPhone(customer.phone, countryCode) : '',
    booking_ref: booking?.reference ?? '',
    service_name: service.name ?? '',
    service_date: formatVisitDate(booking?.scheduled_date, language),
    service_time: formatVisitTime(booking?.scheduled_time, language),
    address: formatServiceAddress(property) ?? '',
    area: property?.area || property?.city || '',
    maps_link: mapsUrl(property) ?? '',
    price: money(booking?.price, formatMoney),
    issue_notes: String(booking?.notes ?? '').trim(),
    partner_name: String(partner?.name ?? '').trim() || (audience === 'partner' ? NAME_FALLBACKS.partnerGreeting[language] ?? '' : ''),
    partner_phone: partner?.phone ? displayPhone(partner.phone, countryCode) : '',
    brand: config.brand ?? '',
    support_phone: config.supportPhone ?? '',
    support_email: config.supportEmail ?? '',
    visit_charge: money(service.visit_charge, formatMoney),
    rate_chart_link: service.rate_chart_url || config.rateCardUrl || '',
    rate_summary: String(service.rate_summary ?? '').trim(),
    terms_link: config.termsUrl ?? '',
    cancellation_policy_link: config.cancellationPolicyUrl ?? '',
    quotation_items: latest
      ? formatQuotationItems(latest.items, formatMoney, { discount: latest.discount, taxPercent: latest.tax_percent, taxAmount: latest.tax_amount, language })
      : '',
    quotation_total: latest ? money(latest.total, formatMoney) : '',
    previous_quotation_total: previous ? money(previous.total, formatMoney) : '',
    quotation_valid_until: latest?.valid_until ? formatVisitDate(latest.valid_until, language) : '',
    quotation_link: latest?.document_url ?? '',
    quotation_version: latest?.version ? String(latest.version) : '',
  };
  return Object.fromEntries(Object.entries(vars).filter(([, value]) => filled(value)));
}

const TEMPLATE_KEY = /^[a-z0-9][a-z0-9_.]{1,63}$/;
const META_NAME = /^[a-z0-9_]{1,512}$/;

/** Problems that should block saving a template in the Control Centre. */
export function validateTemplate(template) {
  const errors = [];
  if (!TEMPLATE_KEY.test(template?.key ?? '')) errors.push('Key must be lowercase letters, numbers, dots or underscores.');
  if (!String(template?.title ?? '').trim()) errors.push('Give the template a title.');
  if (!String(template?.body?.en ?? '').trim()) errors.push('The English message is required.');
  const inputKeys = new Set((template?.inputs ?? []).map((input) => input.key));
  const allowed = allowedVariables(template);
  for (const language of LANGUAGE_CODES) {
    const body = String(template?.body?.[language] ?? '');
    if (!body.trim()) continue;
    const opens = (body.match(/\{\{/g) ?? []).length;
    const closes = (body.match(/\}\}/g) ?? []).length;
    if (opens !== closes) errors.push(`${language.toUpperCase()}: a {{ placeholder }} is not closed.`);
    for (const name of extractVariables(body)) {
      if (!AUTO_VARIABLE_KEYS.has(name) && !inputKeys.has(name)) errors.push(`${language.toUpperCase()}: {{${name}}} is not a known variable.`);
      else if (allowed && !allowed.has(name)) errors.push(`${language.toUpperCase()}: {{${name}}} can't be used in a message to partners who haven't accepted the job.`);
    }
    if (body.length > MAX_MESSAGE_LENGTH) errors.push(`${language.toUpperCase()}: message is longer than ${MAX_MESSAGE_LENGTH} characters.`);
  }
  if (template?.metaTemplateName && !META_NAME.test(template.metaTemplateName)) {
    errors.push('Meta template name must be lowercase letters, numbers and underscores.');
  }
  return [...new Set(errors)];
}

/** Initial value of an input: a prefill from the order, else its default. */
export function inputDefault(input, vars, language) {
  for (const source of [input?.prefill, input?.prefillFallback]) {
    if (source && filled(vars?.[source])) return String(vars[source]);
  }
  const value = input?.default;
  if (value && typeof value === 'object') return value[language] ?? value.en ?? '';
  return value ?? '';
}
