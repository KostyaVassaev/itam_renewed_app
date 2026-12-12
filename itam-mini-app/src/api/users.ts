import { supabase } from './supabase';
import type { UserProfile, UserRole } from '../types';

// Расширяем глобальный объект window для доступа к Telegram WebApp SDK
declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initDataUnsafe?: {
          user?: {
            id: number;
            first_name: string;
            last_name?: string;
            username?: string;
          };
        };
      };
    };
  }
}

/**
 * Получает профиль текущего пользователя из БД по Telegram ID.
 * Если пользователь зашёл впервые — автоматически создаёт запись в таблице users.
 */
export async function initTelegramUser(): Promise<UserProfile | null> {
  const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;

  // Если открыли приложение в обычном браузере (не внутри Telegram) — используем тестового юзера для разработки
  const userData = tgUser ?? {
    id: 999999999,
    first_name: 'Тестовый Студент',
    username: 'test_misis_student',
  };

  // 1. Проверяем, есть ли пользователь уже в базе
  const { data: existingUser, error: fetchError } = await supabase
    .from('users')
    .select('*')
    .eq('id', userData.id)
    .maybeSingle();

  if (fetchError) {
    console.error('Ошибка при поиске пользователя:', fetchError.message);
    return null;
  }

    if (existingUser) {
    // Если пользователь сменил @username в Telegram — тихо обновляем его в БД
    const currentUsername = userData.username ?? null;
    if (existingUser.username !== currentUsername) {
      const { data: updated } = await supabase
        .from('users')
        .update({ username: currentUsername })
        .eq('id', userData.id)
        .select()
        .single();
      if (updated) return updated as UserProfile;
    }
    return existingUser as UserProfile;
  }

  // 2. Если пользователя нет — создаём новый профиль со стандартной ролью 'student'
  const fullName = [userData.first_name, userData.last_name]
    .filter(Boolean)
    .join(' ');

  const newUserPayload = {
    id: userData.id,
    username: userData.username ?? null,
    first_name: fullName,
    display_name: fullName || userData.username || 'Участник',
    bio: null,
    university: 'НИТУ МИСИС',
    faculty: 'ИКН',
    role: 'student' as UserRole,
    stack: [] as string[],
  };

  const { data: createdUser, error: insertError } = await supabase
    .from('users')
    .insert([newUserPayload])
    .select()
    .single();

  if (insertError) {
    console.error('Ошибка при создании пользователя:', insertError.message);
    return null;
  }

  return createdUser as UserProfile;
}

/**
 * Переключение роли пользователя (Участник <-> Модератор) для демо и администрирования
 */
export async function updateUserRole(
  userId: number,
  newRole: UserRole
): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('users')
    .update({ role: newRole })
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    console.error('Ошибка при смене роли:', error.message);
    return null;
  }

  return data as UserProfile;
}

/**
 * Обновление факультета и стека навыков студента в профиле
 */
export async function updateUserProfile(
  userId: number,
  updates: Partial<
    Pick<UserProfile, 'display_name' | 'bio' | 'university' | 'faculty' | 'stack'>
  >
): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    console.error('Ошибка при обновлении профиля:', error.message);
    return null;
  }

  return data as UserProfile;
}