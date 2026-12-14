import { supabase } from './supabase';
import type {
  EventItem,
  RegistrationItem,
  TeamInvitationItem,
  TeamItem,
} from '../types';

export const TEAM_ROLE_CLASSES = [
  'Frontend',
  'Backend',
  'Fullstack',
  'ML',
  'Design',
  'Analytics',
  'Mobile',
  'PM',
] as const;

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

export async function getMyTeamEnabledEvents(
  userId: number
): Promise<EventItem[]> {
  const { data, error } = await supabase
    .from('registrations')
    .select('events(*)')
    .eq('user_id', userId);

  if (error) {
    console.error('Ошибка при загрузке записей пользователя:', error.message);
    return [];
  }

  return (data ?? [])
    .map((row: unknown) => (row as { events: EventItem | null }).events)
    .filter((ev): ev is EventItem => {
      if (!ev) return false;
      return (
        ev.is_team_enabled === true ||
        ev.event_type === 'hackathon' ||
        ev.event_type === 'case_champ'
      );
    });
}

export async function getTeamsByEvent(eventId: string): Promise<TeamItem[]> {
  const { data, error } = await supabase
    .from('teams')
    .select('*, events(*), team_members(*, users(*))')
    .eq('event_id', eventId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Ошибка при загрузке команд:', error.message);
    return [];
  }
  return (data ?? []) as unknown as TeamItem[];
}

export async function getUserTeamForEvent(
  userId: number,
  eventId: string
): Promise<TeamItem | null> {
  const teams = await getTeamsByEvent(eventId);
  return (
    teams.find(
      (t) =>
        t.captain_id === userId ||
        (t.team_members ?? []).some((m) => m.user_id === userId)
    ) ?? null
  );
}

export async function createTeam(payload: {
  eventId: string;
  name: string;
  description?: string;
  captainId: number;
  captainRole?: string;
  slotRoles: string[];
}): Promise<TeamItem | null> {
  const { data: team, error } = await supabase
    .from('teams')
    .insert([
      {
        event_id: payload.eventId,
        name: payload.name.trim(),
        description: payload.description?.trim() || null,
        captain_id: payload.captainId,
        slot_roles: payload.slotRoles,
      },
    ])
    .select()
    .single();

  if (error || !team) {
    console.error('Ошибка при создании команды:', error?.message);
    return null;
  }

  await supabase.from('team_members').insert([
    {
      team_id: team.id,
      user_id: payload.captainId,
      role_class: payload.captainRole || 'Капитан',
    },
  ]);

  await setLookingForTeam(payload.captainId, payload.eventId, false);
  return getUserTeamForEvent(payload.captainId, payload.eventId);
}

export async function joinTeamById(
  teamId: string,
  userId: number,
  eventId: string,
  roleClass?: string
): Promise<boolean> {
  const { error } = await supabase.from('team_members').upsert(
    {
      team_id: teamId,
      user_id: userId,
      role_class: roleClass || null,
    },
    { onConflict: 'team_id,user_id' }
  );

  if (error) {
    console.error('Ошибка при вступлении в команду:', error.message);
    return false;
  }

  await setLookingForTeam(userId, eventId, false);
  return true;
}

export async function joinTeamByInviteCode(
  inviteCode: string,
  userId: number
): Promise<{ ok: boolean; eventId?: string; reason?: string }> {
  const { data, error } = await supabase
    .from('teams')
    .select('*, events(*), team_members(*)')
    .eq('invite_code', inviteCode)
    .maybeSingle();

  const team = data as unknown as TeamItem | null;

  if (error || !team) {
    return { ok: false, reason: 'not_found' };
  }

  const { data: reg } = await supabase
    .from('registrations')
    .select('id')
    .eq('user_id', userId)
    .eq('event_id', team.event_id)
    .maybeSingle();

  if (!reg) {
    return { ok: false, eventId: team.event_id, reason: 'not_registered' };
  }

  const maxSlots = team.events?.max_team_size ?? 4;
  if ((team.team_members?.length ?? 0) >= maxSlots) {
    return { ok: false, eventId: team.event_id, reason: 'team_full' };
  }

  const joined = await joinTeamById(team.id, userId, team.event_id);
  return { ok: joined, eventId: team.event_id };
}

export async function leaveOrKickMember(
  teamId: string,
  userId: number
): Promise<boolean> {
  const { error } = await supabase
    .from('team_members')
    .delete()
    .eq('team_id', teamId)
    .eq('user_id', userId);

  if (error) {
    console.error('Ошибка при удалении участника:', error.message);
    return false;
  }
  return true;
}

export async function inviteUserToTeam(
  teamId: string,
  invitedUserId: number
): Promise<boolean> {
  const { error } = await supabase.from('team_invitations').upsert(
    {
      team_id: teamId,
      invited_user_id: invitedUserId,
      status: 'pending',
    },
    { onConflict: 'team_id,invited_user_id' }
  );

  if (error) {
    console.error('Ошибка при отправке приглашения:', error.message);
    return false;
  }
  return true;
}

export async function getMyInvitations(
  userId: number
): Promise<TeamInvitationItem[]> {
  const { data, error } = await supabase
    .from('team_invitations')
    .select('*, teams(*, events(*), team_members(*, users(*)))')
    .eq('invited_user_id', userId)
    .eq('status', 'pending');

  if (error) {
    console.error('Ошибка при загрузке приглашений:', error.message);
    return [];
  }
  return (data ?? []) as unknown as TeamInvitationItem[];
}

export async function respondToInvitation(
  invitationId: string,
  teamId: string,
  eventId: string,
  userId: number,
  accept: boolean
): Promise<boolean> {
  const { error } = await supabase
    .from('team_invitations')
    .update({ status: accept ? 'accepted' : 'declined' })
    .eq('id', invitationId);

  if (error) return false;
  if (accept) {
    return joinTeamById(teamId, userId, eventId);
  }
  return true;
}