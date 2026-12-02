import { useState } from 'react';
import { AlertTriangle, Copy, Languages, Link2, MessageCircle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { composeMessage, hasPlaceholder } from '@/lib/messageTemplates/compose';
import { availableLinks } from '@/lib/messageTemplates/links';
import { normalizeWhatsappNumber } from '@/lib/messageTemplates/phone';
import { pickLanguage } from '@/lib/messageTemplates/render';
import { AUTO_VARIABLES, LANGUAGES } from '@/lib/messageTemplates/variables';
import { whatsappReplyLink } from '@/lib/handoff';
import { formatPhone } from '@/lib/utils';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';

const URL_PATTERN = /https?:\/\/[^\s*]+/gi;
const LONG_LINK = 4000;
const QUOTATION_SEND_KEYS = new Set(['customer.quotation_shared', 'customer.quotation_revised']);

function variableLabel(key) {
  return AUTO_VARIABLES.find((variable) => variable.key === key)?.label ?? key.replaceAll('_', ' ');
}

/**
 * Language toggle shared by the composer and the partner broadcast.
 */
export function LanguageToggle({ value, onChange, label = 'Message language' }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      <Languages className="text-muted-foreground size-3.5" aria-hidden="true" />
      {LANGUAGES.map((language) => (
        <button
          key={language.code}
          type="button"
          aria-pressed={value === language.code}
          onClick={() => onChange(language.code)}
          className={cn(
            'rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
            value === language.code ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:border-primary/40'
          )}
          title={language.label}
        >
          {language.native}
        </button>
      ))}
    </div>
  );
}

/** Fields for a template's inputs plus fill-ins for missing order values. */
export function TemplateFields({ template, values, onChange, fillIns = [], idPrefix }) {
  const inputs = template.inputs ?? [];
  if (!inputs.length && !fillIns.length) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {inputs.map((input) => {
        const id = `${idPrefix}-${input.key}`;
        const props = {
          id,
          value: values[input.key] ?? '',
          placeholder: input.placeholder,
          onChange: (event) => onChange(input.key, event.target.value),
          'aria-required': input.required ? 'true' : undefined,
        };
        return (
          <label key={input.key} htmlFor={id} className={cn('space-y-1 text-xs font-medium', input.type === 'textarea' && 'sm:col-span-2')}>
            <span>{input.label}{input.required ? '' : <span className="text-muted-foreground font-normal"> (optional)</span>}</span>
            {input.type === 'textarea'
              ? <textarea {...props} rows={2} className="bg-background w-full rounded-md border px-3 py-2 text-sm" />
              : <Input {...props} />}
          </label>
        );
      })}
      {fillIns.map((key) => {
        const id = `${idPrefix}-fill-${key}`;
        return (
          <label key={key} htmlFor={id} className="space-y-1 text-xs font-medium">
            <span>{variableLabel(key)} <span className="text-warning font-normal">(not on this order)</span></span>
            <Input id={id} value={values[key] ?? ''} onChange={(event) => onChange(key, event.target.value)} />
          </label>
        );
      })}
    </div>
  );
}

/**
 * Prepares one message for one recipient. Nothing is sent from the CRM: the
 * agent opens the prefilled chat in WhatsApp (wa.me) or copies the text, and
 * that action is recorded on the order.
 */
export function MessageComposer({
  template,
  order,
  recipient,
  partner = null,
  quotations = [],
  config,
  onLog,
  quotationToMark = null,
  onMarkQuotationSent,
  initialValues = null,
}) {
  const audience = template.audience;
  const [language, setLanguage] = useState(() => pickLanguage(recipient?.preferredLanguage));
  const [values, setValues] = useState(() => ({ ...(initialValues ?? {}) }));
  const [links, setLinks] = useState({});
  const [drafts, setDrafts] = useState({});
  const [markSent, setMarkSent] = useState(true);

  const composed = composeMessage({ template, order, audience, partner, quotations, config, language, values, links });
  const draft = drafts[language];
  const text = draft ?? composed.text;
  const edited = draft !== undefined && draft !== composed.text;
  const linkOptions = audience === 'customer'
    ? availableLinks(composed.vars).filter((option) => !String(template.body?.en ?? '').includes(`{{${option.variable}`))
    : [];
  const phone = normalizeWhatsappNumber(recipient?.phone, config?.defaultCountryCode);
  const link = phone ? whatsappReplyLink(phone, text) : null;
  const unresolved = edited ? hasPlaceholder(text) : composed.missing.length > 0;
  const blocked = composed.blocked.length > 0;
  const canSend = Boolean(text.trim()) && !unresolved && !blocked;
  const urls = [...new Set(text.match(URL_PATTERN) ?? [])];
  const showMarkSent = Boolean(quotationToMark && QUOTATION_SEND_KEYS.has(template.key) && quotationToMark.status === 'draft');
  const idPrefix = `compose-${template.key.replaceAll('.', '-')}`;

  function record(channel) {
    onLog?.({
      template_key: template.key,
      audience,
      technician_id: audience === 'partner' ? recipient?.technicianId ?? null : null,
      recipient_name: recipient?.name ?? null,
      recipient_phone: phone ?? recipient?.phone ?? null,
      language: composed.usedLanguage,
      body: text,
      channel,
      edited,
    });
    if (showMarkSent && markSent) onMarkQuotationSent?.(quotationToMark);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      record('copy');
      toast({ title: 'Message copied', description: 'Paste it into WhatsApp to send.', tone: 'info' });
    } catch {
      toast({ title: 'Could not copy the message', description: 'Select the text and copy it manually.', tone: 'error' });
    }
  }

  function openWhatsapp() {
    record('whatsapp_link');
    toast({ title: 'Opened in WhatsApp', description: `Press send in WhatsApp to deliver it to ${recipient?.name ?? 'the recipient'}.`, tone: 'info' });
  }

  return (
    <section className="space-y-4" aria-label={`Compose: ${template.title}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{template.title}</h3>
          <p className="text-muted-foreground text-xs">
            To {recipient?.name || 'recipient'}{recipient?.phone ? ` · ${formatPhone(phone ?? recipient.phone)}` : ''}
          </p>
        </div>
        <LanguageToggle value={language} onChange={setLanguage} />
      </div>

      {composed.fallback ? (
        <p className="text-warning text-xs">No {LANGUAGES.find((item) => item.code === language)?.label} version of this template yet — showing English.</p>
      ) : null}

      <TemplateFields
        template={template}
        values={{ ...composed.inputValues, ...values }}
        fillIns={composed.fillIns}
        idPrefix={idPrefix}
        onChange={(key, value) => setValues((current) => ({ ...current, [key]: value }))}
      />

      {linkOptions.length ? (
        <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <legend className="mb-1.5 flex items-center gap-1.5 font-medium"><Link2 className="size-3.5" /> Attach links</legend>
          {linkOptions.map((option) => (
            <label key={option.key} className="flex items-center gap-2">
              <Checkbox
                checked={Boolean(links[option.key])}
                onCheckedChange={(checked) => setLinks((current) => ({ ...current, [option.key]: checked === true }))}
                aria-label={`Attach ${option.label.en}`}
              />
              {option.label.en}
            </label>
          ))}
        </fieldset>
      ) : null}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={`${idPrefix}-text`} className="text-xs font-medium">Message</label>
          {edited ? (
            <Button type="button" variant="ghost" size="sm" className="h-7" onClick={() => setDrafts((current) => ({ ...current, [language]: undefined }))}>
              <RotateCcw className="size-3.5" /> Reset text
            </Button>
          ) : null}
        </div>
        <textarea
          id={`${idPrefix}-text`}
          value={text}
          onChange={(event) => setDrafts((current) => ({ ...current, [language]: event.target.value }))}
          rows={Math.min(16, Math.max(6, text.split('\n').length + 1))}
          className="bg-background w-full rounded-lg border p-3 font-sans text-sm leading-relaxed"
        />
        {edited ? <p className="text-muted-foreground text-[11px]">Edited by hand — changes to the fields above no longer update the text.</p> : null}
        {urls.length ? (
          <div className="text-muted-foreground text-[11px]">
            Links in this message: {urls.map((url) => <code key={url} className="bg-muted mr-1.5 rounded px-1 py-0.5 break-all">{url}</code>)}
          </div>
        ) : null}
      </div>

      {composed.missing.length && !edited ? (
        <p className="text-warning flex items-center gap-1.5 text-xs"><AlertTriangle className="size-3.5" /> Fill in: {composed.missing.map(variableLabel).join(', ')}</p>
      ) : null}
      {edited && unresolved ? <p className="text-warning flex items-center gap-1.5 text-xs"><AlertTriangle className="size-3.5" /> The message still has an unfilled {'{{placeholder}}'}.</p> : null}
      {blocked ? <p className="text-destructive text-xs">This message can't include {composed.blocked.map(variableLabel).join(', ')} — customer details are only shared after a partner accepts the job.</p> : null}
      {!phone ? (
        <p className="text-muted-foreground text-xs">
          {recipient?.phone ? 'This number has no country code, so WhatsApp can’t open it. Set the default country code in Control Centre ▸ Templates, or use Copy.' : 'No phone number on file — use Copy.'}
        </p>
      ) : null}
      {link && link.length > LONG_LINK ? <p className="text-muted-foreground text-xs">Long message: if WhatsApp doesn’t open it completely, use Copy.</p> : null}

      {showMarkSent ? (
        <label className="flex items-center gap-2 text-xs">
          <Checkbox checked={markSent} onCheckedChange={(checked) => setMarkSent(checked === true)} aria-label="Mark quotation as sent" />
          Mark quotation v{quotationToMark.version} as sent
        </label>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {link && canSend ? (
          <Button asChild>
            <a href={link} target="_blank" rel="noreferrer" onClick={openWhatsapp}><MessageCircle /> Open in WhatsApp</a>
          </Button>
        ) : (
          <Button type="button" disabled><MessageCircle /> Open in WhatsApp</Button>
        )}
        <Button type="button" variant="outline" onClick={copy} disabled={!canSend}><Copy /> Copy</Button>
      </div>
    </section>
  );
}
