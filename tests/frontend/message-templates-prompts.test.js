import { describe, it, expect } from 'vitest';
import { SYSTEM_TEMPLATES } from '@/lib/messageTemplates/catalog';
import { complaintBookingId, complaintValues, templateForChange } from '@/lib/messageTemplates/prompts';

const KEYS = new Set(SYSTEM_TEMPLATES.map((template) => template.key));
const key = (change, booking) => templateForChange(change, booking)?.templateKey ?? null;

describe('templateForChange', () => {
  it('offers the matching customer message for status changes', () => {
    expect(key({ type: 'status', to: 'confirmed' }, { service: { pricing_type: 'fixed' } })).toBe('customer.booking_confirmed');
    expect(key({ type: 'status', to: 'confirmed' }, { service: { pricing_type: 'quotation' } })).toBe('customer.quotation_booking_confirmed');
    expect(key({ type: 'status', to: 'confirmed' }, { pricing_type: 'quotation', service: {} })).toBe('customer.quotation_booking_confirmed');
    expect(key({ type: 'status', to: 'rescheduled' })).toBe('customer.reschedule_confirmed');
    expect(key({ type: 'status', to: 'cancelled' })).toBe('customer.cancellation_confirmed');
    expect(key({ type: 'status', to: 'completed' })).toBe('customer.job_completed_payment');
    expect(templateForChange({ type: 'status', to: 'confirmed' }).audience).toBe('customer');
  });

  it('stays quiet when there is nothing to tell', () => {
    expect(key({ type: 'status', to: 'in_progress' })).toBeNull();
    expect(key({ type: 'status', to: 'pending' })).toBeNull();
    expect(key({ type: 'assigned', partnerId: null })).toBeNull();
    expect(key({ type: 'complaint', status: 'unknown' })).toBeNull();
    expect(key(null)).toBeNull();
  });

  it('sends job details to a newly assigned partner', () => {
    expect(templateForChange({ type: 'assigned', partnerId: 't1' })).toEqual({ templateKey: 'partner.job_assigned', audience: 'partner' });
  });

  it('follows complaints from registered to resolved', () => {
    for (const status of ['open', 'in_progress', 'escalated']) expect(key({ type: 'complaint', status })).toBe('customer.complaint_acknowledged');
    for (const status of ['resolved', 'closed']) expect(key({ type: 'complaint', status })).toBe('customer.complaint_resolved');
  });

  it('only ever points at templates that exist', () => {
    const changes = [
      ...['confirmed', 'rescheduled', 'cancelled', 'completed'].map((to) => ({ type: 'status', to })),
      { type: 'assigned', partnerId: 'x' },
      { type: 'complaint', status: 'open' },
      { type: 'complaint', status: 'resolved' },
    ];
    for (const change of changes) expect(KEYS.has(key(change, { service: { pricing_type: 'quotation' } }))).toBe(true);
  });

  it('reads the linked order and the fields a complaint fills in', () => {
    expect(complaintBookingId({ booking_id: 'b1' })).toBe('b1');
    expect(complaintBookingId({ booking: { id: 'b2' } })).toBe('b2');
    expect(complaintBookingId({})).toBeNull();
    expect(complaintValues({ reference: 'CM-1', description: 'Leak' })).toEqual({ complaint_ref: 'CM-1', complaint_details: 'Leak' });
  });
});
