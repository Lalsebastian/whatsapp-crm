import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/lib/api/messageTemplates', () => ({
  listMessageTemplateOverrides: vi.fn(),
  listMessageSettings: vi.fn(),
  listBookingMessages: vi.fn(),
  logBookingMessage: vi.fn(),
  saveMessageTemplateOverride: vi.fn(),
  resetMessageTemplateOverride: vi.fn(),
  saveMessageSetting: vi.fn(),
}));
vi.mock('@/lib/api/quotations', () => ({
  listQuotations: vi.fn(),
  createQuotation: vi.fn(),
  updateQuotation: vi.fn(),
  markQuotationSent: vi.fn(),
  decideQuotation: vi.fn(),
}));
vi.mock('@/lib/api/technicians', async (importOriginal) => ({ ...(await importOriginal()), listTechnicians: vi.fn() }));
vi.mock('@/lib/api', async (importOriginal) => ({ ...(await importOriginal()), getBooking: vi.fn(), listBookings: vi.fn(), updateBooking: vi.fn() }));

const api = await import('@/lib/api');
const messaging = await import('@/lib/api/messageTemplates');
const quotationsApi = await import('@/lib/api/quotations');
const techniciansApi = await import('@/lib/api/technicians');
const { SendUpdateButton } = await import('@/components/messaging/SendUpdateButton');
const { UserProvider } = await import('@/hooks/useCurrentUser');

function localParts(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return { date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`, time: `${pad(date.getHours())}:${pad(date.getMinutes())}:00` };
}

const soon = localParts(new Date(Date.now() + 60 * 60000));
const PARTNERS = [
  { id: 't1', name: 'Ravi K', phone: '9847000001', active: true, preferred_language: 'en' },
  { id: 't2', name: 'Suresh P', phone: '+91 98470 00002', active: true, preferred_language: 'hi', service_areas: ['Kakkanad'] },
  { id: 't3', name: 'Anil M', phone: '+91 98470 00003', active: true, preferred_language: 'ml' },
];

function booking(overrides = {}) {
  return {
    id: 'b1',
    reference: 'BK-T1',
    status: 'confirmed',
    scheduled_date: soon.date,
    scheduled_time: soon.time,
    price: 1499,
    technician_id: 't1',
    service: { name: 'AC Repair', category: 'ac', duration_minutes: 60, rate_chart_url: 'https://joboy.in/rates/ac' },
    customer: { id: 'c1', name: 'Anu', phone: '9847012345', preferred_language: 'ml' },
    property: { address_line: 'Flat 4B', area: 'Kakkanad', city: 'Kochi' },
    ...overrides,
  };
}

async function findTemplate(key) {
  let element = null;
  await waitFor(() => {
    element = document.querySelector(`[data-template-key="${key}"]`);
    expect(element).not.toBeNull();
  });
  return element;
}

function renderButton(order) {
  api.getBooking.mockResolvedValue(order);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <UserProvider><SendUpdateButton booking={order} /></UserProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  messaging.listMessageTemplateOverrides.mockResolvedValue({ available: true, rows: [] });
  messaging.listMessageSettings.mockResolvedValue({ available: true, rows: [{ key: 'default_country_code', value: '91' }] });
  messaging.listBookingMessages.mockResolvedValue({ available: true, rows: [] });
  messaging.logBookingMessage.mockImplementation(async (values) => ({ id: 'log-1', ...values }));
  quotationsApi.listQuotations.mockResolvedValue({ available: true, rows: [] });
  techniciansApi.listTechnicians.mockResolvedValue(PARTNERS);
  api.listBookings.mockResolvedValue([]);
});

describe('Order message centre', () => {
  it("suggests the right customer message, in the customer's language, and opens it in WhatsApp", async () => {
    const user = userEvent.setup();
    renderButton(booking());
    await user.click(screen.getByRole('button', { name: 'Send update' }));

    expect(await screen.findByRole('heading', { name: 'Send update · BK-T1' })).toBeInTheDocument();
    const suggested = await screen.findByRole('region', { name: 'Suggested now' });
    const [first] = within(suggested).getAllByRole('button');
    expect(first).toHaveAttribute('data-template-key', 'customer.partner_on_the_way');

    const composer = await screen.findByRole('region', { name: 'Compose: Service expert on the way' });
    expect(within(composer).getByRole('button', { name: 'മലയാളം' })).toHaveAttribute('aria-pressed', 'true');
    // ETA is required: WhatsApp stays disabled until it is filled in.
    expect(within(composer).getByRole('button', { name: /Open in WhatsApp/ })).toBeDisabled();

    await user.type(within(composer).getByLabelText(/Expected arrival/), '20 മിനിറ്റിൽ');
    const link = within(composer).getByRole('link', { name: /Open in WhatsApp/ });
    expect(link.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/919847012345\?text=/);
    expect(decodeURIComponent(link.getAttribute('href'))).toContain('20 മിനിറ്റിൽ');
    expect(decodeURIComponent(link.getAttribute('href'))).toContain('Ravi K');

    link.addEventListener('click', (event) => event.preventDefault());
    await user.click(link);
    expect(messaging.logBookingMessage).toHaveBeenCalledWith(expect.objectContaining({
      booking_id: 'b1',
      template_key: 'customer.partner_on_the_way',
      audience: 'customer',
      recipient_phone: '919847012345',
      language: 'ml',
      channel: 'whatsapp_link',
      edited: false,
      actor_label: expect.any(String),
    }));
  });

  it('attaches the rate chart link and records hand-edited copies', async () => {
    const user = userEvent.setup();
    renderButton(booking({ customer: { id: 'c1', name: 'Anu', phone: '919847012345', preferred_language: 'en' } }));
    await user.click(screen.getByRole('button', { name: 'Send update' }));
    await user.click(await findTemplate('customer.booking_confirmed'));

    const composer = await screen.findByRole('region', { name: 'Compose: Booking confirmed' });
    await user.click(within(composer).getByRole('checkbox', { name: 'Attach Rate chart' }));
    const message = within(composer).getByLabelText('Message');
    expect(message.value).toContain('*Rate chart:* https://joboy.in/rates/ac');
    // Links go above the signature, which ends with the customer-care line.
    expect(message.value.indexOf('*Rate chart:*')).toBeLessThan(message.value.indexOf('Warm regards,\nTeam Joboy'));
    expect(message.value).toMatch(/Warm regards,\nTeam Joboy\n📞 Customer care: \+91/);

    await user.type(message, ' 🙏');
    await user.click(within(composer).getByRole('button', { name: 'Copy' }));
    expect(messaging.logBookingMessage).toHaveBeenCalledWith(expect.objectContaining({ template_key: 'customer.booking_confirmed', channel: 'copy', edited: true, language: 'en' }));
  });

  it('asks to assign a partner first and finds candidates for an availability request', async () => {
    const user = userEvent.setup();
    renderButton(booking({ status: 'pending', technician_id: null }));
    await user.click(screen.getByRole('button', { name: 'Send update' }));

    await user.click(await screen.findByRole('tab', { name: /Assigned partner/ }));
    expect(await screen.findByText(/No partner is assigned to this order yet/)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Find partners' }));
    const broadcast = await screen.findByRole('region', { name: 'Send to partners: Availability request' });
    expect(within(broadcast).getByText(/Shares the area only/)).toBeInTheDocument();
    const preview = within(broadcast).getByText(/New Job Available|नया काम उपलब्ध|പുതിയ ജോലി ലഭ്യമാണ്/);
    expect(preview.textContent).not.toContain('Anu');
    expect(preview.textContent).not.toContain('Flat 4B');

    const next = within(broadcast).getByRole('link', { name: /Open WhatsApp for .* \(1\/3\)/ });
    next.addEventListener('click', (event) => event.preventDefault());
    await user.click(next);
    expect(messaging.logBookingMessage).toHaveBeenCalledWith(expect.objectContaining({ template_key: 'partner.availability_request', audience: 'partner', technician_id: expect.any(String), channel: 'whatsapp_link' }));
    expect(await within(broadcast).findByRole('link', { name: /\(2\/3\)/ })).toBeInTheDocument();
  });

  it('opens from a complaint with the reference filled in and complaint messages first', async () => {
    const user = userEvent.setup();
    const order = booking({ customer: { id: 'c1', name: 'Anu', phone: '919847012345', preferred_language: 'en' } });
    api.getBooking.mockResolvedValue(order);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <SendUpdateButton booking={order} templateKey="customer.complaint_acknowledged" initialValues={{ complaint_ref: 'CM-LEAK01', complaint_details: 'Tap leaking again' }} focusStages={['issues', 'quality']} />
        </UserProvider>
      </QueryClientProvider>
    );
    await user.click(screen.getByRole('button', { name: 'Send update' }));

    const composer = await screen.findByRole('region', { name: 'Compose: Complaint registered' });
    expect(within(composer).getByLabelText('Complaint reference')).toHaveValue('CM-LEAK01');
    expect(within(composer).getByLabelText('Message').value).toContain('*Complaint ID:* CM-LEAK01');
    const suggested = screen.getByRole('region', { name: 'Suggested now' });
    expect(within(suggested).getAllByRole('button')[0]).toHaveAttribute('data-template-key', 'customer.complaint_acknowledged');
  });

  it('keeps working with built-in templates before the messaging migration', async () => {
    const user = userEvent.setup();
    messaging.listMessageTemplateOverrides.mockResolvedValue({ available: false, rows: [] });
    messaging.listBookingMessages.mockResolvedValue({ available: false, rows: [] });
    messaging.listMessageSettings.mockResolvedValue({ available: false, rows: [] });
    renderButton(booking({ customer: { id: 'c1', name: 'Anu', phone: '919847012345', preferred_language: 'en' } }));
    await user.click(screen.getByRole('button', { name: 'Send update' }));
    await user.click(await findTemplate('customer.booking_confirmed'));
    const composer = await screen.findByRole('region', { name: 'Compose: Booking confirmed' });
    await user.click(within(composer).getByRole('button', { name: 'Copy' }));
    expect(messaging.logBookingMessage).not.toHaveBeenCalled();
  });
});
