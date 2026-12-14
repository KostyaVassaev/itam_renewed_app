import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  MapPin,
} from 'lucide-react';
import {
  checkInToScheduleSession,
  getScheduleById,
  type ScheduleSessionDetail,
} from '../api/organizer';
import type { UserProfile } from '../types';

interface SessionPageProps {
  scheduleId: string;
  currentUser: UserProfile | null;
  onOpenEvent?: (eventId: string) => void;
}

/** Превращает любые URL (http/https) в тексте в кликабельные ссылки */
function renderTextWithLinks(text: string) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, idx) => {
    if (part.match(urlRegex)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all font-medium text-violet-600 underline hover:text-violet-700 dark:text-violet-400"
        >
          {part}
        </a>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function SessionPage({
  scheduleId,
  currentUser,
  onOpenEvent,
}: SessionPageProps) {
  const [session, setSession] = useState<ScheduleSessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const data = await getScheduleById(scheduleId, currentUser?.id);
      setSession(data);
      setLoading(false);
    }
    load();
  }, [scheduleId, currentUser?.id]);

  const handleCheckIn = async () => {
    if (!currentUser || !session) return;
    setCheckingIn(true);
    const ok = await checkInToScheduleSession(
      session.id,
      session.event_id,
      currentUser.id
    );
    if (ok) {
      setSession((prev) => (prev ? { ...prev, isCheckedIn: true } : prev));
    }
    setCheckingIn(false);
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-400">
        Загрузка информации о занятии...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="px-4 pt-3">
        <div className="rounded-2xl bg-white p-6 text-center text-sm text-gray-500 dark:bg-zinc-900">
          Занятие не найдено.
        </div>
      </div>
    );
  }

  const formattedDate = new Date(session.session_date).toLocaleDateString(
    'ru-RU',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }
  );

  return (
    <div className="space-y-4 px-4 pt-3 pb-24">
      {/* Основная карточка занятия */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        {session.events && (
          <button
            type="button"
            onClick={() => onOpenEvent?.(session.events!.id)}
            className="mb-1.5 inline-flex items-center gap-1 text-left text-xs font-semibold text-violet-600 hover:underline dark:text-violet-400"
          >
            <span>{session.events.title}</span>
            <ExternalLink size={12} className="shrink-0" />
          </button>
        )}

        <h1 className="text-xl font-extrabold capitalize leading-snug">
          {formattedDate}
        </h1>

        <div className="mt-3 space-y-2 border-t border-gray-100 pt-3 text-xs text-gray-700 dark:border-zinc-800 dark:text-gray-200">
          <div className="flex items-center gap-2">
            <Clock size={15} className="shrink-0 text-violet-600" />
            <span className="font-semibold">{session.time_range}</span>
          </div>

          {session.events?.location && (
            <div className="flex items-center gap-2">
              <MapPin size={15} className="shrink-0 text-violet-600" />
              <span>{session.events.location}</span>
            </div>
          )}

          {session.events?.organizer && (
            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
              <Calendar size={15} className="shrink-0 text-violet-600" />
              <span>Организатор: {session.events.organizer}</span>
            </div>
          )}
        </div>
      </div>

      {/* Подробный комментарий / план на день */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-2 flex items-center gap-1.5 text-sm font-bold">
          <FileText size={15} className="text-violet-600" />
          <span>Информация и комментарий организатора</span>
        </h2>

        {session.comment ? (
          <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700 dark:text-gray-300">
            {renderTextWithLinks(session.comment)}
          </p>
        ) : (
          <p className="text-xs text-gray-400">
            Организатор не оставил дополнительных комментариев к этому дню.
          </p>
        )}
      </div>

      {/* Блок отметки посещения (Чекин) */}
      {currentUser?.role !== 'organizator' && (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          {session.isCheckedIn ? (
            <div className="flex items-center justify-center gap-2 rounded-xl bg-green-100 py-3 text-sm font-semibold text-green-800 dark:bg-green-900/30 dark:text-green-200">
              <CheckCircle2 size={18} /> Вы отметились на этом занятии!
            </div>
          ) : (
            <button
              type="button"
              disabled={checkingIn}
              onClick={handleCheckIn}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {checkingIn ? 'Отмечаем...' : '📍 Я на месте (Чекин)'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}