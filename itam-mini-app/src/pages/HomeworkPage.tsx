import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  Clock,
  ExternalLink,
  Link2,
  Send,
} from 'lucide-react';
import {
  getHomeworkById,
  getHomeworkSubmissionsList,
  getMyHomeworkSubmission,
  reviewHomeworkSubmission,
  submitHomeworkAnswer,
  type HomeworkDetail,
  type SubmissionDetail,
} from '../api/organizer';
import type { UserProfile } from '../types';

interface HomeworkPageProps {
  homeworkId: string;
  currentUser: UserProfile | null;
  onBack: () => void;
}

/** Превращает любые URL (http/https) в тексте в кликабельные ссылки */
function renderTextWithLinks(text: string) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, idx) => {
    if (part.match(urlRegex)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all font-medium text-violet-600 underline hover:text-violet-700 dark:text-violet-400"
        >
          {part}
        </a>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function HomeworkPage({
  homeworkId,
  currentUser,
  onBack,
}: HomeworkPageProps) {
  const [homework, setHomework] = useState<HomeworkDetail | null>(null);
  const [mySubmission, setMySubmission] = useState<SubmissionDetail | null>(null);
  const [allSubmissions, setAllSubmissions] = useState<SubmissionDetail[]>([]);
  const [answerText, setAnswerText] = useState('');
  const [answerUrl, setAnswerUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const isOrganizer = currentUser?.role === 'organizator';

  useEffect(() => {
    async function load() {
      setLoading(true);
      const hwData = await getHomeworkById(homeworkId);
      setHomework(hwData);

      if (hwData && currentUser) {
        if (currentUser.role === 'organizator') {
          const list = await getHomeworkSubmissionsList(homeworkId);
          setAllSubmissions(list);
        } else {
          const sub = await getMyHomeworkSubmission(homeworkId, currentUser.id);
          setMySubmission(sub);
          if (sub) {
            setAnswerText(sub.answer_text ?? '');
            setAnswerUrl(sub.answer_url ?? '');
          }
        }
      }
      setLoading(false);
    }
    load();
  }, [homeworkId, currentUser]);

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !homework) return;
    if (!answerText.trim() && !answerUrl.trim()) return;

    setSubmitting(true);
    const updated = await submitHomeworkAnswer(
      homework.id,
      currentUser.id,
      answerText,
      answerUrl
    );
    setSubmitting(false);
    if (updated) {
      setMySubmission(updated);
    }
  };

  const handleApprove = async (subId: string) => {
    const ok = await reviewHomeworkSubmission(subId, 'done');
    if (ok) {
      setAllSubmissions((prev) =>
        prev.map((s) => (s.id === subId ? { ...s, status: 'done' } : s))
      );
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-gray-400">
        Загрузка задания...
      </div>
    );
  }

  if (!homework) {
    return (
      <div className="p-4">
        <button
          type="button"
          onClick={onBack}
          className="mb-4 flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold shadow-sm dark:bg-zinc-900"
        >
          <ChevronLeft size={16} /> Назад
        </button>
        <div className="rounded-2xl bg-white p-6 text-center text-sm text-gray-500 dark:bg-zinc-900">
          Задание не найдено.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-gray-900 dark:bg-zinc-950 dark:text-white">
      {/* Верхняя панель с кнопкой «Назад» */}
      <div className="sticky top-0 z-20 flex items-center justify-between bg-slate-50/90 px-4 py-3 backdrop-blur dark:bg-zinc-950/90">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold shadow-sm dark:bg-zinc-900"
        >
          <ChevronLeft size={16} /> Назад
        </button>
        <span className="flex items-center gap-1 text-xs font-medium text-gray-500">
          <Clock size={13} /> {homework.deadline}
        </span>
      </div>

      <div className="space-y-4 px-4">
        {/* Карточка задания */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          {homework.events && (
            <div className="text-xs font-semibold text-violet-600">
              {homework.events.title}
            </div>
          )}
          <h1 className="mt-1 text-xl font-extrabold">{homework.title}</h1>

          {homework.description ? (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              {renderTextWithLinks(homework.description)}
            </p>
          ) : (
            <p className="mt-3 text-xs text-gray-400">
              Подробное описание не указано.
            </p>
          )}

          {homework.attachment_url && (
            <a
              href={homework.attachment_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex items-center justify-between rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300"
            >
              <span className="flex items-center gap-2 truncate">
                <Link2 size={15} className="shrink-0" />
                <span className="truncate">{homework.attachment_url}</span>
              </span>
              <ExternalLink size={14} className="ml-2 shrink-0" />
            </a>
          )}
        </div>

        {/* БЛОК ДЛЯ СТУДЕНТА: отправка решения */}
        {!isOrganizer && (
          <form
            onSubmit={handleSubmitAnswer}
            className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Ваш ответ</h2>
              {mySubmission && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    mySubmission.status === 'done'
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                  }`}
                >
                  {mySubmission.status === 'done' ? 'Сдано' : 'На проверке'}
                </span>
              )}
            </div>

            <textarea
              rows={3}
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="Комментарий к решению или текстовый ответ..."
              className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
            />

            <input
              type="url"
              value={answerUrl}
              onChange={(e) => setAnswerUrl(e.target.value)}
              placeholder="Ссылка на GitHub / Google Drive / Figma (https://...)"
              className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
            />

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 py-2.5 text-xs font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50"
            >
              <Send size={14} />
              {submitting
                ? 'Отправка...'
                : mySubmission
                ? 'Обновить ответ'
                : 'Отправить на проверку'}
            </button>
          </form>
        )}

        {/* БЛОК ДЛЯ ОРГАНИЗАТОРА: проверка работ студентов */}
        {isOrganizer && (
          <div className="space-y-2.5">
            <h2 className="text-sm font-bold">
              Ответы участников ({allSubmissions.length})
            </h2>
            {allSubmissions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 p-5 text-center text-xs text-gray-500 dark:border-zinc-700">
                Пока никто не отправил решение.
              </div>
            ) : (
              allSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-bold">
                      {sub.users?.display_name ||
                        sub.users?.first_name ||
                        `Студент #${sub.user_id}`}
                    </div>
                    {sub.status === 'done' ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                        <CheckCircle2 size={14} /> Принято
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleApprove(sub.id)}
                        className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white"
                      >
                        Принять
                      </button>
                    )}
                  </div>
                  {sub.answer_text && (
                    <p className="mt-2 text-xs text-gray-700 dark:text-gray-300">
                      {renderTextWithLinks(sub.answer_text)}
                    </p>
                  )}
                  {sub.answer_url && (
                    <a
                      href={sub.answer_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-violet-600 underline"
                    >
                      Открыть прикреплённую ссылку <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}