import { supabase } from './supabase';
import type { UserProfile, UserRole } from '../types';

interface TelegramUserPayload {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        ready?: () => void;
        expand?: () => void;
        initData?: string;
        initDataUnsafe?: {
          user?: TelegramUserPayload;
          start_param?: string;
        };
      };
    };
  }
}

function parseUserFromInitData(rawInitData: string): TelegramUserPayload | null {
  try {
    const params = new URLSearchParams(rawInitData);
    const userJson = params.get('user');
    if (!userJson) return null;
    const parsed = JSON.parse(userJson) as TelegramUserPayload;
    return typeof parsed?.id === 'number' ? parsed : null;
  } catch {
    return null;
  }
}

function extractTelegramUser(): TelegramUserPayload | null {
  const webApp = window.Telegram?.WebApp;
  webApp?.ready?.();

  if (webApp?.initDataUnsafe?.user?.id) {
    return webApp.initDataUnsafe.user;
  }

  if (webApp?.initData) {
    const fromInitData = parseUserFromInitData(webApp.initData);
    if (fromInitData) return fromInitData;
  }

  const hashRaw = window.location.hash.replace(/^#/, '');
  const searchRaw = window.location.search.replace(/^\?/, '');
  for (const raw of [hashRaw, searchRaw]) {
    if (!raw) continue;
    const outer = new URLSearchParams(raw);
    const tgData = outer.get('tgWebAppData');
    if (tgData) {
      const fromUrl = parseUserFromInitData(tgData);
      if (fromUrl) return fromUrl;
    }
  }

  return null;
}

function isLocalDevBrowser(): boolean {
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export async function initTelegramUser(): Promise<UserProfile | null> {
  let tgUser = extractTelegramUser();

  if (!tgUser) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    tgUser = extractTelegramUser();
  }

  const userData: TelegramUserPayload | null =
    tgUser ??
    (isLocalDevBrowser()
      ? {
          id: 999999999,
          first_name: 'Тестовый Студент',
          username: 'test_misis_student',
        }
      : null);

  if (!userData) {
    console.warn('Telegram user ID не передан — откройте Mini App через кнопку бота.');
    return null;
  }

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

  const fullName = [userData.first_name, userData.last_name]
    .filter(Boolean)
    .join(' ');

  const newUserPayload = {
    id: userData.id,
    username: userData.username ?? null,
    first_name: fullName || 'Студент',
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

export function getTelegramStartParam(): string | null {
  const fromTg = window.Telegram?.WebApp?.initDataUnsafe?.start_param;
  if (fromTg) return fromTg;

  const params = new URLSearchParams(window.location.search);
  return params.get('tgWebAppStartParam') || params.get('startapp');
}