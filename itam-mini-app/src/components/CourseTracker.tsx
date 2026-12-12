import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, Circle } from 'lucide-react';
import { getMyCoursesWithHomeworks, type UserCourseProgress } from '../api/registrations';

export function CourseTracker() {
  const [courses, setCourses] = useState<UserCourseProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      // userId временно захардкожен для примера — замените на реальный ID из контекста
      const data = await getMyCoursesWithHomeworks(1);
      setCourses(data);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return <p className="text-sm text-gray-500 dark:text-zinc-400">Загрузка курсов…</p>;
  }

  if (courses.length === 0) {
    return (
      <p className="text-sm text-gray-500 dark:text-zinc-400">
        Вы ещё не записаны ни на один курс.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {courses.map((item) => (
        <div
          key={item.registrationId}
          className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <BookOpen size={18} className="text-violet-500" />
            <h3 className="font-semibold text-gray-900 dark:text-zinc-100">
              {item.course.title}
            </h3>
          </div>

          {/* Прогресс-бар */}
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-xs text-gray-500 dark:text-zinc-400">
              <span>Прогресс</span>
              <span>{item.progressPercent}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-zinc-700">
              <div
                className="h-full rounded-full bg-violet-500 transition-all"
                style={{ width: `${item.progressPercent}%` }}
              />
            </div>
          </div>

          {/* Домашние задания */}
          <ul className="mt-3 space-y-2">
            {item.homeworks.map((hw) => (
              <li key={hw.id} className="flex items-start gap-2 text-sm">
                {hw.status === 'done' && (
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-500" />
                )}
                {hw.status === 'in_review' && (
                  <Clock size={16} className="mt-0.5 shrink-0 text-amber-500" />
                )}
                {hw.status === 'todo' && (
                  <Circle size={16} className="mt-0.5 shrink-0 text-gray-400" />
                )}
                <div>
                  <p className="text-gray-800 dark:text-zinc-200">{hw.title}</p>
                  <p className="text-xs text-gray-500 dark:text-zinc-400">{hw.deadline}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}