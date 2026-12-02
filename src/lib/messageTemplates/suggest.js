import { bookingWindow, recommendTechnicians } from '@/lib/scheduling';
import { effectivePricingType, effectiveQuotationStatus, latestQuotation } from '@/lib/quotations';
import { extractVariables } from '@/lib/messageTemplates/render';

/*
 * Which messages make sense for this order right now.
 *
 * Each system template declares when it applies (order statuses, pricing
 * type, quotation status, timing). The score ranks applicable templates; the
 * top few are shown as "Suggested now". Custom templates only use statuses.
 */
const MINUTE = 60000;
const QUOTATION_VARIABLES = new Set(['quotation_items', 'quotation_total', 'quotation_valid_until', 'quotation_version']);

export function orderState(booking, { hasPartner = false, quotations = [], sentKeys = new Map(), now = Date.now(), focusStages = [] } = {}) {
  const latest = latestQuotation(quotations);
  const window = bookingWindow(booking);
  return {
    status: booking?.status,
    hasPartner,
    pricingType: effectivePricingType(booking),
    quotation: latest,
    quotationStatus: latest ? effectiveQuotationStatus(latest) : 'none',
    quotationVersion: Number(latest?.version) || 0,
    minutesToVisit: window ? Math.round((window.start - now) / MINUTE) : null,
    sentKeys,
    now,
    // Stages to put first, e.g. complaint follow-ups when messaging from a complaint.
    focusStages,
  };
}

/** Templates that need a saved quotation to render. */
export function needsQuotation(template) {
  return extractVariables(template?.body?.en).some((name) => QUOTATION_VARIABLES.has(name));
}

/** Why a template can't be used right now (shown in the list), or null. */
export function disabledReason(template, state) {
  if (template.requiresPartner && !state.hasPartner) return 'Assign a partner first';
  if (needsQuotation(template) && !state.quotation) return 'Create a quotation first';
  return null;
}

function timingScore(template, state) {
  const minutes = state.minutesToVisit;
  switch (template.timing) {
    case 'unassigned':
      return state.hasPartner ? null : { score: 20, reason: 'No partner assigned yet' };
    case 'day_before':
      if (minutes !== null && minutes >= 0 && minutes <= 36 * 60) return { score: 20, reason: 'Visit within a day' };
      return { score: -25 };
    case 'imminent':
      if (minutes !== null && minutes >= -30 && minutes <= 180) return { score: 30, reason: 'Visit is coming up' };
      return { score: -30 };
    case 'overdue':
      if (minutes !== null && minutes < -15 && state.status === 'confirmed') return { score: 40, reason: 'Visit time has passed, job not started' };
      return null;
    case 'same_day':
      if (minutes !== null && minutes >= -60 && minutes <= 12 * 60) return { score: 15, reason: 'Visit is today' };
      return { score: -10 };
    default:
      return { score: 0 };
  }
}

/** Score for one template, or null when it doesn't apply to this order. */
export function scoreTemplate(template, state) {
  if (template.active === false) return null;
  const focused = Boolean(state.focusStages?.includes(template.stage));
  if (!focused && template.statuses?.length && !template.statuses.includes(state.status)) return null;
  if (template.pricing && template.pricing !== state.pricingType) return null;
  if (disabledReason(template, state)) return null;

  const reasons = [];
  let score = 50 + (template.weight ?? 0);
  if (template.quotationStatuses) {
    if (!template.quotationStatuses.includes(state.quotationStatus)) return null;
    if (template.quotationVersion === 'first' && state.quotationVersion > 1) return null;
    if (template.quotationVersion === 'revision' && state.quotationVersion < 2) return null;
    if (state.quotationStatus !== 'none') {
      score += 25;
      reasons.push(`Quotation ${state.quotationStatus}`);
    }
  }
  if (focused) {
    score += 40;
    reasons.push('Complaint follow-up');
  } else if (state.focusStages?.length) {
    // Messaging from a complaint: other updates stay available but come after.
    score -= 40;
  }
  const timing = timingScore(template, state);
  if (!timing) return null;
  score += timing.score;
  if (timing.reason) reasons.push(timing.reason);
  if (state.sentKeys?.has?.(template.key)) {
    score -= 35;
    reasons.push('Sent before');
  }
  return { score, reasons };
}

export function suggestTemplates(templates, state, { limit = 4, minScore = 45 } = {}) {
  return templates
    .map((template) => ({ template, result: scoreTemplate(template, state) }))
    .filter(({ result }) => result && result.score >= minScore)
    .sort((a, b) => b.result.score - a.result.score)
    .slice(0, limit)
    .map(({ template, result }) => ({ template, score: result.score, reasons: result.reasons }));
}

function minutesOfDay(time) {
  const match = String(time ?? '').match(/^(\d{1,2}):(\d{2})/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function textMatch(list, values) {
  if (!Array.isArray(list) || !list.length) return null;
  const haystack = values.filter(Boolean).map((value) => String(value).toLowerCase());
  if (!haystack.length) return null;
  return list.some((entry) => {
    const needle = String(entry ?? '').trim().toLowerCase();
    return needle && haystack.some((value) => value.includes(needle) || needle.includes(value));
  });
}

/**
 * Candidate partners for an availability request: the existing workload
 * ranking plus leave, shift, service area and skill checks. The assigned
 * partner is excluded.
 */
export function rankPartnerCandidates(booking, technicians, dayBookings = []) {
  const candidates = (technicians ?? []).filter((tech) => tech.id !== booking?.technician_id);
  const visitMinute = minutesOfDay(booking?.scheduled_time);
  const duration = Number(booking?.service?.duration_minutes) || 60;
  const area = [booking?.property?.area, booking?.property?.city];
  const skill = [booking?.service?.category, booking?.service?.name];

  return recommendTechnicians(booking ?? {}, candidates, dayBookings)
    .map((tech) => {
      const reasons = [];
      let score = tech.score;
      const onLeave = Boolean(tech.leave_until && booking?.scheduled_date && tech.leave_until >= booking.scheduled_date);
      if (onLeave) {
        score -= 80;
        reasons.push('On leave');
      }
      const start = Number(tech.shift_start_minute);
      const end = Number(tech.shift_end_minute);
      const outsideShift = visitMinute !== null && Number.isFinite(start) && Number.isFinite(end) && end > start
        && (visitMinute < start || visitMinute + duration > end);
      if (outsideShift) {
        score -= 30;
        reasons.push('Outside shift');
      }
      const areaMatch = textMatch(tech.service_areas, area);
      if (areaMatch === true) {
        score += 15;
        reasons.push('Covers this area');
      } else if (areaMatch === false) {
        score -= 20;
        reasons.push('Outside service area');
      }
      const skillMatch = textMatch(tech.skills, skill);
      if (skillMatch === true) {
        score += 15;
        reasons.push('Skill match');
      } else if (skillMatch === false) {
        score -= 25;
        reasons.push('No matching skill');
      }
      if (tech.overlap) reasons.push('Busy at this time');
      else if (tech.assigned) reasons.push(`${tech.assigned} job${tech.assigned === 1 ? '' : 's'} that day`);
      else reasons.push('Free that day');
      return { ...tech, score: Math.max(0, Math.min(100, score)), reasons, onLeave, outsideShift, areaMatch, skillMatch };
    })
    .sort((a, b) => b.score - a.score);
}
