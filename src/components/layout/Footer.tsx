import { Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export function Footer() {
  const { theme, toggleTheme } = useTheme();

  return (
    <footer className="mt-20 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1120]">
      <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
          <span className="font-display font-semibold text-slate-900 dark:text-white">Hashnode</span>
          <span aria-hidden="true">·</span>
          <span>Developer publishing platform</span>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Feed
          </Link>
          <Link to="/tags" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Tags
          </Link>
          <Link
            to="/editor/new"
            className="hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Write
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
