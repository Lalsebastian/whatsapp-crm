import { useState } from 'react';
import { MessageSquareShare } from 'lucide-react';
import { OrderMessageCentre } from '@/components/messaging/OrderMessageCentre';
import { BookingMessageHistory } from '@/components/messaging/BookingMessageHistory';
import { PricingTypeControl, QuotationPanel } from '@/components/quotations/QuotationPanel';
import { useOrder, useQuotations } from '@/hooks/useBookingMessages';

/**
 * Order drawer section: pricing type, the quotation and the messages sent.
 * Reads the order fresh so changes made here show immediately even in drawers
 * that hold a copy of the booking.
 */
export function OrderCommunications({ booking }) {
  const order = useOrder(booking);
  const { available } = useQuotations(order?.id);
  const [composer, setComposer] = useState(null);
  if (!order) return null;

  return (
    <section aria-label="Order communications" className="space-y-5">
      {available ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <MessageSquareShare className="size-4 text-info dark:text-primary" /> Pricing & quotation
          </div>
          <PricingTypeControl order={order} />
          <QuotationPanel order={order} onSend={(templateKey) => setComposer(templateKey)} />
        </div>
      ) : null}
      <BookingMessageHistory bookingId={order.id} />
      {composer ? <OrderMessageCentre booking={order} initialTemplateKey={composer} onClose={() => setComposer(null)} /> : null}
    </section>
  );
}
