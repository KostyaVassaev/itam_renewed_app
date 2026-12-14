import { createClient } from '@supabase/supabase-js';
import type {
  UserRole,
  EventType,
  DurationType,
  ModerationStatus,
  RegistrationStatus,
} from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: number;
          username: string | null;
          first_name: string;
          display_name: string | null;
          bio: string | null;
          university: string | null;
          faculty: string | null;
          stack: string[] | null;
          role: UserRole | null;
          available_roles?: UserRole[] | null;
          created_at: string | null;
        };
        Insert: {
          id: number;
          username?: string | null;
          first_name: string;
          display_name?: string | null;
          bio?: string | null;
          university?: string | null;
          faculty?: string | null;
          stack?: string[] | null;
          role?: UserRole | null;
          available_roles?: UserRole[] | null;
          created_at?: string | null;
        };
        Update: {
          id?: number;
          username?: string | null;
          first_name?: string;
          display_name?: string | null;
          bio?: string | null;
          university?: string | null;
          faculty?: string | null;
          stack?: string[] | null;
          role?: UserRole | null;
          available_roles?: UserRole[] | null;
          created_at?: string | null;
        };
        Relationships: [];
      };
      events: {
        Row: {
          id: string;
          title: string;
          description: string;
          short_description: string | null;
          image_url: string | null;
          event_type: EventType;
          university: string;
          organizer: string;
          duration_type: DurationType;
          tags: string[] | null;
          start_date: string;
          location: string;
          status: ModerationStatus | null;
          created_by: number | null;
          created_at: string | null;
          is_team_enabled?: boolean;
          max_team_size?: number;
          is_creditable?: boolean;
          applicant_comment?: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          description: string;
          short_description?: string | null;
          image_url?: string | null;
          event_type: EventType;
          university: string;
          organizer: string;
          duration_type: DurationType;
          tags?: string[] | null;
          start_date: string;
          location: string;
          status?: ModerationStatus | null;
          created_by?: number | null;
          created_at?: string | null;
          is_team_enabled?: boolean;
          max_team_size?: number;
          is_creditable?: boolean;
          applicant_comment?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string;
          short_description?: string | null;
          image_url?: string | null;
          event_type?: EventType;
          university?: string;
          organizer?: string;
          duration_type?: DurationType;
          tags?: string[] | null;
          start_date?: string;
          location?: string;
          status?: ModerationStatus | null;
          created_by?: number | null;
          created_at?: string | null;
          is_team_enabled?: boolean;
          max_team_size?: number;
          is_creditable?: boolean;
          applicant_comment?: string | null;
        };
        Relationships: [];
      };
      registrations: {
        Row: {
          id: string;
          user_id: number | null;
          event_id: string | null;
          status: RegistrationStatus | null;
          looking_for_team: boolean | null;
          team_role_needed: string | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          user_id?: number | null;
          event_id?: string | null;
          status?: RegistrationStatus | null;
          looking_for_team?: boolean | null;
          team_role_needed?: string | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: number | null;
          event_id?: string | null;
          status?: RegistrationStatus | null;
          looking_for_team?: boolean | null;
          team_role_needed?: string | null;
          created_at?: string | null;
        };
        Relationships: [];
      };
      teams: {
        Row: {
          id: string;
          event_id: string;
          name: string;
          description: string | null;
          captain_id: number;
          slot_roles: string[];
          invite_code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          name: string;
          description?: string | null;
          captain_id: number;
          slot_roles?: string[];
          invite_code?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          event_id?: string;
          name?: string;
          description?: string | null;
          captain_id?: number;
          slot_roles?: string[];
          invite_code?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      team_members: {
        Row: {
          id: string;
          team_id: string;
          user_id: number;
          role_class: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          user_id: number;
          role_class?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          user_id?: number;
          role_class?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      team_invitations: {
        Row: {
          id: string;
          team_id: string;
          invited_user_id: number;
          status: 'pending' | 'accepted' | 'declined';
          created_at: string;
        };
        Insert: {
          id?: string;
          team_id: string;
          invited_user_id: number;
          status?: 'pending' | 'accepted' | 'declined';
          created_at?: string;
        };
        Update: {
          id?: string;
          team_id?: string;
          invited_user_id?: number;
          status?: 'pending' | 'accepted' | 'declined';
          created_at?: string;
        };
        Relationships: [];
      };
      event_organizers: {
        Row: {
          id: string;
          event_id: string;
          user_id: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          user_id: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          event_id?: string;
          user_id?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      course_homeworks: {
        Row: {
          id: string;
          event_id: string;
          title: string;
          description: string | null;
          attachment_url: string | null;
          deadline: string;
          created_by: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          title: string;
          description?: string | null;
          attachment_url?: string | null;
          deadline?: string;
          created_by?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          event_id?: string;
          title?: string;
          description?: string | null;
          attachment_url?: string | null;
          deadline?: string;
          created_by?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      homework_submissions: {
        Row: {
          id: string;
          homework_id: string;
          user_id: number;
          status: 'done' | 'in_review' | 'todo';
          answer_text: string | null;
          answer_url: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          homework_id: string;
          user_id: number;
          status?: 'done' | 'in_review' | 'todo';
          answer_text?: string | null;
          answer_url?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          homework_id?: string;
          user_id?: number;
          status?: 'done' | 'in_review' | 'todo';
          answer_text?: string | null;
          answer_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      event_schedules: {
        Row: {
          id: string;
          event_id: string;
          session_date: string;
          time_range: string;
          comment: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          session_date: string;
          time_range: string;
          comment?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          event_id?: string;
          session_date?: string;
          time_range?: string;
          comment?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      schedule_checkins: {
        Row: {
          id: string;
          schedule_id: string;
          user_id: number;
          checked_in_at: string;
        };
        Insert: {
          id?: string;
          schedule_id: string;
          user_id: number;
          checked_in_at?: string;
        };
        Update: {
          id?: string;
          schedule_id?: string;
          user_id?: number;
          checked_in_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export const supabase = createClient<Database>(
  supabaseUrl || 'https://supabase.co',
  supabaseAnonKey || 'placeholder-key'
);
