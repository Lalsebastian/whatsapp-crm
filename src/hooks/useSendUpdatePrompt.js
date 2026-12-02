import { useCallback, useState } from 'react';
import { useMessageTemplates } from '@/hooks/useMessageTemplates';
import { templateForChange } from '@/lib/messageTemplates/prompts';
import { toast } from '@/lib/toast';

/*
 * After an agent changes an order (status, partner) offer the matching
 * message: a toast with a "Send update" button that opens the order's message
 * centre on that template. The view renders the centre from `composer`:
 *
 *   const { prompt, composer, close } = useSendUpdatePrompt();
 *   …onSuccess: () => prompt(booking, { type: 'status', to: 'rescheduled' })
 *   {composer ? <OrderMessageCentre {...composer} onClose={close} /> : null}
 *
 * Nothing is offered for bulk changes, for changes with no message (e.g. "in
 * progress"), or when the owner has switched that template off.
 */
export function useSendUpdatePrompt() {
  const { templates } = useMessageTemplates();
  const [composer, setComposer] = useState(null);
  const close = useCallback(() => setComposer(null), []);

  const prompt = useCallback((booking, change, { recipientName = null, initialValues = null, focusStages = [] } = {}) => {
    if (!booking?.id) return false;
    const target = templateForChange(change, booking);
    if (!target) return false;
    const template = templates.find((item) => item.key === target.templateKey);
    if (!template || template.active === false) return false;
    const name = recipientName
      ?? (target.audience === 'customer' ? booking.customer?.name : null)
      ?? (target.audience === 'customer' ? 'the customer' : 'the partner');
    toast({
      title: 'Let them know?',
      description: `Send “${template.title}” to ${name}.`,
      tone: 'info',
      // Long enough to read and decide; the default 5 s suits plain notices.
      duration: 12000,
      action: {
        label: 'Send update',
        onClick: () => setComposer({ booking, initialTemplateKey: target.templateKey, initialValues, focusStages }),
      },
    });
    return true;
  }, [templates]);

  return { prompt, composer, close };
}
