import { useEffect, useState } from 'react';
import { initTelegramUser } from './api/users';
import { AppHeader } from './components/AppHeader';
import { GlobalSearch } from './components/GlobalSearch';
import { BottomTabBar, type TabId } from './components/BottomTabBar';
import { TeamFinderTab } from './components/TeamFinderTab';
import { FeedPage } from './pages/FeedPage';
import { HomePage } from './pages/HomePage';
import { ProposeEventPage } from './pages/ProposeEventPage';
import { EventDetailsPage } from './pages/EventDetailsPage';
import { MyActivityPage } from './pages/MyActivityPage';
import { ProfilePage } from './pages/ProfilePage';
import type { UserProfile } from './types';
import { getTelegramStartParam } from './api/users';
import { joinTeamByInviteCode } from './api/teams';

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
    if (!user) return;
    const startParam = getTelegramStartParam();
    if (startParam && startParam.startsWith('team_')) {
      const inviteCode = startParam.replace('team_', '');
      joinTeamByInviteCode(inviteCode, user.id).then((res) => {
        if (res.ok) {
          setActiveTab('team');
        } else if (res.reason === 'not_registered' && res.eventId) {
          // Пользователь не зарегистрирован на ивент -> открываем страницу мероприятия
          setSelectedEventId(res.eventId);
        }
      });
    }
  }, [user]);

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
            <MyActivityPage
              currentUser={user}
              onOpenEvent={handleOpenEvent}
              onGoToFeed={() => setActiveTab('feed')}
            />
          )}

          {activeTab === 'team' && (
            <div className="px-4 pt-3 pb-24">
              <h1 className="text-2xl font-extrabold">TeamFinder</h1>
              <p className="mb-4 text-xs text-gray-500 dark:text-gray-400">
                Поиск тиммейтов на хакатоны и кейсы
              </p>
              <TeamFinderTab currentUser={user} />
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