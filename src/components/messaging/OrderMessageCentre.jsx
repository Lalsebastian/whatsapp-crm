import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PanelSkeleton } from '@/components/data/EmptyState';
import { MessageComposer } from '@/components/messaging/MessageComposer';
import { PartnerBroadcast } from '@/components/messaging/PartnerBroadcast';
import { TemplatePicker } from '@/components/messaging/TemplatePicker';
import { queryKeys } from '@/lib/api';
import { markQuotationSent } from '@/lib/api/quotations';
import { latestQuotation } from '@/lib/quotations';
import { orderState, suggestTemplates } from '@/lib/messageTemplates/suggest';
import { useMessageTemplates, useMessagingConfig } from '@/hooks/useMessageTemplates';
import { useBookingMessages, useLogBookingMessage, useOrder, usePartnerDirectory, useQuotations } from '@/hooks/useBookingMessages';

const TABS = {
  customer: (template) => template.audience === 'customer',
  partner: (template) => template.audience === 'partner' && !template.broadcast,
  broadcast: (template) => template.audience === 'partner' && Boolean(template.broadcast),
};

function tabFor(template) {
  if (!template) return null;
  if (template.audience === 'customer') return 'customer';
  return template.broadcast ? 'broadcast' : 'partner';
}

/** Latest send per template key (the log is newest first). */
function sentKeyMap(messages) {
  const map = new Map();
  for (const message of messages) {
    if (message.template_key && !map.has(message.template_key)) map.set(message.template_key, message.created_at);
  }
  return map;
}

/**
 * The order's message centre: pick who to message (customer, assigned
 * partner, candidate partners), pick a template — suggested for the order's
 * state — and open it in WhatsApp or copy it.
 */
export function OrderMessageCentre({ booking, onClose, initialTemplateKey = null, initialValues = null, focusStages = [] }) {
  const queryClient = useQueryClient();
  const order = useOrder(booking);
  const [now] = useState(() => Date.now());
  const { templates, isLoading } = useMessageTemplates();
  const { config } = useMessagingConfig();
  const { partners, available: partnersAvailable } = usePartnerDirectory();
  const { quotations } = useQuotations(order?.id);
  const { messages, available: logAvailable } = useBookingMessages(order?.id);
  const log = useLogBookingMessage(order?.id, { available: logAvailable });
  const markSent = useMutation({
    mutationFn: (quotation) => markQuotationSent(quotation.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.quotations.booking(order?.id) }),
  });

  const initialTemplate = templates.find((template) => template.key === initialTemplateKey) ?? null;
  const [tabChoice, setTabChoice] = useState(null);
  const [selectedKey, setSelectedKey] = useState(initialTemplateKey);
  const tab = tabChoice ?? tabFor(initialTemplate) ?? 'customer';

  const assignedPartner = partners.find((partner) => partner.id === order?.technician_id) ?? order?.technician ?? null;
  const sentKeys = sentKeyMap(messages);
  const state = orderState(order, { hasPartner: Boolean(assignedPartner), quotations, sentKeys, now, focusStages });
  const tabTemplates = templates.filter(TABS[tab]);
  const suggestions = suggestTemplates(tabTemplates, state);
  const selected = tabTemplates.find((template) => template.key === selectedKey)
    ?? suggestions[0]?.template
    ?? null;
  const latest = latestQuotation(quotations);

  const recipient = tab === 'customer'
    ? { name: order?.customer?.name, phone: order?.customer?.phone, preferredLanguage: order?.customer?.preferred_language }
    : assignedPartner
      ? { name: assignedPartner.name, phone: assignedPartner.phone, preferredLanguage: assignedPartner.preferred_language, technicianId: assignedPartner.id }
      : null;

  function changeTab(next) {
    setTabChoice(next);
    setSelectedKey(null);
  }

  let body;
  // A complaint passes only { id, reference }; wait for the full order.
  if (isLoading || !order || !('status' in order)) body = <PanelSkeleton rows={4} />;
  else if (tab === 'partner' && !assignedPartner) {
    body = (
      <div className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
        {partnersAvailable ? 'No partner is assigned to this order yet. Use Find partners to ask who is available, then assign one.' : 'The technician directory is not installed, so partner messages are unavailable.'}
      </div>
    );
  } else if (!selected) {
    body = (
      <div className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
        Nothing is due for this order right now. Pick any message from the list.
      </div>
    );
  } else if (tab === 'broadcast') {
    body = <PartnerBroadcast key={selected.key} template={selected} order={order} partners={partners} quotations={quotations} config={config} onLog={log} />;
  } else {
    body = (
      <MessageComposer
        key={`${tab}:${selected.key}:${recipient?.phone ?? ''}`}
        template={selected}
        order={order}
        recipient={recipient}
        partner={assignedPartner}
        quotations={quotations}
        config={config}
        onLog={log}
        quotationToMark={latest}
        onMarkQuotationSent={(quotation) => markSent.mutate(quotation)}
        initialValues={initialValues}
      />
    );
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose?.()}>
      <DialogContent className="max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-5xl overflow-y-auto p-5 sm:p-6">
        <DialogHeader>
          <DialogTitle>Send update · {order?.reference}</DialogTitle>
          <DialogDescription>
            Pick a message, check it, then open it in WhatsApp or copy it. Nothing is sent until you press send in WhatsApp.
          </DialogDescription>
        </DialogHeader>
        <Tabs value={tab} onValueChange={changeTab}>
          <TabsList className="h-auto w-full flex-wrap justify-start sm:w-fit">
            <TabsTrigger value="customer">Customer{order?.customer?.name ? ` · ${order.customer.name}` : ''}</TabsTrigger>
            <TabsTrigger value="partner">Assigned partner{assignedPartner?.name ? ` · ${assignedPartner.name}` : ''}</TabsTrigger>
            <TabsTrigger value="broadcast">Find partners</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="grid min-w-0 gap-5 md:grid-cols-[17rem_minmax(0,1fr)]">
          <TemplatePicker
            key={tab}
            templates={tab === 'partner' && !assignedPartner ? [] : tabTemplates}
            suggestions={tab === 'partner' && !assignedPartner ? [] : suggestions}
            state={state}
            selectedKey={selected?.key ?? null}
            onSelect={setSelectedKey}
            now={now}
          />
          <div className="min-w-0">{body}</div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
