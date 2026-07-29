export const Colors = {
  light: {
    primary: '#A62F58',
    primaryPressed: '#862342',
    onPrimary: '#FFFFFF',
    roseSoft: '#F5CDD8',
    roseWash: '#F7EEF0',
    background: '#F3EFEE',
    paper: '#FFFDFC',
    paperSecondary: '#F8F4F3',
    tray: '#E6DEDB',
    text: '#211A1D',
    textSecondary: '#6F6267',
    outline: '#D6CBC8',
    outlineStrong: '#B8AAA6',
    success: '#2E7458',
    warning: '#96601C',
    error: '#B3261E',
    scrim: 'rgba(33, 26, 29, 0.56)',
    shadow: 'rgba(69, 42, 51, 0.16)',
  },
  dark: {
    primary: '#EE9AB2',
    primaryPressed: '#F5B8C8',
    onPrimary: '#3D1021',
    roseSoft: '#653142',
    roseWash: '#2D2025',
    background: '#171315',
    paper: '#211B1E',
    paperSecondary: '#2A2326',
    tray: '#352D30',
    text: '#FFF7F8',
    textSecondary: '#D1C3C7',
    outline: '#55484C',
    outlineStrong: '#75666B',
    success: '#7BC5A2',
    warning: '#E5B56B',
    error: '#FFB4AB',
    scrim: 'rgba(0, 0, 0, 0.68)',
    shadow: 'rgba(0, 0, 0, 0.42)',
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
