-- ==============================================================================
-- YouthCreative Full Supabase Setup & Schema Synchronization
-- Aman dijalankan berulang (idempotent) di Supabase SQL Editor untuk memastikan
-- seluruh 4 area (Publik, Admin, Owner Dashboard, Client-Admin) terhubung lancar.
-- ==============================================================================

-- 1. Tabel PROFILES (menentukan peran owner vs client)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  role VARCHAR(40) DEFAULT 'client',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger otomatis membuat baris profiles saat user baru dibuat di Supabase Auth
CREATE OR REPLACE FUNCTION public.yc_handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'client')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.yc_handle_new_user();

-- 2. Tabel EVENTS (data undangan, _site_config_, dan Magic Link klien)
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  status VARCHAR(50) DEFAULT 'Draft',
  package_tier VARCHAR(100),
  package_name VARCHAR(100),
  theme_id VARCHAR(120),
  theme_name VARCHAR(120),
  couple_title TEXT,
  couple_names TEXT,
  groom_name TEXT,
  groom_nickname TEXT,
  bride_name TEXT,
  bride_nickname TEXT,
  wedding_date VARCHAR(50),
  event_date VARCHAR(50),
  wedding_time VARCHAR(50),
  venue_name TEXT,
  venue_address TEXT,
  maps_url TEXT,
  gallery_urls JSONB DEFAULT '[]'::jsonb,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  client_email TEXT,
  client_phone TEXT,
  access_token TEXT,
  token_enabled BOOLEAN DEFAULT TRUE,
  qr_checkin_active BOOLEAN DEFAULT FALSE,
  amount NUMERIC(12, 2) DEFAULT 0,
  payment_status VARCHAR(50) DEFAULT 'Belum Bayar',
  payment_method VARCHAR(50) DEFAULT 'BCA',
  order_code TEXT,
  invitation_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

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
  ADD COLUMN IF NOT EXISTS owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS client_email TEXT,
  ADD COLUMN IF NOT EXISTS client_phone TEXT,
  ADD COLUMN IF NOT EXISTS access_token TEXT,
  ADD COLUMN IF NOT EXISTS token_enabled BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS qr_checkin_active BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS amount NUMERIC(12, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'Belum Bayar',
  ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) DEFAULT 'BCA',
  ADD COLUMN IF NOT EXISTS order_code TEXT,
  ADD COLUMN IF NOT EXISTS invitation_data JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 3. Tabel GUESTS (tamu undangan, RSVP, ucapan doa restu, & check-in QR)
CREATE TABLE IF NOT EXISTS public.guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  invitation_slug TEXT,
  name TEXT,
  guest_name TEXT,
  phone TEXT,
  guest_group VARCHAR(50) DEFAULT 'Teman',
  status VARCHAR(50) DEFAULT 'Belum Konfirmasi',
  guest_count INTEGER DEFAULT 1,
  message TEXT,
  sticker TEXT,
  checked_in BOOLEAN DEFAULT FALSE,
  checked_in_at TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE IF EXISTS public.guests
  ADD COLUMN IF NOT EXISTS event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS invitation_slug TEXT,
  ADD COLUMN IF NOT EXISTS name TEXT,
  ADD COLUMN IF NOT EXISTS guest_name TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS guest_group VARCHAR(50) DEFAULT 'Teman',
  ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Belum Konfirmasi',
  ADD COLUMN IF NOT EXISTS guest_count INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS message TEXT,
  ADD COLUMN IF NOT EXISTS sticker TEXT,
  ADD COLUMN IF NOT EXISTS checked_in BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS checked_in_at TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 4. Tabel ORDERS (pesanan masuk dari modal pemesanan publik)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_klien TEXT NOT NULL,
  no_wa TEXT NOT NULL,
  paket_pilihan TEXT,
  tema_pilihan TEXT,
  tanggal_acara TEXT,
  catatan TEXT,
  status VARCHAR(50) DEFAULT 'Pesanan Baru',
  payment_status VARCHAR(50) DEFAULT 'Belum Bayar',
  payment_method VARCHAR(50) DEFAULT 'BCA',
  total_amount NUMERIC(12, 2) DEFAULT 0,
  paid_amount NUMERIC(12, 2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE IF EXISTS public.orders
  ADD COLUMN IF NOT EXISTS paket_pilihan TEXT,
  ADD COLUMN IF NOT EXISTS tema_pilihan TEXT,
  ADD COLUMN IF NOT EXISTS tanggal_acara TEXT,
  ADD COLUMN IF NOT EXISTS catatan TEXT,
  ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Pesanan Baru',
  ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'Belum Bayar',
  ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) DEFAULT 'BCA',
  ADD COLUMN IF NOT EXISTS total_amount NUMERIC(12, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paid_amount NUMERIC(12, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_events_slug ON public.events(slug);
CREATE INDEX IF NOT EXISTS idx_guests_event_id ON public.guests(event_id);

-- Reload schema cache PostgREST
NOTIFY pgrst, 'reload schema';

-- ==============================================================================
-- CATATAN PENTING UNTUK OWNER STUDIO:
-- Setelah membuat akun admin/owner di Authentication -> Users, jalankan perintah ini
-- (ganti email dengan email admin Anda) agar akun memiliki hak akses Owner Console:
--
-- INSERT INTO public.profiles (id, email, role)
-- SELECT id, email, 'owner' FROM auth.users WHERE email = 'admin@domainanda.com'
-- ON CONFLICT (id) DO UPDATE SET role = 'owner';
-- ==============================================================================
