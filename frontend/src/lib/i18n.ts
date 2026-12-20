export type UiLanguageCode = 'pt-BR' | 'en-US' | 'es-ES';

export const UI_LANGUAGE_STORAGE_KEY = 'hstudio_ui_language_v1';

export interface UiLanguageMeta {
  code: UiLanguageCode;
  country: 'BR' | 'US' | 'ES';
  label: string;
  shortLabel: string;
}

export const UI_LANGUAGES: UiLanguageMeta[] = [
  { code: 'pt-BR', country: 'BR', label: 'Português - Brasil', shortLabel: 'PT-BR' },
  { code: 'en-US', country: 'US', label: 'English - US', shortLabel: 'EN-US' },
  { code: 'es-ES', country: 'ES', label: 'Español - España', shortLabel: 'ES-ES' },
];

export function detectRegionUiLanguage(): UiLanguageCode {
  if (typeof window === 'undefined') return 'pt-BR';
  try {
    const saved = localStorage.getItem(UI_LANGUAGE_STORAGE_KEY) as UiLanguageCode | null;
    if (saved && UI_LANGUAGES.some((l) => l.code === saved)) return saved;
  } catch {
    // ignore
  }
  const locale = (
    navigator.language ||
    Intl.DateTimeFormat().resolvedOptions().locale ||
    'pt-BR'
  ).toLowerCase();
  if (locale.startsWith('es')) return 'es-ES';
  if (locale.startsWith('en')) return 'en-US';
  return 'pt-BR';
}

export function getUiLanguageMeta(code: UiLanguageCode): UiLanguageMeta {
  return UI_LANGUAGES.find((l) => l.code === code) ?? UI_LANGUAGES[0];
}

export function nextUiLanguage(current: UiLanguageCode): UiLanguageCode {
  const idx = UI_LANGUAGES.findIndex((l) => l.code === current);
  return UI_LANGUAGES[(idx + 1) % UI_LANGUAGES.length].code;
}

const DICT = {
  'pt-BR': {
    groupInicio: 'Início',
    groupProducao: 'Produção',
    groupCanal: 'Canal',
    groupVendas: 'Vendas',
    groupDev: 'Dev',
    navDashboard: 'Dashboard',
    navOutliers: 'Outliers',
    navEsteira: 'Esteira',
    navAudio: 'Áudio',
    navAgendados: 'Agendados',
    navUploads: 'Uploads & SEO',
    navComunidade: 'Comunidade',
    navPreferencias: 'Preferências',
    navEstilos: 'Estilos',
    navBiblioteca: 'Biblioteca',
    navIa: 'IA',
    navGanhos: 'Ganhos',
    navInfoproducao: 'Infoprodução',
    navLandingPages: 'Landing Pages',
    navGateway: 'Gateway',
    navMcp: 'MCP',
    navConfigApis: 'Configuração de APIs',
    navDocumentacao: 'Documentação',
    emBreve: 'Em breve',
    emDev: 'Em dev',
    ajuda: 'Ajuda',
    aparencia: 'Aparência',
    conectar: 'Conectar',
  },
  'en-US': {
    groupInicio: 'Home',
    groupProducao: 'Production',
    groupCanal: 'Channel',
    groupVendas: 'Sales',
    groupDev: 'Dev',
    navDashboard: 'Dashboard',
    navOutliers: 'Outliers',
    navEsteira: 'Pipeline',
    navAudio: 'Audio',
    navAgendados: 'Scheduled',
    navUploads: 'Uploads & SEO',
    navComunidade: 'Community',
    navPreferencias: 'Preferences',
    navEstilos: 'Styles',
    navBiblioteca: 'Library',
    navIa: 'AI',
    navGanhos: 'Earnings',
    navInfoproducao: 'Infoproducts',
    navLandingPages: 'Landing Pages',
    navGateway: 'Gateway',
    navMcp: 'MCP',
    navConfigApis: 'API Settings',
    navDocumentacao: 'Documentation',
    emBreve: 'Soon',
    emDev: 'In dev',
    ajuda: 'Help',
    aparencia: 'Appearance',
    conectar: 'Connect',
  },
  'es-ES': {
    groupInicio: 'Inicio',
    groupProducao: 'Producción',
    groupCanal: 'Canal',
    groupVendas: 'Ventas',
    groupDev: 'Dev',
    navDashboard: 'Dashboard',
    navOutliers: 'Outliers',
    navEsteira: 'Línea',
    navAudio: 'Audio',
    navAgendados: 'Programados',
    navUploads: 'Subidas y SEO',
    navComunidade: 'Comunidad',
    navPreferencias: 'Preferencias',
    navEstilos: 'Estilos',
    navBiblioteca: 'Biblioteca',
    navIa: 'IA',
    navGanhos: 'Ganancias',
    navInfoproducao: 'Infoproductos',
    navLandingPages: 'Landing Pages',
    navGateway: 'Gateway',
    navMcp: 'MCP',
    navConfigApis: 'Config. de APIs',
    navDocumentacao: 'Documentación',
    emBreve: 'Pronto',
    emDev: 'En dev',
    ajuda: 'Ayuda',
    aparencia: 'Apariencia',
    conectar: 'Conectar',
  },
} as const;

export type UiTranslationKey = keyof (typeof DICT)['pt-BR'];

export function tUi(lang: UiLanguageCode, key: UiTranslationKey): string {
  return DICT[lang]?.[key] ?? DICT['pt-BR'][key];
}
