import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Download, Link2, MessageSquareText, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Panel, PanelBody, PanelHeader, PanelTitle } from '@/components/layout/Panel';
import { DataTable } from '@/components/data/DataTable';
import { PanelSkeleton } from '@/components/data/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EditorDialog, Field, ManagementPanel } from '@/views/owner/ControlCentreParts';
import { queryKeys } from '@/lib/api';
import { resetMessageTemplateOverride, saveMessageSetting, saveMessageTemplateOverride } from '@/lib/api/messageTemplates';
import { BOOKING_STATUS } from '@/lib/status';
import { downloadFile, stamp } from '@/lib/csv';
import { composeMessage } from '@/lib/messageTemplates/compose';
import { MESSAGING_SETTINGS, isHttpUrl } from '@/lib/messageTemplates/config';
import { RESET_PATCH, toOverridePatch } from '@/lib/messageTemplates/merge';
import { buildTemplatePack } from '@/lib/messageTemplates/pack';
import { validateTemplate } from '@/lib/messageTemplates/render';
import { AUDIENCES, AUTO_VARIABLES, LANGUAGES, PARTNER_SAFE_KEYS, STAGES } from '@/lib/messageTemplates/variables';
import { useMessageTemplates, useMessagingConfig } from '@/hooks/useMessageTemplates';

const SAMPLE_ID = 'sample';

function slug(value) {
  return String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48);
}

function emptyCustomTemplate() {
  return {
    key: '',
    title: '',
    description: '',
    audience: 'customer',
    stage: 'info',
    statuses: [],
    inputs: [],
    body: { en: 'Hi {{customer_name}}, \n– Team {{brand}}', ml: '', hi: '' },
    metaTemplateName: '',
    scope: 'full',
    active: true,
    isCustom: true,
    overrideId: null,
  };
}

function editableCopy(template) {
  return {
    ...template,
    body: { en: '', ml: '', hi: '', ...template.body },
    inputs: (template.inputs ?? []).map((input) => ({ ...input })),
    statuses: [...(template.statuses ?? [])],
    metaTemplateName: template.metaTemplateName ?? '',
  };
}

function LanguageCoverage({ body }) {
  return (
    <div className="flex gap-1">
      {LANGUAGES.map((language) => (
        <span key={language.code} className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${String(body?.[language.code] ?? '').trim() ? 'bg-success/12 text-success' : 'bg-muted text-muted-foreground line-through'}`}>
          {language.code.toUpperCase()}
        </span>
      ))}
    </div>
  );
}

function InputsEditor({ inputs, onChange }) {
  const update = (index, patch) => onChange(inputs.map((input, i) => (i === index ? { ...input, ...patch } : input)));
  return (
    <div className="space-y-2">
      {inputs.map((input, index) => (
        <div key={index} className="grid grid-cols-[1fr_1fr_auto_auto] items-center gap-2">
          <Input aria-label={`Field ${index + 1} label`} placeholder="Label (e.g. Expected arrival)" value={input.label} onChange={(event) => update(index, { label: event.target.value, key: input.keyEdited ? input.key : slug(event.target.value) })} />
          <Input aria-label={`Field ${index + 1} variable`} placeholder="variable_name" value={input.key} onChange={(event) => update(index, { key: slug(event.target.value), keyEdited: true })} />
          <label className="flex items-center gap-1.5 text-[11px]"><Checkbox checked={input.required !== false} onCheckedChange={(checked) => update(index, { required: checked === true })} aria-label={`Field ${index + 1} required`} />Required</label>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove field ${index + 1}`} onClick={() => onChange(inputs.filter((_, i) => i !== index))}><Trash2 /></Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...inputs, { key: '', label: '', placeholder: '', required: true }])}><Plus /> Add field</Button>
    </div>
  );
}

function TemplateEditor({ template, isNew, previewOrders, partners, config, mutation, onClose, onSave }) {
  const [draft, setDraft] = useState(() => editableCopy(template));
  const [language, setLanguage] = useState('en');
  const [previewId, setPreviewId] = useState(SAMPLE_ID);
  const areas = useRef({});
  const isCustom = Boolean(draft.isCustom);
  const candidate = isCustom && isNew ? { ...draft, key: draft.key || `custom.${slug(draft.title)}` } : draft;
  const cleanInputs = (candidate.inputs ?? []).filter((input) => input.key).map(({ keyEdited: _keyEdited, ...input }) => ({ ...input, placeholder: input.placeholder || input.label }));
  const errors = validateTemplate({ ...candidate, inputs: cleanInputs });
  const preview = previewOrders.find((order) => order.id === previewId) ?? previewOrders[0];
  const previewPartner = partners.find((partner) => partner.id === preview?.technician_id) ?? preview?.samplePartner ?? partners[0] ?? null;
  const composed = composeMessage({
    template: { ...candidate, inputs: cleanInputs },
    order: preview,
    partner: previewPartner,
    quotations: preview?.sampleQuotations ?? [],
    config,
    language,
    values: Object.fromEntries(cleanInputs.map((input) => [input.key, input.placeholder || input.label])),
  });
  const variables = [
    ...AUTO_VARIABLES.filter((variable) => draft.scope !== 'partner_safe' || PARTNER_SAFE_KEYS.has(variable.key)),
    ...cleanInputs.map((input) => ({ key: input.key, label: input.label })),
  ];

  function insertVariable(key) {
    const token = `{{${key}}}`;
    const area = areas.current[language];
    const text = draft.body[language] ?? '';
    const start = area?.selectionStart ?? text.length;
    const end = area?.selectionEnd ?? text.length;
    setDraft((current) => ({ ...current, body: { ...current.body, [language]: `${text.slice(0, start)}${token}${text.slice(end)}` } }));
    requestAnimationFrame(() => {
      area?.focus();
      area?.setSelectionRange(start + token.length, start + token.length);
    });
  }

  return (
    <EditorDialog
      title={isNew ? 'New template' : `Edit template · ${template.title}`}
      description={isCustom ? 'Custom template for order messages.' : 'Built-in template. Your wording is saved as an override; "Reset to default" restores the original.'}
      className="max-w-5xl"
      error={mutation.error}
      pending={mutation.isPending}
      saveDisabled={errors.length > 0}
      onClose={onClose}
      onSave={() => onSave({ ...candidate, inputs: cleanInputs, metaTemplateName: candidate.metaTemplateName?.trim() || null })}
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title"><Input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></Field>
            <Field label="Meta template name (for direct sending later)"><Input value={draft.metaTemplateName} placeholder={`${(candidate.key || 'custom').split('.').pop()}_v1`} onChange={(event) => setDraft({ ...draft, metaTemplateName: event.target.value })} /></Field>
          </div>
          {isCustom ? (
            <>
              <Field label="Description"><Input value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Recipient">
                  <Select value={draft.audience} onValueChange={(audience) => setDraft({ ...draft, audience })}>
                    <SelectTrigger className="w-full" aria-label="Recipient"><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(AUDIENCES).map(([key, meta]) => <SelectItem key={key} value={key}>{meta.label}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="Group">
                  <Select value={draft.stage} onValueChange={(stage) => setDraft({ ...draft, stage })}>
                    <SelectTrigger className="w-full" aria-label="Group"><SelectValue /></SelectTrigger>
                    <SelectContent>{STAGES.map((stage) => <SelectItem key={stage.key} value={stage.key}>{stage.label}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              </div>
              <fieldset className="space-y-1.5 text-xs">
                <legend className="mb-1 font-medium">Suggest for order status</legend>
                <div className="flex flex-wrap gap-3">
                  {Object.entries(BOOKING_STATUS).map(([status, meta]) => (
                    <label key={status} className="flex items-center gap-1.5">
                      <Checkbox checked={draft.statuses.includes(status)} onCheckedChange={(checked) => setDraft({ ...draft, statuses: checked === true ? [...draft.statuses, status] : draft.statuses.filter((item) => item !== status) })} aria-label={meta.label} />
                      {meta.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="space-y-1.5 text-xs"><div className="font-medium">Fields the agent fills in</div><InputsEditor inputs={draft.inputs} onChange={(inputs) => setDraft({ ...draft, inputs })} /></div>
            </>
          ) : null}

          <Tabs value={language} onValueChange={setLanguage}>
            <TabsList>{LANGUAGES.map((item) => <TabsTrigger key={item.code} value={item.code}>{item.native}</TabsTrigger>)}</TabsList>
          </Tabs>
          <textarea
            ref={(node) => { areas.current[language] = node; }}
            aria-label={`${LANGUAGES.find((item) => item.code === language)?.label} message`}
            value={draft.body[language] ?? ''}
            placeholder={language === 'en' ? 'English message (required)' : 'Leave empty to send English'}
            onChange={(event) => setDraft({ ...draft, body: { ...draft.body, [language]: event.target.value } })}
            rows={14}
            className="bg-background w-full rounded-lg border p-3 font-sans text-sm leading-relaxed"
          />
          <div className="space-y-1.5">
            <div className="text-muted-foreground text-[11px]">Insert a variable · <code>{'{{name?}}'}</code> drops the line when empty · <code>{'{{name|fallback}}'}</code> uses a default</div>
            <div className="flex flex-wrap gap-1.5">
              {variables.map((variable) => (
                <button key={variable.key} type="button" onClick={() => insertVariable(variable.key)} className="hover:border-primary/40 rounded-md border bg-background px-2 py-0.5 text-[11px]" title={variable.source ? `{{${variable.key}}} — ${variable.source}` : `{{${variable.key}}}`}>
                  {variable.label}
                </button>
              ))}
            </div>
          </div>
          {errors.length ? <ul className="text-destructive list-disc space-y-0.5 pl-4 text-xs">{errors.map((error) => <li key={error}>{error}</li>)}</ul> : null}
        </div>

        <aside className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold">Preview</span>
            <Select value={preview?.id ?? SAMPLE_ID} onValueChange={setPreviewId}>
              <SelectTrigger size="sm" className="max-w-52" aria-label="Preview with order"><SelectValue /></SelectTrigger>
              <SelectContent>{previewOrders.map((order) => <SelectItem key={order.id} value={order.id}>{order.id === SAMPLE_ID ? 'Sample order' : `${order.reference} · ${order.service?.name ?? ''}`}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <pre className="bg-muted/40 max-h-[60dvh] overflow-y-auto rounded-xl border p-3 font-sans text-[13px] leading-relaxed whitespace-pre-wrap">{composed.text}</pre>
          {composed.fallback ? <p className="text-warning text-[11px]">No text for this language yet — agents will see English.</p> : null}
          {composed.missing.length ? <p className="text-muted-foreground text-[11px]">This order has no value for: {composed.missing.join(', ')}</p> : null}
        </aside>
      </div>
    </EditorDialog>
  );
}

function MissingMessagingSetup() {
  return (
    <Panel>
      <PanelBody scroll={false} className="p-10 text-center">
        <MessageSquareText className="mx-auto size-10 text-primary" />
        <h2 className="mt-3 font-semibold">Messaging migration required to edit templates</h2>
        <p className="text-muted-foreground mx-auto mt-2 max-w-xl text-sm">
          Order drawers already offer all built-in templates. To edit wording, add custom templates, save quotations and keep a message history, run <code>supabase/migrations/202611290001_crm_message_templates.sql</code> in the Supabase SQL editor.
        </p>
      </PanelBody>
    </Panel>
  );
}

function MessagingSettingsPanel() {
  const queryClient = useQueryClient();
  const { config, rows, available } = useMessagingConfig();
  const [drafts, setDrafts] = useState({});
  const mutation = useMutation({
    mutationFn: ({ setting, value }) => saveMessageSetting(rows.find((row) => row.key === setting.key), setting, value),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.messageTemplates.settings() }),
  });
  if (!available) return null;
  return (
    <Panel>
      <PanelHeader><div><PanelTitle className="flex items-center gap-2"><Link2 className="size-4" /> Links & contact</PanelTitle><p className="text-muted-foreground text-xs">Inserted into messages as {'{{support_phone}}'}, {'{{terms_link}}'}, {'{{rate_chart_link}}'}…</p></div></PanelHeader>
      <PanelBody scroll={false} className="divide-y">
        {MESSAGING_SETTINGS.map((setting) => {
          const stored = rows.find((row) => row.key === setting.key)?.value ?? '';
          const value = drafts[setting.key] ?? stored;
          const isUrl = setting.key.endsWith('_url');
          const invalid = isUrl ? Boolean(value.trim()) && !isHttpUrl(value) : setting.key === 'default_country_code' ? /\D/.test(value.trim()) : false;
          return (
            <div key={setting.key} className="grid items-center gap-3 p-4 md:grid-cols-[14rem_1fr_auto]">
              <div>
                <div className="text-sm font-semibold">{setting.label}</div>
                {setting.hint ? <div className="text-muted-foreground text-[11px]">{setting.hint}</div> : null}
              </div>
              <div>
                <Input aria-label={setting.label} value={value} placeholder={config[setting.field] || setting.placeholder} aria-invalid={invalid ? 'true' : undefined} onChange={(event) => setDrafts({ ...drafts, [setting.key]: event.target.value })} />
                {invalid ? <p className="text-destructive mt-1 text-[11px]">{isUrl ? 'Use a full link starting with https://' : 'Digits only, e.g. 91'}</p> : null}
              </div>
              <Button size="sm" variant="outline" disabled={invalid || value === stored || mutation.isPending} onClick={() => mutation.mutate({ setting, value: value.trim() })}>Save</Button>
            </div>
          );
        })}
        {mutation.error ? <p className="text-destructive p-4 text-xs">{mutation.error.message}</p> : null}
      </PanelBody>
    </Panel>
  );
}

/**
 * Control Centre ▸ Templates: every order message template with its language
 * coverage, owner edits, custom templates and the links/contact settings.
 */
export function TemplatesPanel({ sampleBookings = [], technicians = [] }) {
  const queryClient = useQueryClient();
  const { templates, systemTemplates, sample, available, isLoading } = useMessageTemplates();
  const { config } = useMessagingConfig();
  const [audience, setAudience] = useState('all');
  const [editor, setEditor] = useState(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.messageTemplates.all });

  const save = useMutation({
    mutationFn: ({ template }) => {
      const defaults = template.isCustom ? null : systemTemplates.find((item) => item.key === template.key);
      return saveMessageTemplateOverride(template.overrideId, toOverridePatch(template, defaults));
    },
    onSuccess: () => { refresh(); setEditor(null); },
  });
  const reset = useMutation({ mutationFn: (template) => resetMessageTemplateOverride(template.overrideId, RESET_PATCH), onSuccess: refresh });
  const toggle = useMutation({
    mutationFn: (template) => (template.overrideId
      ? saveMessageTemplateOverride(template.overrideId, { active: template.active === false })
      : saveMessageTemplateOverride(null, { key: template.key, is_custom: false, body: {}, active: false })),
    onSuccess: refresh,
  });

  if (isLoading) return <PanelSkeleton rows={8} />;
  if (!available) return <MissingMessagingSetup />;

  const previewOrders = [
    sample
      ? { ...sample.booking, id: SAMPLE_ID, samplePartner: sample.partner, sampleQuotations: sample.quotations }
      : { id: SAMPLE_ID, reference: 'BK-SAMPLE', service: { name: 'Sample service' } },
    ...sampleBookings.slice(0, 12),
  ];
  const rows = templates.filter((template) => audience === 'all' || template.audience === audience);
  const stageLabel = (key) => STAGES.find((stage) => stage.key === key)?.label ?? key;
  const columns = [
    { key: 'title', header: 'Template', cell: (row) => <div><strong>{row.title}</strong><div className="text-muted-foreground text-[11px]">{row.description}</div></div> },
    { key: 'audience', header: 'To', cell: (row) => <Badge variant={row.audience === 'partner' ? 'accent' : 'info'}>{AUDIENCES[row.audience]?.label ?? row.audience}</Badge> },
    { key: 'stage', header: 'Group', cell: (row) => stageLabel(row.stage) },
    { key: 'languages', header: 'Languages', sortable: false, cell: (row) => <LanguageCoverage body={row.body} /> },
    { key: 'customised', header: 'Source', cell: (row) => (row.isCustom ? <Badge variant="accent">Custom</Badge> : row.customised ? <Badge variant="info">Customised</Badge> : <Badge variant="neutral">Built-in</Badge>) },
    { key: 'active', header: 'Active', cell: (row) => <Switch checked={row.active !== false} onCheckedChange={() => toggle.mutate(row)} aria-label={`Toggle ${row.title}`} /> },
    {
      key: 'edit',
      header: '',
      sortable: false,
      cell: (row) => (
        <div className="flex justify-end gap-1">
          {!row.isCustom && row.customised ? <Button variant="ghost" size="icon" onClick={() => reset.mutate(row)} aria-label={`Reset ${row.title} to default`} title="Reset to default"><RotateCcw /></Button> : null}
          <Button variant="ghost" size="icon" onClick={() => setEditor({ template: row, isNew: false })} aria-label={`Edit ${row.title}`}><Pencil /></Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <ManagementPanel
        title="Order message templates"
        description={`${templates.filter((item) => !item.isCustom).length} built-in and ${templates.filter((item) => item.isCustom).length} custom templates for customers and service partners`}
        onCreate={() => setEditor({ template: emptyCustomTemplate(), isNew: true })}
        createLabel="Add template"
        actions={(
          <>
          <Button
            size="sm"
            variant="outline"
            onClick={() => downloadFile(
              `${stamp('joboy-message-templates')}.json`,
              `${JSON.stringify(buildTemplatePack(templates, { source: 'crm-export', exportedAt: new Date().toISOString() }), null, 2)}\n`,
              'application/json;charset=utf-8',
            )}
            title="All templates with your edits, in the portable format described in docs/message-templates/README.md"
          >
            <Download /> Download templates
          </Button>
          <Select value={audience} onValueChange={setAudience}>
            <SelectTrigger size="sm" aria-label="Filter by recipient"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All recipients</SelectItem>
              <SelectItem value="customer">Customers</SelectItem>
              <SelectItem value="partner">Service partners</SelectItem>
            </SelectContent>
          </Select>
          </>
        )}
      >
        <DataTable columns={columns} rows={rows} rowKey={(row) => row.key} pageSize={20} emptyTitle="No templates" />
      </ManagementPanel>
      <MessagingSettingsPanel />
      {editor ? (
        <TemplateEditor
          template={editor.template}
          isNew={editor.isNew}
          previewOrders={previewOrders}
          partners={technicians}
          config={config}
          mutation={save}
          onClose={() => setEditor(null)}
          onSave={(template) => save.mutate({ template })}
        />
      ) : null}
    </div>
  );
}
