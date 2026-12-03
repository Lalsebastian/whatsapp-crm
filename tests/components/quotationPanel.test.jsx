import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/lib/api/messageTemplates', () => ({
  listMessageTemplateOverrides: vi.fn(),
  listMessageSettings: vi.fn(),
  listBookingMessages: vi.fn(),
  logBookingMessage: vi.fn(),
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
const { OrderCommunications } = await import('@/components/messaging/OrderCommunications');
const { UserProvider } = await import('@/hooks/useCurrentUser');

const ORDER = {
  id: 'b9',
  reference: 'BK-Q9',
  status: 'in_progress',
  scheduled_date: '2026-11-30',
  scheduled_time: '10:00:00',
  price: 199,
  technician_id: 't1',
  pricing_type: null,
  service: { name: 'Bathroom renovation', pricing_type: 'quotation', visit_charge: 199 },
  customer: { id: 'c1', name: 'Anu', phone: '919847012345', preferred_language: 'en' },
  property: { area: 'Kakkanad', city: 'Kochi' },
};

const DRAFT = { id: 'q1', booking_id: 'b9', version: 1, status: 'draft', total: 4850, items: [{ description: 'Tiling', qty: 10, unit_price: 400 }, { description: 'Labour', qty: 1, unit_price: 850 }], valid_until: '2099-12-06' };

function renderPanel() {
  api.getBooking.mockResolvedValue(ORDER);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <UserProvider><OrderCommunications booking={ORDER} /></UserProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  messaging.listMessageTemplateOverrides.mockResolvedValue({ available: true, rows: [] });
  messaging.listMessageSettings.mockResolvedValue({ available: true, rows: [] });
  messaging.listBookingMessages.mockResolvedValue({ available: true, rows: [] });
  techniciansApi.listTechnicians.mockResolvedValue([{ id: 't1', name: 'Ravi K', phone: '919847000001', active: true }]);
  api.listBookings.mockResolvedValue([]);
});

describe('Quotation panel', () => {
  it('creates an itemised quotation with a live total', async () => {
    const user = userEvent.setup();
    quotationsApi.listQuotations.mockResolvedValue({ available: true, rows: [] });
    quotationsApi.createQuotation.mockResolvedValue({ ...DRAFT });
    renderPanel();

    await user.click(await screen.findByRole('button', { name: 'Create quotation' }));
    const dialog = await screen.findByRole('dialog', { name: 'New quotation' });
    await user.type(within(dialog).getByLabelText('Item 1 description'), 'Tiling');
    await user.clear(within(dialog).getByLabelText('Item 1 quantity'));
    await user.type(within(dialog).getByLabelText('Item 1 quantity'), '10');
    await user.type(within(dialog).getByLabelText('Item 1 unit price'), '400');
    await user.click(within(dialog).getByRole('button', { name: 'Add item' }));
    await user.type(within(dialog).getByLabelText('Item 2 description'), 'Labour');
    await user.type(within(dialog).getByLabelText('Item 2 unit price'), '850');
    expect(within(dialog).getByTestId('quotation-total')).toHaveTextContent('4,850');

    await user.click(within(dialog).getByRole('button', { name: 'Save quotation' }));
    await waitFor(() => expect(quotationsApi.createQuotation).toHaveBeenCalled());
    const [bookingId, form, options] = quotationsApi.createQuotation.mock.calls[0];
    expect(bookingId).toBe('b9');
    expect(form.items).toEqual([
      { description: 'Tiling', qty: '10', unit_price: '400' },
      { description: 'Labour', qty: 1, unit_price: '850' },
    ]);
    expect(options).toEqual(expect.objectContaining({ existing: [] }));
  });

  it('records approval, updates the order value and sends the quotation from the message centre', async () => {
    const user = userEvent.setup();
    quotationsApi.listQuotations.mockResolvedValue({ available: true, rows: [DRAFT] });
    quotationsApi.decideQuotation.mockResolvedValue({ ...DRAFT, status: 'approved' });
    renderPanel();

    const panel = await screen.findByRole('region', { name: 'Quotation' });
    expect(within(panel).getByText('Draft')).toBeInTheDocument();
    expect(within(panel).getByText(/Tiling × 10/)).toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Send to customer' }));
    const selected = await waitFor(() => {
      const element = document.querySelector('[data-template-key="customer.quotation_shared"][aria-pressed="true"]');
      expect(element).not.toBeNull();
      return element;
    });
    expect(selected).toBeInTheDocument();
    const message = await screen.findByLabelText('Message');
    expect(message.value).toContain('• Tiling × 10');
    expect(message.value).toContain('*Quotation:* Version 1');
    expect(screen.getByRole('checkbox', { name: 'Mark quotation as sent' })).toBeChecked();
    await user.keyboard('{Escape}');

    await user.click(within(await screen.findByRole('region', { name: 'Quotation' })).getByRole('button', { name: 'Mark approved' }));
    const dialog = await screen.findByRole('dialog', { name: 'Customer approved the quotation' });
    expect(within(dialog).getByRole('checkbox', { name: 'Update order value' })).toBeChecked();
    await user.click(within(dialog).getByRole('button', { name: 'Mark approved' }));
    await waitFor(() => expect(quotationsApi.decideQuotation).toHaveBeenCalledWith(expect.objectContaining({ id: 'q1' }), { status: 'approved', note: '', updateOrderValue: true }));
  });

  it('offers an extra-work quotation on fixed-price orders', async () => {
    quotationsApi.listQuotations.mockResolvedValue({ available: true, rows: [] });
    api.getBooking.mockResolvedValue({ ...ORDER, service: { name: 'AC service', pricing_type: 'fixed' } });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <UserProvider><OrderCommunications booking={{ ...ORDER, service: { name: 'AC service', pricing_type: 'fixed' } }} /></UserProvider>
      </QueryClientProvider>
    );
    expect(await screen.findByText(/Fixed-price order. Found extra work\?/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add quotation' })).toBeInTheDocument();
  });

  it('stays hidden before the messaging migration is installed', async () => {
    quotationsApi.listQuotations.mockResolvedValue({ available: false, rows: [] });
    messaging.listBookingMessages.mockResolvedValue({ available: false, rows: [] });
    renderPanel();
    await waitFor(() => expect(quotationsApi.listQuotations).toHaveBeenCalled());
    expect(screen.queryByRole('region', { name: 'Quotation' })).not.toBeInTheDocument();
    expect(screen.queryByText('Pricing & quotation')).not.toBeInTheDocument();
  });
});
