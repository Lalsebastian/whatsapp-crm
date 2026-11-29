import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { computeQuotationTotals, defaultValidUntil } from '@/lib/quotations';
import { isHttpUrl } from '@/lib/messageTemplates/config';
import { formatCurrency } from '@/lib/utils';

const EMPTY_ITEM = { description: '', qty: 1, unit_price: '' };

function initialForm(source) {
  return {
    items: source?.items?.length ? source.items.map((item) => ({ description: item.description, qty: item.qty, unit_price: item.unit_price })) : [{ ...EMPTY_ITEM }],
    discount: source?.discount ?? '',
    taxPercent: source?.tax_percent ?? '',
    validUntil: source?.valid_until ?? defaultValidUntil(),
    documentUrl: source?.document_url ?? '',
    notes: source?.notes ?? '',
  };
}

/**
 * Create, edit or revise a quotation. `source` pre-fills the form (the draft
 * being edited, or the latest version when revising).
 */
export function QuotationEditor({ title, description, source = null, pending = false, error = null, onSave, onClose }) {
  const [form, setForm] = useState(() => initialForm(source));
  const totals = computeQuotationTotals(form.items, { discount: form.discount, taxPercent: form.taxPercent });
  const badLink = form.documentUrl.trim() && !isHttpUrl(form.documentUrl);
  const canSave = totals.items.length > 0 && !badLink && !pending;

  const setItem = (index, patch) => setForm((current) => ({ ...current, items: current.items.map((item, i) => (i === index ? { ...item, ...patch } : item)) }));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-muted-foreground grid grid-cols-[1fr_4.5rem_7rem_2rem] gap-2 text-[11px] font-medium">
              <span>Item</span><span>Qty</span><span>Unit price</span><span />
            </div>
            {form.items.map((item, index) => (
              <div key={index} className="grid grid-cols-[1fr_4.5rem_7rem_2rem] items-center gap-2">
                <Input aria-label={`Item ${index + 1} description`} value={item.description} placeholder="e.g. Gas refill (R32)" onChange={(event) => setItem(index, { description: event.target.value })} />
                <Input aria-label={`Item ${index + 1} quantity`} type="number" min="0" step="any" value={item.qty} onChange={(event) => setItem(index, { qty: event.target.value })} />
                <Input aria-label={`Item ${index + 1} unit price`} type="number" min="0" step="any" value={item.unit_price} placeholder="0" onChange={(event) => setItem(index, { unit_price: event.target.value })} />
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove item ${index + 1}`} disabled={form.items.length === 1} onClick={() => setForm((current) => ({ ...current, items: current.items.filter((_, i) => i !== index) }))}><Trash2 /></Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setForm((current) => ({ ...current, items: [...current.items, { ...EMPTY_ITEM }] }))}><Plus /> Add item</Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs font-medium">Discount<Input type="number" min="0" step="any" value={form.discount} placeholder="0" onChange={(event) => setForm({ ...form, discount: event.target.value })} /></label>
            <label className="space-y-1 text-xs font-medium">Tax / GST %<Input type="number" min="0" max="100" step="any" value={form.taxPercent} placeholder="0" onChange={(event) => setForm({ ...form, taxPercent: event.target.value })} /></label>
            <label className="space-y-1 text-xs font-medium">Valid until<Input type="date" value={form.validUntil} onChange={(event) => setForm({ ...form, validUntil: event.target.value })} /></label>
          </div>
          <label className="block space-y-1 text-xs font-medium">
            Quotation PDF / document link <span className="text-muted-foreground font-normal">(optional)</span>
            <Input value={form.documentUrl} placeholder="https://…" aria-invalid={badLink ? 'true' : undefined} onChange={(event) => setForm({ ...form, documentUrl: event.target.value })} />
            {badLink ? <span className="text-destructive text-[11px] font-normal">Use a full link starting with https://</span> : null}
          </label>
          <label className="block space-y-1 text-xs font-medium">
            Internal notes <span className="text-muted-foreground font-normal">(not sent to the customer)</span>
            <textarea className="bg-background min-h-16 w-full rounded-md border px-3 py-2 text-sm" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
          </label>

          <dl className="bg-muted/40 grid grid-cols-2 gap-x-4 gap-y-1 rounded-xl border p-3 text-sm">
            <dt className="text-muted-foreground">Subtotal</dt><dd className="tabular text-right">{formatCurrency(totals.subtotal)}</dd>
            {totals.discount ? <><dt className="text-muted-foreground">Discount</dt><dd className="tabular text-right">−{formatCurrency(totals.discount)}</dd></> : null}
            {totals.taxAmount ? <><dt className="text-muted-foreground">Tax ({totals.taxPercent}%)</dt><dd className="tabular text-right">{formatCurrency(totals.taxAmount)}</dd></> : null}
            <dt className="font-semibold">Total</dt><dd className="tabular text-right font-semibold" data-testid="quotation-total">{formatCurrency(totals.total)}</dd>
          </dl>
          {error ? <p className="text-destructive text-xs">{error.message}</p> : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={!canSave} onClick={() => onSave(form)}>{pending ? 'Saving…' : 'Save quotation'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
