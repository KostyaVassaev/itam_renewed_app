import { useEffect, useState } from 'react';
import { MessageCircle, Search, UserPlus, Users, XCircle } from 'lucide-react';
import { getTeamSeekers, setLookingForTeam } from '../api/teams';
import { getApprovedEvents } from '../api/events';
import type { EventItem, RegistrationItem, UserProfile } from '../types';

interface TeamFinderTabProps {
  currentUser: UserProfile | null;
  /** Если передан — работаем внутри конкретного ивента; если нет — общий режим во вкладке «Команда» */
  eventId?: string;
}

export function TeamFinderTab({ currentUser, eventId }: TeamFinderTabProps) {
  const [seekers, setSeekers] = useState<RegistrationItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(eventId || '');
  const [roleNeeded, setRoleNeeded] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const activeEventId = eventId || selectedEventId;

  useEffect(() => {
    async function init() {
      setLoading(true);
      const [seekersData, eventsData] = await Promise.all([
        getTeamSeekers(eventId),
        eventId ? Promise.resolve([]) : getApprovedEvents(),
      ]);
      setSeekers(seekersData);
      if (!eventId && eventsData.length > 0) {
        setEvents(eventsData);
        setSelectedEventId(eventsData[0].id);
      }
      setLoading(false);
    }
    init();
  }, [eventId]);

  const myApplication = seekers.find(
    (s) => s.user_id === currentUser?.id && s.event_id === activeEventId
  );

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !activeEventId) return;

    setSubmitting(true);
    const updated = await setLookingForTeam(
      currentUser.id,
      activeEventId,
      true,
      roleNeeded
    );
    setSubmitting(false);

    if (updated) {
      const freshList = await getTeamSeekers(eventId);
      setSeekers(freshList);
      setRoleNeeded('');
    }
  };

  const handleCancelSearch = async (targetEventId: string) => {
    if (!currentUser) return;
    setSubmitting(true);
    await setLookingForTeam(currentUser.id, targetEventId, false);
    const freshList = await getTeamSeekers(eventId);
    setSeekers(freshList);
    setSubmitting(false);
  };

  const openChatWithUser = (username?: string | null) => {
    if (!username) {
      alert('У пользователя не указан @username в Telegram');
      return;
    }
    const url = `https://t.me{username.replace('@', '')}`;
    if (window.Telegram?.WebApp && 'openTelegramLink' in window.Telegram.WebApp) {
      (window.Telegram.WebApp as { openTelegramLink: (u: string) => void }).openTelegramLink(url);
    } else {
      window.open(url, '_blank');
    }
  };

  const filteredSeekers = seekers.filter((item) => {
    if (!skillFilter.trim()) return true;
    const query = skillFilter.toLowerCase();
    const stackMatch = (item.users?.stack || []).some((s) =>
      s.toLowerCase().includes(query)
    );
    const roleMatch = (item.team_role_needed || '').toLowerCase().includes(query);
    return stackMatch || roleMatch;
  });

  return (
    <div className="space-y-4">
      {/* Форма размещения анкеты «Ищу команду» */}
      <form
        onSubmit={handlePublish}
        className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="mb-2 flex items-center gap-2 text-sm font-bold">
          <UserPlus size={16} className="text-violet-600" />
          <span>Найти команду или тиммейтов</span>
        </div>
        <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
          В карточке автоматически подтянутся твоё имя, умения и описание из Профиля.
        </p>

        {/* Выбор мероприятия (если открыта общая вкладка «Команда») */}
        {!eventId && events.length > 0 && (
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="mb-2.5 w-full rounded-xl border border-gray-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        )}

        <input
          type="text"
          value={roleNeeded}
          onChange={(e) => setRoleNeeded(e.target.value)}
          placeholder="Кого ищешь или твоя роль? (напр. Ищу фронтендера и дизайнера)"
          className="mb-3 w-full rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
        />

        {myApplication ? (
          <div className="flex items-center justify-between rounded-xl bg-violet-50 px-3 py-2 text-xs dark:bg-violet-900/30">
            <span className="font-medium text-violet-700 dark:text-violet-300">
              Твоя анкета активна
            </span>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleCancelSearch(activeEventId)}
              className="flex items-center gap-1 font-semibold text-red-600"
            >
              <XCircle size={14} /> Снять
            </button>
          </div>
        ) : (
          <button
            type="submit"
            disabled={submitting || !activeEventId}
            className="w-full rounded-xl bg-violet-600 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
          >
            {submitting ? 'Публикация...' : 'Опубликовать заявку в TeamFinder'}
          </button>
        )}
      </form>

      {/* Поиск по стеку среди анкет */}
      <div className="relative">
        <Search
          size={15}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="text"
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
          placeholder="Фильтр по стеку (Python, Frontend, Design...)"
          className="w-full rounded-full border border-gray-200 bg-white py-2 pl-9 pr-4 text-xs outline-none focus:border-violet-500 dark:border-zinc-800 dark:bg-zinc-900"
        />
      </div>

      {/* Список анкет участников */}
      {loading ? (
        <div className="py-8 text-center text-xs text-gray-400">Загрузка анкет...</div>
      ) : filteredSeekers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-center text-xs text-gray-500 dark:border-zinc-700">
          <Users size={24} className="mx-auto mb-2 text-gray-400" />
          Пока никто не разместил анкету. Стань первым!
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSeekers.map((item) => {
            const profile = item.users;
            const name =
              profile?.display_name || profile?.first_name || 'Участник ITAM';
            const skills = profile?.stack || [];

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold">{name}</div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {profile?.university || 'НИТУ МИСИС'}
                      {profile?.faculty ? ` • ${profile.faculty}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openChatWithUser(profile?.username)}
                    className="flex shrink-0 items-center gap-1 rounded-xl bg-violet-100 px-3 py-1.5 text-xs font-semibold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300"
                  >
                    <MessageCircle size={14} /> Написать
                  </button>
                </div>

                {/* Название хакатона (если открыта общая вкладка) */}
                {!eventId && item.events && (
                  <div className="mt-2 inline-block rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-zinc-800 dark:text-gray-300">
                    Ивент: {item.events.title}
                  </div>
                )}

                {/* Запрос по роли */}
                {item.team_role_needed && (
                  <p className="mt-2 text-xs font-medium text-violet-600 dark:text-violet-400">
                    Запрос: {item.team_role_needed}
                  </p>
                )}

                {/* Описание из профиля («О себе») */}
                {profile?.bio && (
                  <p className="mt-1.5 text-xs text-gray-600 dark:text-gray-300">
                    {profile.bio}
                  </p>
                )}

                {/* Умения из профиля */}
                {skills.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-700 dark:bg-zinc-800 dark:text-gray-300"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}