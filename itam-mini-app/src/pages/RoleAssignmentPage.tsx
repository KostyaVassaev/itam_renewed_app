import { useEffect, useState } from 'react';
import { Search, ShieldCheck, UserCheck } from 'lucide-react';
import {
  searchUsersForRoles,
  setUserAvailableRoles,
} from '../api/moderation';
import type { UserProfile, UserRole } from '../types';

export function RoleAssignmentPage() {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadUsers = async (q = '') => {
    setLoading(true);
    const list = await searchUsersForRoles(q);
    setUsers(list);
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleToggleRole = async (target: UserProfile, roleToToggle: UserRole) => {
    const current: UserRole[] = target.available_roles ?? [target.role || 'student'];
    const hasRole = current.includes(roleToToggle);
    const nextRoles = hasRole
      ? current.filter((r: UserRole) => r !== roleToToggle)
      : [...current, roleToToggle];

    setUpdatingId(target.id);
    const updated = await setUserAvailableRoles(
      target.id,
      nextRoles,
      target.role
    );
    setUpdatingId(null);

    if (updated) {
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? updated : u))
      );
    }
  };

  return (
    <div className="space-y-4 px-4 pt-3 pb-24">
      <header>
        <h1 className="text-2xl font-extrabold">Выдача ролей</h1>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Назначайте организаторов и модераторов — после выдачи у них появится переключатель в Профиле
        </p>
      </header>

      <div className="relative">
        <Search
          size={15}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            loadUsers(e.target.value);
          }}
          placeholder="Поиск по имени, @username или Telegram ID..."
          className="w-full rounded-full border border-gray-200 bg-white py-2.5 pl-9 pr-4 text-xs outline-none focus:border-violet-500 dark:border-zinc-800 dark:bg-zinc-900"
        />
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-gray-400">
          Загрузка пользователей...
        </div>
      ) : (
        <div className="space-y-2.5">
          {users.map((u) => {
            const roles = u.available_roles ?? [u.role || 'student'];
            const isOrg = roles.includes('organizator');
            const isMod = roles.includes('moderator');

            return (
              <div
                key={u.id}
                className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold">
                      {u.display_name || u.first_name}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      ID: {u.id} {u.username ? `• @${u.username}` : ''}
                    </div>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-zinc-800 dark:text-gray-300">
                    Активна: {u.role}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={updatingId === u.id}
                    onClick={() => handleToggleRole(u, 'organizator')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                      isOrg
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-100 text-gray-700 dark:bg-zinc-800 dark:text-gray-300'
                    }`}
                  >
                    <UserCheck size={14} />
                    {isOrg ? '✓ Организатор' : '+ Организатор'}
                  </button>

                  <button
                    type="button"
                    disabled={updatingId === u.id}
                    onClick={() => handleToggleRole(u, 'moderator')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                      isMod
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-100 text-gray-700 dark:bg-zinc-800 dark:text-gray-300'
                    }`}
                  >
                    <ShieldCheck size={14} />
                    {isMod ? '✓ Модератор' : '+ Модератор'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}