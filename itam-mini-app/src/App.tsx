import { useEffect, useState } from 'react';
import { initTelegramUser } from './api/users';
import { BottomTabBar, type TabId } from './components/BottomTabBar';
import { FeedPage } from './pages/FeedPage';
import type { UserProfile } from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('feed');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  // Авторизация / регистрация пользователя через Telegram ID при входе
  useEffect(() => {
    initTelegramUser().then((profile) => {
      if (profile) setUser(profile);
    });
  }, []);

  // Открытие страницы конкретного мероприятия поверх текущей вкладки
  const handleOpenEvent = (eventId: string) => {
    setSelectedEventId(eventId);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 pb-16 text-gray-900 dark:text-white">
      {/* Если открыто конкретное мероприятие — показываем его экран с кнопкой "Назад" */}
      {selectedEventId ? (
        <div className="p-4">
          <button
            onClick={() => setSelectedEventId(null)}
            className="mb-4 rounded-xl bg-violet-100 dark:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-violet-700 dark:text-violet-300"
          >
            ← Назад
          </button>
          <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <h2 className="text-lg font-bold">Детали мероприятия</h2>
            <p className="text-xs text-gray-500 mt-1">ID: {selectedEventId}</p>
            {/* Сюда встанет компонент EventDetailsPage */}
          </div>
        </div>
      ) : (
        /* Переключение основных 5 вкладок */
        <>
          {activeTab === 'home' && (
            <div className="p-4">
              <h1 className="text-xl font-bold">Главная (Сервисы ITAM)</h1>
              <p className="text-sm text-gray-500 mt-1">
                Привет, {user?.first_name || 'студент'}! Ссылки на менторство, базу знаний и ближайшие события.
              </p>
            </div>
          )}

          {activeTab === 'feed' && (
            <FeedPage onOpenDetails={handleOpenEvent} />
          )}

          {activeTab === 'my' && (
            <div className="p-4">
              <h1 className="text-xl font-bold">Моё (Записи, Чекин и Курсы)</h1>
              <p className="text-sm text-gray-500 mt-1">Здесь будут ваши записи, кнопка чекина и домашки.</p>
            </div>
          )}

          {activeTab === 'team' && (
            <div className="p-4">
              <h1 className="text-xl font-bold">Команда (TeamFinder)</h1>
              <p className="text-sm text-gray-500 mt-1">Поиск тиммейтов и публикация анкет.</p>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="p-4">
              <h1 className="text-xl font-bold">Профиль</h1>
              <p className="text-sm text-gray-500 mt-1">
                Роль: <b>{user?.role || 'student'}</b> • Вуз: {user?.university || 'НИТУ МИСИС'}
              </p>
            </div>
          )}
        </>
      )}

      {/* Единый нижний TabBar на всех страницах */}
      <BottomTabBar
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setSelectedEventId(null); // закрываем детали события при переключении вкладки
          setActiveTab(tab);
        }}
      />
    </div>
  );
}

export default App;
