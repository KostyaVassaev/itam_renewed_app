import { ArrowLeft } from 'lucide-react';

interface AppHeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
  showBack?: boolean;
  onBack?: () => void;
}

export function AppHeader({
  isDark,
  onToggleTheme,
  showBack = false,
  onBack,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between bg-slate-50/90 dark:bg-zinc-950/90 backdrop-blur-md px-4 pt-3 pb-2">
      <div className="flex items-center gap-2">
        <span className="rounded-lg bg-violet-600 px-2.5 py-1 text-xs font-bold tracking-wide text-white">
          ITAM
        </span>

        {showBack && onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 rounded-full bg-violet-100/80 dark:bg-zinc-800 px-3 py-1 text-xs font-semibold text-violet-700 dark:text-violet-300 transition hover:bg-violet-200/70 dark:hover:bg-zinc-700"
          >
            <ArrowLeft size={14} />
            <span>Назад</span>
          </button>
        ) : (
          <span className="rounded-full bg-violet-100/70 dark:bg-zinc-800/80 px-3 py-1 text-xs font-semibold text-gray-800 dark:text-gray-200">
            Community
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={onToggleTheme}
        className="rounded-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-1 text-xs font-medium text-gray-700 dark:text-gray-200 shadow-2xs transition hover:border-violet-400"
      >
        {isDark ? 'Светлая' : 'Тёмная'}
      </button>
    </header>
  );
}
