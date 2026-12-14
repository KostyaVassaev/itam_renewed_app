import { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  FileText,
  Link2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  createEventHomework,
  createEventSchedule,
  deleteEventHomework,
  deleteEventSchedule,
  getEventHomeworks,
  getEventSchedules,
  getOrganizerEvents,
  updateEventHomework,
  updateEventSchedule,
  type EventScheduleItem,
  type HomeworkDetail,
} from '../api/organizer';
import type { EventItem, UserProfile } from '../types';

interface EventsPageForEventerProps {
  currentUser: UserProfile | null;
  onOpenHomework: (homeworkId: string) => void;
  onOpenEventDetails: (eventId: string) => void;
}

export function EventsPageForEventer({
  currentUser,
  onOpenHomework,
  onOpenEventDetails,
}: EventsPageForEventerProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [homeworksByEvent, setHomeworksByEvent] = useState<
    Record<string, HomeworkDetail[]>
  >({});
  const [schedulesByEvent, setSchedulesByEvent] = useState<
    Record<string, EventScheduleItem[]>
  >({});
  const [loading, setLoading] = useState(true);

  // Форма добавления/редактирования задания
  const [addingHwForEventId, setAddingHwForEventId] = useState<string | null>(null);
  const [editingHwId, setEditingHwId] = useState<string | null>(null);
  const [hwTitle, setHwTitle] = useState('');
  const [hwDesc, setHwDesc] = useState('');
  const [hwUrl, setHwUrl] = useState('');
  const [hwDeadline, setHwDeadline] = useState('');
  const [savingHw, setSavingHw] = useState(false);

  // Форма добавления/редактирования дня расписания
  const [addingSchedForEventId, setAddingSchedForEventId] = useState<string | null>(null);
  const [editingSchedId, setEditingSchedId] = useState<string | null>(null);
  const [schedDate, setSchedDate] = useState('');
  const [schedTime, setSchedTime] = useState('');
  const [schedComment, setSchedComment] = useState('');
  const [savingSched, setSavingSched] = useState(false);

  const loadData = async () => {
    if (!currentUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const orgEvents = await getOrganizerEvents(currentUser.id);
    setEvents(orgEvents);

    const [hwEntries, schedEntries] = await Promise.all([
      Promise.all(
        orgEvents.map(async (ev) => [ev.id, await getEventHomeworks(ev.id)] as const)
      ),
      Promise.all(
        orgEvents.map(async (ev) => [ev.id, await getEventSchedules(ev.id)] as const)
      ),
    ]);

    setHomeworksByEvent(Object.fromEntries(hwEntries));
    setSchedulesByEvent(Object.fromEntries(schedEntries));
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [currentUser?.id]);

  /* ===== УПРАВЛЕНИЕ ЗАДАНИЯМИ ===== */

  const resetHwForm = () => {
    setAddingHwForEventId(null);
    setEditingHwId(null);
    setHwTitle('');
    setHwDesc('');
    setHwUrl('');
    setHwDeadline('');
  };

  const startEditHomework = (eventId: string, hw: HomeworkDetail) => {
    setAddingHwForEventId(eventId);
    setEditingHwId(hw.id);
    setHwTitle(hw.title);
    setHwDesc(hw.description ?? '');
    setHwUrl(hw.attachment_url ?? '');
    setHwDeadline(hw.deadline === 'Без дедлайна' ? '' : hw.deadline);
  };

  const handleSaveHomework = async (e: React.FormEvent, eventId: string) => {
    e.preventDefault();
    if (!currentUser || !hwTitle.trim()) return;
    setSavingHw(true);

    if (editingHwId) {
      const updated = await updateEventHomework(editingHwId, {
        title: hwTitle,
        description: hwDesc,
        attachmentUrl: hwUrl,
        deadline: hwDeadline,
      });
      if (updated) {
        setHomeworksByEvent((prev) => ({
          ...prev,
          [eventId]: (prev[eventId] ?? []).map((h) =>
            h.id === editingHwId ? updated : h
          ),
        }));
        resetHwForm();
      }
    } else {
      const created = await createEventHomework({
        eventId,
        title: hwTitle,
        description: hwDesc,
        attachmentUrl: hwUrl,
        deadline: hwDeadline,
        createdBy: currentUser.id,
      });
      if (created) {
        setHomeworksByEvent((prev) => ({
          ...prev,
          [eventId]: [...(prev[eventId] ?? []), created],
        }));
        resetHwForm();
      }
    }
    setSavingHw(false);
  };

  const handleDeleteHomework = async (eventId: string, hwId: string) => {
    if (!confirm('Удалить это задание?')) return;
    const ok = await deleteEventHomework(hwId);
    if (ok) {
      setHomeworksByEvent((prev) => ({
        ...prev,
        [eventId]: (prev[eventId] ?? []).filter((h) => h.id !== hwId),
      }));
    }
  };

  /* ===== УПРАВЛЕНИЕ ПЛАНОМ ЗАНЯТИЙ ===== */

  const resetSchedForm = () => {
    setAddingSchedForEventId(null);
    setEditingSchedId(null);
    setSchedDate('');
    setSchedTime('');
    setSchedComment('');
  };

  const startEditSchedule = (eventId: string, item: EventScheduleItem) => {
    setAddingSchedForEventId(eventId);
    setEditingSchedId(item.id);
    setSchedDate(item.session_date);
    setSchedTime(item.time_range);
    setSchedComment(item.comment ?? '');
  };

  const handleSaveSchedule = async (e: React.FormEvent, eventId: string) => {
    e.preventDefault();
    if (!schedDate || !schedTime.trim()) return;
    setSavingSched(true);

    if (editingSchedId) {
      const updated = await updateEventSchedule(editingSchedId, {
        sessionDate: schedDate,
        timeRange: schedTime,
        comment: schedComment,
      });
      if (updated) {
        setSchedulesByEvent((prev) => ({
          ...prev,
          [eventId]: (prev[eventId] ?? [])
            .map((s) => (s.id === editingSchedId ? updated : s))
            .sort((a, b) => a.session_date.localeCompare(b.session_date)),
        }));
        resetSchedForm();
      }
    } else {
      const created = await createEventSchedule({
        eventId,
        sessionDate: schedDate,
        timeRange: schedTime,
        comment: schedComment,
      });
      if (created) {
        setSchedulesByEvent((prev) => ({
          ...prev,
          [eventId]: [...(prev[eventId] ?? []), created].sort((a, b) =>
            a.session_date.localeCompare(b.session_date)
          ),
        }));
        resetSchedForm();
      }
    }
    setSavingSched(false);
  };

  const handleDeleteSchedule = async (eventId: string, scheduleId: string) => {
    if (!confirm('Удалить этот день из расписания?')) return;
    const ok = await deleteEventSchedule(scheduleId);
    if (ok) {
      setSchedulesByEvent((prev) => ({
        ...prev,
        [eventId]: (prev[eventId] ?? []).filter((s) => s.id !== scheduleId),
      }));
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-400">
        Загрузка ваших мероприятий...
      </div>
    );
  }

  return (
    <div className="space-y-5 px-4 pt-3 pb-24">
      <header>
        <h1 className="text-2xl font-extrabold">Мои мероприятия</h1>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          План занятий для чекина и публикация заданий для участников
        </p>
      </header>

      {events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-sm font-bold">Вы пока не назначены организатором</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Когда вас добавят в организаторы мероприятия, оно появится здесь.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {events.map((ev) => {
            const homeworks = homeworksByEvent[ev.id] ?? [];
            const schedules = schedulesByEvent[ev.id] ?? [];
            const isHwFormOpen = addingHwForEventId === ev.id;
            const isSchedFormOpen = addingSchedForEventId === ev.id;

            return (
              <div
                key={ev.id}
                className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                {/* Шапка мероприятия */}
                <button
                  type="button"
                  onClick={() => onOpenEventDetails(ev.id)}
                  className="flex w-full items-start justify-between gap-2 text-left"
                >
                  <div>
                    <div className="text-xs font-semibold text-violet-600">
                      {ev.university}
                    </div>
                    <h2 className="text-base font-bold leading-snug">
                      {ev.title}
                    </h2>
                  </div>
                  <ChevronRight size={18} className="mt-1 shrink-0 text-gray-400" />
                </button>

                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                  <span className="flex items-center gap-1">
                    <MapPin size={13} /> {ev.location}
                  </span>
                </div>

                {/* ===== СЕКЦИЯ 1: ПЛАН ЗАНЯТИЙ (ДНИ И ЧЕКИН) ===== */}
                <div className="mt-4 border-t border-gray-100 pt-3 dark:border-zinc-800">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold">
                      <Calendar size={14} className="text-emerald-600" />
                      План занятий ({schedules.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        isSchedFormOpen
                          ? resetSchedForm()
                          : (resetSchedForm(), setAddingSchedForEventId(ev.id))
                      }
                      className="flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                    >
                      <Plus size={13} /> {isSchedFormOpen ? 'Отмена' : 'Добавить день'}
                    </button>
                  </div>

                  {isSchedFormOpen && (
                    <form
                      onSubmit={(e) => handleSaveSchedule(e, ev.id)}
                      className="mb-3 space-y-2.5 rounded-xl bg-slate-50 p-3 dark:bg-zinc-800/70"
                    >
                      <div className="text-xs font-bold text-gray-700 dark:text-gray-200">
                        {editingSchedId ? 'Редактирование дня' : 'Новый день посещения'}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          required
                          value={schedDate}
                          onChange={(e) => setSchedDate(e.target.value)}
                          className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900"
                        />
                        <input
                          type="text"
                          required
                          value={schedTime}
                          onChange={(e) => setSchedTime(e.target.value)}
                          placeholder="Время (18:00 - 20:00)"
                          className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={schedComment}
                        onChange={(e) => setSchedComment(e.target.value)}
                        placeholder="Комментарий к дню (аудитория, тема занятия, что взять с собой...)"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900"
                      />
                      <button
                        type="submit"
                        disabled={savingSched}
                        className="w-full rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {savingSched
                          ? 'Сохранение...'
                          : editingSchedId
                          ? 'Сохранить изменения'
                          : 'Добавить в план'}
                      </button>
                    </form>
                  )}

                  {schedules.length === 0 ? (
                    <p className="text-xs text-gray-400">
                      Дни посещения пока не заданы.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {schedules.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-start justify-between gap-2 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-zinc-800/70"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 font-semibold text-gray-800 dark:text-gray-100">
                              <span>
                                {new Date(s.session_date).toLocaleDateString('ru-RU', {
                                  day: 'numeric',
                                  month: 'long',
                                })}
                              </span>
                              <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                <Clock size={11} /> {s.time_range}
                              </span>
                            </div>
                            {s.comment && (
                              <p className="mt-1 text-[11px] text-gray-600 dark:text-gray-300">
                                {s.comment}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEditSchedule(ev.id, s)}
                              title="Редактировать"
                              className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-200 dark:hover:bg-zinc-700"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSchedule(ev.id, s.id)}
                              title="Удалить"
                              className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* ===== СЕКЦИЯ 2: ЗАДАНИЯ МЕРОПРИЯТИЯ ===== */}
                <div className="mt-4 border-t border-gray-100 pt-3 dark:border-zinc-800">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold">
                      <BookOpen size={14} className="text-violet-600" />
                      Задания ({homeworks.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        isHwFormOpen
                          ? resetHwForm()
                          : (resetHwForm(), setAddingHwForEventId(ev.id))
                      }
                      className="flex items-center gap-1 rounded-lg bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300"
                    >
                      <Plus size={13} /> {isHwFormOpen ? 'Отмена' : 'Добавить задание'}
                    </button>
                  </div>

                  {isHwFormOpen && (
                    <form
                      onSubmit={(e) => handleSaveHomework(e, ev.id)}
                      className="mb-3 space-y-2.5 rounded-xl bg-slate-50 p-3 dark:bg-zinc-800/70"
                    >
                      <div className="text-xs font-bold text-gray-700 dark:text-gray-200">
                        {editingHwId ? 'Редактирование задания' : 'Новое задание'}
                      </div>
                      <input
                        type="text"
                        required
                        value={hwTitle}
                        onChange={(e) => setHwTitle(e.target.value)}
                        placeholder="Название задания"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-900"
                      />
                      <textarea
                        rows={3}
                        value={hwDesc}
                        onChange={(e) => setHwDesc(e.target.value)}
                        placeholder="Текст задания, требования и ссылки..."
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-900"
                      />
                      <div className="relative">
                        <Link2
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                          type="url"
                          value={hwUrl}
                          onChange={(e) => setHwUrl(e.target.value)}
                          placeholder="Ссылка на материалы / файл (https://...)"
                          className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-8 pr-3 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </div>
                      <input
                        type="text"
                        value={hwDeadline}
                        onChange={(e) => setHwDeadline(e.target.value)}
                        placeholder="Дедлайн (напр. До 25 декабря 23:59)"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-900"
                      />
                      <button
                        type="submit"
                        disabled={savingHw}
                        className="w-full rounded-xl bg-violet-600 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
                      >
                        {savingHw
                          ? 'Сохранение...'
                          : editingHwId
                          ? 'Сохранить изменения'
                          : 'Опубликовать задание'}
                      </button>
                    </form>
                  )}

                  {homeworks.length === 0 ? (
                    <p className="text-xs text-gray-400">
                      Заданий пока нет. Нажмите «Добавить задание».
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {homeworks.map((hw) => (
                        <div
                          key={hw.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs dark:bg-zinc-800/70"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenHomework(hw.id)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="flex items-center gap-1.5 font-semibold text-gray-800 hover:text-violet-600 dark:text-gray-100">
                              <FileText size={13} className="shrink-0 text-violet-600" />
                              <span className="truncate">{hw.title}</span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-gray-400">
                              {hw.deadline}
                            </div>
                          </button>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEditHomework(ev.id, hw)}
                              title="Редактировать задание"
                              className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-200 dark:hover:bg-zinc-700"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteHomework(ev.id, hw.id)}
                              title="Удалить задание"
                              className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}