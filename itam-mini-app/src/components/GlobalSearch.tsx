import { useEffect, useState } from 'react';
import { Search, X, ChevronRight } from 'lucide-react';
import { getApprovedEvents } from '../api/events';
import type { EventItem, EventType } from '../types';

interface GlobalSearchProps {
  onOpenDetails: (eventId: string) => void;
}

const TYPE_LABELS: Record<EventType, string> = {
  hackathon: 'Хакатон',
  course: 'Курс',
  case_champ: 'Кейс-чемпионат',
  meetup: 'Митап',
};

export function GlobalSearch({ onOpenDetails }: GlobalSearchProps) {
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<EventType | 'all'>('all');
  const [selectedUni, setSelectedUni] = useState<string>('all');
  const [results, setResults] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function fetchResults() {
      setLoading(true);
      const data = await getApprovedEvents(
        {
          eventType: selectedType,
          university: selectedUni,
        },
        query
      );
      if (active) {
        setResults(data);
        setLoading(false);
      }
    }
    fetchResults();
    return () => {
      active = false;
    };
  }, [query, selectedType, selectedUni]);

  const handleReset = () => {
    setQuery('');
    setSelectedType('all');
    setSelectedUni('all');
  };

  const getCountLabel = (count: number) => {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return `Найден ${count} результат`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
      return `Найдено ${count} результата`;
    }
    return `Найдено ${count} результатов`;
  };

  return (
    <div className="px-4 pt-1 pb-6">
      <h1 className="text-2xl font-extrabold mt-1">Поиск</h1>
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
        {query.trim()
          ? `Результаты по запросу «${query.trim()}»`
          : 'Найдите хакатон, курс или мероприятие по названию и тегам'}
      </p>

      {/* Поле запроса */}
      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
        Запрос
      </label>
      <div className="relative mb-3">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Например: Python, ML, Хакатон..."
          className="w-full rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-2.5 pl-9 pr-9 text-sm outline-none focus:border-violet-500"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Очистить запрос"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Быстрые фильтры-чипсы как на макете */}
      <div className="flex flex-wrap gap-2 mb-5">
        {[
          { id: 'course', label: 'Курсы' },
          { id: 'hackathon', label: 'Хакатоны' },
          { id: 'case_champ', label: 'Кейсы' },
        ].map((chip) => {
          const isActive = selectedType === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() =>
                setSelectedType(isActive ? 'all' : (chip.id as EventType))
              }
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                isActive
                  ? 'bg-violet-600 text-white'
                  : 'bg-violet-100/70 dark:bg-zinc-800 text-gray-700 dark:text-gray-300'
              }`}
            >
              {chip.label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() =>
            setSelectedUni((prev) =>
              prev === 'НИТУ МИСИС' ? 'all' : 'НИТУ МИСИС'
            )
          }
          className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
            selectedUni === 'НИТУ МИСИС'
              ? 'bg-violet-600 text-white'
              : 'bg-violet-100/70 dark:bg-zinc-800 text-gray-700 dark:text-gray-300'
          }`}
        >
          НИТУ МИСИС
        </button>
      </div>

      {/* Счётчик и список карточек */}
      {loading ? (
        <div className="py-8 text-center text-sm text-gray-400">Поиск...</div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 dark:border-zinc-700 p-6 text-center text-sm text-gray-500 dark:text-gray-400">
          По вашему запросу ничего не найдено.
        </div>
      ) : (
        <>
          <h2 className="text-sm font-bold mb-2.5">
            {getCountLabel(results.length)}
          </h2>

          <div className="space-y-2.5">
            {results.map((ev) => (
              <div
                key={ev.id}
                onClick={() => onOpenDetails(ev.id)}
                className="flex cursor-pointer items-center justify-between rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2.5 shadow-2xs transition hover:border-violet-400"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={ev.image_url || 'https://placehold.co'}
                    alt={ev.title}
                    className="h-12 w-12 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold leading-snug">
                      {ev.title}
                    </div>
                    <div className="truncate text-xs text-gray-500 dark:text-gray-400">
                      {ev.university} • {TYPE_LABELS[ev.event_type] || 'Событие'}
                    </div>
                  </div>
                </div>
                <ChevronRight size={18} className="text-gray-400 shrink-0 ml-2" />
              </div>
            ))}
          </div>
        </>
      )}

      {/* Кнопка «Сбросить поиск» */}
      {(query || selectedType !== 'all' || selectedUni !== 'all') && (
        <button
          type="button"
          onClick={handleReset}
          className="mt-4 w-full rounded-2xl bg-violet-100/80 dark:bg-zinc-800 py-2.5 text-xs font-semibold text-violet-700 dark:text-violet-300 transition hover:bg-violet-200/70 dark:hover:bg-zinc-700"
        >
          Сбросить поиск
        </button>
      )}
    </div>
  );
}
