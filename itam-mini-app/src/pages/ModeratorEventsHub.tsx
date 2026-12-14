import { useEffect, useState } from 'react';
import { ClipboardList, PlusCircle } from 'lucide-react';
import { getPendingEventsCount } from '../api/moderation';

interface ModeratorEventsHubProps {
  onOpenApplications: () => void;
  onOpenCreateEvent: () => void;
}

export function ModeratorEventsHub({
  onOpenApplications,
  onOpenCreateEvent,
}: ModeratorEventsHubProps) {
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    getPendingEventsCount().then(setPendingCount);
  }, []);

  return (
    <div className="space-y-4 px-4 pt-3 pb-24">
      <header>
        <h1 className="text-2xl font-extrabold">Мероприятия</h1>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Проверка входящих заявок и публикация новых событий
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3">
        <button
          type="button"
          onClick={onOpenApplications}
          className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:border-violet-400 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
              <ClipboardList size={24} />
            </div>
            <div>
              <div className="text-base font-bold">Заявки</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Редактирование и одобрение предложенных ивентов
              </div>
            </div>
          </div>

          {pendingCount > 0 && (
            <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenCreateEvent}
          className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:border-violet-400 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
              <PlusCircle size={24} />
            </div>
            <div>
              <div className="text-base font-bold">Создать мероприятие</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Опубликовать курс, хакатон или митап напрямую
              </div>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}