import { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  Hash,
  Image as ImageIcon,
  Link2,
  Plus,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { getFilterOptions } from '../api/events';
import { proposeEvent, type DraftScheduleItem } from '../api/moderation';
import { supabase } from '../api/supabase';
import { initTelegramUser } from '../api/users';
import type { DurationType, EventType, UserProfile } from '../types';

interface EventRequestPageProps {
  onBack?: () => void;
  onSuccess?: () => void;
}

export function EventRequestPage({ onBack, onSuccess }: EventRequestPageProps) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [message, setMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Основные поля
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [applicantComment, setApplicantComment] = useState('');
  const [eventType, setEventType] = useState<EventType>('hackathon');
  const [university, setUniversity] = useState('НИТУ МИСИС');
  const [organizer, setOrganizer] = useState('');
  const [startDate, setStartDate] = useState('');
  const [location, setLocation] = useState('');

  // Картинка: файл или ссылка
  const [imageMode, setImageMode] = useState<'file' | 'url'>('file');
  const [imageUrl, setImageUrl] = useState('');

  // Хештеги (выбор из существующих + ввод новых)
  const [existingTags, setExistingTags] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState('');

  // Галочка перезачёта (true / false)
  const [isCreditable, setIsCreditable] = useState(false);

  // Редактор занятий (расписания)
  const [schedules, setSchedules] = useState<DraftScheduleItem[]>([]);
  const [schedDate, setSchedDate] = useState('');
  const [schedTime, setSchedTime] = useState('');
  const [schedComment, setSchedComment] = useState('');

  useEffect(() => {
    async function init() {
      const [profile, options] = await Promise.all([
        initTelegramUser(),
        getFilterOptions(),
      ]);
      setUser(profile);
      if (profile?.university) {
        setUniversity(profile.university);
      }
      setExistingTags(options.tags);
      setLoadingUser(false);
    }
    init();
  }, []);

  /* ===== ЗАГРУЗКА КАРТИНКИ ФАЙЛОМ ===== */
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImg(true);
    try {
      const ext = file.name.split('.').pop() || 'png';
      const filePath = `covers/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('event-covers')
        .upload(filePath, file, { upsert: true });

      if (!uploadError) {
        const { data } = supabase.storage
          .from('event-covers')
          .getPublicUrl(filePath);
        if (data?.publicUrl) {
          setImageUrl(data.publicUrl);
          setUploadingImg(false);
          return;
        }
      }

      // Fallback: если Storage не настроен, конвертируем в DataURL
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImageUrl(reader.result);
        }
        setUploadingImg(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setUploadingImg(false);
    }
  };

  /* ===== ХЕШТЕГИ ===== */
  const toggleExistingTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomTag = () => {
    const clean = customTagInput.replace(/^#/, '').trim();
    if (!clean) return;
    if (!selectedTags.includes(clean)) {
      setSelectedTags((prev) => [...prev, clean]);
    }
    setCustomTagInput('');
  };

  /* ===== РЕДАКТОР ЗАНЯТИЙ ===== */
  const handleAddSchedule = () => {
    if (!schedDate || !schedTime.trim()) return;
    setSchedules((prev) =>
      [
        ...prev,
        {
          session_date: schedDate,
          time_range: schedTime.trim(),
          comment: schedComment.trim() || undefined,
        },
      ].sort((a, b) => a.session_date.localeCompare(b.session_date))
    );
    setSchedDate('');
    setSchedTime('');
    setSchedComment('');
  };

  const handleRemoveSchedule = (idx: number) => {
    setSchedules((prev) => prev.filter((_, i) => i !== idx));
  };

  /* ===== ОТПРАВКА ЗАЯВКИ ===== */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setMessage({
        type: 'error',
        text: 'Не удалось определить пользователя. Перезапустите Mini App.',
      });
      return;
    }

    if (!title.trim() || !description.trim() || !organizer.trim() || !location.trim()) {
      setMessage({
        type: 'error',
        text: 'Заполните обязательные поля: название, описание, организатор и место.',
      });
      return;
    }

    // Если дата старта не указана вручную, берём дату первого занятия или текущую
    const resolvedStartDate =
      startDate ||
      (schedules.length > 0
        ? `${schedules[0].session_date}T10:00`
        : new Date().toISOString().slice(0, 16));

    const resolvedDuration: DurationType =
      schedules.length > 1 ? 'multi_day' : 'one_day';

    setSubmitting(true);
    setMessage(null);

    const created = await proposeEvent({
      title: title.trim(),
      description: description.trim(),
      image_url: imageUrl.trim() || undefined,
      event_type: eventType,
      university: university.trim() || 'НИТУ МИСИС',
      organizer: organizer.trim(),
      duration_type: resolvedDuration,
      tags: selectedTags,
      start_date: resolvedStartDate,
      location: location.trim(),
      created_by: user.id,
      is_creditable: isCreditable,
      applicant_comment: applicantComment.trim() || undefined,
      schedules,
    });

    setSubmitting(false);

    if (created) {
      setMessage({
        type: 'success',
        text: 'Заявка отправлена модераторам! После проверки мероприятие появится в ленте.',
      });
      setTitle('');
      setDescription('');
      setApplicantComment('');
      setImageUrl('');
      setSelectedTags([]);
      setIsCreditable(false);
      setSchedules([]);
      onSuccess?.();
    } else {
      setMessage({
        type: 'error',
        text: 'Ошибка при отправке заявки. Проверьте подключение и SQL-поля.',
      });
    }
  };

  if (loadingUser) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-400">
        Загрузка...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 pt-3 pb-24 text-gray-900 dark:bg-zinc-950 dark:text-white">
      <header className="mb-4">
        <h1 className="text-2xl font-extrabold">Заявка на мероприятие</h1>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Заполните карточку события — модератор проверит её и опубликует в ленте
        </p>
      </header>

      {message && (
        <div
          className={`mb-4 rounded-2xl px-4 py-3 text-xs font-medium ${
            message.type === 'success'
              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200'
              : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 1. Название и описание */}
        <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <label className="mb-1 block text-xs font-bold">
              Название мероприятия *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Интенсив по Frontend-разработке"
              className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold">
              Описание мероприятия *
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Программа, формат участия, для кого подойдёт..."
              className="w-full resize-none rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          {/* 2. Обложка: файл или ссылка */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-bold">
                <ImageIcon size={14} className="text-violet-600" />
                Обложка (картинка или ссылка)
              </label>
              <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => setImageMode('file')}
                  className={`rounded-md px-2 py-0.5 font-semibold ${
                    imageMode === 'file'
                      ? 'bg-white text-violet-700 shadow-2xs dark:bg-zinc-700 dark:text-white'
                      : 'text-gray-500'
                  }`}
                >
                  Файл
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode('url')}
                  className={`rounded-md px-2 py-0.5 font-semibold ${
                    imageMode === 'url'
                      ? 'bg-white text-violet-700 shadow-2xs dark:bg-zinc-700 dark:text-white'
                      : 'text-gray-500'
                  }`}
                >
                  Ссылка
                </button>
              </div>
            </div>

            {imageMode === 'file' ? (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 bg-slate-50 py-3 text-xs font-semibold text-gray-600 transition hover:border-violet-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-gray-300">
                <Upload size={15} className="text-violet-600" />
                <span>
                  {uploadingImg ? 'Загрузка...' : 'Выбрать изображение с устройства'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="relative">
                <Link2
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://example.com/banner.jpg"
                  className="w-full rounded-xl border border-gray-200 bg-slate-50 py-2.5 pl-8 pr-3 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
                />
              </div>
            )}

            {imageUrl && (
              <div className="relative mt-2 h-32 w-full overflow-hidden rounded-xl border border-gray-200 dark:border-zinc-700">
                <img
                  src={imageUrl}
                  alt="Предпросмотр"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white"
                >
                  <X size={13} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 3. Детали проведения */}
        <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold">Тип *</label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value as EventType)}
                className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3 py-2.5 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
              >
                <option value="hackathon">Хакатон</option>
                <option value="course">Курс</option>
                <option value="case_champ">Кейс-чемпионат</option>
                <option value="meetup">Митап</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Вуз *</label>
              <input
                type="text"
                required
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3 py-2.5 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold">Организатор *</label>
            <input
              type="text"
              required
              value={organizer}
              onChange={(e) => setOrganizer(e.target.value)}
              placeholder="Клуб, кафедра или компания"
              className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-bold">
                Дата и время старта
              </label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Место *</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Б-607 / Онлайн"
                className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3 py-2.5 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
              />
            </div>
          </div>

          {/* Квадратная галочка о перезачёте */}
          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 p-3 text-xs font-semibold dark:bg-zinc-800/70">
            <input
              type="checkbox"
              checked={isCreditable}
              onChange={(e) => setIsCreditable(e.target.checked)}
              className="h-4 w-4 rounded accent-violet-600"
            />
            <span>Возможен перезачёт дисциплины в МИСИС</span>
          </label>
        </div>

        {/* 4. Хештеги (выбор существующих + ввод новых) */}
        <div className="space-y-2.5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <label className="flex items-center gap-1.5 text-xs font-bold">
            <Hash size={14} className="text-violet-600" />
            Хештеги мероприятия
          </label>

          <div className="flex gap-2">
            <input
              type="text"
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomTag();
                }
              }}
              placeholder="Напишите свой тег (напр. Python)"
              className="flex-1 rounded-xl border border-gray-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
            />
            <button
              type="button"
              onClick={handleAddCustomTag}
              className="rounded-xl bg-violet-100 px-3 py-2 text-xs font-semibold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300"
            >
              Добавить
            </button>
          </div>

          {selectedTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleExistingTag(tag)}
                  className="flex items-center gap-1 rounded-full bg-violet-600 px-2.5 py-1 text-xs font-medium text-white"
                >
                  #{tag} <X size={12} />
                </button>
              ))}
            </div>
          )}

          {existingTags.length > 0 && (
            <div>
              <div className="mb-1.5 text-[11px] text-gray-400">
                Или выберите из существующих:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {existingTags
                  .filter((t) => !selectedTags.includes(t))
                  .map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleExistingTag(tag)}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-violet-100 hover:text-violet-700 dark:bg-zinc-800 dark:text-gray-300"
                    >
                      + #{tag}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* 5. Редактор занятий (план дней) */}
        <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Calendar size={14} className="text-emerald-600" />
            <span>План занятий (опционально)</span>
          </div>

          <div className="space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-zinc-800/70">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={schedDate}
                onChange={(e) => setSchedDate(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900"
              />
              <input
                type="text"
                value={schedTime}
                onChange={(e) => setSchedTime(e.target.value)}
                placeholder="Время (18:00 - 20:00)"
                className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900"
              />
            </div>
            <textarea
              rows={2}
              value={schedComment}
              onChange={(e) => setSchedComment(e.target.value)}
              placeholder="Комментарий к занятию (аудитория, тема дня...)"
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button
              type="button"
              onClick={handleAddSchedule}
              className="flex w-full items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Plus size={14} /> Добавить занятие в план
            </button>
          </div>

          {schedules.length > 0 && (
            <div className="space-y-2">
              {schedules.map((s, idx) => (
                <div
                  key={`${s.session_date}-${idx}`}
                  className="flex items-start justify-between gap-2 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-zinc-800/70"
                >
                  <div>
                    <div className="font-semibold">
                      {new Date(s.session_date).toLocaleDateString('ru-RU', {
                        day: 'numeric',
                        month: 'long',
                      })}{' '}
                      •{' '}
                      <span className="text-emerald-600">
                        <Clock size={11} className="inline" /> {s.time_range}
                      </span>
                    </div>
                    {s.comment && (
                      <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                        {s.comment}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveSchedule(idx)}
                    className="rounded-lg p-1 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 6. Комментарий от заявителя (только для модераторов) */}
        <div className="space-y-1.5 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
          <label className="block text-xs font-bold text-amber-900 dark:text-amber-300">
            Комментарий для модераторов (опционально)
          </label>
          <p className="text-[11px] text-amber-800/80 dark:text-amber-400/80">
            Не отображается в публичной карточке. Укажите здесь, кого назначить организатором (Telegram ID или @username) или за какую дисциплину возможен перезачёт.
          </p>
          <textarea
            rows={3}
            value={applicantComment}
            onChange={(e) => setApplicantComment(e.target.value)}
            placeholder="Например: Назначить организатором @ivan_ivanov. Перезачёт по предмету «Проектный практикум»."
            className="w-full resize-none rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-amber-500 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || uploadingImg}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-60"
        >
          <Send size={16} />
          {submitting ? 'Отправка заявки...' : 'Отправить заявку на модерацию'}
        </button>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="w-full py-2 text-xs font-medium text-gray-500 hover:text-gray-700"
          >
            Отмена
          </button>
        )}
      </form>
    </div>
  );
}