
/*
  # AI Video Series Platform Schema

  ## Overview
  Complete schema for an AI-powered video series generation platform.

  ## New Tables

  1. `profiles` - User profiles linked to Supabase auth
     - id, display_name, avatar_url, subscription_tier, created_at

  2. `series` - TV/anime/Disney series projects
     - id, user_id, title, genre, style, synopsis, language, total_episodes, status, cover_image, created_at

  3. `episodes` - Individual episodes within a series
     - id, series_id, episode_number, title, script, duration_minutes, status, thumbnail_url, video_url, created_at

  4. `scenes` - Individual scenes within an episode
     - id, episode_id, scene_number, description, dialogue, image_prompt, image_url, audio_url, video_clip_url, duration_seconds, status

  5. `social_connections` - Connected social media accounts
     - id, user_id, platform, account_name, access_token, refresh_token, connected_at

  6. `publish_history` - Log of published videos
     - id, episode_id, user_id, platform, post_id, post_url, published_at, status

  ## Security
  - RLS enabled on all tables
  - Users can only access their own data
*/

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text DEFAULT '',
  avatar_url text DEFAULT '',
  subscription_tier text DEFAULT 'free',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Series table
CREATE TABLE IF NOT EXISTS series (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  genre text DEFAULT 'drama',
  style text DEFAULT 'realistic',
  synopsis text DEFAULT '',
  language text DEFAULT 'ar',
  total_episodes integer DEFAULT 10,
  status text DEFAULT 'draft',
  cover_image text DEFAULT '',
  characters jsonb DEFAULT '[]',
  world_setting text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE series ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own series"
  ON series FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own series"
  ON series FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own series"
  ON series FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own series"
  ON series FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Episodes table
CREATE TABLE IF NOT EXISTS episodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id uuid NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  episode_number integer NOT NULL DEFAULT 1,
  title text DEFAULT '',
  script text DEFAULT '',
  duration_minutes integer DEFAULT 5,
  status text DEFAULT 'pending',
  thumbnail_url text DEFAULT '',
  video_url text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE episodes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own episodes"
  ON episodes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM series
      WHERE series.id = episodes.series_id
      AND series.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own episodes"
  ON episodes FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM series
      WHERE series.id = episodes.series_id
      AND series.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own episodes"
  ON episodes FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM series
      WHERE series.id = episodes.series_id
      AND series.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM series
      WHERE series.id = episodes.series_id
      AND series.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own episodes"
  ON episodes FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM series
      WHERE series.id = episodes.series_id
      AND series.user_id = auth.uid()
    )
  );

-- Scenes table
CREATE TABLE IF NOT EXISTS scenes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id uuid NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  scene_number integer NOT NULL DEFAULT 1,
  description text DEFAULT '',
  dialogue text DEFAULT '',
  image_prompt text DEFAULT '',
  image_url text DEFAULT '',
  audio_url text DEFAULT '',
  video_clip_url text DEFAULT '',
  duration_seconds integer DEFAULT 30,
  status text DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE scenes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own scenes"
  ON scenes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM episodes e
      JOIN series s ON s.id = e.series_id
      WHERE e.id = scenes.episode_id
      AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own scenes"
  ON scenes FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM episodes e
      JOIN series s ON s.id = e.series_id
      WHERE e.id = scenes.episode_id
      AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own scenes"
  ON scenes FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM episodes e
      JOIN series s ON s.id = e.series_id
      WHERE e.id = scenes.episode_id
      AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM episodes e
      JOIN series s ON s.id = e.series_id
      WHERE e.id = scenes.episode_id
      AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own scenes"
  ON scenes FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM episodes e
      JOIN series s ON s.id = e.series_id
      WHERE e.id = scenes.episode_id
      AND s.user_id = auth.uid()
    )
  );

-- Social connections table
CREATE TABLE IF NOT EXISTS social_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  platform text NOT NULL,
  account_name text DEFAULT '',
  account_id text DEFAULT '',
  access_token text DEFAULT '',
  refresh_token text DEFAULT '',
  connected_at timestamptz DEFAULT now(),
  UNIQUE(user_id, platform)
);

ALTER TABLE social_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own connections"
  ON social_connections FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own connections"
  ON social_connections FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own connections"
  ON social_connections FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own connections"
  ON social_connections FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Publish history table
CREATE TABLE IF NOT EXISTS publish_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id uuid NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  platform text NOT NULL,
  post_id text DEFAULT '',
  post_url text DEFAULT '',
  title text DEFAULT '',
  description text DEFAULT '',
  status text DEFAULT 'published',
  published_at timestamptz DEFAULT now()
);

ALTER TABLE publish_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own publish history"
  ON publish_history FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own publish history"
  ON publish_history FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_series_user_id ON series(user_id);
CREATE INDEX IF NOT EXISTS idx_episodes_series_id ON episodes(series_id);
CREATE INDEX IF NOT EXISTS idx_scenes_episode_id ON scenes(episode_id);
CREATE INDEX IF NOT EXISTS idx_social_connections_user_id ON social_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_publish_history_user_id ON publish_history(user_id);
CREATE INDEX IF NOT EXISTS idx_publish_history_episode_id ON publish_history(episode_id);

-- Function to auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (id, display_name, avatar_url)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', new.email, 'User'),
    COALESCE(new.raw_user_meta_data->>'avatar_url', '')
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
