import { MapPin, Calendar, CheckCircle2 } from 'lucide-react';
import type { RegistrationItem } from '../types';

interface ActivityCardProps {
  registration: RegistrationItem;
  onCheckIn: (eventId: string) => void;
}

export function ActivityCard({ registration, onCheckIn }: ActivityCardProps) {
  const event = registration.events;
  if (!event) return null;

  const isCheckedIn = registration.status === 'checked_in';

  return (
    <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-gray-900 dark:text-zinc-100">
            {event.title}
          </h3>
          <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">
            {event.university} • {event.organizer}
          </p>
        </div>
        {isCheckedIn ? (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-green-100 dark:bg-green-900/30 px-2.5 py-1 text-xs font-medium text-green-700 dark:text-green-400">
            <CheckCircle2 size={14} />
            Вы здесь
          </span>
        ) : (
          <button
            onClick={() => onCheckIn(event.id)}
            className="shrink-0 rounded-full bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-700 active:scale-95"
          >
            Я на месте
          </button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1">
          <Calendar size={14} />
          {new Date(event.start_date).toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'short',
          })}
        </span>
        <span className="inline-flex items-center gap-1">
          <MapPin size={14} />
          {event.location}
        </span>
      </div>
    </div>
  );
}