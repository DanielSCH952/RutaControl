export const colors = {
  background: '#F4F3EE',
  surface: '#FFFFFF',
  surfaceMuted: '#E8EFEB',
  text: '#172A2E',
  textMuted: '#627074',
  primary: '#0D6B5C',
  primaryPressed: '#084F45',
  onPrimary: '#FFFFFF',
  accent: '#D9784A',
  border: '#D8DFDB',
  danger: '#A93F3A',
  dangerBackground: '#FBECE9',
  warning: '#805516',
  warningBackground: '#FFF4DD',
  success: '#276749',
  successBackground: '#E6F3EA',
  disabled: '#A5AFAB',
  transparent: 'transparent',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

export const cardShadow = {
  shadowColor: '#172A2E',
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.08,
  shadowRadius: 10,
  elevation: 2,
} as const;
