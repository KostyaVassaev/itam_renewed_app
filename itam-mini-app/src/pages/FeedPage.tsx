import { useEffect, useState } from 'react';
import { Search, ChevronRight } from 'lucide-react';
import { getApprovedEvents } from '../api/events';
import { EventCard } from '../components/EventCard';
import type { EventItem, EventType } from '../types';

interface FeedPageProps {
  onOpenDetails: (eventId: string) => void;
}

export function FeedPage({ onOpenDetails }: FeedPageProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [search, setSearch] = useState('');
  const [activeType, setActiveType] = useState<EventType | 'all'>('all');
  const [isDark, setIsDark] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const data = await getApprovedEvents({ eventType: activeType }, search);
      setEvents(data);
      setLoading(false);
    }
    load();
  }, [activeType, search]);

  const featuredEvent = events[0];
  const otherEvents = events.slice(1);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 pb-4 text-gray-900 dark:text-white">
      {/* 1. Верхняя шапка */}
      <header className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-violet-600 px-2 py-0.5 text-xs font-bold text-white">
            ITAM
          </span>
          <span className="font-semibold text-sm">Community</span>
        </div>
        <button
          onClick={() => setIsDark(!isDark)}
          className="rounded-full border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-1 text-xs font-medium"
        >
          {isDark ? 'Светлая' : 'Тёмная'}
        </button>
      </header>

      <main className="px-4">
        {/* 2. Заголовок и подзаголовок */}
        <h1 className="text-2xl font-extrabold mt-1">Мероприятия</h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
          Хакатоны и курсы ITAM и партнёрских вузов
        </p>

        {/* 3. Глобальный поиск */}
        <div className="relative mb-3">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск мероприятий"
            className="w-full rounded-full border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-2 pl-9 pr-4 text-sm outline-none focus:border-violet-500"
          />
        </div>

        {/* 4. Чипсы-фильтры */}
        <div className="flex gap-2 overflow-x-auto pb-3 no-scrollbar">
          {[
            { id: 'all', label: 'Все события' },
            { id: 'hackathon', label: 'Хакатоны' },
            { id: 'course', label: 'Курсы' },
            { id: 'case_champ', label: 'Кейсы' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveType(tab.id as EventType | 'all')}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                activeType === tab.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-violet-100/70 dark:bg-zinc-800 text-gray-700 dark:text-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 5. Контент ленты */}
        {loading ? (
          <div className="py-10 text-center text-sm text-gray-400">Загрузка...</div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 dark:border-zinc-700 p-6 text-center text-sm text-gray-500">
            Ничего не найдено. Попробуйте сбросить фильтры.
          </div>
        ) : (
          <div className="space-y-3">
            {featuredEvent && (
              <EventCard
                event={featuredEvent}
                onOpenDetails={onOpenDetails}
              />
            )}

            {otherEvents.map((ev) => (
              <div
                key={ev.id}
                onClick={() => onOpenDetails(ev.id)}
                className="flex cursor-pointer items-center justify-between rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2.5 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={ev.image_url || 'https://placehold.co'}
                    alt={ev.title}
                    className="h-12 w-12 rounded-xl object-cover shrink-0"
                  />
                  <div>
                    <div className="text-sm font-bold leading-snug">{ev.title}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ev.university} • {ev.event_type === 'course' ? 'Курс' : 'Хакатон'}
                    </div>
                  </div>
                </div>
                <ChevronRight size={18} className="text-gray-400 shrink-0" />
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
