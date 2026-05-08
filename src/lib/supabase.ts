import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('[Supabase] Missing environment variables:', {
    VITE_SUPABASE_URL: supabaseUrl ? '✓' : '✗ MISSING',
    VITE_SUPABASE_ANON_KEY: supabaseAnonKey ? '✓' : '✗ MISSING',
  });
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Series = {
  id: string;
  user_id: string;
  title: string;
  genre: string;
  style: string;
  synopsis: string;
  language: string;
  total_episodes: number;
  status: string;
  cover_image: string;
  characters: Character[];
  world_setting: string;
  created_at: string;
  updated_at: string;
};

export type Character = {
  name: string;
  role: string;
  description: string;
  personality: string;
};

export type Episode = {
  id: string;
  series_id: string;
  episode_number: number;
  title: string;
  script: string;
  duration_minutes: number;
  status: string;
  thumbnail_url: string;
  video_url: string;
  created_at: string;
  updated_at: string;
};

export type Scene = {
  id: string;
  episode_id: string;
  scene_number: number;
  description: string;
  dialogue: string;
  image_prompt: string;
  image_url: string;
  audio_url: string;
  video_clip_url: string;
  duration_seconds: number;
  status: string;
  created_at: string;
};

export type SocialConnection = {
  id: string;
  user_id: string;
  platform: string;
  account_name: string;
  account_id: string;
  connected_at: string;
};

export type PublishHistory = {
  id: string;
  episode_id: string;
  user_id: string;
  platform: string;
  post_id: string;
  post_url: string;
  title: string;
  description: string;
  status: string;
  published_at: string;
};

export type Profile = {
  id: string;
  display_name: string;
  avatar_url: string;
  subscription_tier: string;
  created_at: string;
};
