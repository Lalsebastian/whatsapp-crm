import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/lib/api/messageTemplates', () => ({
  listMessageTemplateOverrides: vi.fn(),
  listMessageSettings: vi.fn(),
  listBookingMessages: vi.fn(),
  logBookingMessage: vi.fn(),
}));
vi.mock('@/lib/api/quotations', () => ({ listQuotations: vi.fn(), markQuotationSent: vi.fn() }));
vi.mock('@/lib/api/technicians', async (importOriginal) => ({ ...(await importOriginal()), listTechnicians: vi.fn() }));
vi.mock('@/lib/api', async (importOriginal) => ({ ...(await importOriginal()), getBooking: vi.fn(), listBookings: vi.fn() }));

const api = await import('@/lib/api');
const messaging = await import('@/lib/api/messageTemplates');
const quotationsApi = await import('@/lib/api/quotations');
const techniciansApi = await import('@/lib/api/technicians');
const { setToastPublisher } = await import('@/lib/toast');
const { useSendUpdatePrompt } = await import('@/hooks/useSendUpdatePrompt');
const { OrderMessageCentre } = await import('@/components/messaging/OrderMessageCentre');
const { UserProvider } = await import('@/hooks/useCurrentUser');

const ORDER = {
  id: 'b7',
  reference: 'BK-R7',
  status: 'rescheduled',
  scheduled_date: '2026-12-05',
  scheduled_time: '10:00:00',
  technician_id: 't1',
  service: { name: 'Plumbing' },
  customer: { id: 'c1', name: 'Omar Haddad', phone: '971501110002', preferred_language: 'en' },
  property: { area: 'Kakkanad', city: 'Kochi' },
};

function Harness({ change, options }) {
  const { prompt, composer, close } = useSendUpdatePrompt();
  return (
    <>
      <button type="button" onClick={() => prompt(ORDER, change, options)}>Trigger</button>
      {composer ? <OrderMessageCentre {...composer} onClose={close} /> : null}
    </>
  );
}

function renderHarness(props) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <UserProvider><Harness {...props} /></UserProvider>
    </QueryClientProvider>
  );
}

const toasts = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  setToastPublisher(toasts);
  messaging.listMessageTemplateOverrides.mockResolvedValue({ available: true, rows: [] });
  messaging.listMessageSettings.mockResolvedValue({ available: true, rows: [] });
  messaging.listBookingMessages.mockResolvedValue({ available: true, rows: [] });
  quotationsApi.listQuotations.mockResolvedValue({ available: true, rows: [] });
  techniciansApi.listTechnicians.mockResolvedValue([{ id: 't1', name: 'Ravi K', phone: '919847000001', active: true }]);
  api.getBooking.mockResolvedValue(ORDER);
  api.listBookings.mockResolvedValue([]);
});

afterEach(() => setToastPublisher(null));

async function triggerUntilToast() {
  // Templates load asynchronously; prompt() offers nothing until they have.
  await waitFor(() => {
    fireEvent.click(screen.getByRole('button', { name: 'Trigger' }));
    expect(toasts).toHaveBeenCalled();
  });
  return toasts.mock.calls.at(-1)[0];
}

describe('Send-update prompt', () => {
  it('offers the matching message after a status change and opens it', async () => {
    renderHarness({ change: { type: 'status', to: 'rescheduled' } });
    const offer = await triggerUntilToast();
    expect(offer).toEqual(expect.objectContaining({ title: 'Let them know?', description: 'Send “Reschedule confirmed” to Omar Haddad.' }));

    act(() => offer.action.onClick());
    expect(await screen.findByRole('region', { name: 'Compose: Reschedule confirmed' })).toBeInTheDocument();
  });

  it('offers job details to a newly assigned partner', async () => {
    renderHarness({ change: { type: 'assigned', partnerId: 't1' }, options: { recipientName: 'Ravi K' } });
    const offer = await triggerUntilToast();
    expect(offer.description).toBe('Send “Job confirmed to you” to Ravi K.');
  });

  it('offers nothing when no message fits or the owner switched it off', async () => {
    renderHarness({ change: { type: 'status', to: 'in_progress' } });
    await waitFor(() => expect(messaging.listMessageTemplateOverrides).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 50));
    fireEvent.click(screen.getByRole('button', { name: 'Trigger' }));
    expect(toasts).not.toHaveBeenCalled();
  });

  it('respects a template switched off in Control Centre', async () => {
    messaging.listMessageTemplateOverrides.mockResolvedValue({ available: true, rows: [{ id: 'r1', key: 'customer.reschedule_confirmed', is_custom: false, body: {}, active: false }] });
    renderHarness({ change: { type: 'status', to: 'rescheduled' } });
    await waitFor(() => expect(messaging.listMessageTemplateOverrides).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 50));
    fireEvent.click(screen.getByRole('button', { name: 'Trigger' }));
    expect(toasts).not.toHaveBeenCalled();
  });
});
