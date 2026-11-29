import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FilePlus2, FileText, PencilLine, Send, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/data/StatusBadge';
import { QuotationEditor } from '@/components/quotations/QuotationEditor';
import { queryKeys, updateBooking } from '@/lib/api';
import { createQuotation, decideQuotation, updateQuotation } from '@/lib/api/quotations';
import {
  PRICING_TYPES,
  QUOTATION_STATUS,
  effectivePricingType,
  effectiveQuotationStatus,
  normalizeItems,
  servicePricingType,
  sortQuotations,
} from '@/lib/quotations';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import { useActorLabel, useQuotations } from '@/hooks/useBookingMessages';
import { toast } from '@/lib/toast';

const FOLLOW_SERVICE = 'service';

/**
 * Fixed price or quotation basis for this order. "Follow service" clears the
 * override so the service setting decides.
 */
export function PricingTypeControl({ order }) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (pricingType) => updateBooking(order.id, { pricing_type: pricingType }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all }),
    onError: (error) => toast({ title: 'Could not change the pricing type', description: error.message, tone: 'error' }),
  });
  const serviceType = servicePricingType(order);
  const value = order.pricing_type === 'fixed' || order.pricing_type === 'quotation' ? order.pricing_type : FOLLOW_SERVICE;
  return (
    <label className="flex flex-wrap items-center gap-2 text-xs font-medium">
      Pricing
      <Select value={value} onValueChange={(next) => mutation.mutate(next === FOLLOW_SERVICE ? null : next)} disabled={mutation.isPending}>
        <SelectTrigger size="sm" className="min-w-44" aria-label="Order pricing type"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={FOLLOW_SERVICE}>Follow service ({PRICING_TYPES[serviceType].short})</SelectItem>
          <SelectItem value="fixed">{PRICING_TYPES.fixed.label}</SelectItem>
          <SelectItem value="quotation">{PRICING_TYPES.quotation.label}</SelectItem>
        </SelectContent>
      </Select>
    </label>
  );
}

function DecisionDialog({ quotation, status, pending, onConfirm, onClose }) {
  const [note, setNote] = useState('');
  const [updateOrderValue, setUpdateOrderValue] = useState(true);
  const approving = status === 'approved';
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{approving ? 'Customer approved the quotation' : 'Customer declined the quotation'}</DialogTitle>
          <DialogDescription>Quotation v{quotation.version} · {formatCurrency(quotation.total)}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <label className="block space-y-1 text-xs font-medium">
            Note <span className="text-muted-foreground font-normal">(optional)</span>
            <textarea className="bg-background min-h-16 w-full rounded-md border px-3 py-2 text-sm" value={note} placeholder={approving ? 'Approved on WhatsApp at 11:40' : 'Customer found it too expensive'} onChange={(event) => setNote(event.target.value)} />
          </label>
          {approving ? (
            <label className="flex items-center gap-2 text-xs">
              <Checkbox checked={updateOrderValue} onCheckedChange={(checked) => setUpdateOrderValue(checked === true)} aria-label="Update order value" />
              Update order value to {formatCurrency(quotation.total)}
            </label>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant={approving ? 'default' : 'destructive'} disabled={pending} onClick={() => onConfirm({ note, updateOrderValue: approving && updateOrderValue })}>
            {pending ? 'Saving…' : approving ? 'Mark approved' : 'Mark declined'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The order's quotation: latest version with status, items and validity, and
 * the actions that move it along. Earlier versions stay readable.
 */
export function QuotationPanel({ order, onSend }) {
  const queryClient = useQueryClient();
  const actorLabel = useActorLabel();
  const { quotations, available, isLoading } = useQuotations(order?.id);
  const [editor, setEditor] = useState(null);
  const [decision, setDecision] = useState(null);
  const sorted = sortQuotations(quotations);
  const latest = sorted[0] ?? null;
  const older = sorted.slice(1);
  const status = effectiveQuotationStatus(latest);
  const quotationBasis = effectivePricingType(order) === 'quotation';

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.quotations.booking(order.id) });
    queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all });
  };
  const save = useMutation({
    mutationFn: ({ mode, form }) => (mode === 'edit' ? updateQuotation(latest.id, form) : createQuotation(order.id, form, { existing: quotations, actorLabel })),
    onSuccess: (_, { mode }) => {
      refresh();
      setEditor(null);
      toast({ title: mode === 'edit' ? 'Quotation updated' : 'Quotation saved', description: 'Send it to the customer from here when ready.', tone: 'info' });
    },
  });
  const decide = useMutation({
    mutationFn: ({ quotation, status: next, note, updateOrderValue }) => decideQuotation(quotation, { status: next, note, updateOrderValue }),
    onSuccess: (_, { status: next }) => {
      refresh();
      setDecision(null);
      toast({ title: next === 'approved' ? 'Quotation approved' : 'Quotation declined', description: 'Let the customer and partner know from Send update.', tone: 'info' });
    },
    onError: (error) => toast({ title: 'Could not save the decision', description: error.message, tone: 'error' }),
  });

  if (!order || isLoading || !available) return null;
  if (!quotationBasis && !latest) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed p-3 text-xs">
        <span className="text-muted-foreground">Fixed-price order. Found extra work? Add a quotation for the customer to approve.</span>
        <Button size="sm" variant="outline" onClick={() => setEditor({ mode: 'create' })}><FilePlus2 /> Add quotation</Button>
        {editor ? <QuotationEditor title="New quotation" description={`For ${order.reference} · ${order.service?.name ?? ''}`} pending={save.isPending} error={save.error} onClose={() => setEditor(null)} onSave={(form) => save.mutate({ mode: 'create', form })} /> : null}
      </div>
    );
  }

  const canDecide = latest && ['draft', 'sent', 'expired'].includes(status);
  const sendKey = latest?.version > 1 ? 'customer.quotation_revised' : 'customer.quotation_shared';

  return (
    <section aria-label="Quotation" className="space-y-3 rounded-2xl border border-primary/15 bg-primary/[0.03] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <FileText className="size-4 text-info dark:text-primary" />
        <h3 className="text-sm font-semibold">Quotation{latest ? ` v${latest.version}` : ''}</h3>
        {latest ? <StatusBadge tone={QUOTATION_STATUS[status]?.tone ?? 'neutral'}>{QUOTATION_STATUS[status]?.label ?? status}</StatusBadge> : null}
        {latest ? <span className="tabular ml-auto text-base font-semibold">{formatCurrency(latest.total)}</span> : null}
      </div>

      {latest ? (
        <>
          <ul className="space-y-1 text-sm">
            {normalizeItems(latest.items).map((item, index) => (
              <li key={`${item.description}-${index}`} className="flex justify-between gap-3">
                <span>{item.description}{item.qty !== 1 ? ` × ${item.qty}` : ''}</span>
                <span className="tabular text-muted-foreground">{formatCurrency(item.amount)}</span>
              </li>
            ))}
            {Number(latest.discount) > 0 ? (
              <li className="text-muted-foreground flex justify-between gap-3"><span>Discount</span><span className="tabular">−{formatCurrency(latest.discount)}</span></li>
            ) : null}
            {Number(latest.tax_amount) > 0 ? (
              <li className="text-muted-foreground flex justify-between gap-3"><span>Tax ({Number(latest.tax_percent)}%)</span><span className="tabular">{formatCurrency(latest.tax_amount)}</span></li>
            ) : null}
          </ul>
          <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
            {latest.valid_until ? <span>Valid until {formatDate(latest.valid_until)}</span> : null}
            {latest.sent_at ? <span>Sent {formatDateTime(latest.sent_at)}</span> : null}
            {latest.decided_at ? <span>Decided {formatDateTime(latest.decided_at)}</span> : null}
            {latest.document_url ? <a className="text-info underline" href={latest.document_url} target="_blank" rel="noreferrer">Quotation document</a> : null}
          </div>
          {latest.decision_note ? <p className="text-xs">“{latest.decision_note}”</p> : null}
        </>
      ) : (
        <p className="text-muted-foreground text-xs">Quotation-basis order. After the expert inspects, add the itemised quotation here and send it for approval.</p>
      )}

      <div className="flex flex-wrap gap-2">
        {!latest ? <Button size="sm" onClick={() => setEditor({ mode: 'create' })}><FilePlus2 /> Create quotation</Button> : null}
        {latest && status === 'draft' ? <Button size="sm" variant="outline" onClick={() => setEditor({ mode: 'edit' })}><PencilLine /> Edit</Button> : null}
        {latest ? <Button size="sm" variant="outline" onClick={() => setEditor({ mode: 'revise' })}><FilePlus2 /> Revise</Button> : null}
        {canDecide ? <Button size="sm" variant="outline" onClick={() => setDecision('approved')}><CheckCircle2 /> Mark approved</Button> : null}
        {canDecide ? <Button size="sm" variant="outline" onClick={() => setDecision('declined')}><XCircle /> Mark declined</Button> : null}
        {latest && ['draft', 'sent', 'expired'].includes(status) ? <Button size="sm" onClick={() => onSend?.(sendKey)}><Send /> Send to customer</Button> : null}
      </div>

      {older.length ? (
        <details className="text-xs">
          <summary className="text-muted-foreground cursor-pointer">Earlier versions ({older.length})</summary>
          <ul className="mt-2 space-y-1">
            {older.map((quote) => (
              <li key={quote.id} className="flex justify-between gap-3">
                <span>v{quote.version} · {QUOTATION_STATUS[effectiveQuotationStatus(quote)]?.label}</span>
                <span className="tabular">{formatCurrency(quote.total)}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {editor ? (
        <QuotationEditor
          title={editor.mode === 'edit' ? `Edit quotation v${latest.version}` : editor.mode === 'revise' ? `Revise quotation (v${(latest?.version ?? 0) + 1})` : 'New quotation'}
          description={`For ${order.reference} · ${order.service?.name ?? ''}`}
          source={editor.mode === 'create' ? null : latest}
          pending={save.isPending}
          error={save.error}
          onClose={() => setEditor(null)}
          onSave={(form) => save.mutate({ mode: editor.mode === 'edit' ? 'edit' : 'create', form })}
        />
      ) : null}
      {decision && latest ? (
        <DecisionDialog
          quotation={latest}
          status={decision}
          pending={decide.isPending}
          onClose={() => setDecision(null)}
          onConfirm={({ note, updateOrderValue }) => decide.mutate({ quotation: latest, status: decision, note, updateOrderValue })}
        />
      ) : null}
    </section>
  );
}
