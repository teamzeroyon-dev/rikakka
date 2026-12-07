import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { UsageTracker } from '@/components/UsageTracker'
import { ReportButton } from '@/components/ReportButton'
import './globals.css'

export const metadata: Metadata = {
  title: 'さわって わかる さんすう・りか',
  description: 'おもりを動かして、てこの ひみつを 見つけよう。',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ja" className="light bg-background">
      <head>
        {/* Loaded at runtime instead of next/font: Noto Sans JP ships ~100 unicode-range
            slices per weight, and resolving all of them at build time failed on deploy. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&display=swap"
        />
      </head>
      <body className="antialiased">
        <UsageTracker />
        <div className="game-shell">
          <div className="game-stage">
            <div className="game-viewport">{children}</div>
            <ReportButton />
          </div>
        </div>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
