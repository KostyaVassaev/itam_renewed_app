export type UserRole = 'student' | 'moderator' | 'organizator';

export type EventType = 'hackathon' | 'course' | 'case_champ' | 'meetup';

export type DurationType = 'one_day' | 'multi_day';

export type ModerationStatus = 'pending' | 'approved' | 'rejected';

export type RegistrationStatus = 'registered' | 'checked_in';

export interface UserProfile {
  id: number;
  username: string | null;
  first_name: string;
  display_name: string | null;
  bio: string | null;
  university: string | null;
  faculty: string | null;
  stack: string[] | null;
  role: UserRole;
  available_roles?: UserRole[];
  created_at?: string;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  short_description?: string | null;
  image_url?: string | null;
  event_type: EventType;
  university: string;
  organizer: string;
  duration_type: DurationType;
  tags: string[];
  start_date: string;
  location: string;
  status: ModerationStatus;
  is_team_enabled?: boolean;
  max_team_size?: number;
  created_by?: number | null;
  created_at?: string | null;
  is_creditable?: boolean;
  applicant_comment?: string | null;
}

export interface RegistrationItem {
  id: string;
  user_id: number;
  event_id: string;
  status: RegistrationStatus;
  looking_for_team: boolean;
  team_role_needed?: string;
  created_at?: string;
  // Подтягивается через join в Supabase для отображения в TeamFinder или «Моих ивентах»
  users?: UserProfile;
  events?: EventItem;
}

export interface EventFilters {
  university: string | 'all';
  duration: DurationType | 'all';
  eventType: EventType | 'all';
  tag: string | 'all';
}

export interface TeamMemberItem {
  id: string;
  team_id: string;
  user_id: number;
  role_class?: string | null;
  created_at?: string;
  users?: UserProfile;
}

export interface TeamItem {
  id: string;
  event_id: string;
  name: string;
  description?: string | null;
  captain_id: number;
  slot_roles: string[];
  invite_code: string;
  created_at?: string;
  events?: EventItem;
  team_members?: TeamMemberItem[];
}

export interface TeamInvitationItem {
  id: string;
  team_id: string;
  invited_user_id: number;
  status: 'pending' | 'accepted' | 'declined';
  created_at?: string;
  teams?: TeamItem;
}