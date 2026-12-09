-- is_trusted() is only used inside guard triggers (run as owner): not callable from the API.
revoke execute on function public.is_trusted() from public, anon, authenticated;
