import { supabase } from './supabase';
import type { RegistrationItem, EventItem } from '../types';

export type HomeworkStatus = 'done' | 'in_review' | 'todo';

export interface CourseHomework {
  id: string;
  title: string;
  deadline: string;
  status: HomeworkStatus;
  isCustom?: boolean;
}

export interface UserCourseProgress {
  registrationId: string;
  course: EventItem;
  progressPercent: number;
  isCheckedIn: boolean;
  homeworks: CourseHomework[];
}

export async function registerForEvent(
  userId: number,
  eventId: string
): Promise<RegistrationItem | null> {
  const { data, error } = await supabase
    .from('registrations')
    .upsert(
      {
        user_id: userId,
        event_id: eventId,
        status: 'registered',
      },
      { onConflict: 'user_id,event_id' }
    )
    .select()
    .single();

  if (error) {
    console.error('Ошибка при записи на мероприятие:', error.message);
    return null;
  }

  return data as RegistrationItem;
}

export async function cancelRegistration(
  userId: number,
  eventId: string
): Promise<boolean> {
  const { error } = await supabase
    .from('registrations')
    .delete()
    .eq('user_id', userId)
    .eq('event_id', eventId);

  if (error) {
    console.error('Ошибка при отмене записи:', error.message);
    return false;
  }

  return true;
}

export async function getUserEventRegistration(
  userId: number,
  eventId: string
): Promise<RegistrationItem | null> {
  const { data, error } = await supabase
    .from('registrations')
    .select('*')
    .eq('user_id', userId)
    .eq('event_id', eventId)
    .maybeSingle();

  if (error) {
    console.error('Ошибка при проверке регистрации:', error.message);
    return null;
  }

  return data as RegistrationItem | null;
}

export async function checkInToEvent(
  userId: number,
  eventId: string
): Promise<RegistrationItem | null> {
  const { data, error } = await supabase
    .from('registrations')
    .update({ status: 'checked_in' })
    .eq('user_id', userId)
    .eq('event_id', eventId)
    .select()
    .single();

  if (error) {
    console.error('Ошибка при выполнении чекина:', error.message);
    return null;
  }

  return data as RegistrationItem;
}

export async function getMyRegistrations(
  userId: number
): Promise<RegistrationItem[]> {
  const { data, error } = await supabase
    .from('registrations')
    .select('*, events(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Ошибка при загрузке записей пользователя:', error.message);
    return [];
  }

  return (data ?? []) as unknown as RegistrationItem[];
}

function calcCourseProgress(
  homeworks: CourseHomework[],
  isCheckedIn: boolean
): number {
  if (homeworks.length === 0) return isCheckedIn ? 100 : 0;
  const points = homeworks.reduce((sum, hw) => {
    if (hw.status === 'done') return sum + 1;
    if (hw.status === 'in_review') return sum + 0.5;
    return sum;
  }, 0);
  return Math.round((points / homeworks.length) * 100);
}

export async function getMyCoursesWithHomeworks(
  userId: number
): Promise<UserCourseProgress[]> {
  const allRegs = await getMyRegistrations(userId);
  const courseRegs = allRegs.filter(
    (reg) => reg.events && reg.events.event_type === 'course'
  );

  if (courseRegs.length === 0) return [];

  const courseIds = courseRegs.map((reg) => reg.events!.id);

  const { data: dbHomeworks } = await supabase
    .from('course_homeworks')
    .select('*')
    .in('event_id', courseIds)
    .order('created_at', { ascending: true });

  const hwIds = (dbHomeworks ?? []).map((h) => h.id);
  const { data: submissions } =
    hwIds.length > 0
      ? await supabase
          .from('homework_submissions')
          .select('*')
          .eq('user_id', userId)
          .in('homework_id', hwIds)
      : { data: [] };

  const statusByHwId = new Map<string, HomeworkStatus>();
  for (const sub of submissions ?? []) {
    statusByHwId.set(sub.homework_id, sub.status);
  }

  return courseRegs.map((reg) => {
    const course = reg.events!;
    const isCheckedIn = reg.status === 'checked_in';
    const customForCourse = (dbHomeworks ?? []).filter(
      (h) => h.event_id === course.id
    );

    const homeworks: CourseHomework[] =
      customForCourse.length > 0
        ? customForCourse.map((h) => ({
            id: h.id,
            title: h.title,
            deadline: h.deadline,
            status: statusByHwId.get(h.id) ?? 'todo',
            isCustom: true,
          }))
        : [
            {
              id: `${reg.id}-hw-1`,
              title: 'Вводный тест и настройка окружения',
              deadline: 'Сдано',
              status: 'done',
            },
            {
              id: `${reg.id}-hw-2`,
              title: 'Практическое задание по теме занятия',
              deadline: isCheckedIn ? 'На проверке' : 'До 18 дек',
              status: isCheckedIn ? 'in_review' : 'todo',
            },
            {
              id: `${reg.id}-hw-3`,
              title: 'Итоговый мини-проект (для перезачёта)',
              deadline: 'До 25 дек',
              status: 'todo',
            },
          ];

    return {
      registrationId: reg.id,
      course,
      progressPercent: calcCourseProgress(homeworks, isCheckedIn),
      isCheckedIn,
      homeworks,
    };
  });
}

export async function addCourseHomework(
  eventId: string,
  title: string,
  deadline: string,
  createdBy?: number
): Promise<boolean> {
  const { error } = await supabase.from('course_homeworks').insert([
    {
      event_id: eventId,
      title: title.trim(),
      deadline: deadline.trim() || 'Без дедлайна',
      created_by: createdBy ?? null,
    },
  ]);

  if (error) {
    console.error('Ошибка при добавлении задания:', error.message);
    return false;
  }

  return true;
}

export async function updateHomeworkStatus(
  homeworkId: string,
  userId: number,
  status: HomeworkStatus
): Promise<boolean> {
  const { error } = await supabase.from('homework_submissions').upsert(
    {
      homework_id: homeworkId,
      user_id: userId,
      status,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'homework_id,user_id' }
  );

  if (error) {
    console.error('Ошибка при обновлении статуса задания:', error.message);
    return false;
  }

  return true;
}