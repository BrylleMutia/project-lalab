export const Colors = {
  light: {
    accent: '#8D3E49',
    primary: '#AD4F5B',
    primaryPressed: '#953F4B',
    onPrimary: '#FFFFFF',
    roseSoft: '#EBC8C5',
    envelopePink: '#EBC8C5',
    roseWash: '#F7E8E6',
    deepRose: '#8D3E49',
    background: '#FCF8F5',
    paper: '#FFFDFC',
    paperSecondary: '#FBF3EF',
    tray: '#E7D9D2',
    botanical: '#7B8063',
    text: '#2B2426',
    textSecondary: '#776A68',
    outline: '#E8DCD7',
    outlineStrong: '#BDA9A1',
    success: '#34745B',
    warning: '#8F601B',
    error: '#B3261E',
    scrim: 'rgba(43, 36, 38, 0.42)',
    shadow: 'rgba(88, 57, 55, 0.16)',
  },
} as const;

export type Theme = (typeof Colors)[keyof typeof Colors];
export type ThemeColor = keyof Theme;

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  giant: 40,
  section: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const MaxContentWidth = 760;
