import { useState } from 'react';
import { formatDistanceStrict } from 'date-fns';
import { CheckCheck, Search, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { disabledReason } from '@/lib/messageTemplates/suggest';
import { STAGES } from '@/lib/messageTemplates/variables';
import { cn } from '@/lib/utils';

function sentLabel(sentAt, now) {
  const date = sentAt ? new Date(sentAt) : null;
  if (!date || Number.isNaN(date.getTime())) return 'Sent before';
  return `Sent ${formatDistanceStrict(date, now)} ago`;
}

function TemplateButton({ template, selected, reason, sentAt, now, onSelect, hint }) {
  return (
    <button
      type="button"
      data-template-key={template.key}
      aria-pressed={selected}
      disabled={Boolean(reason)}
      onClick={() => onSelect(template.key)}
      className={cn(
        'w-full rounded-xl border px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-55',
        selected ? 'border-primary bg-primary/8 shadow-sm' : 'border-border/70 bg-background/70 hover:border-primary/35'
      )}
    >
      <span className="flex items-center gap-2 text-[13px] font-semibold">
        <span className="min-w-0 flex-1 truncate">{template.title}</span>
        {template.customised ? <span className="text-info text-[10px] font-medium">Customised</span> : null}
      </span>
      <span className="text-muted-foreground mt-0.5 block text-[11px] leading-snug">{reason ?? hint ?? template.description}</span>
      {sentAt !== undefined ? (
        <span className="text-success mt-1 flex items-center gap-1 text-[10px] font-medium"><CheckCheck className="size-3" />{sentLabel(sentAt, now)}</span>
      ) : null}
    </button>
  );
}

/**
 * Suggested messages for the order's current state first, then every
 * template grouped by stage.
 */
export function TemplatePicker({ templates, suggestions, state, selectedKey, onSelect, now }) {
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const visible = templates.filter((template) => template.active !== false
    && (!term || `${template.title} ${template.description ?? ''}`.toLowerCase().includes(term)));
  const suggestedKeys = new Set(suggestions.map((item) => item.template.key));
  const groups = STAGES
    .map((stage) => ({ stage, items: visible.filter((template) => template.stage === stage.key && !(suggestedKeys.has(template.key) && !term)) }))
    .filter((group) => group.items.length);
  const sent = (key) => (state.sentKeys?.has?.(key) ? state.sentKeys.get(key) : undefined);

  return (
    <div className="space-y-3">
      <label className="relative block">
        <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" aria-hidden="true" />
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search templates" aria-label="Search templates" className="pl-8" />
      </label>

      {!term && suggestions.length ? (
        <section aria-label="Suggested now" className="space-y-1.5">
          <div className="text-primary flex items-center gap-1.5 text-[11px] font-bold tracking-wide uppercase"><Sparkles className="size-3.5" /> Suggested now</div>
          {suggestions.map(({ template, reasons }) => (
            <TemplateButton
              key={template.key}
              template={template}
              selected={selectedKey === template.key}
              sentAt={sent(template.key)}
              now={now}
              hint={reasons.filter((reason) => reason !== 'Sent before').join(' · ') || template.description}
              onSelect={onSelect}
            />
          ))}
        </section>
      ) : null}

      <div className="max-h-[50dvh] space-y-3 overflow-y-auto pr-1">
        {groups.map(({ stage, items }) => (
          <section key={stage.key} aria-label={stage.label} className="space-y-1.5">
            <div className="text-muted-foreground text-[10px] font-semibold tracking-wide uppercase">{stage.label}</div>
            {items.map((template) => (
              <TemplateButton
                key={template.key}
                template={template}
                selected={selectedKey === template.key}
                reason={disabledReason(template, state)}
                sentAt={sent(template.key)}
                now={now}
                onSelect={onSelect}
              />
            ))}
          </section>
        ))}
        {!groups.length && !(suggestions.length && !term) ? <p className="text-muted-foreground py-6 text-center text-xs">No templates match.</p> : null}
      </div>
    </div>
  );
}
