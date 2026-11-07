-- Migration: Add sport column to public.coaches
-- Target Institution: Little India Public School (bf5fe0b1-4942-494c-be60-a02a44d54da0)

ALTER TABLE public.coaches
ADD COLUMN IF NOT EXISTS sport VARCHAR(64) NULL;

-- Backfill default sports for existing LIPS coaches
UPDATE public.coaches
SET sport = 'Football'
WHERE lower(name) LIKE '%anas%' AND sport IS NULL;

UPDATE public.coaches
SET sport = 'Kho Kho'
WHERE lower(name) LIKE '%farhan%' AND sport IS NULL;

