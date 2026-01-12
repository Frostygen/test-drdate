
-- SCHEMA.SQL
-- Combined from codebase analysis (no existing SQL files found)
-- Source: Derived from TypeScript usage in:
--  - services/userService.ts (Triggers, Users table)
--  - services/historyService.ts (Requests table structure)
--  - services/usageService.ts (Users table columns)
--  - services/geminiService.ts (Storage 'screenshots')
--  - supabase/functions/generate-rizz/index.ts (Styles table structure)

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TABLES

-- Table: public.users
-- Stores user profile and subscription/usage data.
-- Synced with auth.users via trigger.
CREATE TABLE IF NOT EXISTS public.users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  subscription_tier TEXT DEFAULT 'rookie', -- 'rookie', 'doktor'
  daily_credits_used INTEGER DEFAULT 0,  -- Used as "period usage" in code
  total_requests INTEGER DEFAULT 0,
  last_credit_reset DATE DEFAULT CURRENT_DATE,
  last_generation_at TIMESTAMPTZ, -- For throttling
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: public.requests
-- Stores history of generated Rizz.
CREATE TABLE IF NOT EXISTS public.requests (
  request_id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.users(user_id) ON DELETE CASCADE NOT NULL,
  mode TEXT NOT NULL, -- 'opener' or 'reply'
  input_type TEXT NOT NULL, -- 'screenshot' or 'manual'
  selected_style TEXT, -- 'verspielt', 'charmant', etc.
  profile_data JSONB DEFAULT '{}'::jsonb, -- name, bio, platform, etc.
  generated_responses JSONB DEFAULT '[]'::jsonb, -- Array of {text, explanation, riskScore}
  credits_used INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: public.styles
-- Configuration for Rizz styles used by Edge Function.
CREATE TABLE IF NOT EXISTS public.styles (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  key TEXT UNIQUE NOT NULL, -- 'verspielt', 'charmant', etc.
  is_active BOOLEAN DEFAULT true,
  version INTEGER DEFAULT 1,
  system_rules JSONB DEFAULT '[]'::jsonb, -- Array of strings
  do_rules JSONB DEFAULT '[]'::jsonb,
  dont_rules JSONB DEFAULT '[]'::jsonb,
  tone JSONB DEFAULT '{}'::jsonb,
  output_contract JSONB DEFAULT '{}'::jsonb,
  few_shots JSONB DEFAULT '[]'::jsonb,
  temperature FLOAT DEFAULT 0.9,
  top_p FLOAT DEFAULT 0.95,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. INDEXES
CREATE INDEX IF NOT EXISTS idx_requests_user_id ON public.requests(user_id);
CREATE INDEX IF NOT EXISTS idx_requests_created_at ON public.requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_styles_key ON public.styles(key);

-- 4. TRIGGERS & FUNCTIONS

-- Function to handle new user creation from auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (user_id)
  VALUES (new.id);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call handle_new_user
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 5. RLS POLICIES

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.styles ENABLE ROW LEVEL SECURITY;

-- Users: Users can read/update their own data
CREATE POLICY "Users can view own data" ON public.users
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own data" ON public.users
  FOR UPDATE USING (auth.uid() = user_id);

-- Requests: Users can CRUD their own requests
CREATE POLICY "Users can view own requests" ON public.requests
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own requests" ON public.requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own requests" ON public.requests
  FOR DELETE USING (auth.uid() = user_id);

-- Styles: Read-only for authenticated users (or public if needed by client, 
-- though mainly used by Edge Function via Service Role)
-- Assuming Edge Function uses Service Role (bypasses RLS), but for safety:
CREATE POLICY "Styles are viewable by everyone" ON public.styles
  FOR SELECT USING (true);


-- 6. STORAGE

-- Create bucket 'screenshots' if not exists (Instructional, usually via UI/API)
INSERT INTO storage.buckets (id, name, public)
VALUES ('screenshots', 'screenshots', false)
ON CONFLICT (id) DO NOTHING;

-- Storage Policies
CREATE POLICY "Users can upload their own screenshots"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'screenshots' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view their own screenshots"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'screenshots' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

-- 7. SEED DATA (Styles)
-- Inferred from services/geminiService.ts mapStyleToGerman keys
INSERT INTO public.styles (key, system_rules, tone, output_contract)
VALUES 
  ('verspielt', '["Sei humorvoll", "Nutze Emojis"]'::jsonb, '{"fun": "high"}'::jsonb, '{}'::jsonb),
  ('charmant', '["Sei ein Gentleman", "Mache Komplimente"]'::jsonb, '{"charming": "high"}'::jsonb, '{}'::jsonb),
  ('direkt', '["Komm zum Punkt", "Sei selbstbewusst"]'::jsonb, '{"direct": "high"}'::jsonb, '{}'::jsonb),
  ('intellektuell', '["Nutze gehobene Sprache", "Sei tiefgründig"]'::jsonb, '{"smart": "high"}'::jsonb, '{}'::jsonb),
  ('push_pull', '["Sei neckisch", "Nutze Push-Pull Dynamik"]'::jsonb, '{"tease": "high"}'::jsonb, '{}'::jsonb)
ON CONFLICT (key) DO NOTHING;




















