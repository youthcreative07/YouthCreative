-- ==============================================================================
-- YouthCreative Supabase Migration: Ensure standard columns on events table
-- Safe & idempotent (can be executed anytime in Supabase SQL Editor).
-- ==============================================================================

ALTER TABLE IF EXISTS public.events
  ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Draft',
  ADD COLUMN IF NOT EXISTS package_tier VARCHAR(100),
  ADD COLUMN IF NOT EXISTS package_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS theme_id VARCHAR(120),
  ADD COLUMN IF NOT EXISTS theme_name VARCHAR(120),
  ADD COLUMN IF NOT EXISTS couple_title TEXT,
  ADD COLUMN IF NOT EXISTS couple_names TEXT,
  ADD COLUMN IF NOT EXISTS groom_name TEXT,
  ADD COLUMN IF NOT EXISTS groom_nickname TEXT,
  ADD COLUMN IF NOT EXISTS bride_name TEXT,
  ADD COLUMN IF NOT EXISTS bride_nickname TEXT,
  ADD COLUMN IF NOT EXISTS wedding_date VARCHAR(50),
  ADD COLUMN IF NOT EXISTS event_date VARCHAR(50),
  ADD COLUMN IF NOT EXISTS wedding_time VARCHAR(50),
  ADD COLUMN IF NOT EXISTS venue_name TEXT,
  ADD COLUMN IF NOT EXISTS venue_address TEXT,
  ADD COLUMN IF NOT EXISTS maps_url TEXT,
  ADD COLUMN IF NOT EXISTS gallery_urls JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS qr_checkin_active BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS invitation_data JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Refresh PostgREST schema cache immediately
NOTIFY pgrst, 'reload schema';
