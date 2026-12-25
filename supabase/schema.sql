-- =======================================================
-- LOVI: COZY SPACE FOR LONG-DISTANCE COUPLES
-- Complete PostgreSQL Supabase Database Schema
-- =======================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Couples Table
CREATE TABLE IF NOT EXISTS public.couples (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(12) UNIQUE NOT NULL,
  anniversary_date DATE DEFAULT '2024-08-14',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. User Profiles Table (linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  city TEXT DEFAULT 'Vancouver, Canada',
  latitude DOUBLE PRECISION DEFAULT 49.2827,
  longitude DOUBLE PRECISION DEFAULT -123.1207,
  timezone_offset INTEGER DEFAULT -7,
  avatar_data JSONB DEFAULT '{"skin": "#F3CFB6", "hairStyle": "short", "hairColor": "#3E2723", "outfit": "sweater", "outfitColor": "#A8B9A0", "accessory": "none", "expression": "smile"}'::jsonb,
  current_activity TEXT DEFAULT 'auto',
  custom_activity_label TEXT DEFAULT '',
  couple_id UUID REFERENCES public.couples(id) ON DELETE SET NULL,
  invite_code VARCHAR(12) UNIQUE NOT NULL,
  birthday DATE DEFAULT '1998-11-20',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Shared Letters (Love Letters & Sticky Notes)
CREATE TABLE IF NOT EXISTS public.letters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  couple_id UUID REFERENCES public.couples(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  recipient_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  paper_style TEXT DEFAULT 'linen',
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Sticky Notes
CREATE TABLE IF NOT EXISTS public.sticky_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  couple_id UUID REFERENCES public.couples(id) ON DELETE CASCADE NOT NULL,
  author_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  author_name TEXT NOT NULL,
  text TEXT NOT NULL,
  color TEXT DEFAULT '#FAF7F2',
  rotation REAL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Shared Scrapbook Memories
CREATE TABLE IF NOT EXISTS public.memories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  couple_id UUID REFERENCES public.couples(id) ON DELETE CASCADE NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  category TEXT DEFAULT 'Milestone',
  note TEXT NOT NULL,
  image_color TEXT DEFAULT '#A8B9A0',
  image_url TEXT,
  location TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. Shared Events & Countdown Reminders
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  couple_id UUID REFERENCES public.couples(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  date DATE NOT NULL,
  time TIME DEFAULT '20:00',
  category TEXT DEFAULT 'movie',
  note TEXT,
  created_by TEXT,
  is_milestone BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. Time Capsules
CREATE TABLE IF NOT EXISTS public.capsules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  couple_id UUID REFERENCES public.couples(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  preview TEXT NOT NULL,
  content TEXT NOT NULL,
  locked BOOLEAN DEFAULT true,
  unlock_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 9. 3D Room Customizations
CREATE TABLE IF NOT EXISTS public.room_configs (
  couple_id UUID PRIMARY KEY REFERENCES public.couples(id) ON DELETE CASCADE,
  place_id TEXT DEFAULT 'toystory_andy',
  place_name TEXT DEFAULT 'Andy''s Toy Story Room',
  wall_color TEXT DEFAULT '#64B5F6',
  floor_color TEXT DEFAULT '#D2A679',
  sofa_color TEXT DEFAULT '#8D6E63',
  rug_color TEXT DEFAULT '#FFF8E7',
  has_fairy_lights BOOLEAN DEFAULT true,
  has_fireplace BOOLEAN DEFAULT false,
  plant_type TEXT DEFAULT 'monstera',
  frame_art TEXT DEFAULT 'clouds',
  shared_decorations JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 10. Realtime Pokes
CREATE TABLE IF NOT EXISTS public.pokes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  couple_id UUID REFERENCES public.couples(id) ON DELETE CASCADE NOT NULL,
  from_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  from_user_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- =======================================================
-- REALTIME REPLICATION (For instant live updates across partner devices)
-- =======================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.letters;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sticky_notes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.memories;
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.room_configs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.pokes;

-- =======================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =======================================================
ALTER TABLE public.couples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sticky_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.capsules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pokes ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view & update their own couple's data
CREATE POLICY "Users can access own profile" ON public.profiles
  FOR ALL USING (auth.uid() = id);

CREATE POLICY "Users can view partner profile in same couple" ON public.profiles
  FOR SELECT USING (
    couple_id IS NOT NULL AND 
    couple_id IN (SELECT couple_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Couples can access own data" ON public.couples
  FOR ALL USING (
    id IN (SELECT couple_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Letters accessible by couple" ON public.letters
  FOR ALL USING (
    couple_id IN (SELECT couple_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Sticky notes accessible by couple" ON public.sticky_notes
  FOR ALL USING (
    couple_id IN (SELECT couple_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Memories accessible by couple" ON public.memories
  FOR ALL USING (
    couple_id IN (SELECT couple_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Events accessible by couple" ON public.events
  FOR ALL USING (
    couple_id IN (SELECT couple_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Room configs accessible by couple" ON public.room_configs
  FOR ALL USING (
    couple_id IN (SELECT couple_id FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "Pokes accessible by couple" ON public.pokes
  FOR ALL USING (
    couple_id IN (SELECT couple_id FROM public.profiles WHERE id = auth.uid())
  );

-- 11. Web Push Subscriptions (For background lock-screen notifications when app is closed)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  couple_id UUID REFERENCES public.couples(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Push subscriptions accessible by owner or partner" ON public.push_subscriptions
  FOR ALL USING (
    user_id = auth.uid() OR
    couple_id IN (SELECT couple_id FROM public.profiles WHERE id = auth.uid())
  );

