import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Link2,
  LogOut,
  MessageCircle,
  Plus,
  Search,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  TEAM_ROLE_CLASSES,
  createTeam,
  getMyInvitations,
  getMyTeamEnabledEvents,
  getTeamSeekers,
  getTeamsByEvent,
  getUserTeamForEvent,
  inviteUserToTeam,
  joinTeamById,
  leaveOrKickMember,
  respondToInvitation,
  setLookingForTeam,
} from '../api/teams';
import type {
  EventItem,
  RegistrationItem,
  TeamInvitationItem,
  TeamItem,
  UserProfile,
} from '../types';

interface TeamFinderTabProps {
  currentUser: UserProfile | null;
  eventId?: string;
}

type ScreenView = 'main' | 'create_step1' | 'create_step2' | 'my_team';

export function TeamFinderTab({ currentUser, eventId }: TeamFinderTabProps) {
  const [view, setView] = useState<ScreenView>('main');
  const [myEvents, setMyEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(eventId || '');
  const [myTeam, setMyTeam] = useState<TeamItem | null>(null);
  const [allTeams, setAllTeams] = useState<TeamItem[]>([]);
  const [seekers, setSeekers] = useState<RegistrationItem[]>([]);
  const [invitations, setInvitations] = useState<TeamInvitationItem[]>([]);
  const [invitedIds, setInvitedIds] = useState<Set<number>>(new Set());

  const [roleNeeded, setRoleNeeded] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Поля создания команды (2 шага)
  const [teamName, setTeamName] = useState('');
  const [teamDesc, setTeamDesc] = useState('');
  const [createEventId, setCreateEventId] = useState('');
  const [slotRoles, setSlotRoles] = useState<string[]>([]);

  // Модалка просмотра профиля участника команды
  const [viewedProfile, setViewedProfile] = useState<UserProfile | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const activeEventId = eventId || selectedEventId;
  const activeEvent = myEvents.find((e) => e.id === activeEventId);

  useEffect(() => {
    async function loadEvents() {
      if (!currentUser) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const [eventsList, myInvites] = await Promise.all([
        getMyTeamEnabledEvents(currentUser.id),
        getMyInvitations(currentUser.id),
      ]);
      setMyEvents(eventsList);
      setInvitations(myInvites);
      if (!eventId && eventsList.length > 0) {
        setSelectedEventId((prev) => prev || eventsList[0].id);
      }
      setLoading(false);
    }
    loadEvents();
  }, [currentUser, eventId]);

  const reloadEventData = async (targetEventId: string) => {
    if (!currentUser || !targetEventId) return;
    setLoading(true);
    const [teamData, teamsList, seekersList] = await Promise.all([
      getUserTeamForEvent(currentUser.id, targetEventId),
      getTeamsByEvent(targetEventId),
      getTeamSeekers(targetEventId),
    ]);
    setMyTeam(teamData);
    setAllTeams(teamsList);
    setSeekers(seekersList);
    setLoading(false);
  };

  useEffect(() => {
    if (activeEventId && currentUser) {
      reloadEventData(activeEventId);
    }
  }, [activeEventId, currentUser?.id]);

  const isCaptain = Boolean(myTeam && currentUser && myTeam.captain_id === currentUser.id);
  const myApplication = seekers.find(
    (s) => s.user_id === currentUser?.id && s.event_id === activeEventId
  );

  const openCreateFlow = () => {
    const targetEvId = activeEventId || myEvents[0]?.id || '';
    const ev = myEvents.find((e) => e.id === targetEvId);
    const maxSlots = ev?.max_team_size ?? 4;
    setCreateEventId(targetEvId);
    setTeamName('');
    setTeamDesc('');
    setSlotRoles(Array(Math.max(1, maxSlots - 1)).fill(''));
    setView('create_step1');
  };

  const handleCreateStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim() || !createEventId) return;
    const ev = myEvents.find((item) => item.id === createEventId);
    const maxSlots = ev?.max_team_size ?? 4;
    const neededCount = Math.max(1, maxSlots - 1);
    if (slotRoles.length !== neededCount) {
      setSlotRoles(Array(neededCount).fill(''));
    }
    setView('create_step2');
  };

  const handleFinishCreateTeam = async () => {
    if (!currentUser) {
      alert('Пользователь не авторизован. Перезагрузите Mini App.');
      return;
    }
    if (!createEventId || !teamName.trim()) {
      alert('Укажите название команды и мероприятие.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createTeam({
        eventId: createEventId,
        name: teamName,
        description: teamDesc,
        captainId: currentUser.id,
        slotRoles,
      });

      if (!created) {
        alert(
          'Не удалось создать команду. Проверьте, что в Supabase выполнены SQL-запросы для таблиц teams и team_members (отключён RLS).'
        );
        return;
      }

      if (!eventId) setSelectedEventId(createEventId);
      setMyTeam(created);
      await reloadEventData(createEventId);
      setView('my_team');
    } catch (err) {
      console.error('Ошибка создания команды:', err);
      alert('Ошибка при создании команды: ' + String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishSeeker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !activeEventId) return;
    setSubmitting(true);
    await setLookingForTeam(currentUser.id, activeEventId, true, roleNeeded);
    await reloadEventData(activeEventId);
    setRoleNeeded('');
    setSubmitting(false);
  };

  const handleCancelSearch = async () => {
    if (!currentUser || !activeEventId) return;
    setSubmitting(true);
    await setLookingForTeam(currentUser.id, activeEventId, false);
    await reloadEventData(activeEventId);
    setSubmitting(false);
  };

  const handleInviteUser = async (targetUserId: number) => {
    if (!myTeam) return;
    const ok = await inviteUserToTeam(myTeam.id, targetUserId);
    if (ok) {
      setInvitedIds((prev) => new Set(prev).add(targetUserId));
    }
  };

  const handleJoinTeam = async (team: TeamItem) => {
    if (!currentUser) return;
    setSubmitting(true);
    const ok = await joinTeamById(team.id, currentUser.id, team.event_id);
    if (ok) {
      await reloadEventData(team.event_id);
    }
    setSubmitting(false);
  };

  const handleLeaveOrKick = async (targetUserId: number) => {
    if (!myTeam || !activeEventId) return;
    setSubmitting(true);
    const ok = await leaveOrKickMember(myTeam.id, targetUserId);
    if (ok) {
      await reloadEventData(activeEventId);
      if (targetUserId === currentUser?.id) {
        setView('main');
      }
    }
    setSubmitting(false);
  };

  const handleCopyInviteLink = () => {
    if (!myTeam) return;
    const botUsername = import.meta.env.VITE_BOT_USERNAME || 'itam_courses_bot';
    const link = `https://t.me/${botUsername}?startapp=team_${myTeam.invite_code}`;
    navigator.clipboard?.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const openChatWithUser = (username?: string | null) => {
    if (!username) {
      alert('У пользователя не указан @username в Telegram');
      return;
    }
    const url = `https://t.me/${username.replace('@', '')}`;
    if (window.Telegram?.WebApp && 'openTelegramLink' in window.Telegram.WebApp) {
      (window.Telegram.WebApp as { openTelegramLink: (u: string) => void }).openTelegramLink(url);
    } else {
      window.open(url, '_blank');
    }
  };

  // Если пользователь не записан ни на одно командное мероприятие (пункт 3)
  if (!loading && myEvents.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center dark:border-zinc-700 dark:bg-zinc-900">
        <Users size={28} className="mx-auto mb-2 text-violet-500" />
        <p className="text-sm font-bold">Нет доступных мероприятий для команд</p>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Сначала запишитесь на хакатон или кейс-чемпионат в ленте — после этого здесь откроется поиск команды и тиммейтов.
        </p>
      </div>
    );
  }

  // ЭКРАН СОЗДАНИЯ КОМАНДЫ — ШАГ 1/2 (пункт 6)
  if (view === 'create_step1') {
    return (
      <form
        onSubmit={handleCreateStep1Next}
        className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setView('main')}
            className="flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-violet-600"
          >
            <ArrowLeft size={16} /> Назад
          </button>
          <span className="text-xs font-bold text-violet-600">1/2</span>
        </div>

        <div>
          <h2 className="text-lg font-extrabold">Создание команды</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Заполните поля ниже
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Название команды</label>
            <input
              type="text"
              required
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Команда шампиньонов"
              className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Описание</label>
            <textarea
              rows={3}
              value={teamDesc}
              onChange={(e) => setTeamDesc(e.target.value)}
              placeholder="Расскажите об идее, стеке и целях команды..."
              className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          {!eventId && (
            <div>
              <label className="mb-1 block text-xs font-semibold">Мероприятие</label>
              <select
                value={createEventId}
                onChange={(e) => setCreateEventId(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3 py-2.5 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
              >
                {myEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-violet-600 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700"
        >
          Далее
        </button>
      </form>
    );
  }

  // ЭКРАН СОЗДАНИЯ КОМАНДЫ — ШАГ 2/2 (выбор ролей на слоты)
  if (view === 'create_step2') {
    return (
      <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setView('create_step1')}
            className="flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-violet-600"
          >
            <ArrowLeft size={16} /> Назад
          </button>
          <span className="text-xs font-bold text-violet-600">2/2</span>
        </div>

        <div>
          <h2 className="text-lg font-extrabold">Выберите роли (необязательно)</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Заполните желаемые классы для участников команды (капитан уже занимает 1 место).
          </p>
        </div>

        <div className="space-y-2.5">
          {slotRoles.map((roleVal, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-gray-200 bg-slate-50 p-3 dark:border-zinc-700 dark:bg-zinc-800/60"
            >
              <div className="mb-1.5 text-xs font-bold">Слот {idx + 1}</div>
              <select
                value={roleVal}
                onChange={(e) => {
                  const next = [...slotRoles];
                  next[idx] = e.target.value;
                  setSlotRoles(next);
                }}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="">Любая роль</option>
                {TEAM_ROLE_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleFinishCreateTeam}
          className="w-full rounded-xl bg-violet-600 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
        >
          {submitting ? 'Создаём команду...' : 'Создать команду'}
        </button>
      </div>
    );
  }

  // ЭКРАН «МОЯ КОМАНДА» (пункты 5 и 8)
  if (view === 'my_team' && myTeam) {
    const members = myTeam.team_members ?? [];
    const maxSlots = myTeam.events?.max_team_size ?? activeEvent?.max_team_size ?? 4;
    const emptySlotsCount = Math.max(0, maxSlots - members.length);

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setView('main')}
            className="flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold shadow-sm dark:bg-zinc-900"
          >
            <ArrowLeft size={15} /> К поиску
          </button>
          <span className="text-xs font-bold text-violet-600">
            {members.length}/{maxSlots} участников
          </span>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-lg font-extrabold">{myTeam.name}</h2>
          {myTeam.description && (
            <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
              {myTeam.description}
            </p>
          )}

          {isCaptain && (
            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-100 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-200 dark:bg-violet-900/40 dark:text-violet-300"
            >
              {copiedLink ? (
                <>
                  <Check size={14} /> Ссылка скопирована!
                </>
              ) : (
                <>
                  <Link2 size={14} /> Пригласить по ссылке
                </>
              )}
            </button>
          )}
        </div>

        {/* Список участников и пустые слоты */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-gray-500">Члены команды:</div>

          {members.map((member) => {
            const u = member.users;
            const memberName = u?.display_name || u?.first_name || 'Участник';
            const isMemberCaptain = member.user_id === myTeam.captain_id;

            return (
              <div
                key={member.id}
                className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => u && setViewedProfile(u)}
                  className="min-w-0 flex-1 cursor-pointer"
                >
                  <div className="text-sm font-bold hover:text-violet-600">
                    {memberName}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {isMemberCaptain && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                        <Shield size={11} /> Капитан
                      </span>
                    )}
                    {member.role_class && !isMemberCaptain && (
                      <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700 dark:bg-zinc-800 dark:text-gray-300">
                        {member.role_class}
                      </span>
                    )}
                  </div>
                </div>

                {isCaptain && !isMemberCaptain && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleLeaveOrKick(member.user_id)}
                    title="Удалить из команды"
                    className="ml-2 rounded-xl bg-red-50 p-2 text-red-600 transition hover:bg-red-100 dark:bg-red-950/40 dark:text-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            );
          })}

          {/* Пустые слоты */}
          {Array.from({ length: emptySlotsCount }).map((_, idx) => {
            const desiredRole = myTeam.slot_roles?.[idx];
            return (
              <button
                key={`empty-${idx}`}
                type="button"
                onClick={() => setView('main')}
                className="flex w-full items-center justify-between rounded-2xl border border-dashed border-gray-300 bg-white/60 p-3.5 text-left transition hover:border-violet-400 dark:border-zinc-700 dark:bg-zinc-900/40"
              >
                <div>
                  <div className="text-xs font-semibold text-violet-600">
                    Пригласить +
                  </div>
                  {desiredRole && (
                    <div className="text-[11px] text-gray-500">
                      Требуется: {desiredRole}
                    </div>
                  )}
                </div>
                <Plus size={16} className="text-violet-600" />
              </button>
            );
          })}
        </div>

        {/* Кнопка «Покинуть команду» для участника */}
        {!isCaptain && currentUser && (
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleLeaveOrKick(currentUser.id)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-400"
          >
            <LogOut size={15} /> Покинуть команду
          </button>
        )}

        {/* Модальное окно просмотра профиля участника */}
        {viewedProfile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-zinc-900">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-extrabold">
                    {viewedProfile.display_name || viewedProfile.first_name}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {viewedProfile.university}
                    {viewedProfile.faculty ? ` • ${viewedProfile.faculty}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setViewedProfile(null)}
                  className="rounded-lg p-1 text-gray-400 hover:text-gray-600"
                >
                  <X size={18} />
                </button>
              </div>
              {viewedProfile.bio && (
                <p className="mt-3 text-xs text-gray-700 dark:text-gray-300">
                  {viewedProfile.bio}
                </p>
              )}
              {(viewedProfile.stack ?? []).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {viewedProfile.stack!.map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-900/40 dark:text-violet-300"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => openChatWithUser(viewedProfile.username)}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 py-2 text-xs font-semibold text-white"
              >
                <MessageCircle size={14} /> Написать в Telegram
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ОСНОВНОЙ ЭКРАН TEAMFINDER
  const filteredSeekers = seekers.filter((item) => {
    if (isCaptain && item.user_id === currentUser?.id) return false;
    if (!skillFilter.trim()) return true;
    const q = skillFilter.toLowerCase();
    const stackMatch = (item.users?.stack || []).some((s) =>
      s.toLowerCase().includes(q)
    );
    const roleMatch = (item.team_role_needed || '').toLowerCase().includes(q);
    return stackMatch || roleMatch;
  });

  const filteredTeams = allTeams.filter((team) => {
    const query = skillFilter.trim().toLowerCase();
    const matchesClass =
      classFilter === 'all' || (team.slot_roles ?? []).includes(classFilter);
    const matchesText =
      !query ||
      team.name.toLowerCase().includes(query) ||
      (team.description || '').toLowerCase().includes(query) ||
      (team.slot_roles ?? []).some((r) => r.toLowerCase().includes(query));
    return matchesClass && matchesText;
  });

  return (
    <div className="space-y-4">
      {/* Входящие приглашения в команду */}
      {invitations.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-violet-300 bg-violet-50 p-3.5 dark:border-violet-800 dark:bg-violet-950/40">
          <div className="text-xs font-bold text-violet-800 dark:text-violet-300">
            Вас пригласили в команду:
          </div>
          {invitations.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center justify-between gap-2 rounded-xl bg-white p-2.5 text-xs dark:bg-zinc-900"
            >
              <div>
                <div className="font-bold">{inv.teams?.name}</div>
                <div className="text-[11px] text-gray-500">
                  {inv.teams?.events?.title}
                </div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    if (!currentUser || !inv.teams) return;
                    await respondToInvitation(
                      inv.id,
                      inv.team_id,
                      inv.teams.event_id,
                      currentUser.id,
                      true
                    );
                    setInvitations((prev) => prev.filter((i) => i.id !== inv.id));
                    reloadEventData(inv.teams.event_id);
                  }}
                  className="rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white"
                >
                  Принять
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!currentUser || !inv.teams) return;
                    await respondToInvitation(
                      inv.id,
                      inv.team_id,
                      inv.teams.event_id,
                      currentUser.id,
                      false
                    );
                    setInvitations((prev) => prev.filter((i) => i.id !== inv.id));
                  }}
                  className="rounded-lg bg-gray-200 px-2.5 py-1.5 font-semibold text-gray-700 dark:bg-zinc-800 dark:text-gray-300"
                >
                  Отклонить
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Верхний блок: выбор мероприятия (только из записанных) и статус анкеты */}
      <form
        onSubmit={handlePublishSeeker}
        className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="mb-2 flex items-center gap-2 text-sm font-bold">
          <UserPlus size={16} className="text-violet-600" />
          <span>Найти команду или тиммейтов</span>
        </div>
        <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
          В карточке автоматически подтянутся твоё имя, умения и описание из Профиля.
        </p>

        {!eventId && myEvents.length > 0 && (
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="mb-2.5 w-full rounded-xl border border-gray-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
          >
            {myEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        )}

        {!myTeam && (
          <>
            <input
              type="text"
              value={roleNeeded}
              onChange={(e) => setRoleNeeded(e.target.value)}
              placeholder="Твоя роль или кого ищешь? (напр. Frontend / React)"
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
                  onClick={handleCancelSearch}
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
          </>
        )}
      </form>

      {/* Пункты 1 и 2: Кнопка «Создать команду» ИЛИ «Моя команда» между формой и поиском */}
      {myTeam ? (
        <button
          type="button"
          onClick={() => setView('my_team')}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Users size={16} /> Моя команда ({myTeam.name})
        </button>
      ) : (
        <button
          type="button"
          onClick={openCreateFlow}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-violet-700"
        >
          <Plus size={16} /> Создать команду
        </button>
      )}

      {/* Поиск по стеку / классам */}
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

      {/* РЕЖИМ 1 (Пункт 4): Если пользователь — создатель команды, показываем ищущих + кнопку «+ Пригласить» */}
      {isCaptain ? (
        <div className="space-y-3">
          <div className="text-xs font-bold text-gray-500">
            Участники, ищущие команду ({filteredSeekers.length}):
          </div>
          {loading ? (
            <div className="py-6 text-center text-xs text-gray-400">Загрузка...</div>
          ) : filteredSeekers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-center text-xs text-gray-500 dark:border-zinc-700">
              Пока нет свободных участников на это мероприятие.
            </div>
          ) : (
            filteredSeekers.map((item) => {
              const profile = item.users;
              const name = profile?.display_name || profile?.first_name || 'Участник';
              const alreadyInvited = invitedIds.has(item.user_id);

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold">{name}</div>
                      <div className="text-[11px] text-gray-500">
                        {profile?.university || 'НИТУ МИСИС'}
                        {profile?.faculty ? ` • ${profile.faculty}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openChatWithUser(profile?.username)}
                      className="flex shrink-0 items-center gap-1 rounded-xl bg-gray-100 px-2.5 py-1.5 text-xs font-semibold text-gray-700 dark:bg-zinc-800 dark:text-gray-300"
                    >
                      <MessageCircle size={13} /> Чат
                    </button>
                  </div>

                  {item.team_role_needed && (
                    <p className="mt-2 text-xs font-medium text-violet-600">
                      Роль: {item.team_role_needed}
                    </p>
                  )}

                  {(profile?.stack ?? []).length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {profile!.stack!.map((s) => (
                        <span
                          key={s}
                          className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] dark:bg-zinc-800"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={alreadyInvited}
                    onClick={() => handleInviteUser(item.user_id)}
                    className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-violet-600 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:bg-emerald-600"
                  >
                    {alreadyInvited ? 'Приглашение отправлено' : '+ Пригласить'}
                  </button>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* РЕЖИМ 2 (Пункт 7): Пользователь ещё без команды — список команд с фильтром по классам */
        <div className="space-y-3">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setClassFilter('all')}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                classFilter === 'all'
                  ? 'bg-violet-600 text-white'
                  : 'bg-white text-gray-600 dark:bg-zinc-900 dark:text-gray-300'
              }`}
            >
              Все роли
            </button>
            {TEAM_ROLE_CLASSES.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setClassFilter(cls)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                  classFilter === cls
                    ? 'bg-violet-600 text-white'
                    : 'bg-white text-gray-600 dark:bg-zinc-900 dark:text-gray-300'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>

          <div className="text-xs font-bold text-gray-500">
            Команды на мероприятии ({filteredTeams.length}):
          </div>

          {loading ? (
            <div className="py-6 text-center text-xs text-gray-400">Загрузка команд...</div>
          ) : filteredTeams.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-center text-xs text-gray-500 dark:border-zinc-700">
              Команд пока нет. Нажмите «Создать команду», чтобы собрать свою!
            </div>
          ) : (
            filteredTeams.map((team) => {
              const membersCount = team.team_members?.length ?? 1;
              const maxSlots = team.events?.max_team_size ?? activeEvent?.max_team_size ?? 4;
              const isFull = membersCount >= maxSlots;

              return (
                <div
                  key={team.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-bold">{team.name}</div>
                    <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
                      {membersCount}/{maxSlots}
                    </span>
                  </div>

                  {team.description && (
                    <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                      {team.description}
                    </p>
                  )}

                  {(team.slot_roles ?? []).filter(Boolean).length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {team.slot_roles.filter(Boolean).map((role, i) => (
                        <span
                          key={`${role}-${i}`}
                          className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                        >
                          Ищут: {role}
                        </span>
                      ))}
                    </div>
                  )}

                  {!myTeam && !isFull && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleJoinTeam(team)}
                      className="mt-3 w-full rounded-xl bg-violet-600 py-2 text-xs font-semibold text-white transition hover:bg-violet-700"
                    >
                      Вступить в команду
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}