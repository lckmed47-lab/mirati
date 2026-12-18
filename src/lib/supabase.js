import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY, APP_ID } from './config.js'

export { SUPABASE_URL, SUPABASE_KEY, APP_ID }
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  db: { schema: APP_ID },
  // مفتاح جلسة خاص بالتطبيق: لا تختلط الجلسات مع تطبيقات أخرى على النطاق نفسه
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'sb-mirati-auth' },
})
