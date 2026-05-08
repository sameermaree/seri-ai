import type { Series, Episode } from './supabase';

const SERIES_KEY = 'serialai_series';
const EPISODES_KEY = 'serialai_episodes';

function load<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

let idCounter = Date.now();
function nextId() {
  return `local-${idCounter++}`;
}

export const localStore = {
  getSeries(userId: string): Series[] {
    return load<Series>(SERIES_KEY).filter(s => s.user_id === userId);
  },

  getSeriesById(id: string): Series | null {
    return load<Series>(SERIES_KEY).find(s => s.id === id) ?? null;
  },

  createSeries(data: Omit<Series, 'id' | 'created_at' | 'updated_at' | 'cover_image'>): Series {
    const list = load<Series>(SERIES_KEY);
    const series: Series = {
      ...data,
      id: nextId(),
      cover_image: '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    list.unshift(series);
    save(SERIES_KEY, list);
    return series;
  },

  deleteSeries(id: string): void {
    save(SERIES_KEY, load<Series>(SERIES_KEY).filter(s => s.id !== id));
    save(EPISODES_KEY, load<Episode>(EPISODES_KEY).filter(e => e.series_id !== id));
  },

  getEpisodes(seriesId: string): Episode[] {
    return load<Episode>(EPISODES_KEY)
      .filter(e => e.series_id === seriesId)
      .sort((a, b) => a.episode_number - b.episode_number);
  },

  getRecentEpisodes(userId: string, limit = 5): (Episode & { series_title?: string })[] {
    const seriesList = load<Series>(SERIES_KEY);
    const ids = new Set(seriesList.filter(s => s.user_id === userId).map(s => s.id));
    return load<Episode>(EPISODES_KEY)
      .filter(e => ids.has(e.series_id))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, limit)
      .map(e => ({ ...e, series_title: seriesList.find(s => s.id === e.series_id)?.title }));
  },

  upsertEpisode(ep: Omit<Episode, 'id' | 'created_at' | 'updated_at' | 'thumbnail_url' | 'video_url' | 'audio_url'>): Episode {
    const list = load<Episode>(EPISODES_KEY);
    const idx = list.findIndex(
      e => e.series_id === ep.series_id && e.episode_number === ep.episode_number,
    );
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...ep, updated_at: new Date().toISOString() };
      save(EPISODES_KEY, list);
      return list[idx];
    }
    const episode: Episode = {
      ...ep,
      id: nextId(),
      thumbnail_url: '',
      video_url: '',
      audio_url: '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    list.push(episode);
    save(EPISODES_KEY, list);
    return episode;
  },

  updateEpisode(id: string, patch: Partial<Episode>): void {
    const list = load<Episode>(EPISODES_KEY);
    const idx = list.findIndex(e => e.id === id);
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...patch, updated_at: new Date().toISOString() };
      save(EPISODES_KEY, list);
    }
  },

  saveScenes(seriesId: string, episodeNumber: number, scenes: unknown[]): void {
    localStorage.setItem(`serialai_scenes_${seriesId}_${episodeNumber}`, JSON.stringify(scenes));
  },

  loadScenes(seriesId: string, episodeNumber: number): unknown[] {
    try {
      const raw = localStorage.getItem(`serialai_scenes_${seriesId}_${episodeNumber}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  clear(): void {
    const keys = Object.keys(localStorage).filter(k => k.startsWith('serialai_'));
    keys.forEach(k => localStorage.removeItem(k));
  },
};
