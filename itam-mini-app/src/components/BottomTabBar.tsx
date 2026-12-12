<<<<<<< HEAD
import { Home, Compass, CalendarCheck, Users, User } from 'lucide-react';

=======
>>>>>>> origin/main
export type TabId = 'home' | 'feed' | 'my' | 'team' | 'profile';

interface BottomTabBarProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
}

<<<<<<< HEAD
const TABS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'feed', label: 'Лента', icon: Compass },
  { id: 'my', label: 'Моё', icon: CalendarCheck },
  { id: 'team', label: 'Команда', icon: Users },
  { id: 'profile', label: 'Профиль', icon: User },
=======
const TABS: { id: TabId; label: string }[] = [
  { id: 'home', label: 'Главная' },
  { id: 'feed', label: 'Лента' },
  { id: 'my', label: 'Моё' },
  { id: 'team', label: 'Команда' },
  { id: 'profile', label: 'Профиль' },
>>>>>>> origin/main
];

export function BottomTabBar({ activeTab, onChangeTab }: BottomTabBarProps) {
  return (
<<<<<<< HEAD
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 py-1.5 pb-safe">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;

=======
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-2 pb-safe text-xs">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
>>>>>>> origin/main
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
<<<<<<< HEAD
            className={`flex flex-col items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-[13px] leading-none transition ${
              isActive
                ? 'bg-violet-100/80 dark:bg-violet-900/30 font-semibold text-violet-700 dark:text-violet-300'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
            }`}
          >
            <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
            <span>{tab.label}</span>
=======
            className={`px-3 py-1.5 transition ${
              isActive
                ? 'rounded-xl border border-violet-500 bg-violet-50 dark:bg-violet-900/30 font-semibold text-violet-700 dark:text-violet-300'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800'
            }`}
          >
            {tab.label}
>>>>>>> origin/main
          </button>
        );
      })}
    </nav>
  );
}
