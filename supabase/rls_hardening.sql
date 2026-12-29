-- YouthCreative Supabase Hardening (RLS Policies)
-- Jalankan di Supabase SQL Editor untuk mengunci akses tabel profiles, events, guests, dan orders.
-- Catatan: Gunakan SUPABASE_SERVICE_ROLE_KEY hanya di backend (/api/*), JANGAN pernah di browser.

-- 1. Enable RLS on all sensitive tables
ALTER TABLE IF EXISTS public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.orders ENABLE ROW LEVEL SECURITY;

-- Helper: Check whether the current authenticated user is an owner
CREATE OR REPLACE FUNCTION public.yc_is_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'owner'
  );
$$;

-- 2. PROFILES: users can only read their own profile; owners can read all; nobody self-escalates role
REVOKE ALL ON public.profiles FROM anon;

DROP POLICY IF EXISTS "profiles_select_self_or_owner" ON public.profiles;
CREATE POLICY "profiles_select_self_or_owner"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.yc_is_owner());

DROP POLICY IF EXISTS "profiles_update_owner_only" ON public.profiles;
CREATE POLICY "profiles_update_owner_only"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.yc_is_owner())
  WITH CHECK (public.yc_is_owner());

-- 3. EVENTS:
--    - Do NOT expose access_token, client_email, client_phone to anon!
--    - Grant SELECT only on public non-sensitive columns for anon role.
--    - Owners & event owners (authenticated) can manage their rows.
REVOKE SELECT ON public.events FROM anon;
DO $$
DECLARE
  v_cols text;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position)
  INTO v_cols
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'events'
    AND column_name IN (
      'id', 'slug', 'status', 'package_tier', 'package_name', 'theme_id', 'theme_name',
      'couple_title', 'couple_names', 'groom_name', 'groom_nickname', 'bride_name', 'bride_nickname',
      'wedding_date', 'event_date', 'wedding_time', 'venue_name', 'venue_address',
      'maps_url', 'gallery_urls', 'qr_checkin_active', 'invitation_data', 'updated_at'
    );
  IF v_cols IS NOT NULL THEN
    EXECUTE format('GRANT SELECT (%s) ON public.events TO anon', v_cols);
  END IF;
END $$;

DROP POLICY IF EXISTS "events_public_read_live" ON public.events;
CREATE POLICY "events_public_read_live"
  ON public.events FOR SELECT
  TO anon
  USING (status = 'Live');

DROP POLICY IF EXISTS "events_auth_select_owner_or_client" ON public.events;
CREATE POLICY "events_auth_select_owner_or_client"
  ON public.events FOR SELECT
  TO authenticated
  USING (owner_user_id = auth.uid() OR public.yc_is_owner());

DROP POLICY IF EXISTS "events_auth_update_owner_or_client" ON public.events;
CREATE POLICY "events_auth_update_owner_or_client"
  ON public.events FOR UPDATE
  TO authenticated
  USING (owner_user_id = auth.uid() OR public.yc_is_owner())
  WITH CHECK (owner_user_id = auth.uid() OR public.yc_is_owner());

DROP POLICY IF EXISTS "events_owner_insert_delete" ON public.events;
CREATE POLICY "events_owner_insert_delete"
  ON public.events FOR ALL
  TO authenticated
  USING (public.yc_is_owner())
  WITH CHECK (public.yc_is_owner());

-- Prevent non-owner authenticated clients from mutating privileged columns (status, token, billing, ownership)
CREATE OR REPLACE FUNCTION public.yc_protect_event_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN NEW;
  END IF;
  IF NOT public.yc_is_owner() THEN
    IF NEW.id IS DISTINCT FROM OLD.id
      OR NEW.slug IS DISTINCT FROM OLD.slug
      OR NEW.status IS DISTINCT FROM OLD.status
      OR NEW.package_tier IS DISTINCT FROM OLD.package_tier
      OR NEW.package_name IS DISTINCT FROM OLD.package_name
      OR NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id
      OR NEW.access_token IS DISTINCT FROM OLD.access_token
      OR NEW.token_enabled IS DISTINCT FROM OLD.token_enabled
      OR NEW.amount IS DISTINCT FROM OLD.amount
      OR NEW.payment_status IS DISTINCT FROM OLD.payment_status
      OR NEW.order_code IS DISTINCT FROM OLD.order_code
    THEN
      RAISE EXCEPTION 'Forbidden: only studio owners may modify privileged event fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_yc_protect_event_privileged_columns ON public.events;
CREATE TRIGGER trg_yc_protect_event_privileged_columns
  BEFORE UPDATE ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.yc_protect_event_privileged_columns();

-- 4. GUESTS:
--    - Anon can only INSERT RSVP on Live events and SELECT non-PII RSVP columns (no phone/group/check-in).
--    - Authenticated client owner & studio owner can read/manage guests for their own event.
REVOKE SELECT ON public.guests FROM anon;
DO $$
DECLARE
  v_cols text;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position)
  INTO v_cols
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'guests'
    AND column_name IN (
      'id', 'event_id', 'invitation_slug', 'name', 'guest_name',
      'status', 'guest_count', 'message', 'sticker', 'created_at'
    );
  IF v_cols IS NOT NULL THEN
    EXECUTE format('GRANT SELECT (%s) ON public.guests TO anon', v_cols);
  END IF;
END $$;

DROP POLICY IF EXISTS "guests_public_read_live_rsvp" ON public.guests;
CREATE POLICY "guests_public_read_live_rsvp"
  ON public.guests FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = guests.event_id
        AND e.status = 'Live'
    )
  );

DROP POLICY IF EXISTS "guests_public_insert_live_rsvp" ON public.guests;
CREATE POLICY "guests_public_insert_live_rsvp"
  ON public.guests FOR INSERT
  TO anon
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = guests.event_id
        AND e.status = 'Live'
    )
  );

DROP POLICY IF EXISTS "guests_auth_manage_own_event" ON public.guests;
CREATE POLICY "guests_auth_manage_own_event"
  ON public.guests FOR ALL
  TO authenticated
  USING (
    public.yc_is_owner()
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = guests.event_id
        AND e.owner_user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.yc_is_owner()
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = guests.event_id
        AND e.owner_user_id = auth.uid()
    )
  );

-- 5. ORDERS:
--    - Public checkout form may INSERT only (NO SELECT / UPDATE / DELETE for anon).
--    - Only authenticated owners may read/update/delete orders.
REVOKE ALL ON public.orders FROM anon;
GRANT INSERT ON public.orders TO anon;

DROP POLICY IF EXISTS "orders_public_insert_only" ON public.orders;
CREATE POLICY "orders_public_insert_only"
  ON public.orders FOR INSERT
  TO anon
  WITH CHECK (status = 'Pesanan Baru');

DROP POLICY IF EXISTS "orders_owner_full_access" ON public.orders;
CREATE POLICY "orders_owner_full_access"
  ON public.orders FOR ALL
  TO authenticated
  USING (public.yc_is_owner())
  WITH CHECK (public.yc_is_owner());
