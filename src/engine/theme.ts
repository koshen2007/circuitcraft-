export type AppTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'circuitcraft_theme_v2';

export function resolveInitialTheme(stored: string | null | undefined): AppTheme {
  if (stored === 'dark' || stored === 'light') {
    return stored;
  }
  // Default to the crisp White / Cream / Navy Studio Light theme
  return 'light';
}

export function toggleAppTheme(current: AppTheme): AppTheme {
  return current === 'light' ? 'dark' : 'light';
}

export function applyThemeToDocument(theme: AppTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }
}
