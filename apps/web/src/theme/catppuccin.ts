export const CATPPUCCIN_COLORS = [
  'rosewater',
  'flamingo',
  'pink',
  'mauve',
  'red',
  'maroon',
  'peach',
  'yellow',
  'green',
  'teal',
  'sky',
  'sapphire',
  'blue',
  'lavender',
] as const;

export type CatppuccinColor = (typeof CATPPUCCIN_COLORS)[number];

export type Theme = 'mocha' | 'latte';

export const THEME_STORAGE_KEY = 'habitpulse-theme';

export interface ThemePalette {
  name: Theme;
  base: string;
  mantle: string;
  crust: string;
  surface0: string;
  surface1: string;
  surface2: string;
  overlay0: string;
  text: string;
  subtext0: string;
  accents: Record<CatppuccinColor, string>;
}

export const MOCHA_PALETTE: ThemePalette = {
  name: 'mocha',
  base: '#1e1e2e',
  mantle: '#181825',
  crust: '#11111b',
  surface0: '#313244',
  surface1: '#45475a',
  surface2: '#585b70',
  overlay0: '#6c7086',
  text: '#cdd6f4',
  subtext0: '#a6adc8',
  accents: {
    rosewater: '#f5e0dc',
    flamingo: '#f2cdcd',
    pink: '#f5c2e7',
    mauve: '#cba6f7',
    red: '#f38ba8',
    maroon: '#eba0ac',
    peach: '#fab387',
    yellow: '#f9e2af',
    green: '#a6e3a1',
    teal: '#94e2d5',
    sky: '#89dceb',
    sapphire: '#74c7ec',
    blue: '#89b4fa',
    lavender: '#b4befe',
  },
};

export const LATTE_PALETTE: ThemePalette = {
  name: 'latte',
  base: '#f5f2eb',
  mantle: '#ffffff',
  crust: '#eae4d8',
  surface0: '#e7e1d5',
  surface1: '#d5cdbe',
  surface2: '#beb5a4',
  overlay0: '#8c8375',
  text: '#1f1d2b',
  subtext0: '#4e4a5e',
  accents: {
    rosewater: '#c26a5a',
    flamingo: '#c95b63',
    pink: '#c4459c',
    mauve: '#6d28d9',
    red: '#c81e3a',
    maroon: '#b8324a',
    peach: '#c95414',
    yellow: '#a16207',
    green: '#257a36',
    teal: '#0f766e',
    sky: '#0277a8',
    sapphire: '#0e7490',
    blue: '#1d4ed8',
    lavender: '#4f46e5',
  },
};

export const PALETTES: Record<Theme, ThemePalette> = {
  mocha: MOCHA_PALETTE,
  latte: LATTE_PALETTE,
};

export function getAccentHex(color: CatppuccinColor, theme: Theme = 'mocha'): string {
  const palette = PALETTES[theme] ?? MOCHA_PALETTE;
  return palette.accents[color] ?? palette.accents.mauve;
}

export function getAccentForegroundHex(theme: Theme = 'mocha'): string {
  return theme === 'latte' ? '#ffffff' : '#11111b';
}
