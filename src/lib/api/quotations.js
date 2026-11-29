import { fetchRows, insertRow, isMissingRelationError, updateRow } from '@/lib/api/client';
import { computeQuotationTotals, latestQuotation } from '@/lib/quotations';

/*
 * Quotations saved on an order. Versions are never deleted: revising inserts
 * version n+1 and marks the previous one superseded.
 */

export async function listQuotations(bookingId) {
  try {
    const rows = await fetchRows('crm_quotations', {
      filters: { booking_id: bookingId },
      order: { column: 'version', ascending: false },
    });
    return { available: true, rows: rows ?? [] };
  } catch (error) {
    if (isMissingRelationError(error, 'crm_quotations')) return { available: false, rows: [] };
    throw error;
  }
}

function quotationValues(values) {
  const totals = computeQuotationTotals(values.items, { discount: values.discount, taxPercent: values.taxPercent });
  return {
    items: totals.items,
    subtotal: totals.subtotal,
    discount: totals.discount,
    tax_percent: totals.taxPercent,
    tax_amount: totals.taxAmount,
    total: totals.total,
    valid_until: values.validUntil || null,
    document_url: String(values.documentUrl ?? '').trim() || null,
    notes: String(values.notes ?? '').trim() || null,
  };
}

/**
 * New quotation (version 1) or a revision of the latest one. The previous
 * version is marked superseded first so only one version is ever live.
 */
export async function createQuotation(bookingId, values, { existing = [], actorLabel = null } = {}) {
  const latest = latestQuotation(existing);
  if (latest && latest.status !== 'superseded') {
    await updateRow('crm_quotations', { status: 'superseded', updated_at: new Date().toISOString() }, { id: latest.id });
  }
  return insertRow('crm_quotations', {
    booking_id: bookingId,
    version: (Number(latest?.version) || 0) + 1,
    status: 'draft',
    created_by_label: actorLabel,
    ...quotationValues(values),
  });
}

export async function updateQuotation(id, values) {
  return updateRow('crm_quotations', { ...quotationValues(values), updated_at: new Date().toISOString() }, { id });
}

export async function markQuotationSent(id) {
  const now = new Date().toISOString();
  return updateRow('crm_quotations', { status: 'sent', sent_at: now, updated_at: now }, { id });
}

/**
 * Records the customer's decision. On approval the order value can be set to
 * the quotation total so revenue reports match what the customer agreed to.
 */
export async function decideQuotation(quotation, { status, note = '', updateOrderValue = false }) {
  const now = new Date().toISOString();
  const updated = await updateRow('crm_quotations', {
    status,
    decided_at: now,
    decision_note: String(note).trim() || null,
    updated_at: now,
  }, { id: quotation.id });
  if (status === 'approved' && updateOrderValue) {
    await updateRow('bookings', { price: quotation.total }, { id: quotation.booking_id });
  }
  return updated;
}
