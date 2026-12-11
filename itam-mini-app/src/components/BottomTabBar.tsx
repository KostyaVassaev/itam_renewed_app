export type TabId = 'home' | 'feed' | 'my' | 'team' | 'profile';

interface BottomTabBarProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
}

const TABS: { id: TabId; label: string }[] = [
  { id: 'home', label: 'Главная' },
  { id: 'feed', label: 'Лента' },
  { id: 'my', label: 'Моё' },
  { id: 'team', label: 'Команда' },
  { id: 'profile', label: 'Профиль' },
];

export function BottomTabBar({ activeTab, onChangeTab }: BottomTabBarProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-2 pb-safe text-xs">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
            className={`px-3 py-1.5 transition ${
              isActive
                ? 'rounded-xl border border-violet-500 bg-violet-50 dark:bg-violet-900/30 font-semibold text-violet-700 dark:text-violet-300'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
