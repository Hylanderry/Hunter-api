import { create } from 'zustand';
import { detectRegionUiLanguage, UI_LANGUAGE_STORAGE_KEY, UiLanguageCode } from '@/lib/i18n';
import { AgentLogEntry } from '@/types/prisma';

export const ACTIVE_CHANNEL_STORAGE_KEY = 'hunit_active_channel_v1';
export const ACTIVE_CAMPAIGN_STORAGE_KEY = 'hunter_active_campaign_v1';

function loadPersistedChannelId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const val = localStorage.getItem(ACTIVE_CHANNEL_STORAGE_KEY) || '';
    return val === 'all' ? '' : val;
  } catch {
    return '';
  }
}

interface StudioUIState {
  selectedChannelId: string; // ID exclusivo do canal ativo ('' = tela de seleção/criação)
  selectedCampaignId: string;
  language: UiLanguageCode;
  searchQuery: string;
  themeModalOpen: boolean;
  agentModalOpen: boolean;
  updateBannerVisible: boolean;
  realtimePaused: boolean;
  agentLogs: AgentLogEntry[];
  setSelectedChannelId: (id: string) => void;
  setSelectedCampaignId: (id: string) => void;
  setLanguage: (lang: UiLanguageCode) => void;
  setSearchQuery: (q: string) => void;
  setThemeModalOpen: (open: boolean) => void;
  setAgentModalOpen: (open: boolean) => void;
  dismissUpdateBanner: () => void;
  setRealtimePaused: (paused: boolean) => void;
  pushAgentLog: (entry: Omit<AgentLogEntry, 'id' | 'timestamp'>) => void;
  clearAgentLogs: () => void;
}

/**
 * Estado global leve de UI (entidades de dados vivem exclusivamente no React Query).
 * Nunca utiliza visão misturada 'all': cada sessão operacional pertence a 1 canal específico.
 */
export const useStudioUIStore = create<StudioUIState>((set) => ({
  selectedChannelId: loadPersistedChannelId(),
  selectedCampaignId:
    typeof window !== 'undefined' ? window.localStorage.getItem(ACTIVE_CAMPAIGN_STORAGE_KEY) || '' : '',
  language: detectRegionUiLanguage(),
  searchQuery: '',
  themeModalOpen: false,
  agentModalOpen: false,
  updateBannerVisible: true,
  realtimePaused: false,
  agentLogs: [
    {
      id: 'log-boot',
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour12: false }),
      source: 'hermes',
      action: 'bridge:ready',
      detail: 'window.__HUNIT_AGENT__ pronto para comandos do Hermes e agentes externos.',
    },
  ],
  setSelectedChannelId: (rawId) => {
    const clean = rawId === 'all' ? '' : rawId;
    if (typeof window !== 'undefined') {
      try {
        if (clean) localStorage.setItem(ACTIVE_CHANNEL_STORAGE_KEY, clean);
        else localStorage.removeItem(ACTIVE_CHANNEL_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    set({ selectedChannelId: clean });
  },
  setSelectedCampaignId: (id) => {
    if (typeof window !== 'undefined') {
      try {
        if (id) window.localStorage.setItem(ACTIVE_CAMPAIGN_STORAGE_KEY, id);
        else window.localStorage.removeItem(ACTIVE_CAMPAIGN_STORAGE_KEY);
      } catch {}
    }
    set({ selectedCampaignId: id });
  },
  setLanguage: (language) => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, language);
      } catch {
        // ignore
      }
    }
    set({ language });
  },
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setThemeModalOpen: (themeModalOpen) => set({ themeModalOpen }),
  setAgentModalOpen: (agentModalOpen) => set({ agentModalOpen }),
  dismissUpdateBanner: () => set({ updateBannerVisible: false }),
  setRealtimePaused: (realtimePaused) => set({ realtimePaused }),
  pushAgentLog: (entry) =>
    set((state) => ({
      agentLogs: [
        {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toLocaleTimeString('pt-BR', { hour12: false }),
          ...entry,
        },
        ...state.agentLogs,
      ].slice(0, 40),
    })),
  clearAgentLogs: () => set({ agentLogs: [] }),
}));
