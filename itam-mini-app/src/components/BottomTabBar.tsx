import {
  Home,
  Compass,
  CalendarCheck,
  Users,
  User,
  Briefcase,
  ShieldCheck,
} from 'lucide-react';
import type { UserRole } from '../types';

export type TabId =
  | 'home'
  | 'feed'
  | 'my'
  | 'team'
  | 'profile'
  | 'org_events'
  | 'moder_roles'
  | 'moder_events';

interface BottomTabBarProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
  userRole?: UserRole | null;
}

const STUDENT_TABS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'feed', label: 'Лента', icon: Compass },
  { id: 'my', label: 'Моё', icon: CalendarCheck },
  { id: 'team', label: 'Команда', icon: Users },
  { id: 'profile', label: 'Профиль', icon: User },
];

const ORGANIZER_TABS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'org_events', label: 'Мои мероприятия', icon: Briefcase },
  { id: 'profile', label: 'Профиль', icon: User },
];

const MODERATOR_TABS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'moder_roles', label: 'Выдача ролей', icon: ShieldCheck },
  { id: 'moder_events', label: 'Мероприятия', icon: Briefcase },
  { id: 'profile', label: 'Профиль', icon: User },
];

export function BottomTabBar({
  activeTab,
  onChangeTab,
  userRole,
}: BottomTabBarProps) {
  const tabs =
    userRole === 'moderator'
      ? MODERATOR_TABS
      : userRole === 'organizator'
        ? ORGANIZER_TABS
        : STUDENT_TABS;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-gray-200 bg-white px-2 py-1.5 pb-safe dark:border-zinc-800 dark:bg-zinc-900">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-[13px] leading-none transition ${
              isActive
                ? 'bg-violet-100/80 font-semibold text-violet-700 dark:bg-violet-900/30 dark:text-violet-300'
                : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            <Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}