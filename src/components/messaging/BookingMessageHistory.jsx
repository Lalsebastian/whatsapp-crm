import { MessagesSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useBookingMessages } from '@/hooks/useBookingMessages';
import { useMessageTemplates } from '@/hooks/useMessageTemplates';
import { LANGUAGES } from '@/lib/messageTemplates/variables';
import { formatDateTime } from '@/lib/utils';

const CHANNEL = { whatsapp_link: 'Opened in WhatsApp', copy: 'Copied' };

/**
 * What was told to whom on this order. Records that a message was opened in
 * WhatsApp or copied — delivery is not tracked. Hidden until the messaging
 * migration is installed.
 */
export function BookingMessageHistory({ bookingId }) {
  const { messages, available, isLoading } = useBookingMessages(bookingId);
  const { templates } = useMessageTemplates();
  if (!available || isLoading) return null;
  const titleFor = (key) => templates.find((template) => template.key === key)?.title ?? key ?? 'Message';

  return (
    <section aria-label="Messages sent">
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold">
        <MessagesSquare className="size-4 text-info dark:text-primary" /> Messages sent
        <span className="text-muted-foreground font-normal">({messages.length})</span>
      </div>
      {messages.length ? (
        <ol className="space-y-2">
          {messages.map((message) => (
            <li key={message.id} className="rounded-xl border border-border/70 bg-muted/30 p-3">
              <details>
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">{titleFor(message.template_key)}</span>
                  <Badge variant={message.audience === 'partner' ? 'accent' : 'info'}>{message.audience === 'partner' ? 'Partner' : 'Customer'}</Badge>
                  <span className="text-muted-foreground text-xs">
                    to {message.recipient_name || 'recipient'} · {LANGUAGES.find((item) => item.code === message.language)?.native ?? message.language} · {CHANNEL[message.channel] ?? message.channel}{message.edited ? ' · edited' : ''}
                  </span>
                  <span className="text-muted-foreground ml-auto text-[11px]">{formatDateTime(message.created_at)}{message.actor_label ? ` · ${message.actor_label}` : ''}</span>
                </summary>
                <pre className="mt-2 font-sans text-xs whitespace-pre-wrap">{message.body}</pre>
              </details>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-muted-foreground text-xs">No messages sent from the CRM for this order yet.</p>
      )}
    </section>
  );
}
