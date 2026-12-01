// One place for the app's look. Change a value here and every screen follows.
// Screens read the active palette with useTheme() (hooks/useTheme.tsx), so they
// switch between light and dark as the phone (or the Settings choice) changes.

export type Palette = {
  background: string;
  surface: string;
  border: string;
  primary: string;
  onPrimary: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  danger: string;
  success: string;
  info: string;
  whatsapp: string;
};

export type ColorScheme = 'light' | 'dark';

// Dark: the original, approved look. Keep these values unchanged.
export const darkColors: Palette = {
  background: '#1C1C1E',
  surface: '#2C2C2E',
  border: '#3A3A3C',

  primary: '#F5A623',
  onPrimary: '#1C1C1E', // text and icons that sit on the amber

  text: '#FAF7F2',
  textSecondary: '#CCCCCC',
  textMuted: '#999999',

  danger: '#FF6B6B',
  success: '#4CAF50',
  info: '#3498DB',
  whatsapp: '#25D366',
};

// Light: warm paper background. The amber is deeper so amber text and links
// stay readable (at least 4.5:1) on the light background and on white cards,
// which means text on amber buttons is white here.
export const lightColors: Palette = {
  background: '#FAF7F2',
  surface: '#FFFFFF',
  border: '#E4DED3',

  primary: '#A15C00',
  onPrimary: '#FFFFFF',

  text: '#1C1C1E',
  textSecondary: '#4A4A4F',
  textMuted: '#6E6E73',

  danger: '#C62828',
  success: '#2E7D32',
  info: '#1E6FB8',
  whatsapp: '#13803D',
};

// '#RRGGBB' plus an opacity, as an rgba() colour (e.g. faded text on a button).
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export const palettes: Record<ColorScheme, Palette> = { light: lightColors, dark: darkColors };

/**
 * @deprecated Static dark palette, kept only so older code still compiles.
 * Use `const { colors } = useTheme()` so the screen follows light/dark mode.
 */
export const colors = darkColors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
};

export const fontSize = {
  caption: 12,
  body: 14,
  subtitle: 16,
  title: 18,
  heading: 24,
};
