import { useEffect, useState } from 'react';
import { initTelegramUser } from './api/users';
import { AppHeader } from './components/AppHeader';
import { GlobalSearch } from './components/GlobalSearch';
import { BottomTabBar, type TabId } from './components/BottomTabBar';
import { FeedPage } from './pages/FeedPage';
import type { UserProfile } from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('feed');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    return localStorage.getItem('itam-theme') === 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('itam-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    initTelegramUser().then((profile) => {
      if (profile) setUser(profile);
    });
  }, []);

  // Открытие страницы конкретного мероприятия поверх текущей вкладки
  const handleOpenEvent = (eventId: string) => {
    setSelectedEventId(eventId);
  };

  const handleBack = () => {
    if (selectedEventId) {
      setSelectedEventId(null);
      return;
    }
    if (isSearchOpen) {
      setIsSearchOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 pb-20 text-gray-900 dark:text-white transition-colors">
      <AppHeader
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        showBack={Boolean(selectedEventId || isSearchOpen)}
        onBack={handleBack}
      />

      {selectedEventId ? (
        <div className="p-4">
          <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <h2 className="text-lg font-bold">Детали мероприятия</h2>
            <p className="text-xs text-gray-500 mt-1">ID: {selectedEventId}</p>
          </div>
        </div>
      ) : isSearchOpen ? (
        <GlobalSearch onOpenDetails={handleOpenEvent} />
      ) : (
        <>
          {activeTab === 'home' && (
            <div className="p-4">
              <h1 className="text-xl font-bold">Главная (Сервисы ITAM)</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Привет, {user?.first_name || 'студент'}! Ссылки на менторство, базу знаний и ближайшие события.
              </p>
            </div>
          )}

          {activeTab === 'feed' && (
            <FeedPage
              onOpenDetails={handleOpenEvent}
              onOpenSearch={() => setIsSearchOpen(true)}
            />
          )}

          {activeTab === 'my' && (
            <div className="p-4">
              <h1 className="text-xl font-bold">Моё (Записи, Чекин и Курсы)</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Здесь будут ваши записи, кнопка чекина и домашки.
              </p>
            </div>
          )}

          {activeTab === 'team' && (
            <div className="p-4">
              <h1 className="text-xl font-bold">Команда (TeamFinder)</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Поиск тиммейтов и публикация анкет.
              </p>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="p-4">
              <h1 className="text-xl font-bold">Профиль</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Роль: <b>{user?.role || 'student'}</b> • Вуз: {user?.university || 'НИТУ МИСИС'}
              </p>
            </div>
          )}
        </>
      )}

      <BottomTabBar
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setSelectedEventId(null);
          setIsSearchOpen(false);
          setActiveTab(tab);
        }}
      />
    </div>
  );
}

export default App;
