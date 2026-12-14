import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Hash,
  MessageCircle,
  Plus,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { getFilterOptions } from '../api/events';
import {
  approveApplicationWithEdits,
  getPendingApplicationsWithUsers,
  moderateEvent,
  type DraftScheduleItem,
  type PendingApplicationItem,
} from '../api/moderation';
import { getEventSchedules } from '../api/organizer';

export function EventApplications() {
  const [applications, setApplications] = useState<PendingApplicationItem[]>([]);
  const [selectedApp, setSelectedApp] = useState<PendingApplicationItem | null>(null);
  const [existingTags, setExistingTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Редактируемые поля выбранной заявки
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [applicantComment, setApplicantComment] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState('');
  const [isCreditable, setIsCreditable] = useState(false);
  const [isTeamEnabled, setIsTeamEnabled] = useState(true);
  const [maxTeamSize, setMaxTeamSize] = useState(4);

  // Редактор занятий
  const [schedules, setSchedules] = useState<DraftScheduleItem[]>([]);
  const [schedDate, setSchedDate] = useState('');
  const [schedTime, setSchedTime] = useState('');
  const [schedComment, setSchedComment] = useState('');

  const loadList = async () => {
    setLoading(true);
    const [list, options] = await Promise.all([
      getPendingApplicationsWithUsers(),
      getFilterOptions(),
    ]);
    setApplications(list);
    setExistingTags(options.tags);
    setLoading(false);
  };

  useEffect(() => {
    loadList();
  }, []);

  const handleSelectApplication = async (app: PendingApplicationItem) => {
    setSelectedApp(app);
    setTitle(app.title);
    setDescription(app.description);
    setApplicantComment(app.applicant_comment ?? '');
    setTags(app.tags ?? []);
    setIsCreditable(Boolean(app.is_creditable));
    setIsTeamEnabled(
      app.is_team_enabled ??
        (app.event_type === 'hackathon' || app.event_type === 'case_champ')
    );
    setMaxTeamSize(app.max_team_size ?? 4);

    // Загружаем прикреплённое расписание из event_schedules
    const loadedSchedules = await getEventSchedules(app.id);
    setSchedules(
      loadedSchedules.map((s) => ({
        session_date: s.session_date,
        time_range: s.time_range,
        comment: s.comment ?? undefined,
      }))
    );
  };

  const openApplicantTelegram = (app: PendingApplicationItem) => {
    const userId = app.created_by || app.users?.id;
    const username = app.users?.username;
    // Постоянная ссылка по Telegram ID работает даже при смене @username
    const tgLink = userId
      ? `tg://user?id=${userId}`
      : username
        ? `https://t.me/${username.replace('@', '')}`
        : null;

    if (!tgLink) {
      alert('У заявки не указан автор.');
      return;
    }

    if (
      tgLink.startsWith('https://t.me/') &&
      window.Telegram?.WebApp &&
      'openTelegramLink' in window.Telegram.WebApp
    ) {
      (window.Telegram.WebApp as { openTelegramLink: (u: string) => void }).openTelegramLink(
        tgLink
      );
    } else {
      window.open(tgLink, '_blank');
    }
  };

  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomTag = () => {
    const clean = customTag.replace(/^#/, '').trim();
    if (!clean) return;
    if (!tags.includes(clean)) setTags((prev) => [...prev, clean]);
    setCustomTag('');
  };

  const handleAddSchedule = () => {
    if (!schedDate || !schedTime.trim()) return;
    setSchedules((prev) =>
      [
        ...prev,
        {
          session_date: schedDate,
          time_range: schedTime.trim(),
          comment: schedComment.trim() || undefined,
        },
      ].sort((a, b) => a.session_date.localeCompare(b.session_date))
    );
    setSchedDate('');
    setSchedTime('');
    setSchedComment('');
  };

  const handleApprove = async () => {
    if (!selectedApp || !title.trim() || !description.trim()) return;
    setSaving(true);
    const ok = await approveApplicationWithEdits(selectedApp.id, {
      title,
      description,
      tags,
      is_creditable: isCreditable,
      is_team_enabled: isTeamEnabled,
      max_team_size: maxTeamSize,
      schedules,
    });
    setSaving(false);
    if (ok) {
      setSelectedApp(null);
      await loadList();
    } else {
      alert('Не удалось одобрить заявку.');
    }
  };

  const handleReject = async () => {
    if (!selectedApp) return;
    setSaving(true);
    await moderateEvent(selectedApp.id, 'rejected');
    setSaving(false);
    setSelectedApp(null);
    await loadList();
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-400">
        Загрузка заявок...
      </div>
    );
  }

  /* ================= ДЕТАЛЬНОЕ РЕДАКТИРОВАНИЕ ЗАЯВКИ ================= */
  if (selectedApp) {
    const authorName =
      selectedApp.users?.display_name ||
      selectedApp.users?.first_name ||
      (selectedApp.created_by ? `ID ${selectedApp.created_by}` : 'Неизвестно');

    return (
      <div className="space-y-4 px-4 pt-3 pb-24">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSelectedApp(null)}
            className="text-xs font-semibold text-violet-600"
          >
            ← К списку заявок
          </button>
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
            На модерации
          </span>
        </div>

        {/* Ссылка на связь с заявителем (работает даже при смене @username) */}
        <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <div className="text-[11px] text-gray-400">Заявитель</div>
            <div className="text-sm font-bold">{authorName}</div>
            {selectedApp.created_by && (
              <div className="text-[11px] text-gray-500">
                TG ID: {selectedApp.created_by}
                {selectedApp.users?.username ? ` (@${selectedApp.users.username})` : ''}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => openApplicantTelegram(selectedApp)}
            className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-violet-700"
          >
            <MessageCircle size={14} /> Связаться <ExternalLink size={12} />
          </button>
        </div>

        {/* Редактирование основных полей */}
        <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <label className="mb-1 block text-xs font-bold">
              Название мероприятия
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold">
              Описание мероприятия
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full resize-none rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          {/* Комментарий от заявителя (только для модераторов, не идёт в карточку) */}
          <div>
            <label className="mb-1 block text-xs font-bold text-amber-800 dark:text-amber-300">
              Комментарий от заявителя (не идёт в итоговую карточку)
            </label>
            <textarea
              rows={2}
              value={applicantComment}
              onChange={(e) => setApplicantComment(e.target.value)}
              placeholder="Комментарий отсутствует"
              className="w-full resize-none rounded-xl border border-amber-200 bg-amber-50/50 px-3.5 py-2 text-xs outline-none dark:border-amber-900 dark:bg-zinc-800"
            />
          </div>

          {/* Галочка перезачёта */}
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 p-3 text-xs font-semibold dark:bg-zinc-800/70">
            <input
              type="checkbox"
              checked={isCreditable}
              onChange={(e) => setIsCreditable(e.target.checked)}
              className="h-4 w-4 rounded accent-violet-600"
            />
            <span>Возможен перезачёт дисциплины в МИСИС</span>
          </label>

          {/* Командный формат */}
          <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-zinc-800/70">
            <label className="flex items-center justify-between font-semibold">
              <span>Доступна работа в команде</span>
              <input
                type="checkbox"
                checked={isTeamEnabled}
                onChange={(e) => setIsTeamEnabled(e.target.checked)}
                className="h-4 w-4 rounded accent-violet-600"
              />
            </label>
            {isTeamEnabled && (
              <label className="flex items-center justify-between">
                <span>Макс. человек в команде</span>
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={maxTeamSize}
                  onChange={(e) => setMaxTeamSize(Number(e.target.value) || 4)}
                  className="w-16 rounded-lg border border-gray-300 bg-white px-2 py-1 text-right dark:border-zinc-700 dark:bg-zinc-900"
                />
              </label>
            )}
          </div>
        </div>

        {/* Хештеги */}
        <div className="space-y-2.5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <label className="flex items-center gap-1.5 text-xs font-bold">
            <Hash size={14} className="text-violet-600" />
            Хештеги
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={customTag}
              onChange={(e) => setCustomTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomTag();
                }
              }}
              placeholder="Новый хештег..."
              className="flex-1 rounded-xl border border-gray-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
            />
            <button
              type="button"
              onClick={handleAddCustomTag}
              className="rounded-xl bg-violet-100 px-3 py-2 text-xs font-semibold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300"
            >
              Добавить
            </button>
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className="flex items-center gap-1 rounded-full bg-violet-600 px-2.5 py-1 text-xs font-medium text-white"
                >
                  #{tag} <X size={12} />
                </button>
              ))}
            </div>
          )}

          {existingTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {existingTags
                .filter((t) => !tags.includes(t))
                .map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-zinc-800 dark:text-gray-300"
                  >
                    + #{tag}
                  </button>
                ))}
            </div>
          )}
        </div>

        {/* Редактор занятий */}
        <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Calendar size={14} className="text-emerald-600" />
            <span>План занятий ({schedules.length})</span>
          </div>

          <div className="space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-zinc-800/70">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={schedDate}
                onChange={(e) => setSchedDate(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs outline-none dark:border-zinc-700 dark:bg-zinc-900"
              />
              <input
                type="text"
                value={schedTime}
                onChange={(e) => setSchedTime(e.target.value)}
                placeholder="Время (18:00 - 20:00)"
                className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs outline-none dark:border-zinc-700 dark:bg-zinc-900"
              />
            </div>
            <textarea
              rows={2}
              value={schedComment}
              onChange={(e) => setSchedComment(e.target.value)}
              placeholder="Комментарий к занятию..."
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button
              type="button"
              onClick={handleAddSchedule}
              className="flex w-full items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white"
            >
              <Plus size={14} /> Добавить занятие
            </button>
          </div>

          {schedules.map((s, idx) => (
            <div
              key={`${s.session_date}-${idx}`}
              className="flex items-start justify-between gap-2 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-zinc-800/70"
            >
              <div>
                <div className="font-semibold">
                  {new Date(s.session_date).toLocaleDateString('ru-RU')} •{' '}
                  <span className="text-emerald-600">
                    <Clock size={11} className="inline" /> {s.time_range}
                  </span>
                </div>
                {s.comment && (
                  <p className="mt-0.5 text-[11px] text-gray-500">{s.comment}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  setSchedules((prev) => prev.filter((_, i) => i !== idx))
                }
                className="p-1 text-red-500"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        {/* Кнопки решения модератора */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={handleApprove}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-green-600 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 disabled:opacity-50"
          >
            <CheckCircle2 size={17} /> Одобрить
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleReject}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-red-600 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-50"
          >
            <XCircle size={17} /> Отклонить
          </button>
        </div>
      </div>
    );
  }

  /* ================= СПИСОК ВХОДЯЩИХ ЗАЯВОК ================= */
  return (
    <div className="space-y-4 px-4 pt-3 pb-24">
      <header>
        <h1 className="text-2xl font-extrabold">Заявки на мероприятия</h1>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Нажмите на заявку, чтобы отредактировать её и принять решение
        </p>
      </header>

      {applications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500 dark:border-zinc-700 dark:bg-zinc-900">
          Новых заявок на проверку пока нет.
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => handleSelectApplication(app)}
              className="w-full rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:border-violet-400 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
                  {app.university}
                </span>
                <span className="text-[11px] text-gray-400">
                  {new Date(app.start_date).toLocaleDateString('ru-RU')}
                </span>
              </div>
              <div className="mt-1.5 text-base font-bold">{app.title}</div>
              <p className="mt-1 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
                {app.description}
              </p>
              {app.applicant_comment && (
                <div className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                  Комментарий: {app.applicant_comment}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}