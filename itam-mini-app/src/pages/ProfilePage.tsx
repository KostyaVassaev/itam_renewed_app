import { useEffect, useState } from 'react';
import { Check, Plus, Save, UserCheck } from 'lucide-react';
import {
  initTelegramUser,
  updateUserProfile,
  updateUserRole,
} from '../api/users';
import type { UserProfile, UserRole } from '../types';

const PRESET_SKILLS = [
  'Frontend',
  'Backend',
  'Fullstack',
  'ML',
  'AI',
  'Python',
  'TypeScript',
  'JavaScript',
  'C',
  'C#',
  'C++',
  'SQL',
  'Rust',
  'Go',
  'UI/UX',
  'Figma',
  'Product',
  'Analytics',
];

interface ProfilePageProps {
  /** Опционально: передаём актуальный профиль наверх в App.tsx после смены роли */
  onUserUpdated?: (updatedUser: UserProfile) => void;
}

export function ProfilePage({ onUserUpdated }: ProfilePageProps) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  // Редактируемые поля
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState('');
  const [faculty, setFaculty] = useState('');

  useEffect(() => {
    async function loadProfile() {
      const profile = await initTelegramUser();
      if (profile) {
        setUser(profile);
        setDisplayName(
          profile.display_name || profile.first_name || profile.username || ''
        );
        setBio(profile.bio || '');
        setSelectedSkills(profile.stack || []);
        setFaculty(profile.faculty || '');
      }
      setLoading(false);
    }
    loadProfile();
  }, []);

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleAddCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    if (!selectedSkills.includes(trimmed)) {
      setSelectedSkills((prev) => [...prev, trimmed]);
    }
    setCustomSkill('');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    setSavedToast(false);

    const updated = await updateUserProfile(user.id, {
      display_name: displayName.trim() || user.first_name,
      bio: bio.trim() || null,
      faculty: faculty.trim() || null,
      stack: selectedSkills,
    });

    setSaving(false);

    if (updated) {
      setUser(updated);
      onUserUpdated?.(updated);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    }
  };

  const handleRoleChange = async (newRole: UserRole) => {
    if (!user || user.role === newRole) return;
    const updated = await updateUserRole(user.id, newRole);
    if (updated) {
      setUser(updated);
      onUserUpdated?.(updated);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-gray-500">
        Загрузка профиля...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 pt-4 pb-24 text-gray-900 dark:bg-zinc-950 dark:text-white">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold">Профиль</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Данные видны тиммейтам в TeamFinder
          </p>
        </div>
        {user?.username && (
          <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-medium text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
            @{user.username}
          </span>
        )}
      </div>

      {/* Уведомление об успешном сохранении */}
      {savedToast && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl bg-green-100 px-4 py-2.5 text-xs font-medium text-green-800 dark:bg-green-900/30 dark:text-green-200">
          <Check size={16} /> Профиль успешно сохранён!
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="space-y-4">
        {/* 1. Отображаемое имя / Никнейм */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
            Отображаемое имя или никнейм
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Как тебя подписывать в заявках?"
            className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
          />

          <label className="mt-3 mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
            Институт / Факультет
          </label>
          <input
            type="text"
            value={faculty}
            onChange={(e) => setFaculty(e.target.value)}
            placeholder="Например: ИКН, ИНМиН, ЭУПП"
            className="w-full rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
          />
        </div>

        {/* 2. Умения и стек */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <label className="mb-2 block text-xs font-semibold text-gray-700 dark:text-gray-300">
            Умения и технологии ({selectedSkills.length})
          </label>

          {/* Чипсы выбора */}
          <div className="flex flex-wrap gap-1.5">
            {PRESET_SKILLS.map((skill) => {
              const active = selectedSkills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleSkill(skill)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-violet-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-zinc-800 dark:text-gray-300'
                  }`}
                >
                  {skill}
                </button>
              );
            })}
          </div>

          {/* Добавить свой навык, если его нет в списке */}
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={customSkill}
              onChange={(e) => setCustomSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomSkill();
                }
              }}
              placeholder="Свой навык (например, Docker)"
              className="flex-1 rounded-xl border border-gray-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
            />
            <button
              type="button"
              onClick={handleAddCustomSkill}
              className="flex items-center gap-1 rounded-xl bg-violet-100 px-3 py-2 text-xs font-semibold text-violet-700 dark:bg-violet-900/40 dark:text-violet-300"
            >
              <Plus size={14} /> Добавить
            </button>
          </div>
        </div>

        {/* 3. Описание («О себе») */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <label className="mb-1 block text-xs font-semibold text-gray-700 dark:text-gray-300">
            О себе и опыте
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Например: новичок в хакатонах, но есть базовые знания в Backend и хочется научиться работать в команде"
            className="w-full resize-none rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800"
          />
        </div>

        {/* Кнопка сохранения */}
        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-50"
        >
          <Save size={16} />
          {saving ? 'Сохранение...' : 'Сохранить профиль'}
        </button>
      </form>

      {/* 4. Переключатель роли (для демо и модераторов) */}
      <div className="mt-6 rounded-2xl border border-dashed border-violet-300 bg-violet-50/50 p-4 dark:border-violet-800 dark:bg-zinc-900/60">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300">
          <UserCheck size={15} /> Режим аккаунта (переключатель ролей)
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'student', label: 'Участник' },
              { id: 'moderator', label: 'Модератор' },
              { id: 'organizator', label: 'Организатор' },
            ] as { id: UserRole; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleRoleChange(item.id)}
              className={`rounded-xl py-2 text-xs font-medium transition ${
                user?.role === item.id
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'bg-white text-gray-600 dark:bg-zinc-800 dark:text-gray-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}