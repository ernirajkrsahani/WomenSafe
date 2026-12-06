-- SafeHer Community Danger Zones & Safe-Route Reports Migration
CREATE TABLE IF NOT EXISTS public.danger_zones (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  label TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('dark_spot', 'harassment', 'isolated', 'safe_hub')),
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  note TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.danger_zones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view community danger zones"
  ON public.danger_zones FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can report danger zones"
  ON public.danger_zones FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own danger zone reports"
  ON public.danger_zones FOR DELETE
  USING (auth.uid() = user_id);
