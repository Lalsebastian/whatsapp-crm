// Relative imports only: this module also runs under plain Node
// (scripts/export-message-templates.js), where the "@/" alias doesn't exist.
import { AUTO_VARIABLES, LANGUAGES, STAGES } from './variables.js';

/*
 * The portable "template pack": every order message template in one JSON
 * document that another system can use without this codebase. It carries
 * the copy in all languages, who receives each message, when it applies, the
 * fields the agent fills in, and a dictionary of the variables.
 *
 * The built-in pack is committed at docs/message-templates/ (regenerate with
 * `npm run export:templates`); Control Centre ▸ Templates ▸ Download
 * templates exports the live version with the owner's edits.
 */

export const TEMPLATE_PACK_FORMAT = 'joboy-message-templates';
export const TEMPLATE_PACK_VERSION = 1;

const PLACEHOLDER = /\{\{\s*([a-z0-9_]+)\s*(\?)?\s*(?:\|([^}]*))?\}\}/gi;

function variablesIn(body) {
  const names = [];
  for (const match of String(body ?? '').matchAll(PLACEHOLDER)) {
    const name = match[1].toLowerCase();
    if (!names.includes(name)) names.push(name);
  }
  return names;
}

/** Drops undefined, null and empty-array values so the JSON stays readable. */
function clean(object) {
  return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined && value !== null && !(Array.isArray(value) && value.length === 0)));
}

function recipientOf(template) {
  if (template.audience === 'customer') return 'customer';
  return template.broadcast ? 'candidate_partners' : 'assigned_partner';
}

function packField(input) {
  return clean({
    key: input.key,
    label: input.label,
    placeholder: input.placeholder || undefined,
    required: input.required !== false,
    type: input.type === 'textarea' ? 'multiline' : 'text',
    default: input.default ?? undefined,
    prefill: [input.prefill, input.prefillFallback].filter(Boolean),
  });
}

function packTemplate(template) {
  const body = Object.fromEntries(LANGUAGES.map(({ code }) => [code, String(template.body?.[code] ?? '')]));
  return clean({
    key: template.key,
    title: template.title,
    description: template.description || undefined,
    active: template.active !== false,
    custom: template.isCustom ? true : undefined,
    recipient: recipientOf(template),
    stage: template.stage,
    partnerSafe: template.scope === 'partner_safe',
    when: clean({
      orderStatuses: template.statuses ?? [],
      pricing: template.pricing,
      quotationStatuses: template.quotationStatuses,
      quotationVersion: template.quotationVersion,
      timing: template.timing,
      requiresPartner: template.requiresPartner ? true : undefined,
    }),
    fields: (template.inputs ?? []).map(packField),
    variables: variablesIn(body.en),
    body,
    metaTemplateName: template.metaTemplateName || undefined,
  });
}

export function buildTemplatePack(templates, { source = 'built-in', exportedAt = null } = {}) {
  return clean({
    format: TEMPLATE_PACK_FORMAT,
    version: TEMPLATE_PACK_VERSION,
    source,
    exportedAt: exportedAt ?? undefined,
    languages: LANGUAGES.map(({ code, label }) => ({ code, label })),
    placeholders: {
      required: '{{name}} — replaced with the value; if the value is missing the message must not be sent',
      optional: '{{name?}} — when the value is empty the whole line is removed',
      fallback: '{{name|text}} — when the value is empty the text after | is used',
    },
    stages: STAGES.map(({ key, label }) => ({ key, label })),
    variables: AUTO_VARIABLES.map(({ key, label, source: from, partnerSafe, sample }) => ({ key, label, source: from, partnerSafe, sample })),
    templates: templates.map(packTemplate),
  });
}
