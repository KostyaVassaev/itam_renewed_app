import { useEffect, useState } from 'react';
import { Users, BookOpen, CalendarPlus, MessageSquare, Sparkles, Calendar, MapPin } from 'lucide-react';
import { getMyRegistrations, checkInToEvent } from '../api/registrations';
import { getRecommendedEvents } from '../api/events';
import type { UserProfile, RegistrationItem, EventItem } from '../types';

interface HomePageProps {
  user: UserProfile | null;
  onOpenEvent: (eventId: string) => void;
  onOpenProposeEvent: () => void;
}

export function HomePage({ user, onOpenEvent, onOpenProposeEvent }: HomePageProps) {
  const [nearestEvent, setNearestEvent] = useState<RegistrationItem | null>(null);
  const [recommendations, setRecommendations] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!user?.id) {
        setLoading(false);
        return;
      }
      
      setLoading(true);

      try {
        // 1. Получаем записи пользователя
        const regs = await getMyRegistrations(user.id);
        
        if (regs.length > 0) {
          // Ищем ближайшее событие, на которое еще не отметились
          const activeRegs = regs.filter(r => r.status !== 'checked_in');
          if (activeRegs.length > 0) {
            setNearestEvent(activeRegs[0]);
          }

          // 2. На основе первой записи получаем рекомендации
          if (regs[0].events) {
            const recs = await getRecommendedEvents(regs[0].events, 3);
            setRecommendations(recs);
          }
        }
      } catch (error) {
        console.error('Ошибка при загрузке главной страницы:', error);
      } finally {
        setLoading(false);
      }
    }
    
    loadData();
  }, [user?.id]);

  const handleCheckIn = async (eventId: string) => {
    if (!user?.id) return;
    
    try {
      const updated = await checkInToEvent(user.id, eventId);
      if (updated) {
        setNearestEvent(prev => prev ? { ...prev, status: 'checked_in' as const } : null);
      }
    } catch (error) {
      console.error('Ошибка при чекине:', error);
    }
  };

  // Показываем экран загрузки, пока тянем данные
  if (loading) {
    return (
      <div className="p-8 flex justify-center items-center h-40">
        <p className="text-sm text-gray-500 dark:text-zinc-400">Загрузка данных...</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 pb-20">
      {/* Приветствие */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-100">
          Привет, {user?.first_name || 'студент'}! 👋
        </h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
          Добро пожаловать в экосистему ITAM
        </p>
      </div>

      {/* 1. Экосистема сервисов (Сетка 2x2) */}
      <section>
        <div className="grid grid-cols-2 gap-3">
          <button className="flex flex-col items-start p-4 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 hover:border-violet-300 dark:hover:border-violet-700 transition-colors shadow-sm">
            <Users className="text-violet-500 mb-2" size={24} />
            <span className="font-semibold text-sm text-left text-gray-900 dark:text-zinc-100">
              Менторская программа
            </span>
          </button>
          
          <button className="flex flex-col items-start p-4 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 hover:border-violet-300 dark:hover:border-violet-700 transition-colors shadow-sm">
            <BookOpen className="text-violet-500 mb-2" size={24} />
            <span className="font-semibold text-sm text-left text-gray-900 dark:text-zinc-100">
              База знаний
            </span>
          </button>
          
          <button 
            onClick={onOpenProposeEvent}
            className="flex flex-col items-start p-4 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 hover:border-violet-300 dark:hover:border-violet-700 transition-colors shadow-sm"
          >
            <CalendarPlus className="text-violet-500 mb-2" size={24} />
            <span className="font-semibold text-sm text-left text-gray-900 dark:text-zinc-100">
              Предложить мероприятие
            </span>
          </button>
          
          <button className="flex flex-col items-start p-4 bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 hover:border-violet-300 dark:hover:border-violet-700 transition-colors shadow-sm">
            <MessageSquare className="text-violet-500 mb-2" size={24} />
            <span className="font-semibold text-sm text-left text-gray-900 dark:text-zinc-100">
              Чат клуба
            </span>
          </button>
        </div>
      </section>

      {/* 2. Ближайшее событие с быстрым чекином */}
      {nearestEvent && nearestEvent.events && (
        <section>
          <h2 className="mb-3 text-lg font-bold text-gray-900 dark:text-zinc-100">
            Ближайшее событие
          </h2>
          <div className="rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-sm flex flex-col gap-3">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-zinc-100">
                {nearestEvent.events.title}
              </h3>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-gray-500 dark:text-zinc-400">
                <span className="flex items-center gap-1">
                  <Calendar size={14}/> 
                  {new Date(nearestEvent.events.start_date).toLocaleDateString('ru-RU')}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin size={14}/> 
                  {nearestEvent.events.location}
                </span>
              </div>
            </div>
            
            <div className="flex gap-2 mt-1">
              <button
                onClick={() => onOpenEvent(nearestEvent.event_id)}
                className="flex-1 py-2 text-xs font-semibold text-violet-600 bg-violet-50 dark:bg-violet-900/20 rounded-xl hover:bg-violet-100 dark:hover:bg-violet-900/40 transition"
              >
                Подробнее
              </button>
              
              {nearestEvent.status === 'checked_in' ? (
                <div className="flex-1 flex items-center justify-center text-xs font-semibold text-green-600 bg-green-50 dark:bg-green-900/20 rounded-xl">
                  Вы здесь
                </div>
              ) : (
                <button
                  onClick={() => handleCheckIn(nearestEvent.event_id)}
                  className="flex-1 py-2 text-xs font-semibold text-white bg-violet-600 rounded-xl hover:bg-violet-700 transition active:scale-95"
                >
                  Я на месте
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 3. Рекомендации для вас */}
      {recommendations.length > 0 && (
        <section>
          <h2 className="mb-3 flex items-center gap-1 text-lg font-bold text-gray-900 dark:text-zinc-100">
            <Sparkles size={18} className="text-violet-500" />
            Рекомендации для вас
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
            {recommendations.map(ev => (
              <div 
                key={ev.id} 
                onClick={() => onOpenEvent(ev.id)}
                className="min-w-[240px] snap-center rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-sm cursor-pointer hover:border-violet-300 dark:hover:border-violet-700 transition-colors"
              >
                <div className="text-xs font-medium text-violet-600 dark:text-violet-400 mb-1 uppercase tracking-wider">
                  {ev.event_type || 'Событие'}
                </div>
                <h3 className="font-semibold text-sm text-gray-900 dark:text-zinc-100 line-clamp-2">
                  {ev.title}
                </h3>
                <p className="text-xs text-gray-500 mt-2 truncate">
                  {ev.university}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}