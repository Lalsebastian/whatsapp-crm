import { useQuery } from '@tanstack/react-query';
import { MessageSquareShare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SendUpdateButton } from '@/components/messaging/SendUpdateButton';
import { getBooking, queryKeys } from '@/lib/api';
import { COMPLAINT_FOCUS_STAGES, complaintBookingId, complaintValues, templateForChange } from '@/lib/messageTemplates/prompts';

/**
 * "Send update" from a complaint: opens the linked order's message centre on
 * the complaint follow-up ("Complaint registered" while open, "Issue resolved"
 * once resolved) with the complaint reference and description filled in, and
 * complaint/warranty messages suggested first.
 */
export function ComplaintSendUpdateButton({ complaint }) {
  const bookingId = complaintBookingId(complaint);
  const order = useQuery({
    queryKey: queryKeys.bookings.detail(bookingId),
    queryFn: () => getBooking(bookingId),
    enabled: Boolean(bookingId),
  });
  if (!complaint) return null;
  if (!bookingId || (order.isSuccess && !order.data)) {
    return <span className="text-muted-foreground text-xs">Link this complaint to an order to send templated updates.</span>;
  }
  if (!order.data) {
    return <Button type="button" size="sm" disabled><MessageSquareShare />{order.isError ? 'Order unavailable' : 'Loading order…'}</Button>;
  }
  const target = templateForChange({ type: 'complaint', status: complaint.status });
  return (
    <SendUpdateButton
      booking={order.data}
      templateKey={target?.templateKey ?? null}
      initialValues={complaintValues(complaint)}
      focusStages={COMPLAINT_FOCUS_STAGES}
    />
  );
}
