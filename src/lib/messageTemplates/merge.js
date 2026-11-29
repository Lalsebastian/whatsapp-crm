import { LANGUAGE_CODES } from '@/lib/messageTemplates/variables';

/*
 * System templates live in code; the crm_message_templates table only holds
 * owner edits (per language) and custom templates. An empty override value
 * means "use the built-in default", so resetting a template is just clearing
 * its override.
 */

function nonEmpty(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function fromCustomRow(row) {
  return {
    key: row.key,
    audience: row.audience,
    stage: row.stage,
    title: row.title,
    description: row.description ?? '',
    statuses: row.statuses ?? [],
    inputs: Array.isArray(row.inputs) ? row.inputs : [],
    body: { ...(row.body ?? {}) },
    scope: 'full',
    requiresPartner: false,
    metaTemplateName: row.meta_template_name ?? null,
    active: row.active !== false,
    sortOrder: row.sort_order ?? 1000,
    isCustom: true,
    customised: true,
    overrideId: row.id,
  };
}

export function mergeTemplates(systemTemplates, rows = []) {
  const byKey = new Map((rows ?? []).map((row) => [row.key, row]));
  const systemKeys = new Set(systemTemplates.map((template) => template.key));

  const merged = systemTemplates.map((template, index) => {
    const row = byKey.get(template.key);
    const base = { ...template, sortOrder: template.sortOrder ?? index, isCustom: false, customised: false, overrideId: null, active: true };
    if (!row || row.is_custom) return base;
    const body = { ...template.body };
    let customised = false;
    for (const language of LANGUAGE_CODES) {
      const value = row.body?.[language];
      if (nonEmpty(value)) {
        if (value !== template.body?.[language]) customised = true;
        body[language] = value;
      }
    }
    if (nonEmpty(row.title) && row.title !== template.title) customised = true;
    if (row.meta_template_name && row.meta_template_name !== template.metaTemplateName) customised = true;
    return {
      ...base,
      title: nonEmpty(row.title) ? row.title : template.title,
      description: nonEmpty(row.description) ? row.description : template.description,
      body,
      metaTemplateName: row.meta_template_name ?? template.metaTemplateName ?? null,
      active: row.active !== false,
      customised,
      overrideId: row.id,
    };
  });

  const custom = (rows ?? []).filter((row) => row.is_custom && !systemKeys.has(row.key)).map(fromCustomRow);
  return [...merged, ...custom];
}

/**
 * The row to store for an edited template. System templates store only what
 * differs from the code default; custom templates store everything.
 */
export function toOverridePatch(edited, defaults = null) {
  if (!defaults) {
    return {
      key: edited.key,
      is_custom: true,
      audience: edited.audience,
      stage: edited.stage,
      title: edited.title,
      description: edited.description || null,
      body: Object.fromEntries(LANGUAGE_CODES.filter((language) => nonEmpty(edited.body?.[language])).map((language) => [language, edited.body[language]])),
      inputs: edited.inputs ?? [],
      statuses: edited.statuses ?? [],
      meta_template_name: edited.metaTemplateName || null,
      active: edited.active !== false,
    };
  }
  const body = {};
  for (const language of LANGUAGE_CODES) {
    const value = edited.body?.[language];
    if (nonEmpty(value) && value !== defaults.body?.[language]) body[language] = value;
  }
  return {
    key: edited.key,
    is_custom: false,
    title: nonEmpty(edited.title) && edited.title !== defaults.title ? edited.title : null,
    description: null,
    body,
    meta_template_name: edited.metaTemplateName && edited.metaTemplateName !== defaults.metaTemplateName ? edited.metaTemplateName : null,
    active: edited.active !== false,
  };
}

/** The values that "Reset to default" writes over an override row. */
export const RESET_PATCH = { title: null, description: null, body: {}, meta_template_name: null, active: true };
