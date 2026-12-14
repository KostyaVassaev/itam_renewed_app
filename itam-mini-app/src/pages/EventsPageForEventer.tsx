import { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronRight,
  FileText,
  Link2,
  MapPin,
  Plus,
} from 'lucide-react';
import {
  createEventHomework,
  getEventHomeworks,
  getOrganizerEvents,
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
  const [loading, setLoading] = useState(true);

  // Форма добавления задания для конкретного мероприятия
  const [addingForEventId, setAddingForEventId] = useState<string | null>(null);
  const [hwTitle, setHwTitle] = useState('');
  const [hwDesc, setHwDesc] = useState('');
  const [hwUrl, setHwUrl] = useState('');
  const [hwDeadline, setHwDeadline] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    if (!currentUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const orgEvents = await getOrganizerEvents(currentUser.id);
    setEvents(orgEvents);

    const hwEntries = await Promise.all(
      orgEvents.map(async (ev) => {
        const list = await getEventHomeworks(ev.id);
        return [ev.id, list] as const;
      })
    );
    setHomeworksByEvent(Object.fromEntries(hwEntries));
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [currentUser?.id]);

  const handleCreateHomework = async (e: React.FormEvent, eventId: string) => {
    e.preventDefault();
    if (!currentUser || !hwTitle.trim()) return;
    setSaving(true);
    const created = await createEventHomework({
      eventId,
      title: hwTitle,
      description: hwDesc,
      attachmentUrl: hwUrl,
      deadline: hwDeadline,
      createdBy: currentUser.id,
    });
    setSaving(false);

    if (created) {
      setHomeworksByEvent((prev) => ({
        ...prev,
        [eventId]: [...(prev[eventId] ?? []), created],
      }));
      setHwTitle('');
      setHwDesc('');
      setHwUrl('');
      setHwDeadline('');
      setAddingForEventId(null);
    } else {
      alert('Не удалось сохранить задание. Проверьте поля и подключение к БД.');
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
          Управление событиями и публикация заданий для участников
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
        <div className="space-y-4">
          {events.map((ev) => {
            const homeworks = homeworksByEvent[ev.id] ?? [];
            const isAdding = addingForEventId === ev.id;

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

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                  <span className="flex items-center gap-1">
                    <Calendar size={13} />
                    {new Date(ev.start_date).toLocaleDateString('ru-RU')}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin size={13} />
                    {ev.location}
                  </span>
                </div>

                {/* Список заданий мероприятия */}
                <div className="mt-4 border-t border-gray-100 pt-3 dark:border-zinc-800">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold">
                      <BookOpen size={14} className="text-violet-600" />
                      Задания ({homeworks.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAddingForEventId(isAdding ? null : ev.id)
                      }
                      className="flex items-center gap-1 rounded-lg bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300"
                    >
                      <Plus size={13} /> {isAdding ? 'Отмена' : 'Добавить задание'}
                    </button>
                  </div>

                  {/* Форма создания задания */}
                  {isAdding && (
                    <form
                      onSubmit={(e) => handleCreateHomework(e, ev.id)}
                      className="mb-3 space-y-2.5 rounded-xl bg-slate-50 p-3 dark:bg-zinc-800/70"
                    >
                      <input
                        type="text"
                        required
                        value={hwTitle}
                        onChange={(e) => setHwTitle(e.target.value)}
                        placeholder="Название задания (напр. Модуль 1: Вёрстка)"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-900"
                      />
                      <textarea
                        rows={3}
                        value={hwDesc}
                        onChange={(e) => setHwDesc(e.target.value)}
                        placeholder="Текст задания, требования и критерии..."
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
                        disabled={saving}
                        className="w-full rounded-xl bg-violet-600 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
                      >
                        {saving ? 'Публикация...' : 'Опубликовать задание'}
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
                        <button
                          key={hw.id}
                          type="button"
                          onClick={() => onOpenHomework(hw.id)}
                          className="flex w-full items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-left text-xs transition hover:bg-violet-50 dark:bg-zinc-800/70 dark:hover:bg-zinc-800"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 font-semibold text-gray-800 dark:text-gray-100">
                              <FileText size={13} className="shrink-0 text-violet-600" />
                              <span className="truncate">{hw.title}</span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-gray-400">
                              {hw.deadline}
                            </div>
                          </div>
                          <ChevronRight size={15} className="shrink-0 text-gray-400" />
                        </button>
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