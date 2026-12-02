import { useState } from 'react';
import { MessageSquareShare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OrderMessageCentre } from '@/components/messaging/OrderMessageCentre';

/**
 * Opens the order's message centre. The dialog is mounted only while open so
 * each opening starts fresh (current suggestions, cleared inputs).
 */
export function SendUpdateButton({ booking, templateKey = null, initialValues = null, focusStages = [], label = 'Send update', variant = 'default', size = 'sm', icon = true, disabled = false }) {
  const [open, setOpen] = useState(false);
  if (!booking) return null;
  return (
    <>
      <Button type="button" variant={variant} size={size} disabled={disabled} onClick={() => setOpen(true)}>
        {icon ? <MessageSquareShare /> : null}{label}
      </Button>
      {open ? <OrderMessageCentre booking={booking} initialTemplateKey={templateKey} initialValues={initialValues} focusStages={focusStages} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
