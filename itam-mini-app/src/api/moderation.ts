import { supabase } from './supabase';
import type {
  DurationType,
  EventItem,
  EventType,
  ModerationStatus,
  UserProfile,
  UserRole,
} from '../types';

export interface DraftScheduleItem {
  session_date: string;
  time_range: string;
  comment?: string;
}

export interface ProposeEventPayload {
  title: string;
  description: string;
  short_description?: string;
  image_url?: string;
  event_type: EventType;
  university: string;
  organizer: string;
  duration_type: DurationType;
  tags: string[];
  start_date: string;
  location: string;
  created_by?: number;
  is_creditable?: boolean;
  applicant_comment?: string;
  schedules?: DraftScheduleItem[];
}

export interface PendingApplicationItem extends EventItem {
  users?: UserProfile | null;
}

/**
 * 1. Подача заявки на новое мероприятие
 */
export async function proposeEvent(
  payload: ProposeEventPayload
): Promise<EventItem | null> {
  const { data, error } = await supabase
    .from('events')
    .insert([
      {
        title: payload.title,
        description: payload.description,
        short_description: payload.short_description ?? null,
        image_url: payload.image_url ?? null,
        event_type: payload.event_type,
        university: payload.university,
        organizer: payload.organizer,
        duration_type: payload.duration_type,
        tags: payload.tags,
        start_date: payload.start_date,
        location: payload.location,
        created_by: payload.created_by ?? null,
        is_creditable: payload.is_creditable ?? false,
        applicant_comment: payload.applicant_comment?.trim() || null,
        status: 'pending',
      },
    ])
    .select()
    .single();

  if (error || !data) {
    console.error('Ошибка при отправке заявки на мероприятие:', error?.message);
    return null;
  }

  const createdEvent = data as EventItem;

  if (payload.schedules && payload.schedules.length > 0) {
    const rows = payload.schedules.map((s) => ({
      event_id: createdEvent.id,
      session_date: s.session_date,
      time_range: s.time_range.trim(),
      comment: s.comment?.trim() || null,
    }));
    await supabase.from('event_schedules').insert(rows);
  }

  return createdEvent;
}

/**
 * 2. Получение количества новых заявок (для бейджа у модератора)
 */
export async function getPendingEventsCount(): Promise<number> {
  const { count, error } = await supabase
    .from('events')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'pending');

  if (error) {
    console.error('Ошибка при подсчёте заявок:', error.message);
    return 0;
  }
  return count ?? 0;
}

/**
 * 3. Быстрое одобрение или отклонение заявки
 */
export async function moderateEvent(
  eventId: string,
  decision: Extract<ModerationStatus, 'approved' | 'rejected'>,
  teamSettings?: { is_team_enabled: boolean; max_team_size: number }
): Promise<EventItem | null> {
  const updatePayload: Partial<
    Pick<EventItem, 'status' | 'is_team_enabled' | 'max_team_size'>
  > = {
    status: decision,
    ...(teamSettings
      ? {
          is_team_enabled: teamSettings.is_team_enabled,
          max_team_size: teamSettings.max_team_size,
        }
      : {}),
  };

  const { data, error } = await supabase
    .from('events')
    .update(updatePayload)
    .eq('id', eventId)
    .select()
    .single();

  if (error) {
    console.error('Ошибка при обновлении статуса заявки:', error.message);
    return null;
  }
  return data as EventItem;
}

/**
 * 4. Получить все заявки (status === 'pending') вместе с данными автора (users)
 */
export async function getPendingApplicationsWithUsers(): Promise<
  PendingApplicationItem[]
> {
  const { data, error } = await supabase
    .from('events')
    .select('*, users:created_by(*)')
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Ошибка при загрузке заявок с авторами:', error.message);
    return [];
  }
  return (data ?? []) as unknown as PendingApplicationItem[];
}

/**
 * 5. Одобрить заявку с сохранением всех отредактированных полей и расписания
 */
export async function approveApplicationWithEdits(
  eventId: string,
  edits: {
    title: string;
    description: string;
    image_url?: string | null;
    tags: string[];
    is_creditable: boolean;
    is_team_enabled: boolean;
    max_team_size: number;
    schedules: DraftScheduleItem[];
  }
): Promise<boolean> {
  const duration_type: DurationType =
    edits.schedules.length > 1 ? 'multi_day' : 'one_day';

  const { error } = await supabase
    .from('events')
    .update({
      title: edits.title.trim(),
      description: edits.description.trim(),
      image_url: edits.image_url?.trim() || null,
      tags: edits.tags,
      is_creditable: edits.is_creditable,
      is_team_enabled: edits.is_team_enabled,
      max_team_size: edits.max_team_size,
      duration_type,
      status: 'approved',
    })
    .eq('id', eventId);

  if (error) {
    console.error('Ошибка при одобрении заявки:', error.message);
    return false;
  }

  await supabase.from('event_schedules').delete().eq('event_id', eventId);

  if (edits.schedules.length > 0) {
    const rows = edits.schedules.map((s) => ({
      event_id: eventId,
      session_date: s.session_date,
      time_range: s.time_range.trim(),
      comment: s.comment?.trim() || null,
    }));
    await supabase.from('event_schedules').insert(rows);
  }

  return true;
}

/**
 * 6. Поиск пользователей для вкладки «Выдача ролей»
 */
export async function searchUsersForRoles(
  queryText: string
): Promise<UserProfile[]> {
  let query = supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30);

  const clean = queryText.trim().replace(/^@/, '');
  if (clean) {
    if (/^\d+$/.test(clean)) {
      query = query.eq('id', Number(clean));
    } else {
      query = query.or(
        `username.ilike.%${clean}%,display_name.ilike.%${clean}%,first_name.ilike.%${clean}%`
      );
    }
  }

  const { data, error } = await query;
  if (error) return [];
  return (data ?? []) as unknown as UserProfile[];
}

/**
 * 7. Выдать или забрать роль у пользователя (обновляет available_roles в Supabase)
 */
export async function setUserAvailableRoles(
  userId: number,
  newAvailableRoles: UserRole[],
  currentActiveRole?: UserRole | null
): Promise<UserProfile | null> {
  const normalized: UserRole[] = Array.from(
    new Set<UserRole>(['student', ...newAvailableRoles])
  );
  const nextActive: UserRole =
    currentActiveRole && normalized.includes(currentActiveRole)
      ? currentActiveRole
      : 'student';

  const { data, error } = await supabase
    .from('users')
    .update({
      available_roles: normalized,
      role: nextActive,
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    console.error('Ошибка при обновлении ролей пользователя:', error.message);
    return null;
  }
  return data as unknown as UserProfile;
}