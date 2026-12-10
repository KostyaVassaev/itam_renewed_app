import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Внимание: не найдены переменные VITE_SUPABASE_URL или VITE_SUPABASE_ANON_KEY. Проверьте файл .env или настройки Vercel.'
  );
}

// Типизация схемы БД на основе созданных таблиц в Supabase
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: number;
          username: string | null;
          first_name: string;
          university: string | null;
          faculty: string | null;
          stack: string[] | null;
          role: 'student' | 'moderator' | null;
          created_at: string | null;
        };
        Insert: {
          id: number;
          username?: string | null;
          first_name: string;
          university?: string | null;
          faculty?: string | null;
          stack?: string[] | null;
          role?: 'student' | 'moderator' | null;
          created_at?: string | null;
        };
        Update: {
          id?: number;
          username?: string | null;
          first_name?: string;
          university?: string | null;
          faculty?: string | null;
          stack?: string[] | null;
          role?: 'student' | 'moderator' | null;
          created_at?: string | null;
        };
      };
      events: {
        Row: {
          id: string;
          title: string;
          description: string;
          event_type: 'hackathon' | 'course' | 'case_champ' | 'meetup';
          university: string;
          organizer: string;
          duration_type: 'one_day' | 'multi_day';
          tags: string[] | null;
          start_date: string;
          location: string;
          status: 'pending' | 'approved' | 'rejected' | null;
          created_by: number | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          description: string;
          event_type: 'hackathon' | 'course' | 'case_champ' | 'meetup';
          university: string;
          organizer: string;
          duration_type: 'one_day' | 'multi_day';
          tags?: string[] | null;
          start_date: string;
          location: string;
          status?: 'pending' | 'approved' | 'rejected' | null;
          created_by?: number | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string;
          event_type?: 'hackathon' | 'course' | 'case_champ' | 'meetup';
          university?: string;
          organizer?: string;
          duration_type?: 'one_day' | 'multi_day';
          tags?: string[] | null;
          start_date?: string;
          location?: string;
          status?: 'pending' | 'approved' | 'rejected' | null;
          created_by?: number | null;
          created_at?: string | null;
        };
      };
      registrations: {
        Row: {
          id: string;
          user_id: number | null;
          event_id: string | null;
          status: 'registered' | 'checked_in' | null;
          looking_for_team: boolean | null;
          team_role_needed: string | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          user_id?: number | null;
          event_id?: string | null;
          status?: 'registered' | 'checked_in' | null;
          looking_for_team?: boolean | null;
          team_role_needed?: string | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: number | null;
          event_id?: string | null;
          status?: 'registered' | 'checked_in' | null;
          looking_for_team?: boolean | null;
          team_role_needed?: string | null;
          created_at?: string | null;
        };
      };
    };
  };
}

export const supabase = createClient<Database>(
  supabaseUrl || '',
  supabaseAnonKey || ''
);
