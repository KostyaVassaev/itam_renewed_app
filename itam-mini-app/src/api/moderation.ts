import { supabase } from './supabase';
import type {
  EventItem,
  EventType,
  DurationType,
  ModerationStatus,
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

  // Если заявитель добавил расписание занятий — сохраняем в event_schedules
  if (payload.schedules && payload.schedules.length > 0) {
    const rows = payload.schedules.map((s) => ({
      event_id: createdEvent.id,
      session_date: s.session_date,
      time_range: s.time_range.trim(),
      comment: s.comment?.trim() || null,
    }));
    const { error: schedError } = await supabase
      .from('event_schedules')
      .insert(rows);
    if (schedError) {
      console.error('Ошибка при сохранении расписания заявки:', schedError.message);
    }
  }

  return createdEvent;
}

export async function getPendingEvents(): Promise<EventItem[]> {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Ошибка при загрузке новых заявок:', error.message);
    return [];
  }
  return (data ?? []) as EventItem[];
}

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