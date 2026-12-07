import { getCurrentUser } from '@/lib/session'

// Development build: no login gate. Kept so every page keeps a single place
// that resolves "who is playing".
export async function requireUser() {
  return getCurrentUser()
}
