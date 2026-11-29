import { localDateKey } from '@/lib/utils';

/*
 * Quotation-basis orders: the expert inspects, Joboy sends an itemised
 * quotation, and work starts only after the customer approves. Pure helpers
 * shared by the quotation panel and the message templates.
 */

export const PRICING_TYPES = {
  fixed: { label: 'Fixed price', short: 'Fixed' },
  quotation: { label: 'Quotation basis', short: 'Quotation' },
};

export const QUOTATION_STATUS = {
  draft: { label: 'Draft', tone: 'neutral' },
  sent: { label: 'Sent', tone: 'info' },
  approved: { label: 'Approved', tone: 'success' },
  declined: { label: 'Declined', tone: 'destructive' },
  superseded: { label: 'Superseded', tone: 'neutral' },
  expired: { label: 'Expired', tone: 'warning' },
};

export const DEFAULT_QUOTATION_VALIDITY_DAYS = 7;

/** The service's pricing type ("fixed" unless the service says otherwise). */
export function servicePricingType(booking) {
  return booking?.service?.pricing_type === 'quotation' ? 'quotation' : 'fixed';
}

/** The order's own override wins; otherwise the service decides. */
export function effectivePricingType(booking) {
  const own = booking?.pricing_type;
  if (own === 'fixed' || own === 'quotation') return own;
  return servicePricingType(booking);
}

export function round2(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Drops blank lines and recomputes each line amount from qty × unit price. */
export function normalizeItems(items) {
  return (items ?? [])
    .map((item) => {
      const description = String(item?.description ?? '').trim();
      const qty = Number(item?.qty);
      const unitPrice = Number(item?.unit_price);
      const safeQty = Number.isFinite(qty) && qty > 0 ? qty : 1;
      const safePrice = Number.isFinite(unitPrice) && unitPrice >= 0 ? unitPrice : 0;
      return { description, qty: safeQty, unit_price: round2(safePrice), amount: round2(safeQty * safePrice) };
    })
    .filter((item) => item.description);
}

/**
 * Totals for a quotation. Discount is capped at the subtotal and tax is
 * charged on the discounted amount.
 */
export function computeQuotationTotals(items, { discount = 0, taxPercent = 0 } = {}) {
  const lines = normalizeItems(items);
  const subtotal = round2(lines.reduce((sum, item) => sum + item.amount, 0));
  const discountValue = Math.min(Math.max(0, round2(discount)), subtotal);
  const tax = Math.min(100, Math.max(0, Number(taxPercent) || 0));
  const taxable = round2(subtotal - discountValue);
  const taxAmount = round2((taxable * tax) / 100);
  return { items: lines, subtotal, discount: discountValue, taxPercent: tax, taxAmount, total: round2(taxable + taxAmount) };
}

/** Newest version first. */
export function sortQuotations(rows) {
  return [...(rows ?? [])].sort((a, b) => (Number(b.version) || 0) - (Number(a.version) || 0));
}

export function latestQuotation(rows) {
  return sortQuotations(rows)[0] ?? null;
}

export function previousQuotation(rows) {
  return sortQuotations(rows)[1] ?? null;
}

/** A sent quotation past its validity date shows as expired (not stored). */
export function effectiveQuotationStatus(quote, today = localDateKey()) {
  if (!quote) return null;
  if (quote.status === 'sent' && quote.valid_until && quote.valid_until < today) return 'expired';
  return quote.status ?? 'draft';
}

export function defaultValidUntil(today = new Date(), days = DEFAULT_QUOTATION_VALIDITY_DAYS) {
  return localDateKey(today, days);
}

const ADJUSTMENT_LABELS = {
  discount: { en: 'Discount', ml: 'ഡിസ്കൗണ്ട്', hi: 'छूट' },
  tax: { en: 'Tax', ml: 'നികുതി', hi: 'टैक्स' },
};

/**
 * "• Gas refill × 2 — ₹5,000" lines for WhatsApp, followed by discount and
 * tax lines when the quotation has them, so the lines add up to the total.
 */
export function formatQuotationItems(items, formatMoney, { discount = 0, taxPercent = 0, taxAmount = 0, language = 'en' } = {}) {
  const lines = normalizeItems(items)
    .map((item) => `• ${item.description}${item.qty !== 1 ? ` × ${item.qty}` : ''} — ${formatMoney(item.amount)}`);
  if (Number(discount) > 0) lines.push(`• ${ADJUSTMENT_LABELS.discount[language] ?? 'Discount'} — −${formatMoney(Number(discount))}`);
  if (Number(taxAmount) > 0) lines.push(`• ${ADJUSTMENT_LABELS.tax[language] ?? 'Tax'} (${Number(taxPercent)}%) — ${formatMoney(Number(taxAmount))}`);
  return lines.join('\n');
}
