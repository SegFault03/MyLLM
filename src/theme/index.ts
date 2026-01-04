// MyLLM Design System - Theme Configuration
// Dark mode first, with support for light mode later

export const Colors = {
  // Primary brand colors
  primary: {
    50: '#E8F4FF',
    100: '#BFE1FF',
    200: '#8FCAFF',
    300: '#5FB3FF',
    400: '#3A9FFF',
    500: '#0A84FF', // Main primary
    600: '#0066CC',
    700: '#004C99',
    800: '#003366',
    900: '#001A33',
  },

  // Accent gradient
  accent: {
    purple: '#BF5AF2',
    pink: '#FF375F',
    orange: '#FF9F0A',
    teal: '#64D2FF',
    green: '#30D158',
  },

  // Dark theme
  dark: {
    background: '#000000',
    surface: '#1C1C1E',
    surfaceElevated: '#2C2C2E',
    surfaceOverlay: '#3A3A3C',
    border: '#38383A',
    textPrimary: '#FFFFFF',
    textSecondary: '#8E8E93',
    textTertiary: '#636366',
  },

  // Light theme (for future use)
  light: {
    background: '#FFFFFF',
    surface: '#F2F2F7',
    surfaceElevated: '#FFFFFF',
    surfaceOverlay: '#E5E5EA',
    border: '#C6C6C8',
    textPrimary: '#000000',
    textSecondary: '#3C3C43',
    textTertiary: '#787880',
  },

  // Semantic colors
  semantic: {
    success: '#30D158',
    warning: '#FFD60A',
    error: '#FF453A',
    info: '#0A84FF',
  },

  // Provider brand colors
  providers: {
    openai: '#10A37F',
    openrouter: '#6366F1',
    gemini: '#4285F4',
    anthropic: '#D4A574',
    'nvidia-nim': '#76B900',
    electronhub: '#8B5CF6',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const BorderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const Typography = {
  fontFamily: {
    regular: 'System',
    medium: 'System',
    semibold: 'System',
    bold: 'System',
    mono: 'Menlo',
  },
  fontSize: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    xxxl: 34,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
};

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 1.5,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 4.65,
    elevation: 8,
  },
};

// Current theme (dark by default)
export const Theme = {
  colors: Colors.dark,
  primary: Colors.primary,
  accent: Colors.accent,
  semantic: Colors.semantic,
  providers: Colors.providers,
  spacing: Spacing,
  borderRadius: BorderRadius,
  typography: Typography,
  shadows: Shadows,
};

export type ThemeType = typeof Theme;
export default Theme;
