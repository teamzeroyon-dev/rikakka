import { redirect } from 'next/navigation'

// Development build: login was removed. Old bookmarks land on the map.
export default function LoginPage() {
  redirect('/')
}
