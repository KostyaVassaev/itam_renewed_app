import { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Info,
  MapPin,
} from 'lucide-react';
import {
  checkInToEvent,
  getMyCoursesWithHomeworks,
  getMyRegistrations,
  type UserCourseProgress,
} from '../api/registrations';
import {
  checkInToScheduleSession,
  getEventSchedules,
  type EventScheduleItem,
} from '../api/organizer';
import type { RegistrationItem, UserProfile } from '../types';

interface MyActivityPageProps {
  currentUser: UserProfile | null;
  onOpenEvent: (eventId: string) => void;
  onOpenHomework?: (homeworkId: string) => void;
  onOpenSession?: (scheduleId: string) => void;
  onGoToFeed: () => void;
}

const HOMEWORK_STATUS_LABEL = {
  done: 'Сдано',
  in_review: 'На проверке',
  todo: 'К выполнению',
} as const;

const HOMEWORK_STATUS_CLASS = {
  done: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  in_review:
    'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  todo: 'bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-gray-300',
} as const;

export function MyActivityPage({
  currentUser,
  onOpenEvent,
  onOpenHomework,
  onOpenSession,
  onGoToFeed,
}: MyActivityPageProps) {
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [courses, setCourses] = useState<UserCourseProgress[]>([]);
  const [schedulesByEvent, setSchedulesByEvent] = useState<
    Record<string, EventScheduleItem[]>
  >({});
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

      // Загружаем расписание занятий для всех записанных мероприятий
      const validEventIds = regsData
        .map((r) => r.events?.id)
        .filter((id): id is string => Boolean(id));

      const schedEntries = await Promise.all(
        validEventIds.map(async (evId) => {
          const list = await getEventSchedules(evId, currentUser.id);
          return [evId, list] as const;
        })
      );
      setSchedulesByEvent(Object.fromEntries(schedEntries));
      setLoading(false);
    }
    load();
  }, [currentUser?.id]);

  // Обычный чекин в 1 клик (если организатор не задал расписание по дням)
  const handleCheckIn = async (eventId: string) => {
    if (!currentUser?.id) return;
    setCheckingInId(eventId);
    const updated = await checkInToEvent(currentUser.id, eventId);
    if (updated) {
      setRegistrations((prev) =>
        prev.map((item) =>
          item.event_id === eventId ? { ...item, status: 'checked_in' } : item
        )
      );
      const refreshedCourses = await getMyCoursesWithHomeworks(currentUser.id);
      setCourses(refreshedCourses);
    }
    setCheckingInId(null);
  };

  // Чекин по конкретному дню из плана занятий
  const handleCheckInSession = async (scheduleId: string, eventId: string) => {
    if (!currentUser?.id) return;
    setCheckingInId(scheduleId);
    const ok = await checkInToScheduleSession(
      scheduleId,
      eventId,
      currentUser.id
    );
    if (ok) {
      setSchedulesByEvent((prev) => ({
        ...prev,
        [eventId]: (prev[eventId] ?? []).map((s) =>
          s.id === scheduleId ? { ...s, isCheckedIn: true } : s
        ),
      }));
      setRegistrations((prev) =>
        prev.map((item) =>
          item.event_id === eventId ? { ...item, status: 'checked_in' } : item
        )
      );
    }
    setCheckingInId(null);
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-400">
        Загрузка...
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 pt-3 pb-24">
      <header>
        <h1 className="text-2xl font-extrabold">Моё</h1>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Ваши записи, быстрый чекин и прогресс по курсам
        </p>
      </header>

      {/* Блок 1: Мои мероприятия и быстрый чекин */}
      <section className="space-y-3">
        <h2 className="text-base font-bold">Мои записи и чекин</h2>
        {registrations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <p className="text-sm font-semibold">Вы пока никуда не записались</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Выберите хакатон, кейс-чемпионат или курс в ленте.
            </p>
            <button
              type="button"
              onClick={onGoToFeed}
              className="mt-4 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-700"
            >
              Перейти в ленту
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {registrations.map((reg) => {
              const ev = reg.events;
              if (!ev) return null;
              const eventSchedules = schedulesByEvent[ev.id] ?? [];

              return (
                <div
                  key={reg.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <button
                    type="button"
                    onClick={() => onOpenEvent(ev.id)}
                    className="flex w-full items-start justify-between gap-2 text-left"
                  >
                    <div>
                      <div className="text-xs font-semibold text-violet-600 dark:text-violet-400">
                        {ev.university}
                      </div>
                      <div className="text-sm font-bold leading-snug">
                        {ev.title}
                      </div>
                    </div>
                    <ChevronRight
                      size={18}
                      className="mt-1 shrink-0 text-gray-400"
                    />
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

                  {/* Если организатор задал план занятий — показываем чекин по дням */}
                  {eventSchedules.length > 0 ? (
                    <div className="mt-3 space-y-2 border-t border-gray-100 pt-3 dark:border-zinc-800">
                      <div className="text-[11px] font-bold text-gray-500 dark:text-gray-400">
                        План занятий и посещаемость:
                      </div>
                      {eventSchedules.map((sess) => (
                        <div
                          key={sess.id}
                          onClick={() => onOpenSession?.(sess.id)}
                          className="flex cursor-pointer items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 text-xs transition hover:bg-violet-50/60 dark:bg-zinc-800/70 dark:hover:bg-zinc-800"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold">
                              {new Date(sess.session_date).toLocaleDateString('ru-RU', {
                                day: 'numeric',
                                month: 'short',
                              })}{' '}
                              • <span className="text-violet-600">{sess.time_range}</span>
                            </div>
                            {sess.comment && (
                              <p className="mt-0.5 line-clamp-1 text-[11px] text-gray-500 dark:text-gray-400">
                                {sess.comment}
                              </p>
                            )}
                          </div>
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex shrink-0 items-center gap-1.5"
                          >
                            {sess.isCheckedIn ? (
                              <span className="flex items-center gap-1 rounded-lg bg-green-100 px-2.5 py-1 text-[11px] font-semibold text-green-800 dark:bg-green-900/30 dark:text-green-200">
                                <CheckCircle2 size={13} /> Отмечен
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={checkingInId === sess.id}
                                onClick={() => handleCheckInSession(sess.id, ev.id)}
                                className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                {checkingInId === sess.id ? '...' : '📍 Чекин'}
                              </button>
                            )}
                            <ChevronRight size={15} className="text-gray-400" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    /* Обычный чекин в 1 клик, если расписание не задано */
                    <div className="mt-3">
                      {reg.status === 'checked_in' ? (
                        <div className="flex items-center justify-center gap-1.5 rounded-xl bg-green-100 py-2 text-xs font-semibold text-green-800 dark:bg-green-900/30 dark:text-green-200">
                          <CheckCircle2 size={15} /> Вы отметились
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={checkingInId === ev.id}
                          onClick={() => handleCheckIn(ev.id)}
                          className="w-full rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {checkingInId === ev.id
                            ? 'Отмечаем...'
                            : '📍 Я на месте (Чекин)'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Блок 2: Мои курсы и домашки */}
      {courses.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-1.5 text-base font-bold">
            <BookOpen size={17} className="text-violet-600" />
            Мои курсы и домашки
          </h2>

          {courses.map((item) => (
            <div
              key={item.registrationId}
              className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenEvent(item.course.id)}
                  className="text-left text-sm font-bold hover:text-violet-600"
                >
                  {item.course.title}
                </button>
                <span className="text-xs font-semibold text-violet-600">
                  {item.progressPercent}%
                </span>
              </div>

              {/* Шкала прогресса */}
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-violet-600 transition-all"
                  style={{ width: `${item.progressPercent}%` }}
                />
              </div>

              {/* Раскрывающийся чек-лист */}
              {item.homeworks.length > 0 && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-violet-600">
                    Показать домашние задания ({item.homeworks.length})
                  </summary>
                  <div className="mt-2 space-y-2">
                    {item.homeworks.map((hw) => (
                      <div
                        key={hw.id}
                        onClick={() => hw.isCustom && onOpenHomework?.(hw.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-zinc-800/70 ${
                          hw.isCustom
                            ? 'cursor-pointer transition hover:bg-violet-50/60 dark:hover:bg-zinc-800'
                            : ''
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-gray-800 dark:text-gray-200">
                            {hw.title}
                          </div>
                          {hw.deadline && (
                            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-gray-400">
                              <Clock size={11} />
                              {hw.deadline}
                            </div>
                          )}
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${HOMEWORK_STATUS_CLASS[hw.status]}`}
                        >
                          {HOMEWORK_STATUS_LABEL[hw.status]}
                        </span>
                      </div>
                    ))}
                  </div>
                </details>
              )}

              {/* Пометка о перезачёте в МИСИС */}
              <p className="mt-3 flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                <Info className="h-3 w-3 shrink-0" />
                Возможен перезачёт дисциплины в МИСИС
              </p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}