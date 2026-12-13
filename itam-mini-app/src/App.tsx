import { useEffect, useState } from 'react';
import { initTelegramUser } from './api/users';
import { AppHeader } from './components/AppHeader';
import { GlobalSearch } from './components/GlobalSearch';
import { BottomTabBar, type TabId } from './components/BottomTabBar';
import { FeedPage } from './pages/FeedPage';
import { HomePage } from './pages/HomePage';
import { ProposeEventPage } from './pages/ProposeEventPage';
import { EventDetailsPage } from './pages/EventDetailsPage';
import { ProfilePage } from './pages/ProfilePage';
import type { UserProfile } from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showProposeEvent, setShowProposeEvent] = useState(false);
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

  const handleOpenEvent = (eventId: string) => {
    setSelectedEventId(eventId);
  };

  const handleBack = () => {
    if (selectedEventId) {
      setSelectedEventId(null);
      return;
    }
    if (showProposeEvent) {
      setShowProposeEvent(false);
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
        showBack={Boolean(selectedEventId || isSearchOpen || showProposeEvent)}
        onBack={handleBack}
      />

      {selectedEventId ? (
        <EventDetailsPage
          eventId={selectedEventId}
          currentUser={user}
          onBack={() => setSelectedEventId(null)}
          onSelectOtherEvent={(newId) => setSelectedEventId(newId)}
        />
      ) : showProposeEvent ? (
        <ProposeEventPage onBack={() => setShowProposeEvent(false)} />
      ) : isSearchOpen ? (
        <GlobalSearch onOpenDetails={handleOpenEvent} />
      ) : (
        <>
          {activeTab === 'home' && (
            <HomePage
              user={user}
              onOpenEvent={handleOpenEvent}
              onOpenProposeEvent={() => setShowProposeEvent(true)}
            />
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
            <ProfilePage onUserUpdated={setUser} />
          )}
        </>
      )}

      <BottomTabBar
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setSelectedEventId(null);
          setIsSearchOpen(false);
          setShowProposeEvent(false);
          setActiveTab(tab);
        }}
      />
    </div>
  );
}

export default App;