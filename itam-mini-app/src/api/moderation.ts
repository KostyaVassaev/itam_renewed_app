import { supabase } from './supabase';
import type { EventItem, EventType, DurationType } from '../types';

/** Данные, которые заполняет организатор во внешней форме */
export interface ProposeEventPayload {
  title: string;
  description: string;
  event_type: EventType;
  university: string;
  organizer: string;
  duration_type: DurationType;
  tags: string[];
  start_date: string; // ISO-строка (например, "2026-09-01T10:00")
  location: string;
}

/**
 * Создаёт внешнее мероприятие со статусом 'pending'.
 * Организатор из другого вуза заполняет форму, событие попадает на модерацию.
 * @param payload - данные формы
 * @param userId - ID текущего пользователя (created_by)
 * @returns созданное мероприятие или null при ошибке
 */
export async function proposeExternalEvent(
  payload: ProposeEventPayload,
  userId: number,
): Promise<EventItem | null> {
  const { data, error } = await supabase
    .from('events')
    .insert([
      {
        ...payload,
        status: 'pending', // ключевое требование: событие ждёт проверки
        created_by: userId,
      },
    ])
    .select()
    .single();

  if (error) {
    console.error('Ошибка при отправке мероприятия на модерацию:', error.message);
    return null;
  }

  return data as EventItem;
}

/**
 * (Опционально) Получение всех мероприятий, ожидающих модерации.
 * Может пригодиться на странице модератора.
 */
export async function getPendingEvents(): Promise<EventItem[]> {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Ошибка при загрузке мероприятий на модерации:', error.message);
    return [];
  }

  return (data ?? []) as EventItem[];
}