import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Copy, MessageCircle, UsersRound } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { listBookings, queryKeys } from '@/lib/api';
import { composeMessage } from '@/lib/messageTemplates/compose';
import { normalizeWhatsappNumber } from '@/lib/messageTemplates/phone';
import { pickLanguage } from '@/lib/messageTemplates/render';
import { rankPartnerCandidates } from '@/lib/messageTemplates/suggest';
import { LANGUAGES } from '@/lib/messageTemplates/variables';
import { whatsappReplyLink } from '@/lib/handoff';
import { toast } from '@/lib/toast';
import { LanguageToggle, TemplateFields } from '@/components/messaging/MessageComposer';

const DEFAULT_PICKS = 3;

/**
 * Sends one partner-safe message (availability request, urgent job, job
 * filled…) to several candidate partners. Each partner gets the text in their
 * own language, opened one WhatsApp chat per click so browsers never block it.
 */
export function PartnerBroadcast({ template, order, partners, quotations = [], config, onLog }) {
  const [selected, setSelected] = useState(null);
  const [values, setValues] = useState({});
  const [opened, setOpened] = useState(() => new Set());
  const [groupLanguage, setGroupLanguage] = useState('en');

  const dayBookings = useQuery({
    queryKey: queryKeys.bookings.list({ scheduled_date: order.scheduled_date, purpose: 'dispatch' }),
    queryFn: () => listBookings({ scheduled_date: order.scheduled_date }),
    enabled: Boolean(order.scheduled_date),
  });
  const candidates = rankPartnerCandidates(order, partners.filter((partner) => partner.active !== false), dayBookings.data ?? []);
  const defaultIds = candidates.filter((candidate) => !candidate.onLeave).slice(0, DEFAULT_PICKS).map((candidate) => candidate.id);
  const chosenIds = selected ?? defaultIds;
  const chosen = candidates.filter((candidate) => chosenIds.includes(candidate.id));

  const messageFor = (partner, language) => composeMessage({
    template,
    order,
    audience: 'partner',
    partner,
    quotations,
    config,
    language: language ?? pickLanguage(partner?.preferred_language),
    values,
  });
  const preview = messageFor(chosen[0] ?? null, chosen[0] ? undefined : groupLanguage);
  const missing = preview.missing;
  const next = chosen.find((partner) => !opened.has(partner.id));
  const nextIndex = next ? chosen.indexOf(next) + 1 : chosen.length;

  function toggle(id, checked) {
    setSelected((current) => {
      const base = current ?? defaultIds;
      return checked ? [...new Set([...base, id])] : base.filter((item) => item !== id);
    });
  }

  function record(partner, message, phone, channel) {
    onLog?.({
      template_key: template.key,
      audience: 'partner',
      technician_id: partner?.id ?? null,
      recipient_name: partner?.name ?? 'Partner group',
      recipient_phone: phone ?? null,
      language: message.usedLanguage,
      body: message.text,
      channel,
      edited: false,
    });
  }

  function openFor(partner) {
    const message = messageFor(partner);
    const phone = normalizeWhatsappNumber(partner.phone, config?.defaultCountryCode);
    record(partner, message, phone, 'whatsapp_link');
    setOpened((current) => new Set([...current, partner.id]));
  }

  async function copyForGroup() {
    const message = messageFor(null, groupLanguage);
    try {
      await navigator.clipboard.writeText(message.text);
      record(null, message, null, 'copy');
      toast({ title: 'Message copied', description: 'Paste it into your partner WhatsApp group.', tone: 'info' });
    } catch {
      toast({ title: 'Could not copy the message', tone: 'error' });
    }
  }

  const linkFor = (partner) => {
    const phone = normalizeWhatsappNumber(partner.phone, config?.defaultCountryCode);
    return phone && !missing.length ? whatsappReplyLink(phone, messageFor(partner).text) : null;
  };
  const nextLink = next ? linkFor(next) : null;

  return (
    <section className="space-y-4" aria-label={`Send to partners: ${template.title}`}>
      <div>
        <h3 className="text-sm font-semibold">{template.title}</h3>
        <p className="text-muted-foreground text-xs">
          {template.scope === 'partner_safe' ? 'Shares the area only — customer name, phone and address go out after a partner accepts.' : template.description}
        </p>
      </div>

      <TemplateFields
        template={template}
        values={{ ...preview.inputValues, ...values }}
        idPrefix={`broadcast-${template.key.replaceAll('.', '-')}`}
        onChange={(key, value) => setValues((current) => ({ ...current, [key]: value }))}
      />

      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-medium"><UsersRound className="size-3.5" /> Partners ({chosen.length} selected)</div>
        {!candidates.length ? <p className="text-muted-foreground rounded-xl border border-dashed p-4 text-center text-xs">No active partners. Add technicians in Control Centre.</p> : null}
        <ul className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
          {candidates.map((candidate) => {
            const isChosen = chosenIds.includes(candidate.id);
            const link = linkFor(candidate);
            const language = LANGUAGES.find((item) => item.code === pickLanguage(candidate.preferred_language));
            return (
              <li key={candidate.id} className="flex items-center gap-3 rounded-xl border bg-background/70 px-3 py-2">
                <Checkbox checked={isChosen} onCheckedChange={(checked) => toggle(candidate.id, checked === true)} aria-label={`Select ${candidate.name}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span className="truncate">{candidate.name}</span>
                    <Badge variant={candidate.score >= 70 ? 'success' : candidate.score >= 40 ? 'info' : 'warning'}>{candidate.score}</Badge>
                    <span className="text-muted-foreground text-[10px]">{language?.native}</span>
                  </div>
                  <div className="text-muted-foreground truncate text-[11px]">{candidate.reasons.join(' · ')}</div>
                </div>
                {opened.has(candidate.id) ? <CheckCircle2 className="text-success size-4" aria-label="Opened" /> : null}
                {link ? (
                  <Button asChild size="sm" variant="outline">
                    <a href={link} target="_blank" rel="noreferrer" onClick={() => openFor(candidate)} aria-label={`Open WhatsApp for ${candidate.name}`}>Open</a>
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" disabled title={candidate.phone ? 'Number needs a country code' : 'No phone number'}>Open</Button>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="space-y-1.5">
        <div className="text-xs font-medium">Preview{chosen[0] ? ` for ${chosen[0].name}` : ''}</div>
        <pre className="bg-muted/40 max-h-56 overflow-y-auto rounded-lg border p-3 font-sans text-sm whitespace-pre-wrap">{preview.text}</pre>
        {missing.length ? <p className="text-warning text-xs">Fill in the fields above to send.</p> : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {nextLink ? (
          <Button asChild>
            <a href={nextLink} target="_blank" rel="noreferrer" onClick={() => openFor(next)}>
              <MessageCircle /> Open WhatsApp for {next.name} ({nextIndex}/{chosen.length})
            </a>
          </Button>
        ) : (
          <Button disabled><MessageCircle /> {chosen.length && !next ? 'All selected partners opened' : 'Open WhatsApp'}</Button>
        )}
        <Button type="button" variant="outline" onClick={copyForGroup} disabled={missing.length > 0}><Copy /> Copy for partner group</Button>
        <LanguageToggle value={groupLanguage} onChange={setGroupLanguage} label="Group message language" />
      </div>
    </section>
  );
}
