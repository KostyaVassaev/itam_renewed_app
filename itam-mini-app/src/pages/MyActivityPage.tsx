import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  MapPin,
} from 'lucide-react';
import {
  checkInToEvent,
  getMyCoursesWithHomeworks,
  getMyRegistrations,
  updateHomeworkStatus,
  type HomeworkStatus,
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
  in_review:
    'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  todo: 'bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-gray-300',
} as const;

const EVENT_TYPE_LABEL: Record<string, string> = {
  hackathon: 'Хакатон',
  case_champ: 'Кейс-чемпионат',
  meetup: 'Митап',
};

const NEXT_STATUS: Record<HomeworkStatus, HomeworkStatus> = {
  todo: 'in_review',
  in_review: 'done',
  done: 'todo',
};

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

  const handleToggleHomework = async (
    homeworkId: string,
    currentStatus: HomeworkStatus,
    isCustom?: boolean
  ) => {
    if (!currentUser?.id || !isCustom) return;
    const nextStatus = NEXT_STATUS[currentStatus];
    const ok = await updateHomeworkStatus(homeworkId, currentUser.id, nextStatus);
    if (ok) {
      const refreshed = await getMyCoursesWithHomeworks(currentUser.id);
      setCourses(refreshed);
    }
  };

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

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-400">
        Загрузка...
      </div>
    );
  }

  // Фильтруем только мероприятия (хакатоны, митапы, кейс-чемпионаты), исключая курсы
  const eventRegistrations = registrations.filter(
    (reg) => reg.events && reg.events.event_type !== 'course'
  );

  return (
    <div className="space-y-6 px-4 pt-3 pb-24">
      <header>
        <h1 className="text-2xl font-extrabold">Моё</h1>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Личный центр активности: чекин на ивенты и прогресс по курсам
        </p>
      </header>

      {/* Блок 1: Мои мероприятия и быстрый чекин */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Мои мероприятия и быстрый чекин</h2>
          {eventRegistrations.length > 0 && (
            <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
              {eventRegistrations.length}
            </span>
          )}
        </div>

        {eventRegistrations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <p className="text-sm font-semibold">Нет активных записей на ивенты</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Выберите хакатон, митап или кейс-чемпионат в общей ленте.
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
            {eventRegistrations.map((reg) => {
              const ev = reg.events!;
              const isCheckedIn = reg.status === 'checked_in';

              return (
                <div
                  key={reg.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-violet-700"
                >
                  {/* Кликабельная зона карточки для перехода в EventDetailsPage */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenEvent(ev.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenEvent(ev.id);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400">
                          <span>{ev.university}</span>
                          {EVENT_TYPE_LABEL[ev.event_type] && (
                            <>
                              <span>•</span>
                              <span>{EVENT_TYPE_LABEL[ev.event_type]}</span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-0.5 text-sm font-bold leading-snug">
                          {ev.title}
                        </h3>
                      </div>
                      <ChevronRight
                        size={18}
                        className="mt-1 shrink-0 text-gray-400"
                      />
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                      <span className="flex items-center gap-1">
                        <Calendar size={13} />
                        {new Date(ev.start_date).toLocaleDateString('ru-RU', {
                          day: 'numeric',
                          month: 'long',
                        })}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin size={13} />
                        {ev.location}
                      </span>
                    </div>
                  </div>

                  {/* Кнопка быстрого чекина в 1 клик */}
                  <div className="mt-3 border-t border-gray-100 pt-3 dark:border-zinc-800">
                    {isCheckedIn ? (
                      <div className="flex items-center justify-center gap-1.5 rounded-xl bg-green-100 py-2 text-xs font-semibold text-green-800 dark:bg-green-900/30 dark:text-green-300">
                        <CheckCircle2 size={15} /> Вы отметились
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={checkingInId === ev.id}
                        onClick={() => handleCheckIn(ev.id)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-50"
                      >
                        <MapPin size={14} />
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

      {/* Блок 2: Мои курсы и домашки (как в Moodle) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-base font-bold">
            <BookOpen size={17} className="text-violet-600" />
            Мои курсы и домашки
          </h2>
          {courses.length > 0 && (
            <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
              {courses.length}
            </span>
          )}
        </div>

        {courses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-5 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <p className="text-sm font-semibold">Вы пока не записаны на курсы</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Курсы ITAM с возможностью перезачёта в МИСИС доступны в ленте.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {courses.map((item) => {
              const doneCount = item.homeworks.filter(
                (h) => h.status === 'done'
              ).length;

              return (
                <div
                  key={item.registrationId}
                  className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
                >
                  {/* Шапка курса */}
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenEvent(item.course.id)}
                      className="text-left text-sm font-bold leading-snug hover:text-violet-600"
                    >
                      {item.course.title}
                    </button>
                    <span className="shrink-0 rounded-lg bg-violet-50 px-2 py-0.5 text-xs font-bold text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
                      {item.progressPercent}%
                    </span>
                  </div>

                  {/* Шкала прогресса */}
                  <div className="mt-2.5">
                    <div className="mb-1 flex justify-between text-[11px] text-gray-500 dark:text-gray-400">
                      <span>Прогресс обучения</span>
                      <span>
                        Выполнено {doneCount} из {item.homeworks.length}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-violet-600 transition-all duration-300"
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Раскрывающийся чек-лист домашних заданий */}
                  {item.homeworks.length > 0 && (
                    <details className="group mt-3 rounded-xl border border-gray-100 bg-slate-50/70 p-2.5 dark:border-zinc-800 dark:bg-zinc-800/40">
                      <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold text-gray-700 dark:text-gray-200">
                        <span>
                          Чек-лист домашних заданий ({item.homeworks.length})
                        </span>
                        <ChevronDown
                          size={15}
                          className="text-gray-400 transition-transform group-open:rotate-180"
                        />
                      </summary>
                      <div className="mt-2.5 space-y-2">
                        {item.homeworks.map((hw) => (
                          <div
                            key={hw.id}
                            className="flex items-start justify-between gap-2 rounded-lg bg-white p-2.5 text-xs shadow-2xs dark:bg-zinc-900"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-gray-800 dark:text-gray-200">
                                {hw.title}
                              </p>
                              {hw.deadline && (
                                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-gray-400">
                                  <Clock size={11} />
                                  {hw.deadline}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={!hw.isCustom}
                              onClick={() => handleToggleHomework(hw.id, hw.status, hw.isCustom)}
                              title={hw.isCustom ? 'Нажмите, чтобы изменить статус' : 'Демо-задание'}
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium transition ${
                                hw.isCustom ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
                              } ${HOMEWORK_STATUS_CLASS[hw.status]}`}
                            >
                              {HOMEWORK_STATUS_LABEL[hw.status]}
                            </button>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}

                  {/* Бейдж перезачёта дисциплины в МИСИС */}
                  <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                    <Award className="h-3.5 w-3.5 shrink-0" />
                    <span>Доступен перезачёт дисциплины в МИСИС</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}