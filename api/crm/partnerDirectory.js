// Service partners (technicians) who message the business number.
//
// Ops staff send partners availability requests and job details from the CRM
// (wa.me click-to-chat). When that happens from the bot's own WhatsApp number,
// a partner's "YES" / "OK" reply arrives at the webhook like any customer
// message: without this check the bot would create a customer record for the
// partner and answer with the main menu. With PARTNER_REPLY_GUARD on, messages
// from an active technician's phone are logged for the Inbox and left for
// staff to handle.
//
// Phones are compared on their last 9 digits so "+91 98470 00001",
// "919847000001" and "09847000001" (or a UAE "0501110001" vs "971501110001")
// all match.
const db = require('../db/supabaseClient');
const logger = require('../utils/logger');

const CACHE_MS = 5 * 60 * 1000;
const RETRY_AFTER_FAILURE_MS = 30 * 1000;
const MATCH_DIGITS = 9;

let cache = { loadedAt: 0, ttl: CACHE_MS, phones: null };

function phoneKey(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 8 ? digits.slice(-MATCH_DIGITS) : null;
}

async function loadPartnerPhones() {
  const rows = await db.get('technicians', 'select=phone&active=eq.true&phone=not.is.null');
  return new Set((Array.isArray(rows) ? rows : []).map((row) => phoneKey(row && row.phone)).filter(Boolean));
}

async function isPartnerPhone(phone, now = Date.now()) {
  const key = phoneKey(phone);
  if (!key) return false;
  if (!cache.phones || now - cache.loadedAt > cache.ttl) {
    try {
      cache = { loadedAt: now, ttl: CACHE_MS, phones: await loadPartnerPhones() };
    } catch (error) {
      // Missing technicians table or a transient error: treat the sender as a
      // customer (the safe default for the bot) and retry soon.
      logger.warn('PARTNERS', 'Could not load partner phones; treating the sender as a customer:', error.message);
      cache = { loadedAt: now, ttl: RETRY_AFTER_FAILURE_MS, phones: new Set() };
    }
  }
  return cache.phones.has(key);
}

function resetPartnerCache() {
  cache = { loadedAt: 0, ttl: CACHE_MS, phones: null };
}

module.exports = { isPartnerPhone, resetPartnerCache, phoneKey };
