export type ThemeMode = 'dark' | 'light';
export type BgMode = 'solid' | 'gradient';
export type AsciiPattern = 'wave' | 'matrix' | 'nebula';
export type AsciiIntensity = 'subtle' | 'medium' | 'vivid';
export type AsciiColorMode = 'mono' | 'rainbow';

export interface ThemeTokens {
  id: ThemeMode;
  nome: string;
  descricao: string;
  background: string;
  card: string;
  foreground: string;
  accent: string;
  border: string;
  bgMode: BgMode;
  asciiEnabled: boolean;
  asciiPattern: AsciiPattern;
  asciiColorMode: AsciiColorMode;
  asciiIntensity: AsciiIntensity;
  asciiMotion: boolean;
  asciiInteractive: boolean;
}

const THEME_STORAGE_KEY = 'hstudio_theme_v2';
export const THEME_CHANGE_EVENT = 'hstudio:theme-change';

const DEFAULT_ASCII_SETTINGS = {
  bgMode: 'solid' as BgMode,
  asciiEnabled: true,
  asciiPattern: 'wave' as AsciiPattern,
  asciiColorMode: 'mono' as AsciiColorMode,
  asciiIntensity: 'subtle' as AsciiIntensity,
  asciiMotion: true,
  asciiInteractive: true,
};

/**
 * Apenas 2 paletas pré-estabelecidas: Escuro (Preto) e Claro (Branco) — zero azul, zero edição livre.
 */
export const THEME_PRESETS: ThemeTokens[] = [
  {
    id: 'dark',
    nome: 'Preto (Escuro)',
    descricao: 'Fundo preto OLED puro, superfícies em grafite escuro e contraste branco nítido.',
    background: '#09090B',
    card: '#111114',
    foreground: '#FAFAFA',
    accent: '#FAFAFA',
    border: '#27272A',
    ...DEFAULT_ASCII_SETTINGS,
  },
  {
    id: 'light',
    nome: 'Branco (Claro)',
    descricao: 'Fundo branco limpo, superfícies em vidro claro e tipografia preta de alto contraste.',
    background: '#FAFAFA',
    card: '#FFFFFF',
    foreground: '#09090B',
    accent: '#09090B',
    border: '#E4E4E7',
    ...DEFAULT_ASCII_SETTINGS,
  },
];

export const DEFAULT_THEME = THEME_PRESETS[0];

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.substring(0, 2), 16),
    parseInt(clean.substring(2, 4), 16),
    parseInt(clean.substring(4, 6), 16),
  ];
}

export function loadSavedTheme(): ThemeTokens {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME;
    const parsed = JSON.parse(raw) as Partial<ThemeTokens>;
    const base = parsed.id === 'light' ? THEME_PRESETS[1] : THEME_PRESETS[0];
    return {
      ...base,
      bgMode: parsed.bgMode === 'gradient' ? 'gradient' : 'solid',
      asciiEnabled: typeof parsed.asciiEnabled === 'boolean' ? parsed.asciiEnabled : DEFAULT_ASCII_SETTINGS.asciiEnabled,
      asciiPattern:
        parsed.asciiPattern === 'matrix' || parsed.asciiPattern === 'nebula' ? parsed.asciiPattern : 'wave',
      asciiColorMode: parsed.asciiColorMode === 'rainbow' ? 'rainbow' : 'mono',
      asciiIntensity:
        parsed.asciiIntensity === 'medium' || parsed.asciiIntensity === 'vivid' ? parsed.asciiIntensity : 'subtle',
      asciiMotion: typeof parsed.asciiMotion === 'boolean' ? parsed.asciiMotion : DEFAULT_ASCII_SETTINGS.asciiMotion,
      asciiInteractive:
        typeof parsed.asciiInteractive === 'boolean'
          ? parsed.asciiInteractive
          : DEFAULT_ASCII_SETTINGS.asciiInteractive,
    };
  } catch {
    return DEFAULT_THEME;
  }
}

export function applyThemeTokens(tokens: ThemeTokens, persist = true): ThemeTokens {
  const base = tokens.id === 'light' ? THEME_PRESETS[1] : THEME_PRESETS[0];
  const safe: ThemeTokens = {
    ...base,
    bgMode: tokens.bgMode === 'gradient' ? 'gradient' : 'solid',
    asciiEnabled: Boolean(tokens.asciiEnabled),
    asciiPattern: tokens.asciiPattern ?? 'wave',
    asciiColorMode: tokens.asciiColorMode === 'rainbow' ? 'rainbow' : 'mono',
    asciiIntensity: tokens.asciiIntensity ?? 'subtle',
    asciiMotion: typeof tokens.asciiMotion === 'boolean' ? tokens.asciiMotion : true,
    asciiInteractive: Boolean(tokens.asciiInteractive),
  };

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    const isLight = safe.id === 'light';

    root.classList.toggle('dark', !isLight);
    root.classList.toggle('light', isLight);
    root.dataset.bgMode = safe.bgMode;
    root.style.colorScheme = isLight ? 'light' : 'dark';

    if (isLight) {
      root.style.setProperty('--background', '0 0% 98%');
      root.style.setProperty('--foreground', '240 10% 4%');
      root.style.setProperty('--card', '0 0% 100%');
      root.style.setProperty('--card-foreground', '240 10% 4%');
      root.style.setProperty('--popover', '0 0% 100%');
      root.style.setProperty('--popover-foreground', '240 10% 4%');
      root.style.setProperty('--primary', '240 10% 6%');
      root.style.setProperty('--primary-foreground', '0 0% 98%');
      root.style.setProperty('--secondary', '240 5% 94%');
      root.style.setProperty('--secondary-foreground', '240 10% 8%');
      root.style.setProperty('--muted', '240 5% 92%');
      root.style.setProperty('--muted-foreground', '240 4% 42%');
      root.style.setProperty('--accent', '240 10% 6%');
      root.style.setProperty('--accent-foreground', '0 0% 98%');
      root.style.setProperty('--success', '240 10% 6%');
      root.style.setProperty('--ring', '240 10% 12%');
      root.style.setProperty('--border', '240 6% 88%');
      root.style.setProperty('--input', '240 6% 86%');
      root.style.setProperty('--divider', '240 6% 88%');
      root.style.setProperty('--sidebar-background', '0 0% 96.5%');
      root.style.setProperty('--sidebar-foreground', '240 10% 6%');
      root.style.setProperty('--sidebar-accent', '240 5% 91%');
      root.style.setProperty('--sidebar-accent-foreground', '240 10% 4%');
      root.style.setProperty('--sidebar-border', '240 6% 88%');
      root.style.setProperty('--sidebar-ring', '240 10% 12%');
      root.style.setProperty('--surface-elevated', '0 0% 100%');
      root.style.setProperty('--surface-sunken', '240 5% 94%');
      root.style.setProperty('--text-primary', '240 10% 4%');
    } else {
      root.style.setProperty('--background', '240 10% 3.5%');
      root.style.setProperty('--foreground', '0 0% 98%');
      root.style.setProperty('--card', '240 8% 7%');
      root.style.setProperty('--card-foreground', '0 0% 98%');
      root.style.setProperty('--popover', '240 7% 9%');
      root.style.setProperty('--popover-foreground', '0 0% 98%');
      root.style.setProperty('--primary', '0 0% 98%');
      root.style.setProperty('--primary-foreground', '240 10% 4%');
      root.style.setProperty('--secondary', '240 6% 11.5%');
      root.style.setProperty('--secondary-foreground', '0 0% 94%');
      root.style.setProperty('--muted', '240 6% 13.5%');
      root.style.setProperty('--muted-foreground', '240 5% 63%');
      root.style.setProperty('--accent', '0 0% 98%');
      root.style.setProperty('--accent-foreground', '240 10% 4%');
      root.style.setProperty('--success', '0 0% 98%');
      root.style.setProperty('--ring', '0 0% 88%');
      root.style.setProperty('--border', '240 5% 17.5%');
      root.style.setProperty('--input', '240 5% 18.5%');
      root.style.setProperty('--divider', '240 5% 17%');
      root.style.setProperty('--sidebar-background', '240 9% 4.8%');
      root.style.setProperty('--sidebar-foreground', '0 0% 95%');
      root.style.setProperty('--sidebar-accent', '240 6% 12.5%');
      root.style.setProperty('--sidebar-accent-foreground', '0 0% 98%');
      root.style.setProperty('--sidebar-border', '240 5% 15.5%');
      root.style.setProperty('--sidebar-ring', '0 0% 88%');
      root.style.setProperty('--surface-elevated', '240 6% 10.5%');
      root.style.setProperty('--surface-sunken', '240 10% 2.4%');
      root.style.setProperty('--text-primary', '0 0% 98%');
    }

    window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: safe }));
  }

  if (persist && typeof window !== 'undefined') {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(safe));
  }

  return safe;
}

export function resetThemeTokens(): ThemeTokens {
  return applyThemeTokens(DEFAULT_THEME, true);
}
