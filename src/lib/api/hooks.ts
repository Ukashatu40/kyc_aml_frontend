'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from './client';
import type { components, operations } from './schema';
import { SETTLED_STATUSES } from '@/lib/format/labels';

type Schemas = components['schemas'];

type CustomerQuery = NonNullable<operations['CustomersController_list']['parameters']['query']>;
type RequestQuery = NonNullable<operations['KycController_listRequests']['parameters']['query']>;

export function useCustomers(query: CustomerQuery) {
  return useQuery({
    queryKey: ['customers', query],
    queryFn: async ({ signal }) =>
      unwrap(await api.GET('/api/v1/customers', { params: { query }, signal })),
    placeholderData: keepPreviousData,
  });
}

export function useCustomer(customerId: string) {
  return useQuery({
    queryKey: ['customer', customerId],
    queryFn: async () =>
      unwrap(await api.GET('/api/v1/customers/{customerId}', { params: { path: { customerId } } })),
  });
}

export function useRequests(query: RequestQuery) {
  return useQuery({
    queryKey: ['requests', query],
    queryFn: async ({ signal }) =>
      unwrap(await api.GET('/api/v1/kyc/requests', { params: { query }, signal })),
    placeholderData: keepPreviousData,
  });
}

/**
 * Polls a request's status while it can still change by itself (a provider may answer), backing
 * off from 3 s to 15 s, and pauses when the tab is hidden. It stops once the request needs a
 * person to act.
 */
export function useRequestStatus(requestId: string) {
  return useQuery({
    queryKey: ['request', requestId],
    queryFn: async () =>
      unwrap(await api.GET('/api/v1/kyc/{requestId}/status', { params: { path: { requestId } } })),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data || document.hidden) return false;
      if (SETTLED_STATUSES.has(data.status) && data.phase !== 'WAITING_ON_VENDOR') return false;
      const age = Date.now() - query.state.dataUpdatedAt;
      return age > 60_000 ? 15_000 : 3_000;
    },
  });
}

export function useRequestSteps(requestId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['request-steps', requestId],
    enabled,
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/audit/request/{requestId}/steps', {
          params: { path: { requestId } },
        }),
      ),
  });
}

export function useInitiateKyc() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Schemas['InitiateKycRequestDto']) =>
      unwrap(await api.POST('/api/v1/kyc/initiate', { body })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['requests'] }),
  });
}

export function useUploadDocument(requestId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Schemas['UploadDocumentRequestDto']) =>
      unwrap(
        await api.POST('/api/v1/kyc/{requestId}/documents', {
          params: { path: { requestId } },
          body,
        }),
      ),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['request', requestId] });
      void qc.invalidateQueries({ queryKey: ['request-steps', requestId] });
      void qc.invalidateQueries({ queryKey: ['requests'] });
    },
  });
}

export function useRetryVerification(requestId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrap(await api.POST('/api/v1/kyc/{requestId}/retry', { params: { path: { requestId } } })),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['request', requestId] });
      void qc.invalidateQueries({ queryKey: ['request-steps', requestId] });
    },
  });
}

export function useRisk(customerId: string) {
  return useQuery({
    queryKey: ['risk', customerId],
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/risk/customer/{customerId}/score', {
          params: { path: { customerId } },
        }),
      ),
  });
}

export function useRecalculateRisk(customerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Schemas['RecalculateRiskRequestDto']) =>
      unwrap(
        await api.POST('/api/v1/risk/customer/{customerId}/recalculate', {
          params: { path: { customerId } },
          body,
        }),
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['risk', customerId] });
      void qc.invalidateQueries({ queryKey: ['customer', customerId] });
      void qc.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}

export function useEscalateTier(requestId: string, customerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Schemas['EscalateTierRequestDto']) =>
      unwrap(
        await api.POST('/api/v1/kyc/{requestId}/escalate', {
          params: { path: { requestId } },
          body,
        }),
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['customer', customerId] });
      void qc.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}

export function useManualReview(requestId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Schemas['ManualReviewRequestDto']) =>
      unwrap(
        await api.POST('/api/v1/kyc/{requestId}/manual-review', {
          params: { path: { requestId } },
          body,
        }),
      ),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['request', requestId] });
      void qc.invalidateQueries({ queryKey: ['requests'] });
    },
  });
}

type AmlQuery = NonNullable<operations['AmlController_matches']['parameters']['query']>;

export function useAmlMatches(query: AmlQuery, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ['aml-matches', query],
    enabled: options.enabled,
    queryFn: async ({ signal }) =>
      unwrap(await api.GET('/api/v1/aml/matches', { params: { query }, signal })),
    placeholderData: keepPreviousData,
  });
}

export function useDisposeMatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { matchId: string; body: Schemas['DisposeAlertRequestDto'] }) =>
      unwrap(
        await api.POST('/api/v1/aml/{matchId}/dispose', {
          params: { path: { matchId: input.matchId } },
          body: input.body,
        }),
      ),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['aml-matches'] }),
  });
}

export function useBatchClassify() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Schemas['BatchClassifyRequestDto']) =>
      unwrap(await api.POST('/api/v1/aml/batch-classify', { body })),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['aml-matches'] });
      void qc.invalidateQueries({ queryKey: ['customers'] });
    },
  });
}

type AuditQuery = NonNullable<
  operations['AuditController_getCustomerAuditTrail']['parameters']['query']
>;

export function useAuditTrail(customerId: string, query: AuditQuery) {
  return useQuery({
    queryKey: ['audit', customerId, query],
    queryFn: async ({ signal }) =>
      unwrap(
        await api.GET('/api/v1/audit/customer/{customerId}', {
          params: { path: { customerId }, query },
          signal,
        }),
      ),
    placeholderData: keepPreviousData,
  });
}

/** Runs only when asked: verifying walks the customer's whole chain. */
export function useChainVerify(customerId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['chain-verify', customerId],
    enabled,
    staleTime: 0,
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/audit/chain-verify/{customerId}', {
          params: { path: { customerId } },
        }),
      ),
  });
}

export function useRbiReport() {
  return useMutation({
    mutationFn: async (customerIds: string[]) =>
      unwrap(await api.POST('/api/v1/audit/report/rbi-inspection', { body: { customerIds } })),
  });
}

type ErasureQuery = NonNullable<operations['DataErasureController_list']['parameters']['query']>;

export function useErasureList(query: ErasureQuery) {
  return useQuery({
    queryKey: ['erasures', query],
    queryFn: async ({ signal }) =>
      unwrap(await api.GET('/api/v1/data/erasure-requests', { params: { query }, signal })),
    placeholderData: keepPreviousData,
  });
}

export function useErasure(requestId: string) {
  return useQuery({
    queryKey: ['erasure', requestId],
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/data/erasure-request/{requestId}', {
          params: { path: { requestId } },
        }),
      ),
  });
}

export function useExecuteErasure(requestId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Schemas['DataErasureRequestDto']) =>
      unwrap(await api.POST('/api/v1/data/erasure-request', { body })),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['erasure', requestId] });
      void qc.invalidateQueries({ queryKey: ['erasures'] });
    },
  });
}

export function useSubmitErasure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (customerId: string) =>
      unwrap(await api.POST('/api/v1/data/erasure-request/submit', { body: { customerId } })),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['erasures'] }),
  });
}
