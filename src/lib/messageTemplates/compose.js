import { formatCurrency } from '@/lib/utils';
import { appendLinks } from '@/lib/messageTemplates/links';
import { allowedVariables, buildTemplateContext, inputDefault, renderTemplate, resolveBody } from '@/lib/messageTemplates/render';

/*
 * One message, ready for one recipient: the template rendered in the chosen
 * language with the order's auto variables, the agent's inputs, any fill-ins
 * for auto values the order doesn't have (e.g. no visit charge set) and the
 * attached links.
 */
export function composeMessage({
  template,
  order,
  audience = template?.audience ?? 'customer',
  partner = null,
  quotations = [],
  config = {},
  language = 'en',
  values = {},
  links = {},
  formatMoney = formatCurrency,
}) {
  const { language: usedLanguage, body, fallback } = resolveBody(template, language);
  const auto = buildTemplateContext(order, { audience, partner, quotations, config, language: usedLanguage, formatMoney });
  const inputs = template?.inputs ?? [];
  const inputKeys = new Set(inputs.map((input) => input.key));
  const inputValues = Object.fromEntries(inputs.map((input) => [input.key, values[input.key] ?? inputDefault(input, auto, usedLanguage)]));
  const allowed = allowedVariables(template);

  // Fill-in fields are decided before the agent's fill-ins are applied, so a
  // field doesn't disappear while it is being typed into.
  const base = renderTemplate(body, { ...auto, ...inputValues }, { allowed });
  const fillIns = base.missing.filter((key) => !inputKeys.has(key));
  const extras = Object.fromEntries(fillIns.map((key) => [key, values[key] ?? '']));
  const vars = { ...auto, ...inputValues, ...extras };
  const rendered = renderTemplate(body, vars, { allowed });
  const text = audience === 'customer' ? appendLinks(rendered.text, links, vars, usedLanguage) : rendered.text;

  return {
    text,
    vars,
    inputValues,
    fillIns,
    missing: rendered.missing,
    blocked: rendered.blocked,
    usedLanguage,
    fallback,
  };
}

/** True when edited text still contains an unfilled {{placeholder}}. */
export function hasPlaceholder(text) {
  return /\{\{\s*[a-z0-9_]+/i.test(String(text ?? ''));
}
