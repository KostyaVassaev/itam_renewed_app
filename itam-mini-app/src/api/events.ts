import { supabase } from './supabase';
import type { EventItem, EventFilters } from '../types';

/**
 * 1. Получение списка одобренных мероприятий с поддержкой глобального поиска и фильтров
 */
export async function getApprovedEvents(
  filters?: Partial<EventFilters>,
  searchQuery?: string
): Promise<EventItem[]> {
  let query = supabase
    .from('events')
    .select('*')
    .eq('status', 'approved')
    .order('start_date', { ascending: true });

  // Фильтр по вузу (МИСИС, МГТУ им. Баумана, НИЯУ МИФИ и др.)
  if (filters?.university && filters.university !== 'all') {
    query = query.eq('university', filters.university);
  }

  // Фильтр по длительности (однодневные / многодневные)
  if (filters?.duration && filters.duration !== 'all') {
    query = query.eq('duration_type', filters.duration);
  }

  // Фильтр по типу активности (хакатон, курс, кейс-чемпионат, митап)
  if (filters?.eventType && filters.eventType !== 'all') {
    query = query.eq('event_type', filters.eventType);
  }

  // Фильтр по конкретному хэштегу в массиве tags
  if (filters?.tag && filters.tag !== 'all') {
    query = query.contains('tags', [filters.tag]);
  }

  // Глобальный поиск (плавающая строка сверху) по названию, описанию или организатору
  if (searchQuery && searchQuery.trim() !== '') {
    const cleanSearch = searchQuery.trim();
    query = query.or(
      `title.ilike.%${cleanSearch}%,description.ilike.%${cleanSearch}%,organizer.ilike.%${cleanSearch}%`
    );
  }

  const { data, error } = await query;

  if (error) {
    console.error('Ошибка при загрузке мероприятий:', error.message);
    return [];
  }

  return (data ?? []) as EventItem[];
}

/**
 * 2. Получение детальной информации об одном мероприятии по ID
 */
export async function getEventById(eventId: string): Promise<EventItem | null> {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('id', eventId)
    .maybeSingle();

  if (error) {
    console.error('Ошибка при получении деталей мероприятия:', error.message);
    return null;
  }

  return data as EventItem | null;
}

/**
 * 3. Раздел «Рекомендации» / «Похожие события»
 * Подбирает мероприятия того же вуза или с пересекающимися хэштегами (исключая текущее событие)
 */
export async function getRecommendedEvents(
  currentEvent: Pick<EventItem, 'id' | 'university' | 'tags'>,
  limit = 3
): Promise<EventItem[]> {
  // Загружаем все одобренные события, кроме текущего
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('status', 'approved')
    .neq('id', currentEvent.id);

  if (error || !data) {
    console.error('Ошибка при подборе рекомендаций:', error?.message);
    return [];
  }

  const allOtherEvents = data as EventItem[];
  const baseTags = new Set(currentEvent.tags ?? []);

  // Считаем релевантность каждого события: +2 балла за каждый общий тег, +1 балл за тот же вуз
  const scored = allOtherEvents.map((ev) => {
    let score = 0;
    if (ev.university === currentEvent.university) {
      score += 1;
    }
    for (const tag of ev.tags ?? []) {
      if (baseTags.has(tag)) {
        score += 2;
      }
    }
    return { event: ev, score };
  });

  // Сортируем по убыванию релевантности и берём топ-N
  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((item) => item.event);
}

/**
 * 4. Получение уникальных хэштегов и вузов из базы для динамической отрисовки FilterChips
 */
export async function getFilterOptions(): Promise<{
  universities: string[];
  tags: string[];
}> {
  const { data, error } = await supabase
    .from('events')
    .select('university, tags')
    .eq('status', 'approved');

  if (error || !data) {
    return { universities: [], tags: [] };
  }

  const uniSet = new Set<string>();
  const tagSet = new Set<string>();

  for (const row of data) {
    if (row.university) uniSet.add(row.university);
    if (Array.isArray(row.tags)) {
      row.tags.forEach((t) => tagSet.add(t));
    }
  }

  return {
    universities: Array.from(uniSet),
    tags: Array.from(tagSet),
  };
}
