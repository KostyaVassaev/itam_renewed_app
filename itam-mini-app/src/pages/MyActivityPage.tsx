import { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  MapPin,
  Info,
} from 'lucide-react';
import {
  checkInToEvent,
  getMyCoursesWithHomeworks,
  getMyRegistrations,
  type UserCourseProgress,
} from '../api/registrations';
import type { RegistrationItem, UserProfile } from '../types';

interface MyActivityPageProps {
  currentUser: UserProfile | null;
  onOpenEvent: (eventId: string) => void;
  onGoToFeed: () => void;
}

const HOMEWORK_STATUS_LABEL = {
  done: 'Сдано',
  in_review: 'На проверке',
  todo: 'К выполнению',
} as const;

const HOMEWORK_STATUS_CLASS = {
  done: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  in_review: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  todo: 'bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-gray-300',
} as const;

export function MyActivityPage({
  currentUser,
  onOpenEvent,
  onGoToFeed,
}: MyActivityPageProps) {
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [courses, setCourses] = useState<UserCourseProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkingInId, setCheckingInId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!currentUser?.id) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const [regsData, coursesData] = await Promise.all([
        getMyRegistrations(currentUser.id),
        getMyCoursesWithHomeworks(currentUser.id),
      ]);
      setRegistrations(regsData);
      setCourses(coursesData);
      setLoading(false);
    }
    load();
  }, [currentUser?.id]);

  const handleCheckIn = async (eventId: string) => {
    if (!currentUser?.id) return;
    setCheckingInId(eventId);
    const updated = await checkInToEvent(currentUser.id, eventId);
    if (updated) {
      setRegistrations((prev) =>
        prev.map((item) =>
          item.event_id === eventId ? { ...item, status: 'checked_in' } : item,
        ),
      );
      const refreshedCourses = await getMyCoursesWithHomeworks(currentUser.id);
      setCourses(refreshedCourses);
    }
    setCheckingInId(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-gray-500">
        Загрузка...
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-4">
      <header>
        <h1 className="text-2xl font-bold">Моё</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Ваши записи, быстрый чекин и прогресс по курсам
        </p>
      </header>

      {/* Блок 1: Мои мероприятия и быстрый чекин */}
      <section>
        <h2 className="mb-3 text-lg font-semibold">Мои записи и чекин</h2>
        {registrations.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-6 text-center text-sm text-gray-500">
            <p>Вы пока никуда не записались</p>
            <p className="mt-1">
              Выберите хакатон, кейс-чемпионат или курс в ленте.
            </p>
            <button
              onClick={onGoToFeed}
              className="mt-3 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              Перейти в ленту
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {registrations.map((reg) => {
              const ev = reg.events;
              if (!ev) return null;
              return (
                <div
                  key={reg.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-900"
                >
                  <button
                    onClick={() => onOpenEvent(ev.id)}
                    className="flex w-full items-start justify-between gap-2 text-left"
                  >
                    <div>
                      <p className="text-xs uppercase tracking-wide text-gray-400">
                        {ev.university}
                      </p>
                      <p className="mt-0.5 font-semibold">{ev.title}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(ev.start_date).toLocaleDateString('ru-RU')}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {ev.location}
                        </span>
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-gray-400" />
                  </button>

                  <div className="mt-3">
                    {reg.status === 'checked_in' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-300">
                        <CheckCircle2 className="h-4 w-4" />
                        Вы отметились
                      </span>
                    ) : (
                      <button
                        onClick={() => handleCheckIn(ev.id)}
                        disabled={checkingInId === ev.id}
                        className="w-full rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {checkingInId === ev.id
                          ? 'Отмечаем...'
                          : 'Я на месте (Чекин)'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Блок 2: Мои курсы и домашки */}
      {courses.length > 0 && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <BookOpen className="h-5 w-5" />
            Мои курсы и домашки
          </h2>
          <div className="space-y-4">
            {courses.map((item) => (
              <div
                key={item.registrationId}
                className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => onOpenEvent(item.course.id)}
                    className="text-left text-sm font-bold hover:text-violet-600"
                  >
                    {item.course.title}
                  </button>
                  <span className="text-sm font-semibold text-violet-600">
                    {item.progressPercent}%
                  </span>
                </div>

                {/* Шкала прогресса */}
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-zinc-700">
                  <div
                    className="h-full rounded-full bg-violet-600 transition-all"
                    style={{ width: `${item.progressPercent}%` }}
                  />
                </div>

                {/* Раскрывающийся чек-лист */}
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-violet-600">
                    Показать домашние задания
                  </summary>
                  <ul className="mt-2 space-y-2">
                    {item.homeworks.map((hw) => (
                      <li
                        key={hw.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-gray-100 px-3 py-2 text-xs dark:border-zinc-700"
                      >
                        <span>{hw.title}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${HOMEWORK_STATUS_CLASS[hw.status]}`}
                        >
                          {HOMEWORK_STATUS_LABEL[hw.status]}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>

                {/* Пометка о перезачёте в МИСИС */}
                <p className="mt-3 flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                  <Info className="h-3 w-3" />
                  Возможен перезачёт дисциплины в МИСИС
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}