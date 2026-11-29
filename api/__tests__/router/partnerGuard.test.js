// Partner reply guard: service partners answering CRM messages ("YES" to an
// availability request) are logged for the Inbox, not answered by the bot.
// Uses the same require()-cache patching as humanTakeover.test.js.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const sessionStore = require('../../session/sessionStore');
sessionStore.getOrCreateSession = vi.fn();
sessionStore.updateSession = vi.fn();
sessionStore.clearFlow = vi.fn();
sessionStore.setFlow = vi.fn();
sessionStore.setHumanTakeover = vi.fn();

const whatsapp = require('../../whatsapp/client');
whatsapp.sendText = vi.fn();
whatsapp.sendButtons = vi.fn();
whatsapp.sendListMessage = vi.fn();

const db = require('../../db/supabaseClient');
db.insert = vi.fn();
db.get = vi.fn();
db.upsert = vi.fn();
db.patch = vi.fn();

const crmAdapter = require('../../crm/supabaseCrmAdapter');
crmAdapter.findCustomerByPhone = vi.fn(async () => ({ id: 'cust1' }));

const env = require('../../config/env');
const partnerDirectory = require('../../crm/partnerDirectory');
const { handleInboundMessage } = require('../../router/conversationRouter');

const PARTNER_ROWS = [{ phone: '+91 98470 00001' }, { phone: '0501110009' }];

function technicianQuery(rows) {
  db.get.mockImplementation(async (table) => (table === 'technicians' ? rows : []));
}

describe('partner reply guard', () => {
  beforeEach(() => {
    [sessionStore.getOrCreateSession, sessionStore.updateSession, whatsapp.sendText, whatsapp.sendButtons, whatsapp.sendListMessage, db.insert, db.get, crmAdapter.findCustomerByPhone]
      .forEach((fn) => fn.mockClear());
    sessionStore.getOrCreateSession.mockResolvedValue({ phone: '919847000001', currentFlow: null, currentStep: null, context: {}, humanTakeover: false, customerId: 'cust1' });
    partnerDirectory.resetPartnerCache();
    env.PARTNER_REPLY_GUARD = true;
  });

  afterEach(() => {
    env.PARTNER_REPLY_GUARD = false;
  });

  it("logs a partner's reply for the Inbox without a bot reply or a customer record", async () => {
    technicianQuery(PARTNER_ROWS);

    const result = await handleInboundMessage({ from: '919847000001', type: 'text', text: 'YES', waMessageId: 'wamid-partner-1' });

    expect(result).toEqual(expect.objectContaining({ reply: null, partnerMessage: true }));
    expect(db.insert).toHaveBeenCalledWith('messages', expect.objectContaining({ phone: '919847000001', direction: 'inbound', content: 'YES' }), expect.anything());
    expect(sessionStore.getOrCreateSession).not.toHaveBeenCalled();
    expect(crmAdapter.findCustomerByPhone).not.toHaveBeenCalled();
    expect(whatsapp.sendText).not.toHaveBeenCalled();
    expect(whatsapp.sendButtons).not.toHaveBeenCalled();
  });

  it('matches local and international forms of the same number', async () => {
    technicianQuery(PARTNER_ROWS);
    expect(await partnerDirectory.isPartnerPhone('971501110009')).toBe(true);
    expect(await partnerDirectory.isPartnerPhone('919847000001')).toBe(true);
    expect(await partnerDirectory.isPartnerPhone('919847000002')).toBe(false);
    expect(await partnerDirectory.isPartnerPhone('')).toBe(false);
  });

  it('lets customers through to the bot as before', async () => {
    technicianQuery(PARTNER_ROWS);
    sessionStore.getOrCreateSession.mockResolvedValue({ phone: '919999000000', currentFlow: null, currentStep: null, context: {}, humanTakeover: false, customerId: 'cust1' });

    await handleInboundMessage({ from: '919999000000', type: 'text', text: 'menu', waMessageId: 'wamid-customer-1' });

    expect(sessionStore.getOrCreateSession).toHaveBeenCalledWith('919999000000');
    expect(whatsapp.sendButtons).toHaveBeenCalled();
  });

  it('does nothing when the guard is off', async () => {
    env.PARTNER_REPLY_GUARD = false;
    technicianQuery(PARTNER_ROWS);

    await handleInboundMessage({ from: '919847000001', type: 'text', text: 'menu', waMessageId: 'wamid-partner-2' });

    expect(db.get).not.toHaveBeenCalledWith('technicians', expect.anything());
    expect(sessionStore.getOrCreateSession).toHaveBeenCalled();
  });

  it('treats the sender as a customer when the technician directory is unavailable', async () => {
    db.get.mockImplementation(async (table) => {
      if (table === 'technicians') throw new Error('relation "public.technicians" does not exist');
      return [];
    });

    await handleInboundMessage({ from: '919847000001', type: 'text', text: 'menu', waMessageId: 'wamid-partner-3' });

    expect(sessionStore.getOrCreateSession).toHaveBeenCalled();
    expect(whatsapp.sendButtons).toHaveBeenCalled();
  });
});
