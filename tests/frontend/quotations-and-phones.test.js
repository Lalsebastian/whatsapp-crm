import { describe, it, expect } from 'vitest';
import {
  computeQuotationTotals,
  defaultValidUntil,
  effectivePricingType,
  effectiveQuotationStatus,
  formatQuotationItems,
  latestQuotation,
  previousQuotation,
} from '@/lib/quotations';
import { displayPhone, normalizeWhatsappNumber } from '@/lib/messageTemplates/phone';

describe('quotations', () => {
  it('computes line amounts, discount and tax with rounding', () => {
    const totals = computeQuotationTotals([
      { description: 'Gas refill', qty: 1, unit_price: 2500 },
      { description: 'Copper pipe (m)', qty: '2.5', unit_price: '180.40' },
      { description: '   ', qty: 3, unit_price: 99 },
    ], { discount: 100, taxPercent: 18 });
    expect(totals.items).toHaveLength(2);
    expect(totals.items[1].amount).toBe(451);
    expect(totals.subtotal).toBe(2951);
    expect(totals.taxAmount).toBe(513.18);
    expect(totals.total).toBe(3364.18);
  });

  it('caps the discount at the subtotal and clamps tax', () => {
    expect(computeQuotationTotals([{ description: 'Labour', qty: 1, unit_price: 300 }], { discount: 1000, taxPercent: 250 }).total).toBe(0);
    expect(computeQuotationTotals([{ description: 'Labour', qty: 0, unit_price: -5 }]).items[0]).toEqual({ description: 'Labour', qty: 1, unit_price: 0, amount: 0 });
  });

  it('uses the order override before the service pricing type', () => {
    expect(effectivePricingType({ service: { pricing_type: 'quotation' } })).toBe('quotation');
    expect(effectivePricingType({ pricing_type: 'fixed', service: { pricing_type: 'quotation' } })).toBe('fixed');
    expect(effectivePricingType({ pricing_type: 'quotation', service: {} })).toBe('quotation');
    expect(effectivePricingType({})).toBe('fixed');
  });

  it('treats a sent quotation past its validity as expired', () => {
    expect(effectiveQuotationStatus({ status: 'sent', valid_until: '2026-11-01' }, '2026-11-29')).toBe('expired');
    expect(effectiveQuotationStatus({ status: 'sent', valid_until: '2026-12-01' }, '2026-11-29')).toBe('sent');
    expect(effectiveQuotationStatus({ status: 'approved', valid_until: '2026-11-01' }, '2026-11-29')).toBe('approved');
    expect(effectiveQuotationStatus(null)).toBeNull();
  });

  it('finds the latest and previous versions and formats items for WhatsApp', () => {
    const rows = [{ version: 1, total: 100 }, { version: 3, total: 300 }, { version: 2, total: 200 }];
    expect(latestQuotation(rows).version).toBe(3);
    expect(previousQuotation(rows).version).toBe(2);
    expect(latestQuotation([])).toBeNull();
    expect(formatQuotationItems([{ description: 'Gas refill', qty: 2, unit_price: 1250 }, { description: 'Labour', qty: 1, unit_price: 500 }], (n) => `₹${n}`))
      .toBe('• Gas refill × 2 — ₹2500\n• Labour — ₹500');
    expect(defaultValidUntil(new Date(2026, 10, 29), 7)).toBe('2026-12-06');
  });

  it('adds discount and tax lines so the message adds up to the total', () => {
    const items = [{ description: 'Tap cartridge', qty: 1, unit_price: 650 }, { description: 'Labour', qty: 1, unit_price: 300 }];
    expect(formatQuotationItems(items, (n) => `₹${n}`, { discount: 50, taxPercent: 18, taxAmount: 162, language: 'hi' }))
      .toBe('• Tap cartridge — ₹650\n• Labour — ₹300\n• छूट — −₹50\n• टैक्स (18%) — ₹162');
  });
});

describe('normalizeWhatsappNumber', () => {
  it('keeps international numbers as they are', () => {
    expect(normalizeWhatsappNumber('971501110001', '')).toBe('971501110001');
    expect(normalizeWhatsappNumber('+91 98470 00001', '')).toBe('919847000001');
    expect(normalizeWhatsappNumber('0091 98470 00001', '')).toBe('919847000001');
  });

  it('completes local numbers with the configured country code', () => {
    expect(normalizeWhatsappNumber('98470 00001', '91')).toBe('919847000001');
    expect(normalizeWhatsappNumber('09847000001', '91')).toBe('919847000001');
    expect(normalizeWhatsappNumber('050 111 0001', '971')).toBe('971501110001');
  });

  it('refuses to guess without a country code or with junk', () => {
    expect(normalizeWhatsappNumber('9847000001', '')).toBeNull();
    expect(normalizeWhatsappNumber('12345', '91')).toBeNull();
    expect(normalizeWhatsappNumber('', '91')).toBeNull();
    expect(normalizeWhatsappNumber(null, '91')).toBeNull();
    expect(displayPhone('9847000001', '')).toBe('9847000001');
    expect(displayPhone('9847000001', '91')).toBe('+919847000001');
  });
});
