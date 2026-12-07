import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

// Development build: there is no login. Every visitor is the same fixed user so
// coins, progress, avatar and ranking all keep working without cookies.
export const DEV_USER_ID = 'dev-user'
const DEV_USER = { id: DEV_USER_ID, name: 'かいはつ', prefecture: '東京都' }

let ensuring: Promise<void> | null = null

function ensureDevUser() {
  if (!ensuring) {
    ensuring = db
      .insert(users)
      .values(DEV_USER)
      .onConflictDoNothing()
      .then(() => undefined)
      .catch((error) => {
        // Retry on the next call instead of caching a failed insert.
        ensuring = null
        throw error
      })
  }
  return ensuring
}

export async function getCurrentUser() {
  await ensureDevUser()
  const [user] = await db.select().from(users).where(eq(users.id, DEV_USER_ID)).limit(1)
  return user
}

export async function getCurrentUserId() {
  await ensureDevUser()
  return DEV_USER_ID
}

export async function getUserId() {
  return getCurrentUserId()
}
