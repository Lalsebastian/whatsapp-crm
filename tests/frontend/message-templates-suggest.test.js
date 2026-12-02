import { describe, it, expect } from 'vitest';
import { SYSTEM_TEMPLATES } from '@/lib/messageTemplates/catalog';
import { RESET_PATCH, mergeTemplates, toOverridePatch } from '@/lib/messageTemplates/merge';
import { disabledReason, orderState, rankPartnerCandidates, suggestTemplates } from '@/lib/messageTemplates/suggest';

const HOUR = 3600000;
const service = { name: 'AC Repair', category: 'ac', duration_minutes: 60 };

function order(overrides = {}) {
  return { id: 'b1', status: 'confirmed', scheduled_date: '2026-11-30', scheduled_time: '10:00', service, technician_id: 't1', ...overrides };
}

function visitStart(booking) {
  return new Date(`${booking.scheduled_date}T${booking.scheduled_time}:00`).getTime();
}

const customer = SYSTEM_TEMPLATES.filter((template) => template.audience === 'customer');
const assignedPartner = SYSTEM_TEMPLATES.filter((template) => template.audience === 'partner' && !template.broadcast);
const broadcast = SYSTEM_TEMPLATES.filter((template) => template.audience === 'partner' && template.broadcast);
const keys = (suggestions) => suggestions.map((item) => item.template.key);

describe('suggestTemplates', () => {
  it('confirms a pending fixed-price booking and looks for a partner when none is assigned', () => {
    const booking = order({ status: 'pending', technician_id: null });
    const state = orderState(booking, { hasPartner: false, now: visitStart(booking) - 48 * HOUR });
    expect(keys(suggestTemplates(customer, state)).slice(0, 2)).toEqual(expect.arrayContaining(['customer.booking_confirmed', 'customer.finding_partner']));
    expect(keys(suggestTemplates(customer, state))).not.toContain('customer.partner_assigned');
    expect(keys(suggestTemplates(broadcast, state))[0]).toBe('partner.availability_request');
  });

  it('switches to the quotation-basis confirmation for quotation services or overrides', () => {
    const viaService = order({ status: 'pending', service: { ...service, pricing_type: 'quotation' } });
    const viaOverride = order({ status: 'pending', pricing_type: 'quotation' });
    for (const booking of [viaService, viaOverride]) {
      const suggestions = keys(suggestTemplates(customer, orderState(booking, { hasPartner: true, now: visitStart(booking) - 48 * HOUR })));
      expect(suggestions).toContain('customer.quotation_booking_confirmed');
      expect(suggestions).not.toContain('customer.booking_confirmed');
    }
  });

  it('suggests the visit reminder the day before and "on the way" close to the visit', () => {
    const booking = order();
    const dayBefore = keys(suggestTemplates(customer, orderState(booking, { hasPartner: true, now: visitStart(booking) - 20 * HOUR })));
    expect(dayBefore).toContain('customer.visit_reminder');
    const soon = keys(suggestTemplates(customer, orderState(booking, { hasPartner: true, now: visitStart(booking) - HOUR })));
    expect(soon[0]).toBe('customer.partner_on_the_way');
  });

  it('flags a late visit to both the customer and the partner', () => {
    const booking = order();
    const state = orderState(booking, { hasPartner: true, now: visitStart(booking) + 40 * 60000 });
    expect(keys(suggestTemplates(customer, state))[0]).toBe('customer.partner_running_late');
    expect(keys(suggestTemplates(assignedPartner, state))).toEqual(expect.arrayContaining(['partner.status_check']));
  });

  it('follows the quotation through draft, sent, approved and declined', () => {
    const booking = order({ status: 'in_progress', pricing_type: 'quotation' });
    const at = (status, version = 1) => orderState(booking, { hasPartner: true, quotations: [{ id: 'q', version, status, total: 900, valid_until: '2099-01-01' }], now: visitStart(booking) });
    expect(keys(suggestTemplates(customer, at('draft')))[0]).toBe('customer.quotation_shared');
    expect(keys(suggestTemplates(customer, at('draft', 2)))[0]).toBe('customer.quotation_revised');
    expect(keys(suggestTemplates(customer, at('sent')))[0]).toBe('customer.quotation_reminder');
    expect(keys(suggestTemplates(customer, at('approved')))[0]).toBe('customer.quotation_approved');
    expect(keys(suggestTemplates(assignedPartner, at('approved')))[0]).toBe('partner.quotation_approved');
    expect(keys(suggestTemplates(assignedPartner, at('declined')))[0]).toBe('partner.quotation_declined');
    const none = orderState(booking, { hasPartner: true, quotations: [], now: visitStart(booking) });
    expect(keys(suggestTemplates(assignedPartner, none))).toContain('partner.quotation_needed');
  });

  it('pushes down templates that were already sent', () => {
    const booking = order({ status: 'completed' });
    const fresh = keys(suggestTemplates(customer, orderState(booking, { hasPartner: true })));
    expect(fresh[0]).toBe('customer.job_completed_payment');
    const sent = keys(suggestTemplates(customer, orderState(booking, { hasPartner: true, sentKeys: new Map([['customer.job_completed_payment', '2026-11-30T10:00:00Z']]) })));
    expect(sent[0]).not.toBe('customer.job_completed_payment');
  });

  it('puts complaint follow-ups first when messaging from a complaint', () => {
    const booking = order({ status: 'confirmed' });
    const state = orderState(booking, { hasPartner: true, focusStages: ['issues', 'quality'] });
    const [first] = suggestTemplates(customer, state);
    expect(first.template.key).toBe('customer.complaint_acknowledged');
    expect(first.reasons).toContain('Complaint follow-up');
    expect(keys(suggestTemplates(assignedPartner, state))).toContain('partner.complaint_alert');
    // Without the focus these don't apply to a confirmed order.
    expect(keys(suggestTemplates(customer, orderState(booking, { hasPartner: true })))).not.toContain('customer.complaint_acknowledged');
  });

  it('explains why a template is unavailable', () => {
    const state = orderState(order({ technician_id: null }), { hasPartner: false });
    expect(disabledReason(SYSTEM_TEMPLATES.find((t) => t.key === 'customer.partner_assigned'), state)).toBe('Assign a partner first');
    expect(disabledReason(SYSTEM_TEMPLATES.find((t) => t.key === 'customer.quotation_shared'), state)).toBe('Create a quotation first');
    expect(disabledReason(SYSTEM_TEMPLATES.find((t) => t.key === 'customer.rate_chart'), state)).toBeNull();
  });
});

describe('rankPartnerCandidates', () => {
  const booking = order({ technician_id: 'assigned', property: { area: 'Kakkanad', city: 'Kochi' } });
  const technicians = [
    { id: 'assigned', name: 'Assigned', active: true },
    { id: 'fit', name: 'Fit', active: true, skills: ['AC'], service_areas: ['Kakkanad'], shift_start_minute: 480, shift_end_minute: 1080 },
    { id: 'far', name: 'Far', active: true, skills: ['ac'], service_areas: ['Aluva'] },
    { id: 'leave', name: 'Leave', active: true, leave_until: '2026-12-01' },
    { id: 'night', name: 'Night', active: true, shift_start_minute: 1080, shift_end_minute: 1380 },
    { id: 'plumber', name: 'Plumber', active: true, skills: ['plumbing'] },
  ];

  it('ranks by area, skill, shift and leave, excluding the assigned partner', () => {
    const ranked = rankPartnerCandidates(booking, technicians, []);
    expect(ranked.map((tech) => tech.id)).not.toContain('assigned');
    expect(ranked[0].id).toBe('fit');
    expect(ranked[0].reasons).toEqual(expect.arrayContaining(['Covers this area', 'Skill match', 'Free that day']));
    const byId = Object.fromEntries(ranked.map((tech) => [tech.id, tech]));
    expect(byId.far.areaMatch).toBe(false);
    expect(byId.leave.onLeave).toBe(true);
    expect(byId.night.outsideShift).toBe(true);
    expect(byId.plumber.skillMatch).toBe(false);
    expect(ranked[ranked.length - 1].id).toBe('leave');
  });
});

describe('mergeTemplates', () => {
  const system = [{ key: 'customer.a', title: 'A', audience: 'customer', stage: 'booking', body: { en: 'Hi', ml: 'നമസ്കാരം', hi: 'नमस्ते' }, inputs: [], statuses: [] }];

  it('applies per-language overrides and keeps defaults for empty ones', () => {
    const [merged] = mergeTemplates(system, [{ id: 'r1', key: 'customer.a', is_custom: false, body: { en: 'Hello', ml: '' }, active: true }]);
    expect(merged.body).toEqual({ en: 'Hello', ml: 'നമസ്കാരം', hi: 'नमस्ते' });
    expect(merged).toEqual(expect.objectContaining({ customised: true, overrideId: 'r1', isCustom: false }));
    const [reset] = mergeTemplates(system, [{ id: 'r1', key: 'customer.a', is_custom: false, ...RESET_PATCH }]);
    expect(reset).toEqual(expect.objectContaining({ customised: false, body: system[0].body, active: true }));
  });

  it('adds custom templates and can deactivate system ones', () => {
    const merged = mergeTemplates(system, [
      { id: 'r2', key: 'customer.a', is_custom: false, body: {}, active: false },
      { id: 'r3', key: 'custom.diwali', is_custom: true, audience: 'customer', stage: 'info', title: 'Diwali offer', body: { en: 'Happy Diwali' }, statuses: ['completed'], inputs: null },
    ]);
    expect(merged[0].active).toBe(false);
    expect(merged[1]).toEqual(expect.objectContaining({ key: 'custom.diwali', isCustom: true, inputs: [], statuses: ['completed'] }));
  });

  it('stores only what differs from the built-in default', () => {
    const edited = { ...system[0], title: 'A', body: { en: 'Hello', ml: 'നമസ്കാരം', hi: '' }, metaTemplateName: 'a_v1', active: true };
    expect(toOverridePatch(edited, system[0])).toEqual({ key: 'customer.a', is_custom: false, title: null, description: null, body: { en: 'Hello' }, meta_template_name: 'a_v1', active: true });
    expect(toOverridePatch({ key: 'custom.x', audience: 'partner', stage: 'quality', title: 'X', body: { en: 'Hi', ml: '' }, inputs: [], statuses: [] })).toEqual(expect.objectContaining({ is_custom: true, body: { en: 'Hi' }, audience: 'partner' }));
  });
});
