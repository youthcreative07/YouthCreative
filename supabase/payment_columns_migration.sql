-- ==============================================================================
-- YouthCreative Supabase Migration: Add Payment Columns to orders & events tables
-- Run this in your Supabase SQL Editor if payment columns do not exist yet.
-- ==============================================================================

ALTER TABLE IF EXISTS public.orders
  ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'Belum Bayar',
  ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) DEFAULT 'BCA',
  ADD COLUMN IF NOT EXISTS total_amount NUMERIC(12, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paid_amount NUMERIC(12, 2) DEFAULT 0;

ALTER TABLE IF EXISTS public.events
  ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'Belum Bayar',
  ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) DEFAULT 'BCA';

-- Optional index for faster filtering on payment status
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders(payment_status);
