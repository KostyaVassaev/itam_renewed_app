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

export interface EventScheduleItem {
  id: string;
  event_id: string;
  session_date: string; // YYYY-MM-DD
  time_range: string;   // например "18:00 - 20:00"
  comment: string | null;
  created_at: string;
  isCheckedIn?: boolean;
}

export interface ScheduleSessionDetail extends EventScheduleItem {
  events?: EventItem;
}

export async function getScheduleById(
  scheduleId: string,
  userId?: number
): Promise<ScheduleSessionDetail | null> {
  const { data, error } = await supabase
    .from('event_schedules')
    .select('*, events(*)')
    .eq('id', scheduleId)
    .maybeSingle();

  if (error || !data) {
    console.error('Ошибка при загрузке занятия:', error?.message);
    return null;
  }

  const session = data as unknown as ScheduleSessionDetail;

  if (userId) {
    const { data: checkin } = await supabase
      .from('schedule_checkins')
      .select('id')
      .eq('schedule_id', scheduleId)
      .eq('user_id', userId)
      .maybeSingle();

    session.isCheckedIn = Boolean(checkin);
  }

  return session;
}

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

export async function updateEventHomework(
  homeworkId: string,
  payload: {
    title: string;
    description?: string;
    attachmentUrl?: string;
    deadline?: string;
  }
): Promise<HomeworkDetail | null> {
  const { data, error } = await supabase
    .from('course_homeworks')
    .update({
      title: payload.title.trim(),
      description: payload.description?.trim() || null,
      attachment_url: payload.attachmentUrl?.trim() || null,
      deadline: payload.deadline?.trim() || 'Без дедлайна',
    })
    .eq('id', homeworkId)
    .select()
    .single();

  if (error) {
    console.error('Ошибка при обновлении задания:', error.message);
    return null;
  }
  return data as unknown as HomeworkDetail;
}

export async function deleteEventHomework(homeworkId: string): Promise<boolean> {
  const { error } = await supabase
    .from('course_homeworks')
    .delete()
    .eq('id', homeworkId);

  if (error) {
    console.error('Ошибка при удалении задания:', error.message);
    return false;
  }
  return true;
}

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

/* ================= ПЛАН ЗАНЯТИЙ И ЧЕКИН ПО ДНЯМ ================= */

export async function getEventSchedules(
  eventId: string,
  userId?: number
): Promise<EventScheduleItem[]> {
  const { data, error } = await supabase
    .from('event_schedules')
    .select('*')
    .eq('event_id', eventId)
    .order('session_date', { ascending: true });

  if (error || !data) return [];

  const schedules = data as unknown as EventScheduleItem[];

  if (!userId || schedules.length === 0) {
    return schedules;
  }

  const scheduleIds = schedules.map((s) => s.id);
  const { data: checkins } = await supabase
    .from('schedule_checkins')
    .select('schedule_id')
    .eq('user_id', userId)
    .in('schedule_id', scheduleIds);

  const checkedSet = new Set((checkins ?? []).map((c) => c.schedule_id));

  return schedules.map((s) => ({
    ...s,
    isCheckedIn: checkedSet.has(s.id),
  }));
}

export async function createEventSchedule(payload: {
  eventId: string;
  sessionDate: string;
  timeRange: string;
  comment?: string;
}): Promise<EventScheduleItem | null> {
  const { data, error } = await supabase
    .from('event_schedules')
    .insert([
      {
        event_id: payload.eventId,
        session_date: payload.sessionDate,
        time_range: payload.timeRange.trim(),
        comment: payload.comment?.trim() || null,
      },
    ])
    .select()
    .single();

  if (error) {
    console.error('Ошибка при добавлении дня в расписание:', error.message);
    return null;
  }
  return data as unknown as EventScheduleItem;
}

export async function updateEventSchedule(
  scheduleId: string,
  payload: {
    sessionDate: string;
    timeRange: string;
    comment?: string;
  }
): Promise<EventScheduleItem | null> {
  const { data, error } = await supabase
    .from('event_schedules')
    .update({
      session_date: payload.sessionDate,
      time_range: payload.timeRange.trim(),
      comment: payload.comment?.trim() || null,
    })
    .eq('id', scheduleId)
    .select()
    .single();

  if (error) {
    console.error('Ошибка при обновлении дня расписания:', error.message);
    return null;
  }
  return data as unknown as EventScheduleItem;
}

export async function deleteEventSchedule(scheduleId: string): Promise<boolean> {
  const { error } = await supabase
    .from('event_schedules')
    .delete()
    .eq('id', scheduleId);

  return !error;
}

export async function checkInToScheduleSession(
  scheduleId: string,
  eventId: string,
  userId: number
): Promise<boolean> {
  const { error } = await supabase.from('schedule_checkins').upsert(
    {
      schedule_id: scheduleId,
      user_id: userId,
      checked_in_at: new Date().toISOString(),
    },
    { onConflict: 'schedule_id,user_id' }
  );

  if (error) {
    console.error('Ошибка при чекине на занятие:', error.message);
    return false;
  }

  // Также обновляем общий статус в registrations на checked_in
  await supabase
    .from('registrations')
    .update({ status: 'checked_in' })
    .eq('user_id', userId)
    .eq('event_id', eventId);

  return true;
}