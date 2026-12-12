import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { getMyRegistrations, checkInToEvent } from '../api/registrations';
import { getRecommendedEvents } from '../api/events';
import type { RegistrationItem, EventItem } from '../types';
import { ActivityCard } from '../components/ActivityCard';
import { CourseTracker } from '../components/CourseTracker';
import { EventCard } from '../components/EventCard';

export function MyActivityPage() {
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [recommended, setRecommended] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Загрузка записей пользователя
  useEffect(() => {
    async function load() {
      setLoading(true);
      // userId временно захардкожен — замените на реальный ID из контекста авторизации
      const regs = await getMyRegistrations(1);
      setRegistrations(regs);

      // Рекомендации строим на основе первого мероприятия пользователя
      if (regs.length > 0 && regs[0].events) {
        const recs = await getRecommendedEvents(regs[0].events, 3);
        setRecommended(recs);
      }
      setLoading(false);
    }
    load();
  }, []);

  // Обработчик чекина
  const handleCheckIn = async (eventId: string) => {
    // userId также замените на актуальный
    const updated = await checkInToEvent(1, eventId);
    if (updated) {
      setRegistrations((prev) =>
        prev.map((r) =>
          r.event_id === eventId ? { ...r, status: 'checked_in' as const } : r,
        ),
      );
    }
  };

  if (loading) {
    return <p className="p-4 text-center text-sm text-gray-500">Загрузка…</p>;
  }

  return (
    <div className="space-y-6 p-4">
      {/* 1. Активные записи с чекином */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-gray-900 dark:text-zinc-100">
          Мои записи
        </h2>
        {registrations.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-zinc-400">
            Вы пока никуда не записались.
          </p>
        ) : (
          <div className="space-y-3">
            {registrations.map((reg) => (
              <ActivityCard
                key={reg.id}
                registration={reg}
                onCheckIn={handleCheckIn}
              />
            ))}
          </div>
        )}
      </section>

      {/* 2. Трекер курсов и домашних заданий */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-gray-900 dark:text-zinc-100">
          Курсы и ДЗ
        </h2>
        <CourseTracker />
      </section>

      {/* 3. Похожие события / Рекомендации */}
      {recommended.length > 0 && (
        <section>
          <h2 className="mb-3 flex items-center gap-1 text-lg font-bold text-gray-900 dark:text-zinc-100">
            <Sparkles size={18} className="text-violet-500" />
            Похожие события
          </h2>
          <div className="space-y-3">
            {recommended.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 shadow-sm"
              >
                <EventCard event={ev} onOpenDetails={() => {}} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}