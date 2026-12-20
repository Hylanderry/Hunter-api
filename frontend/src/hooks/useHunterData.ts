import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { hunterApi } from '@/lib/hunterApi';
import type { Campaign, Lead } from '@/types/hunter';

export function useHunterHealth() {
  return useQuery({
    queryKey: ['hunter', 'health'],
    queryFn: () => hunterApi.health(),
    refetchInterval: 15000,
    retry: 1,
  });
}

export function usePipelineReport(campaignId?: string | null) {
  return useQuery({
    queryKey: ['hunter', 'pipeline', campaignId || 'all'],
    queryFn: () => hunterApi.getPipelineReport(campaignId),
    refetchInterval: 10000,
  });
}

export function useScrapeStatus() {
  return useQuery({
    queryKey: ['hunter', 'status'],
    queryFn: () => hunterApi.getStatus(),
    refetchInterval: (query) => {
      const data = query.state.data;
      return data?.is_running || data?.queue?.active_job_id ? 2500 : 10000;
    },
  });
}

export function useScrapeJobs(campaignId?: string | null) {
  return useQuery({
    queryKey: ['hunter', 'jobs', campaignId || 'all'],
    queryFn: () => hunterApi.getJobs(campaignId),
    refetchInterval: (query) => {
      const jobs = query.state.data?.jobs || [];
      const hasActive = jobs.some((j) => j.status === 'running' || j.status === 'queued');
      return hasActive ? 2000 : 12000;
    },
  });
}

export function usePresets() {
  return useQuery({
    queryKey: ['hunter', 'presets'],
    queryFn: () => hunterApi.getPresets(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useLeads(params: Record<string, string | number | boolean | undefined> = {}) {
  return useQuery({
    queryKey: ['hunter', 'leads', params],
    queryFn: () => hunterApi.getLeads(params),
    refetchInterval: 15000,
  });
}

export function useActivity(limit = 50) {
  return useQuery({
    queryKey: ['hunter', 'activity', limit],
    queryFn: () => hunterApi.getActivity(limit),
    refetchInterval: 10000,
  });
}

export function useCampaigns() {
  return useQuery({
    queryKey: ['hunter', 'campaigns'],
    queryFn: () => hunterApi.getCampaigns(),
  });
}

export function useCreateCampaignMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: hunterApi.createCampaign,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['hunter', 'campaigns'] }),
  });
}

export function useUpdateCampaignMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Campaign> }) => hunterApi.updateCampaign(id, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['hunter', 'campaigns'] }),
  });
}

export function useGmailConfig() {
  return useQuery({
    queryKey: ['hunter', 'gmail', 'config'],
    queryFn: () => hunterApi.getGmailConfig(),
  });
}

export function useGmailAccounts() {
  return useQuery({
    queryKey: ['hunter', 'gmail', 'accounts'],
    queryFn: () => hunterApi.getGmailAccounts(),
    refetchInterval: 15000,
  });
}

export function useOutreachQueue() {
  return useQuery({
    queryKey: ['hunter', 'gmail', 'queue'],
    queryFn: () => hunterApi.getOutreachQueue(),
    refetchInterval: 10000,
  });
}

export function useGmailInbox() {
  return useQuery({
    queryKey: ['hunter', 'gmail', 'inbox'],
    queryFn: () => hunterApi.getGmailInbox(),
    refetchInterval: 30000,
  });
}

export function useTokens() {
  return useQuery({
    queryKey: ['hunter', 'tokens'],
    queryFn: () => hunterApi.getTokens(),
  });
}

export function useCrons(campaignId?: string | null) {
  return useQuery({
    queryKey: ['hunter', 'crons', campaignId || 'all'],
    queryFn: () => hunterApi.getCrons(campaignId),
    refetchInterval: 15000,
  });
}

export function useGlobalSettings() {
  return useQuery({
    queryKey: ['hunter', 'settings', 'global'],
    queryFn: () => hunterApi.getGlobalSettings(),
  });
}

export function useCreateJobMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: hunterApi.createJob,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hunter', 'jobs'] });
      qc.invalidateQueries({ queryKey: ['hunter', 'status'] });
    },
  });
}

export function useCancelJobMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hunterApi.cancelJob(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hunter', 'jobs'] });
      qc.invalidateQueries({ queryKey: ['hunter', 'status'] });
    },
  });
}

export function useUpdateLeadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Lead> }) => hunterApi.updateLead(id, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hunter', 'leads'] });
      qc.invalidateQueries({ queryKey: ['hunter', 'pipeline'] });
    },
  });
}

export function useDeleteLeadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hunterApi.deleteLead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hunter', 'leads'] });
      qc.invalidateQueries({ queryKey: ['hunter', 'pipeline'] });
    },
  });
}
