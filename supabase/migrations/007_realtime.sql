-- Live updates: the parent's app sees a video the moment it is sent; the team sees parents' messages and replies arrive.
-- Realtime respects RLS, so each user only receives rows they are allowed to read.
alter publication supabase_realtime add table public.video_jobs, public.parent_requests, public.watch_logs;
