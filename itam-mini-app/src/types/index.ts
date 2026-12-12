export type UserRole = 'student' | 'moderator' | 'organizator';

export type EventType = 'hackathon' | 'course' | 'case_champ' | 'meetup';

export type DurationType = 'one_day' | 'multi_day';

export type ModerationStatus = 'pending' | 'approved' | 'rejected';

export type RegistrationStatus = 'registered' | 'checked_in';

export interface UserProfile {
  id: number;
  username?: string | null;
  display_name?: string | null;
  bio?: string | null;
  first_name: string;
  university: string | null;
  faculty?: string | null;
  stack: string[] | null;
  role: UserRole | null;
  created_at?: string | null;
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
  created_by?: number | null;
  created_at?: string | null;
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