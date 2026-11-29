import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/api';
import { listMessageSettings, listMessageTemplateOverrides } from '@/lib/api/messageTemplates';
import { envMessagingDefaults, getMessagingConfig } from '@/lib/messageTemplates/config';
import { mergeTemplates } from '@/lib/messageTemplates/merge';

/*
 * Order message templates: the built-in catalog (loaded lazily, it carries
 * ~150 Malayalam/Hindi strings) merged with the owner's edits and custom
 * templates. Works without the messaging migration: overrides are then simply
 * empty and `available` is false.
 */
async function loadTemplates() {
  const [catalog, overrides] = await Promise.all([
    import('@/lib/messageTemplates/catalog'),
    listMessageTemplateOverrides(),
  ]);
  return {
    available: overrides.available,
    rows: overrides.rows,
    systemTemplates: catalog.SYSTEM_TEMPLATES,
    templates: mergeTemplates(catalog.SYSTEM_TEMPLATES, overrides.rows),
    sample: { booking: catalog.SAMPLE_BOOKING, partner: catalog.SAMPLE_PARTNER, quotations: catalog.SAMPLE_QUOTATIONS },
  };
}

export function useMessageTemplates() {
  const query = useQuery({
    queryKey: queryKeys.messageTemplates.list(),
    queryFn: loadTemplates,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return {
    templates: query.data?.templates ?? [],
    systemTemplates: query.data?.systemTemplates ?? [],
    rows: query.data?.rows ?? [],
    sample: query.data?.sample ?? null,
    available: query.data?.available ?? false,
    isLoading: query.isLoading,
    error: query.error,
  };
}

export function useMessagingConfig() {
  const query = useQuery({
    queryKey: queryKeys.messageTemplates.settings(),
    queryFn: listMessageSettings,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  const rows = query.data?.rows;
  const config = useMemo(() => getMessagingConfig(rows ?? [], envMessagingDefaults()), [rows]);
  return { config, rows: rows ?? [], available: query.data?.available ?? false, isLoading: query.isLoading };
}
