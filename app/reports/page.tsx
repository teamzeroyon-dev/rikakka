import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { and, arrayContains, desc, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { reports } from '@/lib/db/schema'
import { CATEGORY_INFO, REPORT_CATEGORIES, type ReportCategory, type ReportStatus } from '@/lib/report-meta'
import { setReportStatus } from '@/app/actions/reports'
import { requireUser } from '@/lib/require-user'

export const metadata = { title: '画面の報告' }

type StatusFilter = ReportStatus | 'all'
const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'open', label: '未対応' },
  { value: 'resolved', label: '対応済み' },
  { value: 'all', label: 'すべて' },
]

const CATEGORY_TONE: Record<ReportCategory, string> = {
  layout: 'bg-destructive/10 text-destructive',
  quality: 'bg-[#f7c94b]/30 text-[#7a5a10]',
  content: 'bg-[#286b8e]/15 text-[#174d70]',
}

const dateFormat = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', dateStyle: 'short', timeStyle: 'short' })

function filterHref(status: StatusFilter, category: ReportCategory | 'all') {
  const params = new URLSearchParams()
  if (status !== 'open') params.set('status', status)
  if (category !== 'all') params.set('category', category)
  const query = params.toString()
  return query ? `/reports?${query}` : '/reports'
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'true' : undefined}
      className={
        active
          ? 'flex min-h-10 items-center rounded-full border-2 border-[#0e4b69] bg-[#f7c94b] px-4 text-sm font-black text-[#3d3a38]'
          : 'flex min-h-10 items-center rounded-full border-2 border-border bg-card px-4 text-sm font-bold text-muted-foreground'
      }
    >
      {children}
    </Link>
  )
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; category?: string }>
}) {
  await requireUser()
  const params = await searchParams
  const status: StatusFilter = params.status === 'resolved' || params.status === 'all' ? params.status : 'open'
  const category = REPORT_CATEGORIES.find((c) => c === params.category) ?? 'all'

  const where = and(
    status === 'all' ? undefined : eq(reports.status, status),
    category === 'all' ? undefined : arrayContains(reports.categories, [category]),
  )

  const [rows, totals, byPath] = await Promise.all([
    db.select().from(reports).where(where).orderBy(desc(reports.createdAt)).limit(200),
    db
      .select({ status: reports.status, count: sql<number>`count(*)::int` })
      .from(reports)
      .groupBy(reports.status),
    db
      .select({ path: reports.path, count: sql<number>`count(*)::int` })
      .from(reports)
      .where(eq(reports.status, 'open'))
      .groupBy(reports.path)
      .orderBy(desc(sql`count(*)`), reports.path)
      .limit(30),
  ])

  const openCount = totals.find((t) => t.status === 'open')?.count ?? 0
  const resolvedCount = totals.find((t) => t.status === 'resolved')?.count ?? 0

  return (
    <main className="min-h-[var(--stage-h)] bg-background px-5 py-6 text-foreground">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <header className="flex items-center gap-3">
          <Link href="/" aria-label="マップにもどる" className="flex size-12 items-center justify-center rounded-lg border border-border">
            <ArrowLeft />
          </Link>
          <div className="flex flex-col">
            <h1 className="text-xl font-black text-balance">画面の報告</h1>
            <p className="text-sm text-muted-foreground">
              未対応 {openCount} 件 / 対応済み {resolvedCount} 件
            </p>
          </div>
        </header>

        <section aria-labelledby="by-screen" className="flex flex-col gap-3">
          <h2 id="by-screen" className="text-base font-black">
            画面ごとの未対応件数
          </h2>
          {byPath.length === 0 ? (
            <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground shadow-sm">未対応の報告はありません。</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {byPath.map((row) => (
                <li key={row.path}>
                  <Link
                    href={row.path}
                    className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 shadow-sm"
                  >
                    <span className="truncate font-mono text-sm">{row.path}</span>
                    <span className="shrink-0 rounded-full bg-destructive/10 px-3 py-1 text-sm font-black text-destructive">
                      {row.count} 件
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="all-reports" className="flex flex-col gap-4">
          <h2 id="all-reports" className="text-base font-black">
            報告の一覧
          </h2>
          <nav aria-label="絞り込み" className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              {STATUS_FILTERS.map((f) => (
                <Chip key={f.value} href={filterHref(f.value, category)} active={status === f.value}>
                  {f.label}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Chip href={filterHref(status, 'all')} active={category === 'all'}>
                すべての種類
              </Chip>
              {REPORT_CATEGORIES.map((c) => (
                <Chip key={c} href={filterHref(status, c)} active={category === c}>
                  {CATEGORY_INFO[c].label}
                </Chip>
              ))}
            </div>
          </nav>

          {rows.length === 0 ? (
            <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground shadow-sm">この条件の報告はありません。</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {rows.map((r) => {
                const resolved = r.status === 'resolved'
                return (
                  <li key={r.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      {REPORT_CATEGORIES.filter((c) => r.categories.includes(c)).map((c) => (
                        <span key={c} className={`rounded-full px-3 py-1 text-xs font-black ${CATEGORY_TONE[c]}`}>
                          {CATEGORY_INFO[c].label}
                        </span>
                      ))}
                      {resolved && (
                        <span className="rounded-full bg-muted px-3 py-1 text-xs font-black text-muted-foreground">対応済み</span>
                      )}
                      <time dateTime={r.createdAt.toISOString()} className="ml-auto text-xs text-muted-foreground">
                        {dateFormat.format(r.createdAt)}
                      </time>
                    </div>

                    <div className="flex flex-col gap-1">
                      <Link href={r.path} className="font-mono text-sm font-bold underline underline-offset-4">
                        {r.path}
                      </Link>
                      {r.screenTitle && <p className="text-sm text-muted-foreground">{r.screenTitle}</p>}
                    </div>

                    {r.detail ? (
                      <p className="text-sm leading-6 break-words whitespace-pre-wrap">{r.detail}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">(詳細なし)</p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-muted-foreground">
                        画面サイズ {r.viewport || '不明'}
                        {r.userAgent ? ` / ${r.userAgent.slice(0, 80)}` : ''}
                      </p>
                      <form action={setReportStatus.bind(null, r.id, resolved ? 'open' : 'resolved')}>
                        <button
                          type="submit"
                          className="min-h-10 rounded-full border-2 border-[#0e4b69] bg-card px-4 text-sm font-black text-[#0e4b69]"
                        >
                          {resolved ? '未対応にもどす' : '対応済みにする'}
                        </button>
                      </form>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
