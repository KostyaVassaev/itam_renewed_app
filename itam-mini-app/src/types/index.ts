export type UserRole = 'student' | 'moderator';

export type EventType = 'hackathon' | 'course' | 'case_champ' | 'meetup';

export type DurationType = 'one_day' | 'multi_day';

export type ModerationStatus = 'pending' | 'approved' | 'rejected';

export type RegistrationStatus = 'registered' | 'checked_in';

export interface UserProfile {
  id: number;
  username?: string;
  first_name: string;
  university: string;
  faculty?: string;
  stack: string[];
  role: UserRole;
  created_at?: string;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  event_type: EventType;
  university: string;
  organizer: string;
  duration_type: DurationType;
  tags: string[];
  start_date: string;
  location: string;
  status: ModerationStatus;
  created_by?: number;
  created_at?: string;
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
