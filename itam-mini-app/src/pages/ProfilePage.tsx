import { useEffect, useState, useRef } from 'react';
import { Check, ChevronDown, Plus, Save, UserCheck, X } from 'lucide-react';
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

const ALL_ROLE_OPTIONS: { id: UserRole; label: string }[] = [
  { id: 'student', label: 'Участник' },
  { id: 'moderator', label: 'Модератор' },
  { id: 'organizator', label: 'Организатор' },
];

interface ProfilePageProps {
  onUserUpdated?: (updatedUser: UserProfile) => void;
}

export function ProfilePage({ onUserUpdated }: ProfilePageProps) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [faculty, setFaculty] = useState('');

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [skillSearch, setSkillSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleAddCustomSkill = () => {
    const trimmed = skillSearch.trim();
    if (!trimmed) return;
    if (!selectedSkills.includes(trimmed)) {
      setSelectedSkills((prev) => [...prev, trimmed]);
    }
    setSkillSearch('');
  };

  const filteredSkills = PRESET_SKILLS.filter((skill) =>
    skill.toLowerCase().includes(skillSearch.toLowerCase())
  );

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

  // Определяем список ролей, доступных текущему пользователю
  const availableUserRoles: UserRole[] =
    user?.id === 999999999
      ? ['student', 'moderator', 'organizator']
      : Array.from(
          new Set<UserRole>([
            'student',
            ...(user?.available_roles ?? []),
            ...(user?.role ? [user.role] : []),
          ])
        );

  // Показываем переключатель только если у пользователя есть роли кроме обычного студента
  const canSwitchRoles = availableUserRoles.some((r) => r !== 'student');
  const visibleRoleOptions = ALL_ROLE_OPTIONS.filter((opt) =>
    availableUserRoles.includes(opt.id)
  );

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

      {savedToast && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl bg-green-100 px-4 py-2.5 text-xs font-medium text-green-800 dark:bg-green-900/30 dark:text-green-200">
          <Check size={16} /> Профиль успешно сохранён!
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="space-y-4">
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

        <div
          ref={dropdownRef}
          className="relative rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
          <label className="mb-2 block text-xs font-semibold text-gray-700 dark:text-gray-300">
            Умения и технологии
          </label>

          {selectedSkills.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {selectedSkills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-medium text-violet-700 dark:bg-violet-900/40 dark:text-violet-300"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className="rounded-full p-0.5 hover:bg-violet-200 dark:hover:bg-violet-800"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm text-gray-700 outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-gray-200"
          >
            <span>
              {selectedSkills.length > 0
                ? `Выбрано навыков: ${selectedSkills.length}`
                : 'Выберите умения из списка...'}
            </span>
            <ChevronDown
              size={16}
              className={`text-gray-400 transition-transform ${
                isDropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isDropdownOpen && (
            <div className="mt-2 rounded-xl border border-gray-200 bg-white p-2 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
              <div className="mb-2 flex gap-1.5">
                <input
                  type="text"
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomSkill();
                    }
                  }}
                  placeholder="Поиск или свой навык..."
                  className="flex-1 rounded-lg border border-gray-200 bg-slate-50 px-2.5 py-1.5 text-xs outline-none focus:border-violet-500 dark:border-zinc-600 dark:bg-zinc-900"
                />
                {skillSearch.trim() &&
                  !PRESET_SKILLS.some(
                    (s) => s.toLowerCase() === skillSearch.trim().toLowerCase()
                  ) && (
                    <button
                      type="button"
                      onClick={handleAddCustomSkill}
                      className="flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1.5 text-xs font-medium text-white"
                    >
                      <Plus size={13} /> Добавить
                    </button>
                  )}
              </div>

              <div className="max-h-44 space-y-0.5 overflow-y-auto">
                {filteredSkills.length === 0 ? (
                  <div className="py-2 text-center text-xs text-gray-400">
                    Ничего не найдено — нажмите «Добавить» выше
                  </div>
                ) : (
                  filteredSkills.map((skill) => {
                    const isSelected = selectedSkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                          isSelected
                            ? 'bg-violet-50 font-semibold text-violet-700 dark:bg-violet-900/30 dark:text-violet-300'
                            : 'text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-zinc-700'
                        }`}
                      >
                        <span>{skill}</span>
                        {isSelected && <Check size={14} className="text-violet-600" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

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

        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-50"
        >
          <Save size={16} />
          {saving ? 'Сохранение...' : 'Сохранить профиль'}
        </button>
      </form>

      {canSwitchRoles && (
        <div className="mt-6 rounded-2xl border border-dashed border-violet-300 bg-violet-50/50 p-4 dark:border-violet-800 dark:bg-zinc-900/60">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300">
            <UserCheck size={15} /> Режим аккаунта (переключатель ролей)
          </div>
          <div
            className={`grid gap-2 ${
              visibleRoleOptions.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
            }`}
          >
            {visibleRoleOptions.map((item) => (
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
      )}
    </div>
  );
}