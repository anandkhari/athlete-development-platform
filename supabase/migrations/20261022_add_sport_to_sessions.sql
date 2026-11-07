-- Migration: Add sport column to public.sessions
-- Target Institution: Little India Public School (bf5fe0b1-4942-494c-be60-a02a44d54da0)

-- 1. Add sport column safely if it does not already exist
ALTER TABLE public.sessions 
ADD COLUMN IF NOT EXISTS sport VARCHAR(32) NULL;

-- 2. Add check constraint for supported sports (permitting NULL for unassigned legacy records)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_sessions_sport'
    ) THEN
        ALTER TABLE public.sessions 
        ADD CONSTRAINT chk_sessions_sport 
        CHECK (sport IS NULL OR sport IN ('football', 'khokho', 'swimming', 'general'));
    END IF;
END $$;

-- 3. Add composite index for rapid date-range and sport queries on the calendar
CREATE INDEX IF NOT EXISTS idx_sessions_school_date_sport 
ON public.sessions (school_id, session_date, sport);

-- 4. Idempotent backfill for existing LIPS sessions based on verified attendance records
-- (Preserves legacy records by only updating where participating students have a clear primary_sport)
UPDATE public.sessions s
SET sport = subquery.primary_sport
FROM (
    SELECT 
        sa.session_id,
        p.primary_sport
    FROM public.session_attendance sa
    JOIN public.players p ON sa.player_id = p.id
    GROUP BY sa.session_id, p.primary_sport
) subquery
WHERE s.id = subquery.session_id
  AND s.sport IS NULL;
