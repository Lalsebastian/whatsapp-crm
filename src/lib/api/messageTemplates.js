import { fetchRows, insertRow, isMissingRelationError, updateRow } from '@/lib/api/client';

/*
 * Order messaging data: template overrides, the outbound message log and the
 * messaging settings (links and contact details).
 *
 * Every reader returns { available, rows } so the UI keeps working with the
 * built-in templates before 202611290001_crm_message_templates.sql is applied.
 */

async function optionalRows(table, options) {
  try {
    return { available: true, rows: (await fetchRows(table, options)) ?? [] };
  } catch (error) {
    if (isMissingRelationError(error, table)) return { available: false, rows: [] };
    throw error;
  }
}

export function listMessageTemplateOverrides() {
  return optionalRows('crm_message_templates', { order: { column: 'key', ascending: true } });
}

/** Update the override row when it exists, otherwise insert one. */
export async function saveMessageTemplateOverride(id, values) {
  const stamped = { ...values, updated_at: new Date().toISOString() };
  return id ? updateRow('crm_message_templates', stamped, { id }) : insertRow('crm_message_templates', stamped);
}

export async function resetMessageTemplateOverride(id, resetPatch) {
  return updateRow('crm_message_templates', { ...resetPatch, updated_at: new Date().toISOString() }, { id });
}

export function listBookingMessages(bookingId, { limit = 50 } = {}) {
  return optionalRows('crm_message_log', {
    filters: { booking_id: bookingId },
    order: { column: 'created_at', ascending: false },
    limit,
  });
}

export async function logBookingMessage(values) {
  return insertRow('crm_message_log', values);
}

export function listMessageSettings() {
  return optionalRows('crm_message_settings', { order: { column: 'key', ascending: true } });
}

export async function saveMessageSetting(existing, setting, value) {
  const stamped = { value, updated_at: new Date().toISOString() };
  return existing
    ? updateRow('crm_message_settings', stamped, { key: setting.key })
    : insertRow('crm_message_settings', { key: setting.key, label: setting.label, ...stamped });
}
