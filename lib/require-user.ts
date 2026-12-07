import { connection } from 'next/server'
import { getCurrentUser } from '@/lib/session'

// Development build: no login gate. Every page resolves the fixed dev user from the
// database, so it must render per request. Without the old cookie read, Next would
// otherwise try to prerender these pages (and hit the database) at build time.
export async function requireUser() {
  await connection()
  return getCurrentUser()
}
