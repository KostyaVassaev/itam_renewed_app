import { useState } from 'react';
import { RotateCw, ArrowRight } from 'lucide-react';
import type { EventItem } from '../types';

interface EventCardProps {
  event: EventItem;
  onOpenDetails: (eventId: string) => void;
}

export function EventCard({ event, onOpenDetails }: EventCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  return (
    <div className="rounded-2xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 shadow-sm">
      {/* ВЕРХНЯЯ ОБЛАСТЬ: Картинка <-> Краткое описание (переворот по клику) */}
      <div
        onClick={() => setIsFlipped(!isFlipped)}
        className="relative h-44 w-full cursor-pointer overflow-hidden rounded-xl bg-gray-100 dark:bg-zinc-800"
      >
        {!isFlipped ? (
          <>
            <img
              src={event.image_url || 'https://placehold.co'}
              alt={event.title}
              className="h-full w-full object-cover"
            />
            {/* Подсказка-кнопка переворота в правом верхнем углу */}
            <div className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 text-white shadow">
              <RotateCw size={16} />
            </div>
          </>
        ) : (
          /* ОБРАТНАЯ СТОРОНА КАРТОЧКИ */
          <div className="flex h-full w-full flex-col justify-between bg-violet-50 dark:bg-zinc-800 p-3.5 text-sm">
            <div>
              <div className="mb-1 text-xs font-semibold text-violet-600 dark:text-violet-400">
                {event.university} • {event.organizer}
              </div>
              <p className="line-clamp-4 text-gray-700 dark:text-gray-200">
                {event.short_description || event.description}
              </p>
            </div>
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>📍 {event.location}</span>
              <span className="font-medium text-violet-600">Нажмите, чтобы вернуть ↻</span>
            </div>
          </div>
        )}
      </div>

      {/* НИЖНЯЯ ОБЛАСТЬ: Хэштеги + Название + Кнопка перехода */}
      <div
        onClick={() => onOpenDetails(event.id)}
        className="mt-3 cursor-pointer"
      >
        {/* Хэштеги */}
        <div className="mb-2 flex flex-wrap gap-1.5">
          {(event.tags || []).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-violet-100 dark:bg-violet-900/40 px-2.5 py-0.5 text-xs font-medium text-violet-700 dark:text-violet-300"
            >
              #{tag}
            </span>
          ))}
        </div>

        {/* Заголовок и стрелка */}
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white leading-tight">
            {event.title}
          </h3>
          <button
            type="button"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white"
          >
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
