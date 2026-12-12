import { useEffect, useState } from 'react';
import { ChevronLeft, Send } from 'lucide-react';
<<<<<<< HEAD
import { proposeExternalEvent } from '../api/moderation';
=======
import { proposeEvent } from '../api/moderation';
>>>>>>> 96af4d0e1b39eee37c8c2a89b49f8b558e0ec1f5
import { initTelegramUser } from '../api/users';
import type { EventType, DurationType, UserProfile } from '../types';

interface ProposeEventPageProps {
  /** Колбэк для возврата назад (например, на ленту) */
  onBack?: () => void;
  /** Колбэк после успешной отправки (например, показать тост) */
  onSuccess?: () => void;
}

export function ProposeEventPage({ onBack, onSuccess }: ProposeEventPageProps) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Поля формы
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventType, setEventType] = useState<EventType>('hackathon');
  const [university, setUniversity] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [durationType, setDurationType] = useState<DurationType>('one_day');
  const [tagsInput, setTagsInput] = useState('');
  const [startDate, setStartDate] = useState('');
  const [location, setLocation] = useState('');

  useEffect(() => {
    async function loadUser() {
      const profile = await initTelegramUser();
      setUser(profile);
      if (profile?.university) {
        // Предзаполняем вуз, если он уже указан в профиле
        setUniversity(profile.university);
      }
      setLoadingUser(false);
    }
    loadUser();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setMessage({ type: 'error', text: 'Не удалось определить пользователя. Попробуйте перезайти в приложение.' });
      return;
    }

    // Простейшая валидация
    if (!title.trim() || !description.trim() || !university.trim() || !organizer.trim() || !startDate || !location.trim()) {
      setMessage({ type: 'error', text: 'Заполните все обязательные поля.' });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

<<<<<<< HEAD
    const created = await proposeExternalEvent(
      {
        title: title.trim(),
        description: description.trim(),
        event_type: eventType,
        university: university.trim(),
        organizer: organizer.trim(),
        duration_type: durationType,
        tags,
        start_date: startDate,
        location: location.trim(),
      },
      user.id,
    );
=======
    const created = await proposeEvent({
      title: title.trim(),
      description: description.trim(),
      event_type: eventType,
      university: university.trim(),
      organizer: organizer.trim(),
      duration_type: durationType,
      tags,
      start_date: startDate,
      location: location.trim(),
      created_by: user.id,
    });
>>>>>>> 96af4d0e1b39eee37c8c2a89b49f8b558e0ec1f5

    setSubmitting(false);

    if (created) {
      setMessage({ type: 'success', text: 'Мероприятие отправлено на модерацию!' });
      // Очищаем форму
      setTitle('');
      setDescription('');
      setEventType('hackathon');
      setUniversity(user.university ?? '');
      setOrganizer('');
      setDurationType('one_day');
      setTagsInput('');
      setStartDate('');
      setLocation('');
      onSuccess?.();
    } else {
      setMessage({ type: 'error', text: 'Не удалось отправить мероприятие. Попробуйте ещё раз.' });
    }
  }

  if (loadingUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-zinc-950">
        <p className="text-sm text-gray-500 dark:text-gray-400">Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24 dark:bg-zinc-950">
      {/* Шапка */}
      <div className="flex items-center gap-3 px-4 pt-6 pb-4">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="rounded-full p-2 hover:bg-gray-200 dark:hover:bg-zinc-800"
            aria-label="Назад"
          >
            <ChevronLeft className="h-5 w-5 text-gray-700 dark:text-gray-200" />
          </button>
        )}
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Предложить мероприятие
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Для организаторов из других вузов и партнёров
          </p>
        </div>
      </div>

      {/* Сообщение об успехе/ошибке */}
      {message && (
        <div
          className={`mx-4 mb-4 rounded-2xl px-4 py-3 text-sm ${
            message.type === 'success'
              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200'
              : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 px-4">
        {/* Название */}
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Название мероприятия *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например, Хакатон по AI"
            className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
            required
          />
        </div>

        {/* Описание */}
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Описание *
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Расскажите о мероприятии, его целях и программе"
            className="w-full resize-none rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
            required
          />
        </div>

        {/* Тип мероприятия и длительность — в ряд */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Тип *
            </label>
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value as EventType)}
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
            >
              <option value="hackathon">Хакатон</option>
              <option value="course">Курс</option>
              <option value="case_champ">Кейс-чемпионат</option>
              <option value="meetup">Митап</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Длительность *
            </label>
            <select
              value={durationType}
              onChange={(e) => setDurationType(e.target.value as DurationType)}
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
            >
              <option value="one_day">Один день</option>
              <option value="multi_day">Несколько дней</option>
            </select>
          </div>
        </div>

        {/* Вуз и организатор */}
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Вуз *
          </label>
          <input
            type="text"
            value={university}
            onChange={(e) => setUniversity(e.target.value)}
            placeholder="Например, МГТУ им. Баумана"
            className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Организатор *
          </label>
          <input
            type="text"
            value={organizer}
            onChange={(e) => setOrganizer(e.target.value)}
            placeholder="Название организации или команды"
            className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
            required
          />
        </div>

        {/* Дата и место */}
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Дата и время начала *
          </label>
          <input
            type="datetime-local"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Место проведения *
          </label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Адрес или онлайн-платформа"
            className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
            required
          />
        </div>

        {/* Теги */}
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
            Теги (через запятую)
          </label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="AI, ML, Web, Mobile"
            className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
          />
        </div>

        {/* Кнопка отправки */}
        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 py-3.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {submitting ? 'Отправка...' : 'Отправить на модерацию'}
        </button>
      </form>
    </div>
  );
}