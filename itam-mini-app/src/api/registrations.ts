import { supabase } from './supabase';
import type { RegistrationItem, EventItem } from '../types';

export interface CourseHomework {
  id: string;
  title: string;
  deadline: string;
  status: 'done' | 'in_review' | 'todo';
}

export interface UserCourseProgress {
  registrationId: string;
  course: EventItem;
  progressPercent: number;
  isCheckedIn: boolean;
  homeworks: CourseHomework[];
}

/**
 * 1. Запись на мероприятие или курс в 1 клик
 */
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

/**
 * 2. Отмена регистрации на мероприятие
 */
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

/**
 * 3. Проверка статуса записи текущего пользователя на конкретный ивент
 */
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

/**
 * 4. Упрощённый чекин («Я на месте») — меняет статус записи на 'checked_in'
 */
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

/**
 * 5. Получение всех записей пользователя (для вкладки «Моё») вместе с данными мероприятий
 */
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

/**
 * 6. Трекер курсов и домашних заданий (как в Moodle)
 * Фильтрует записи пользователя с типом 'course' и формирует список модулей/ДЗ
 */
export async function getMyCoursesWithHomeworks(
  userId: number
): Promise<UserCourseProgress[]> {
  const allRegs = await getMyRegistrations(userId);

  const courseRegs = allRegs.filter(
    (reg) => reg.events && reg.events.event_type === 'course'
  );

  return courseRegs.map((reg) => {
    const course = reg.events!;
    const isCheckedIn = reg.status === 'checked_in';

    // Формируем список заданий для курса: если студент уже сделал чекин на занятии — прогресс выше
    const homeworks: CourseHomework[] = [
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
      progressPercent: isCheckedIn ? 65 : 30,
      isCheckedIn,
      homeworks,
    };
  });
}