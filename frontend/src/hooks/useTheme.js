import { useContext } from 'react';
import { ThemeContext } from '@/context/ThemeContext';

/** Access the theme context (theme, isDark, toggleTheme). */
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
