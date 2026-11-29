import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getBooking, queryKeys } from '@/lib/api';
import { listBookingMessages, logBookingMessage } from '@/lib/api/messageTemplates';
import { listQuotations } from '@/lib/api/quotations';
import { listTechnicians } from '@/lib/api/technicians';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { toast } from '@/lib/toast';

/*
 * Data for one order's communications: the order itself (fresh — some drawers
 * hold a copy taken when they opened), its quotations, the partner directory
 * and the message log.
 */

export function useOrder(booking) {
  const id = booking?.id;
  const query = useQuery({
    queryKey: queryKeys.bookings.detail(id),
    queryFn: () => getBooking(id),
    enabled: Boolean(id),
    initialData: booking ?? undefined,
    staleTime: 0,
  });
  return query.data ?? booking;
}

export function useQuotations(bookingId) {
  const query = useQuery({
    queryKey: queryKeys.quotations.booking(bookingId),
    queryFn: () => listQuotations(bookingId),
    enabled: Boolean(bookingId),
    retry: false,
  });
  return { quotations: query.data?.rows ?? [], available: query.data?.available ?? false, isLoading: query.isLoading };
}

/** All technicians, including inactive ones, so an assigned partner always resolves. */
export function usePartnerDirectory() {
  const query = useQuery({
    queryKey: ['technicians', 'messaging'],
    queryFn: async () => {
      try {
        return { available: true, rows: await listTechnicians({ activeOnly: false }) };
      } catch {
        return { available: false, rows: [] };
      }
    },
    staleTime: 60 * 1000,
    retry: false,
  });
  return { partners: query.data?.rows ?? [], available: query.data?.available ?? true, isLoading: query.isLoading };
}

export function useBookingMessages(bookingId) {
  const query = useQuery({
    queryKey: queryKeys.messageLog.booking(bookingId),
    queryFn: () => listBookingMessages(bookingId),
    enabled: Boolean(bookingId),
    retry: false,
  });
  return { messages: query.data?.rows ?? [], available: query.data?.available ?? false, isLoading: query.isLoading };
}

export function useActorLabel() {
  const { user, roleMeta, isMock } = useCurrentUser();
  return isMock ? roleMeta?.label ?? 'CRM user' : user?.name ?? 'CRM user';
}

/**
 * Records that a message was opened in WhatsApp or copied. Failing to log
 * never blocks the agent: the message is already in their hands.
 */
export function useLogBookingMessage(bookingId, { available = true } = {}) {
  const queryClient = useQueryClient();
  const actorLabel = useActorLabel();
  const mutation = useMutation({
    mutationFn: (entry) => logBookingMessage({ booking_id: bookingId, actor_label: actorLabel, ...entry }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.messageLog.booking(bookingId) }),
    onError: (error, entry) => toast({
      title: 'Message not recorded on the order',
      description: error.message,
      tone: 'error',
      action: { label: 'Retry', onClick: () => mutation.mutate(entry) },
    }),
  });
  return (entry) => {
    if (!available || !bookingId) return;
    mutation.mutate(entry);
  };
}
