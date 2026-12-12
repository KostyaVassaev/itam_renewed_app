import { supabase } from './supabase';
import type { RegistrationItem } from '../types';

/**
 * 1. Получение всех участников, ищущих команду (looking_for_team === true)
 * Если передать eventId — вернёт только анкеты на конкретный хакатон.
 * Если eventId не передавать — вернёт общий пул анкет (для вкладки «Команда» в нижнем меню).
 */
export async function getTeamSeekers(
  eventId?: string
): Promise<RegistrationItem[]> {
  let query = supabase
    .from('registrations')
    .select('*, users(*), events(*)')
    .eq('looking_for_team', true)
    .order('created_at', { ascending: false });

  if (eventId) {
    query = query.eq('event_id', eventId);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Ошибка при загрузке анкет TeamFinder:', error.message);
    return [];
  }

  return (data ?? []) as unknown as RegistrationItem[];
}

/**
 * 2. Опубликовать или обновить статус «Ищу команду» для пользователя на выбранном мероприятии
 */
export async function setLookingForTeam(
  userId: number,
  eventId: string,
  lookingForTeam: boolean,
  teamRoleNeeded?: string
): Promise<RegistrationItem | null> {
  const { data, error } = await supabase
    .from('registrations')
    .upsert(
      {
        user_id: userId,
        event_id: eventId,
        status: 'registered',
        looking_for_team: lookingForTeam,
        team_role_needed: lookingForTeam ? teamRoleNeeded?.trim() || null : null,
      },
      { onConflict: 'user_id,event_id' }
    )
    .select('*, users(*), events(*)')
    .single();

  if (error) {
    console.error('Ошибка при обновлении статуса TeamFinder:', error.message);
    return null;
  }

  return data as unknown as RegistrationItem;
}
