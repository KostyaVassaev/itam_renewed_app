import { useEffect, useState } from 'react';
import { Users, BookOpen, Sparkles, ChevronDown } from 'lucide-react';
import { getApprovedEvents, getRecommendedEvents } from '../api/events';
import { getMyRegistrations } from '../api/registrations';
import { EventCard } from '../components/EventCard';
import type { UserProfile, EventItem } from '../types';

interface HomePageProps {
  user: UserProfile | null;
  onOpenEvent: (eventId: string) => void;
  onOpenProposeEvent: () => void;
}

export function HomePage({
  user,
  onOpenEvent,
  onOpenProposeEvent,
}: HomePageProps) {
  const [upcomingEvents, setUpcomingEvents] = useState<EventItem[]>([]);
  const [recommendations, setRecommendations] = useState<EventItem[]>([]);
  const [showForYou, setShowForYou] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);

      try {
        // getApprovedEvents уже сортирует по start_date по возрастанию
        const approved = await getApprovedEvents();
        const sortedByDate = [...approved].sort(
          (a, b) =>
            new Date(a.start_date).getTime() - new Date(b.start_date).getTime()
        );
        setUpcomingEvents(sortedByDate.slice(0, 3));

        if (user?.id) {
          const regs = await getMyRegistrations(user.id);
          if (regs.length > 0 && regs[0].events) {
            const recs = await getRecommendedEvents(regs[0].events, 3);
            setRecommendations(recs);
          } else {
            setRecommendations(sortedByDate.slice(0, 3));
          }
        } else {
          setRecommendations(sortedByDate.slice(0, 3));
        }
      } catch (error) {
        console.error('Ошибка при загрузке главной страницы:', error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [user?.id]);

  return (
    <div className="min-h-screen bg-slate-50 px-4 pt-3 pb-24 text-gray-900 dark:bg-zinc-950 dark:text-white">
      {/* 1. Две большие кнопки рядом вверху */}
      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          className="flex min-h-28 flex-col items-start justify-between rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:border-violet-400 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <Users className="text-violet-600" size={26} />
          <span className="text-base font-bold leading-tight">Менторство</span>
        </button>

        <button
          type="button"
          className="flex min-h-28 flex-col items-start justify-between rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:border-violet-400 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <BookOpen className="text-violet-600" size={26} />
          <span className="text-base font-bold leading-tight">База знаний</span>
        </button>
      </section>

      <section className="mt-3">
        <button
          type="button"
          onClick={onOpenProposeEvent}
          className="flex w-full items-center justify-between rounded-2xl border border-gray-200 bg-white px-4 py-3.5 text-left shadow-sm transition hover:border-violet-400 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div>
            <div className="text-sm font-bold">Заявка на мероприятие</div>
            <div className="text-[11px] text-gray-500 dark:text-gray-400">
              Предложить свой курс, хакатон или митап
            </div>
          </div>
          <span className="rounded-xl bg-violet-100 px-3 py-1.5 text-xs font-semibold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
            + Подать
          </span>
        </button>
      </section>

      {/* 2. Кнопка «Для вас» с рекомендациями */}
      <section className="mt-3">
        <button
          type="button"
          onClick={() => setShowForYou((prev) => !prev)}
          className="flex w-full items-center justify-between rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3.5 text-left font-bold text-violet-700 shadow-sm transition hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-900/30 dark:text-violet-300"
        >
          <span className="flex items-center gap-2 text-sm">
            <Sparkles size={18} />
            Для вас
          </span>
          <ChevronDown
            size={18}
            className={`transition-transform ${showForYou ? 'rotate-180' : ''}`}
          />
        </button>

        {showForYou && (
          <div className="mt-3 space-y-4">
            {recommendations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 p-4 text-center text-xs text-gray-500 dark:border-zinc-700">
                Рекомендации появятся после добавления мероприятий.
              </div>
            ) : (
              recommendations.map((ev) => (
                <EventCard
                  key={`rec-${ev.id}`}
                  event={ev}
                  onOpenDetails={onOpenEvent}
                />
              ))
            )}
          </div>
        )}
      </section>

      {/* 3. Три ближайших события по дате (вертикально, карточки как в ленте) */}
      <section className="mt-6">
        <h2 className="mb-3 text-lg font-extrabold">Ближайшие события</h2>

        {loading ? (
          <div className="py-8 text-center text-sm text-gray-400">
            Загрузка...
          </div>
        ) : upcomingEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-zinc-700">
            Ближайших событий пока нет.
          </div>
        ) : (
          <div className="space-y-4">
            {upcomingEvents.map((ev) => (
              <EventCard
                key={ev.id}
                event={ev}
                onOpenDetails={onOpenEvent}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}