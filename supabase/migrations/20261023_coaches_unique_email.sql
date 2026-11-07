-- Migration: Ensure unique email per institution on public.coaches
-- Target Institution: Little India Public School (bf5fe0b1-4942-494c-be60-a02a44d54da0)

ALTER TABLE public.coaches
ADD COLUMN IF NOT EXISTS phone TEXT NULL,
ADD COLUMN IF NOT EXISTS status VARCHAR(32) DEFAULT 'active';

CREATE UNIQUE INDEX IF NOT EXISTS uq_coaches_email 
ON public.coaches (school_id, lower(email));
