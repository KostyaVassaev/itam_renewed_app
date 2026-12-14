import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { getEventById, getRecommendedEvents } from '../api/events';
import {
  cancelRegistration,
  checkInToEvent,
  getUserEventRegistration,
  registerForEvent,
} from '../api/registrations';
import { moderateEvent } from '../api/moderation';
import { supabase } from '../api/supabase';
import { TeamFinderTab } from '../components/TeamFinderTab';
import type { EventItem, RegistrationItem, UserProfile } from '../types';

interface EventDetailsPageProps {
  eventId: string;
  currentUser: UserProfile | null;
  onBack: () => void;
  onSelectOtherEvent?: (newEventId: string) => void;
}

interface ParticipantRow {
  user_id: number;
  status: string;
  users?: UserProfile;
}

export function EventDetailsPage({
  eventId,
  currentUser,
  onBack,
  onSelectOtherEvent,
}: EventDetailsPageProps) {
  const [event, setEvent] = useState<EventItem | null>(null);
  const [registration, setRegistration] = useState<RegistrationItem | null>(null);
  const [recommendations, setRecommendations] = useState<EventItem[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'info' | 'team'>('info');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Настройки командного формата при модерации заявки
  const [modTeamEnabled, setModTeamEnabled] = useState(true);
  const [modMaxTeamSize, setModMaxTeamSize] = useState(4);

  // Статистика участников для организатора
  const [orgStats, setOrgStats] = useState<{
    total: number;
    checkedIn: number;
    participants: ParticipantRow[];
  }>({ total: 0, checkedIn: 0, participants: [] });

  const isOrganizer = currentUser?.role === 'organizator';

  useEffect(() => {
    async function loadDetails() {
      setLoading(true);
      setActiveSubTab('info');
      const eventData = await getEventById(eventId);
      setEvent(eventData);

      if (eventData) {
        if (currentUser?.role === 'organizator') {
          const { data } = await supabase
            .from('registrations')
            .select('user_id, status, users(*)')
            .eq('event_id', eventId)
            .order('created_at', { ascending: false });

          const list = (data ?? []) as unknown as ParticipantRow[];
          setOrgStats({
            total: list.length,
            checkedIn: list.filter((r) => r.status === 'checked_in').length,
            participants: list,
          });
        } else {
          const [regData, recData] = await Promise.all([
            currentUser
              ? getUserEventRegistration(currentUser.id, eventId)
              : Promise.resolve(null),
            getRecommendedEvents(eventData, 2),
          ]);
          setRegistration(regData);
          setRecommendations(recData);
        }
      }
      setLoading(false);
    }
    loadDetails();
  }, [eventId, currentUser]);

  const handleRegister = async () => {
    if (!currentUser || !event) return;
    setActionLoading(true);
    const reg = await registerForEvent(currentUser.id, event.id);
    if (reg) setRegistration(reg);
    setActionLoading(false);
  };

  const handleCancel = async () => {
    if (!currentUser || !event) return;
    setActionLoading(true);
    const ok = await cancelRegistration(currentUser.id, event.id);
    if (ok) setRegistration(null);
    setActionLoading(false);
  };

  const handleCheckIn = async () => {
    if (!currentUser || !event) return;
    setActionLoading(true);
    const updatedReg = await checkInToEvent(currentUser.id, event.id);
    if (updatedReg) setRegistration(updatedReg);
    setActionLoading(false);
  };

  const handleModeration = async (decision: 'approved' | 'rejected') => {
    if (!event) return;
    setActionLoading(true);
    const updatedEvent = await moderateEvent(
      event.id,
      decision,
      decision === 'approved'
        ? { is_team_enabled: modTeamEnabled, max_team_size: modMaxTeamSize }
        : undefined
    );
    setActionLoading(false);
    if (updatedEvent) {
      onBack();
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-500">
        Загрузка мероприятия...
      </div>
    );
  }

  if (!event) {
    return (
      <div className="p-4">
        <div className="rounded-2xl bg-white p-6 text-center text-sm text-gray-500 dark:bg-zinc-900">
          Мероприятие не найдено.
        </div>
      </div>
    );
  }

  const formattedDate = new Date(event.start_date).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

  const isPendingModeration =
    event.status === 'pending' && currentUser?.role === 'moderator';

  const isTeamAvailable =
    event.is_team_enabled ||
    event.event_type === 'hackathon' ||
    event.event_type === 'case_champ';

  return (
    <div className="min-h-screen bg-slate-50 px-4 pt-3 pb-24 text-gray-900 dark:bg-zinc-950 dark:text-white">
      <div className="mb-4 h-48 w-full overflow-hidden rounded-2xl bg-gray-200 dark:bg-zinc-800">
        <img
          src={
            event.image_url ||
            'https://placehold.co/600x300/6d28d9/ffffff?text=ITAM+Event'
          }
          alt={event.title}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-xs font-semibold text-white">
          {event.university}
        </span>
        {(event.tags || []).map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-700 dark:bg-violet-900/40 dark:text-violet-300"
          >
            #{tag}
          </span>
        ))}
      </div>

      <h1 className="text-2xl font-extrabold leading-tight">{event.title}</h1>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        Организатор: <span className="font-semibold">{event.organizer}</span>
      </p>

      {/* Панель модератора (если заявка на проверке) */}
      {isPendingModeration && (
        <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
            <ShieldCheck size={16} /> Заявка ожидает проверки модератора
          </div>

          {event.applicant_comment && (
            <div className="mb-3 rounded-xl border border-amber-200 bg-white/90 p-3 text-xs text-gray-800 dark:border-amber-900 dark:bg-zinc-900 dark:text-gray-200">
              <div className="mb-1 font-bold text-amber-800 dark:text-amber-300">
                Комментарий от заявителя:
              </div>
              <p className="whitespace-pre-line">{event.applicant_comment}</p>
            </div>
          )}

          {event.is_creditable && (
            <div className="mb-3 rounded-xl bg-violet-100/80 px-3 py-2 text-xs font-semibold text-violet-800 dark:bg-violet-900/40 dark:text-violet-200">
              ✓ Заявлен перезачёт дисциплины в МИСИС
            </div>
          )}

          <div className="mb-3 space-y-2 rounded-xl bg-white/80 p-3 text-xs dark:bg-zinc-900/80">
            <label className="flex items-center justify-between font-medium">
              <span>Доступна работа в команде</span>
              <input
                type="checkbox"
                checked={modTeamEnabled}
                onChange={(e) => setModTeamEnabled(e.target.checked)}
                className="h-4 w-4 accent-violet-600"
              />
            </label>
            {modTeamEnabled && (
              <label className="flex items-center justify-between">
                <span>Макс. человек в команде</span>
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={modMaxTeamSize}
                  onChange={(e) => setModMaxTeamSize(Number(e.target.value) || 4)}
                  className="w-16 rounded-lg border border-gray-300 px-2 py-1 text-right dark:border-zinc-700 dark:bg-zinc-800"
                />
              </label>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => handleModeration('approved')}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-green-600 py-2.5 text-xs font-semibold text-white"
            >
              <CheckCircle2 size={15} /> Одобрить
            </button>
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => handleModeration('rejected')}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-xs font-semibold text-white"
            >
              <XCircle size={15} /> Отклонить
            </button>
          </div>
        </div>
      )}

      {isOrganizer ? (
        /* ================= РЕЖИМ ОРГАНИЗАТОРА ================= */
        <div className="mt-4 space-y-4">
          <div className="space-y-2 rounded-2xl border border-gray-200 bg-white p-4 text-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2 text-gray-700 dark:text-gray-200">
              <Calendar size={16} className="shrink-0 text-violet-600" />
              <span>
                {formattedDate} (
                {event.duration_type === 'one_day' ? '1 день' : 'Несколько дней'})
              </span>
            </div>
            <div className="flex items-center gap-2 text-gray-700 dark:text-gray-200">
              <MapPin size={16} className="shrink-0 text-violet-600" />
              <span>{event.location}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-2 text-sm font-bold">Описание мероприятия</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              {event.description}
            </p>
          </div>

          {/* Статистика и список участников для организатора */}
          <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold">
              <Users size={16} className="text-violet-600" />
              <span>Участники мероприятия</span>
            </h2>

            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-zinc-800/70">
                <div className="text-xl font-extrabold text-violet-600">
                  {orgStats.total}
                </div>
                <div className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                  Записались
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-zinc-800/70">
                <div className="text-xl font-extrabold text-emerald-600">
                  {orgStats.checkedIn}
                </div>
                <div className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                  Прошли чекин
                </div>
              </div>
            </div>

            {orgStats.participants.length > 0 ? (
              <div className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 dark:border-zinc-800">
                <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  Список записавшихся:
                </div>
                {orgStats.participants.map((p) => (
                  <div
                    key={p.user_id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-zinc-800/60"
                  >
                    <div>
                      <div className="font-semibold">
                        {p.users?.display_name ||
                          p.users?.first_name ||
                          `Участник #${p.user_id}`}
                      </div>
                      {p.users?.faculty && (
                        <div className="text-[11px] text-gray-400">
                          {p.users.university || 'НИТУ МИСИС'} • {p.users.faculty}
                        </div>
                      )}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        p.status === 'checked_in'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                          : 'bg-gray-200 text-gray-600 dark:bg-zinc-700 dark:text-gray-300'
                      }`}
                    >
                      {p.status === 'checked_in' ? 'На месте' : 'Записан'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-center text-xs text-gray-400">
                Пока никто не записался на это мероприятие.
              </p>
            )}
          </div>
        </div>
      ) : (
        /* ================= РЕЖИМ УЧАСТНИКА ================= */
        <>
          <div className="mt-4 grid grid-cols-2 rounded-2xl bg-gray-200/70 p-1 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setActiveSubTab('info')}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                activeSubTab === 'info'
                  ? 'bg-white text-violet-700 shadow-sm dark:bg-zinc-800 dark:text-white'
                  : 'text-gray-600 dark:text-gray-400'
              }`}
            >
              О мероприятии
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('team')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                activeSubTab === 'team'
                  ? 'bg-white text-violet-700 shadow-sm dark:bg-zinc-800 dark:text-white'
                  : 'text-gray-600 dark:text-gray-400'
              }`}
            >
              <Users size={14} /> TeamFinder
            </button>
          </div>

          {activeSubTab === 'info' ? (
            <div className="mt-4 space-y-4">
              <div className="space-y-2 rounded-2xl border border-gray-200 bg-white p-4 text-xs dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-2 text-gray-700 dark:text-gray-200">
                  <Calendar size={16} className="shrink-0 text-violet-600" />
                  <span>
                    {formattedDate} (
                    {event.duration_type === 'one_day'
                      ? '1 день'
                      : 'Несколько дней'}
                    )
                  </span>
                </div>
                <div className="flex items-center gap-2 text-gray-700 dark:text-gray-200">
                  <MapPin size={16} className="shrink-0 text-violet-600" />
                  <span>{event.location}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <h2 className="mb-2 text-sm font-bold">Описание</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {event.description}
                </p>
              </div>

              {event.status === 'approved' && (
                <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                  {!registration ? (
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleRegister}
                      className="w-full rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-50"
                    >
                      {actionLoading ? 'Запись...' : 'Записаться в 1 клик'}
                    </button>
                  ) : registration.status === 'checked_in' ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-center gap-2 rounded-xl bg-green-100 py-3 text-sm font-semibold text-green-800 dark:bg-green-900/30 dark:text-green-200">
                        <CheckCircle2 size={18} /> Вы отметились на мероприятии!
                      </div>
                      {isTeamAvailable && (
                        <button
                          type="button"
                          onClick={() => setActiveSubTab('team')}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-100 py-2.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-200 dark:bg-violet-900/40 dark:text-violet-300"
                        >
                          <Users size={15} /> Найти команду
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={handleCheckIn}
                        className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        📍 Я на месте (Чекин)
                      </button>
                      {isTeamAvailable && (
                        <button
                          type="button"
                          onClick={() => setActiveSubTab('team')}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-100 py-2.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-200 dark:bg-violet-900/40 dark:text-violet-300"
                        >
                          <Users size={15} /> Найти команду
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={handleCancel}
                        className="w-full rounded-xl py-2 text-xs font-medium text-gray-500 hover:text-red-500"
                      >
                        Отменить запись
                      </button>
                    </div>
                  )}
                </div>
              )}

              {recommendations.length > 0 && (
                <div className="pt-2">
                  <div className="mb-2 flex items-center gap-1.5 text-sm font-bold">
                    <Sparkles size={16} className="text-violet-600" />
                    <span>Похожие мероприятия</span>
                  </div>
                  <div className="space-y-2">
                    {recommendations.map((rec) => (
                      <div
                        key={rec.id}
                        onClick={() => onSelectOtherEvent?.(rec.id)}
                        className="cursor-pointer rounded-2xl border border-gray-200 bg-white p-3 transition hover:border-violet-400 dark:border-zinc-800 dark:bg-zinc-900"
                      >
                        <div className="text-xs font-semibold text-violet-600">
                          {rec.university}
                        </div>
                        <div className="text-sm font-bold">{rec.title}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4">
              <TeamFinderTab currentUser={currentUser} eventId={event.id} />
            </div>
          )}
        </>
      )}
    </div>
  );
}