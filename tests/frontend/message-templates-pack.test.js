import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { SYSTEM_TEMPLATES } from '@/lib/messageTemplates/catalog';
import { mergeTemplates } from '@/lib/messageTemplates/merge';
import { buildTemplatePack, TEMPLATE_PACK_FORMAT, TEMPLATE_PACK_VERSION } from '@/lib/messageTemplates/pack';

const read = (file) => readFileSync(new URL(`../../docs/message-templates/${file}`, import.meta.url), 'utf8');
const committed = JSON.parse(read('joboy-message-templates.json'));
const schema = JSON.parse(read('joboy-message-templates.schema.json'));
const guide = read('README.md');

describe('portable template pack', () => {
  it('committed pack matches the built-in templates (run `npm run export:templates` after changing them)', () => {
    expect(committed).toEqual(buildTemplatePack(SYSTEM_TEMPLATES));
  });

  it('describes every template with recipient, rules, fields, variables and all languages', () => {
    expect(committed).toEqual(expect.objectContaining({ format: TEMPLATE_PACK_FORMAT, version: TEMPLATE_PACK_VERSION, source: 'built-in' }));
    expect(committed.templates).toHaveLength(50);
    const dictionary = new Set(committed.variables.map((variable) => variable.key));
    for (const template of committed.templates) {
      expect(['customer', 'assigned_partner', 'candidate_partners']).toContain(template.recipient);
      expect(Object.keys(template.body)).toEqual(['en', 'ml', 'hi']);
      const fields = new Set((template.fields ?? []).map((field) => field.key));
      for (const name of template.variables) expect(dictionary.has(name) || fields.has(name), `${template.key}: ${name}`).toBe(true);
      if (template.partnerSafe) {
        const safe = new Set(committed.variables.filter((variable) => variable.partnerSafe).map((variable) => variable.key));
        for (const name of template.variables) expect(safe.has(name) || fields.has(name), `${template.key}: ${name}`).toBe(true);
      }
    }
    expect(committed.templates.filter((template) => template.recipient === 'candidate_partners').map((template) => template.key))
      .toEqual(expect.arrayContaining(['partner.availability_request', 'partner.urgent_job_request']));
    expect(committed.variables.every((variable) => variable.source && variable.label)).toBe(true);
  });

  it('keeps the developer guide in step with the variables', () => {
    for (const variable of committed.variables) expect(guide, variable.key).toContain(`\`${variable.key}\``);
    for (const timing of ['unassigned', 'day_before', 'imminent', 'overdue', 'same_day']) expect(guide).toContain(`\`${timing}\``);
  });

  it('matches its JSON Schema', () => {
    for (const key of schema.required) expect(committed, key).toHaveProperty(key);
    const templateSchema = schema.$defs.template;
    const when = templateSchema.properties.when.properties;
    for (const template of committed.templates) {
      for (const key of templateSchema.required) expect(template, `${template.key}.${key}`).toHaveProperty(key);
      expect(templateSchema.properties.recipient.enum).toContain(template.recipient);
      expect(template.key).toMatch(new RegExp(templateSchema.properties.key.pattern));
      for (const status of template.when.orderStatuses ?? []) expect(when.orderStatuses.items.enum).toContain(status);
      for (const status of template.when.quotationStatuses ?? []) expect(when.quotationStatuses.items.enum).toContain(status);
      if (template.when.timing) expect(when.timing.enum).toContain(template.when.timing);
      for (const field of template.fields ?? []) expect(templateSchema.properties.fields.items.properties.type.enum).toContain(field.type);
    }
  });

  it('exports owner edits and custom templates from the CRM', () => {
    const merged = mergeTemplates(SYSTEM_TEMPLATES, [
      { id: 'r1', key: 'customer.booking_confirmed', is_custom: false, body: { en: 'Edited {{booking_ref}}\n– Team {{brand}}' }, active: false },
      { id: 'r2', key: 'custom.diwali_offer', is_custom: true, audience: 'customer', stage: 'info', title: 'Diwali offer', body: { en: 'Happy Diwali {{customer_name}}!' }, statuses: [], inputs: [] },
    ]);
    const pack = buildTemplatePack(merged, { source: 'crm-export', exportedAt: '2026-12-02T10:00:00.000Z' });
    expect(pack).toEqual(expect.objectContaining({ source: 'crm-export', exportedAt: '2026-12-02T10:00:00.000Z' }));
    expect(pack.templates.find((template) => template.key === 'customer.booking_confirmed')).toEqual(expect.objectContaining({
      active: false,
      variables: ['booking_ref', 'brand'],
      body: expect.objectContaining({ en: 'Edited {{booking_ref}}\n– Team {{brand}}' }),
    }));
    expect(pack.templates.at(-1)).toEqual(expect.objectContaining({ key: 'custom.diwali_offer', custom: true, recipient: 'customer', body: { en: 'Happy Diwali {{customer_name}}!', ml: '', hi: '' } }));
  });
});
