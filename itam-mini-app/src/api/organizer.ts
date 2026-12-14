import { supabase } from './supabase';
import type { EventItem, UserProfile } from '../types';

export interface HomeworkDetail {
  id: string;
  event_id: string;
  title: string;
  description: string | null;
  attachment_url: string | null;
  deadline: string;
  created_by: number | null;
  created_at: string;
  events?: EventItem;
}

export interface SubmissionDetail {
  id: string;
  homework_id: string;
  user_id: number;
  status: 'done' | 'in_review' | 'todo';
  answer_text: string | null;
  answer_url: string | null;
  updated_at: string;
  users?: UserProfile;
}

/**
 * 1. Получить мероприятия, на которые пользователь добавлен через event_organizers
 */
export async function getOrganizerEvents(userId: number): Promise<EventItem[]> {
  const { data, error } = await supabase
    .from('event_organizers')
    .select('events(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Ошибка при загрузке мероприятий организатора:', error.message);
    return [];
  }

  return (data ?? [])
    .map((row: unknown) => (row as { events: EventItem | null }).events)
    .filter((ev): ev is EventItem => Boolean(ev));
}

/**
 * 2. Получить список всех заданий конкретного мероприятия
 */
export async function getEventHomeworks(eventId: string): Promise<HomeworkDetail[]> {
  const { data, error } = await supabase
    .from('course_homeworks')
    .select('*')
    .eq('event_id', eventId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Ошибка при загрузке заданий:', error.message);
    return [];
  }
  return (data ?? []) as unknown as HomeworkDetail[];
}

/**
 * 3. Добавить новое задание к мероприятию
 */
export async function createEventHomework(payload: {
  eventId: string;
  title: string;
  description?: string;
  attachmentUrl?: string;
  deadline?: string;
  createdBy?: number;
}): Promise<HomeworkDetail | null> {
  const { data, error } = await supabase
    .from('course_homeworks')
    .insert([
      {
        event_id: payload.eventId,
        title: payload.title.trim(),
        description: payload.description?.trim() || null,
        attachment_url: payload.attachmentUrl?.trim() || null,
        deadline: payload.deadline?.trim() || 'Без дедлайна',
        created_by: payload.createdBy ?? null,
      },
    ])
    .select()
    .single();

  if (error) {
    console.error('Ошибка при создании задания:', error.message);
    return null;
  }
  return data as unknown as HomeworkDetail;
}

/**
 * 4. Получить полную информацию об одном задании по ID
 */
export async function getHomeworkById(
  homeworkId: string
): Promise<HomeworkDetail | null> {
  const { data, error } = await supabase
    .from('course_homeworks')
    .select('*, events(*)')
    .eq('id', homeworkId)
    .maybeSingle();

  if (error) {
    console.error('Ошибка при загрузке задания:', error.message);
    return null;
  }
  return data as unknown as HomeworkDetail | null;
}

/**
 * 5. Получить ответ текущего студента по заданию
 */
export async function getMyHomeworkSubmission(
  homeworkId: string,
  userId: number
): Promise<SubmissionDetail | null> {
  const { data, error } = await supabase
    .from('homework_submissions')
    .select('*')
    .eq('homework_id', homeworkId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) return null;
  return data as unknown as SubmissionDetail | null;
}

/**
 * 6. Отправить решение студента (ставит статус 'in_review')
 */
export async function submitHomeworkAnswer(
  homeworkId: string,
  userId: number,
  answerText: string,
  answerUrl: string
): Promise<SubmissionDetail | null> {
  const { data, error } = await supabase
    .from('homework_submissions')
    .upsert(
      {
        homework_id: homeworkId,
        user_id: userId,
        status: 'in_review',
        answer_text: answerText.trim() || null,
        answer_url: answerUrl.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'homework_id,user_id' }
    )
    .select()
    .single();

  if (error) {
    console.error('Ошибка при отправке ответа:', error.message);
    return null;
  }
  return data as unknown as SubmissionDetail;
}

/**
 * 7. Для организатора: получить все сданные работы студентов по заданию
 */
export async function getHomeworkSubmissionsList(
  homeworkId: string
): Promise<SubmissionDetail[]> {
  const { data, error } = await supabase
    .from('homework_submissions')
    .select('*, users(*)')
    .eq('homework_id', homeworkId)
    .order('updated_at', { ascending: false });

  if (error) return [];
  return (data ?? []) as unknown as SubmissionDetail[];
}

/**
 * 8. Для организатора: оценить работу ('done' или вернуть на доработку 'todo')
 */
export async function reviewHomeworkSubmission(
  submissionId: string,
  status: 'done' | 'todo'
): Promise<boolean> {
  const { error } = await supabase
    .from('homework_submissions')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', submissionId);

  return !error;
}

export async function getEventRegistrationsStats(eventId: string): Promise<{
  total: number;
  checkedIn: number;
  participants: { user_id: number; status: string; users?: UserProfile }[];
}> {
  const { data, error } = await supabase
    .from('registrations')
    .select('user_id, status, users(*)')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false });

  if (error || !data) return { total: 0, checkedIn: 0, participants: [] };

  const list = data as unknown as {
    user_id: number;
    status: string;
    users?: UserProfile;
  }[];

  return {
    total: list.length,
    checkedIn: list.filter((r) => r.status === 'checked_in').length,
    participants: list,
  };
}