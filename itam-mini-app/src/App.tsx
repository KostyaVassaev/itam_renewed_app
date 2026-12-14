import { useEffect, useState } from 'react';
import { initTelegramUser, getTelegramStartParam } from './api/users';
import { joinTeamByInviteCode } from './api/teams';
import { AppHeader } from './components/AppHeader';
import { GlobalSearch } from './components/GlobalSearch';
import { BottomTabBar, type TabId } from './components/BottomTabBar';
import { TeamFinderTab } from './components/TeamFinderTab';
import { FeedPage } from './pages/FeedPage';
import { HomePage } from './pages/HomePage';
import { EventRequestPage } from './pages/EventRequestPage';
import { EventDetailsPage } from './pages/EventDetailsPage';
import { MyActivityPage } from './pages/MyActivityPage';
import { ProfilePage } from './pages/ProfilePage';
import { EventsPageForEventer } from './pages/EventsPageForEventer';
import { HomeworkPage } from './pages/HomeworkPage';
import { SessionPage } from './pages/SessionPage';
import { ModeratorEventsHub } from './pages/ModeratorEventsHub';
import { EventApplications } from './pages/EventApplications';
import { RoleAssignmentPage } from './pages/RoleAssignmentPage';
import type { UserProfile } from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedHomeworkId, setSelectedHomeworkId] = useState<string | null>(null);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showProposeEvent, setShowProposeEvent] = useState(false);
  const [showApplications, setShowApplications] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    return localStorage.getItem('itam-theme') === 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('itam-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    initTelegramUser().then((profile) => {
      if (profile) {
        setUser(profile);
        if (profile.role === 'moderator') {
          setActiveTab('moder_events');
        } else if (profile.role === 'organizator') {
          setActiveTab('org_events');
        }
      }
    });
  }, []);

  // Если роль переключили в Профиле — подстраиваем активную вкладку
  const handleUserUpdated = (updatedUser: UserProfile) => {
    setUser(updatedUser);
    if (updatedUser.role === 'moderator' && activeTab !== 'profile') {
      setActiveTab('moder_events');
    } else if (updatedUser.role === 'organizator' && activeTab !== 'profile') {
      setActiveTab('org_events');
    } else if (
      updatedUser.role === 'student' &&
      (activeTab === 'org_events' ||
        activeTab === 'moder_events' ||
        activeTab === 'moder_roles')
    ) {
      setActiveTab('home');
    }
  };

  useEffect(() => {
    if (!user) return;
    const startParam = getTelegramStartParam();
    if (startParam && startParam.startsWith('team_')) {
      const inviteCode = startParam.replace('team_', '');
      joinTeamByInviteCode(inviteCode, user.id).then((res) => {
        if (res.ok) {
          setActiveTab('team');
        } else if (res.reason === 'not_registered' && res.eventId) {
          setSelectedEventId(res.eventId);
        }
      });
    }
  }, [user]);

  const handleOpenEvent = (eventId: string) => {
    setSelectedHomeworkId(null);
    setSelectedEventId(eventId);
  };

  const handleOpenHomework = (homeworkId: string) => {
    setSelectedEventId(null);
    setSelectedHomeworkId(homeworkId);
  };

  const handleBack = () => {
    if (selectedHomeworkId) {
      setSelectedHomeworkId(null);
      return;
    }
    if (selectedScheduleId) {
      setSelectedScheduleId(null);
      return;
    }
    if (selectedEventId) {
      setSelectedEventId(null);
      return;
    }
    if (showApplications) {
      setShowApplications(false);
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
        showBack={Boolean(
          selectedEventId ||
            selectedHomeworkId ||
            selectedScheduleId ||
            isSearchOpen ||
            showProposeEvent ||
            showApplications
        )}
        onBack={handleBack}
      />

      {selectedHomeworkId ? (
        <HomeworkPage
          homeworkId={selectedHomeworkId}
          currentUser={user}
        />
      ) : selectedEventId ? (
        <EventDetailsPage
          eventId={selectedEventId}
          currentUser={user}
          onBack={() => setSelectedEventId(null)}
          onSelectOtherEvent={(newId) => setSelectedEventId(newId)}
        />
      ) : selectedScheduleId ? (
        <SessionPage
          scheduleId={selectedScheduleId}
          currentUser={user}
          onOpenEvent={(evId) => {
            setSelectedScheduleId(null);
            setSelectedEventId(evId);
          }}
        />
      ) : showApplications ? (
        <EventApplications />
      ) : showProposeEvent ? (
        <EventRequestPage onBack={() => setShowProposeEvent(false)} />
      ) : isSearchOpen ? (
        <GlobalSearch onOpenDetails={handleOpenEvent} />
      ) : (
        <>
          {/* Вкладки модератора */}
          {activeTab === 'moder_roles' && <RoleAssignmentPage />}
          {activeTab === 'moder_events' && (
            <ModeratorEventsHub
              onOpenApplications={() => setShowApplications(true)}
              onOpenCreateEvent={() => setShowProposeEvent(true)}
            />
          )}

          {/* Вкладка организатора */}
          {activeTab === 'org_events' && (
            <EventsPageForEventer
              currentUser={user}
              onOpenHomework={handleOpenHomework}
              onOpenEventDetails={handleOpenEvent}
            />
          )}

          {/* Вкладки студента */}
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
              onOpenHomework={(hwId) => setSelectedHomeworkId(hwId)}
              onOpenSession={(schedId) => setSelectedScheduleId(schedId)}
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
            <ProfilePage onUserUpdated={handleUserUpdated} />
          )}
        </>
      )}

      <BottomTabBar
        activeTab={activeTab}
        userRole={user?.role}
        onChangeTab={(tab) => {
          setSelectedHomeworkId(null);
          setSelectedEventId(null);
          setSelectedScheduleId(null);
          setIsSearchOpen(false);
          setShowProposeEvent(false);
          setShowApplications(false);
          setActiveTab(tab);
        }}
      />
    </div>
  );
}

export default App;