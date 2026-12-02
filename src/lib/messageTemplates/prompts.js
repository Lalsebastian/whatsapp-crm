import { effectivePricingType } from '@/lib/quotations';

/*
 * Which message to offer right after an agent changes an order, so the
 * customer or partner hears about it without anyone having to remember.
 *
 *   { type: 'status', to }          order status changed
 *   { type: 'assigned', partnerId } a partner was assigned or changed
 *   { type: 'complaint', status }   complaint opened/updated or resolved
 *
 * Returns { templateKey, audience } or null when nothing needs saying
 * (e.g. the job just moved to "in progress").
 */
const STATUS_TEMPLATES = {
  rescheduled: 'customer.reschedule_confirmed',
  cancelled: 'customer.cancellation_confirmed',
  completed: 'customer.job_completed_payment',
};

const OPEN_COMPLAINT = new Set(['open', 'in_progress', 'escalated']);
const CLOSED_COMPLAINT = new Set(['resolved', 'closed']);

export function templateForChange(change, booking = null) {
  if (!change) return null;
  if (change.type === 'status') {
    if (change.to === 'confirmed') {
      const key = effectivePricingType(booking) === 'quotation' ? 'customer.quotation_booking_confirmed' : 'customer.booking_confirmed';
      return { templateKey: key, audience: 'customer' };
    }
    const key = STATUS_TEMPLATES[change.to];
    return key ? { templateKey: key, audience: 'customer' } : null;
  }
  if (change.type === 'assigned') {
    return change.partnerId ? { templateKey: 'partner.job_assigned', audience: 'partner' } : null;
  }
  if (change.type === 'complaint') {
    if (CLOSED_COMPLAINT.has(change.status)) return { templateKey: 'customer.complaint_resolved', audience: 'customer' };
    if (OPEN_COMPLAINT.has(change.status)) return { templateKey: 'customer.complaint_acknowledged', audience: 'customer' };
    return null;
  }
  return null;
}

/** The order a complaint is about, if it is linked to one. */
export function complaintBookingId(complaint) {
  return complaint?.booking_id ?? complaint?.booking?.id ?? null;
}

/** Fields a complaint pre-fills in complaint templates. */
export function complaintValues(complaint) {
  return {
    complaint_ref: complaint?.reference ?? '',
    complaint_details: complaint?.description ?? '',
  };
}

/** Complaint follow-ups are suggested first when messaging from a complaint. */
export const COMPLAINT_FOCUS_STAGES = ['issues', 'quality'];
