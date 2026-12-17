-- MANUAL SQL (spec 8): enable RLS, with no policies, on Prisma's own
-- migration history table too, so the public Supabase key cannot read it.
-- Conditional because Prisma's shadow database has no such table.
DO $$
BEGIN
  IF to_regclass('public."_prisma_migrations"') IS NOT NULL THEN
    ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
  END IF;
END
$$;
