'use client'

import { useEffect, useId, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Flag } from 'lucide-react'
import { submitReport } from '@/app/actions/reports'
import { CATEGORY_INFO, REPORT_CATEGORIES, type ReportCategory } from '@/lib/report-meta'

type ScreenContext = { path: string; screenTitle: string; viewport: string; userAgent: string }

export function ReportButton() {
  const pathname = usePathname()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const detailId = useId()
  const [context, setContext] = useState<ScreenContext | null>(null)
  const [picked, setPicked] = useState<ReportCategory[]>([])
  const [detail, setDetail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    if (!sent) return
    const timer = setTimeout(() => dialogRef.current?.close(), 1400)
    return () => clearTimeout(timer)
  }, [sent])

  // The list page is where reports are read; reporting on it would only add noise.
  if (pathname.startsWith('/reports')) return null

  const open = () => {
    // Stage pages switch between experiment / learn / quiz / clear on one URL,
    // so the current step is read from the page and added to the screen name.
    const heading = document.querySelector('h1')?.textContent?.trim() || document.title
    const phase = document.querySelector('[data-report-phase]')?.getAttribute('data-report-phase')
    setContext({
      path: pathname,
      screenTitle: phase ? `${heading} / ${phase}` : heading,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      userAgent: navigator.userAgent,
    })
    setPicked([])
    setDetail('')
    setSent(false)
    setError(null)
    dialogRef.current?.showModal()
  }

  const toggle = (category: ReportCategory) =>
    setPicked((current) => (current.includes(category) ? current.filter((c) => c !== category) : [...current, category]))

  const canSubmit = picked.length > 0 && !isPending && !sent

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!canSubmit || !context) return
    setError(null)
    startTransition(async () => {
      const result = await submitReport({ ...context, categories: picked, detail })
      if (result.ok) setSent(true)
      else setError(result.error)
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label="この画面を報告する"
        className="fixed bottom-18 left-3 z-40 flex h-11 items-center gap-2 rounded-full border-2 border-[#0e4b69] bg-white/95 px-4 text-sm font-black text-[#0e4b69] shadow-[0_3px_0_#174d70] active:translate-y-0.5 lg:absolute"
      >
        <Flag className="size-4" aria-hidden="true" />
        報告
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(event) => {
          // The form fills the dialog, so a click that lands on the dialog itself is the backdrop.
          if (event.target === dialogRef.current) dialogRef.current?.close()
        }}
        className="m-auto max-h-[90dvh] w-[min(92vw,30rem)] overflow-y-auto rounded-3xl border-2 border-[#0e4b69] bg-[#fffbf5] p-0 text-[#3d3a38] shadow-[0_6px_0_#174d70] backdrop:bg-black/50"
      >
        {sent ? (
          <div role="status" className="flex flex-col items-center gap-2 p-8 text-center">
            <p className="text-lg font-black">報告を送りました</p>
            <p className="text-sm text-[#8a8478]">ありがとうございます。</p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-4 p-5">
            <header className="flex flex-col gap-1">
              <h2 id={titleId} className="text-lg font-black text-balance">
                この画面を報告
              </h2>
              {context && (
                <p className="text-xs leading-5 break-all text-[#8a8478]">
                  対象: <span className="font-mono font-bold text-[#3d3a38]">{context.path}</span>
                  {context.screenTitle ? `（${context.screenTitle}）` : ''}
                </p>
              )}
            </header>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-black">どんな問題ですか？（複数えらべます）</legend>
              {REPORT_CATEGORIES.map((category) => {
                const checked = picked.includes(category)
                return (
                  <label
                    key={category}
                    className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border-2 p-3 ${
                      checked ? 'border-[#0e4b69] bg-[#f7c94b]/25' : 'border-[#e4dfce] bg-white'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(category)}
                      className="mt-0.5 size-5 shrink-0 accent-[#0e4b69]"
                    />
                    <span className="flex flex-col">
                      <span className="text-sm font-black">{CATEGORY_INFO[category].label}</span>
                      <span className="text-xs leading-5 text-[#8a8478]">{CATEGORY_INFO[category].hint}</span>
                    </span>
                  </label>
                )
              })}
            </fieldset>

            <div className="flex flex-col gap-2">
              <label htmlFor={detailId} className="text-sm font-black">
                詳細
              </label>
              <textarea
                id={detailId}
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
                rows={4}
                maxLength={2000}
                placeholder="どこが、どうおかしいか。どう直してほしいか。"
                className="rounded-2xl border-2 border-[#e4dfce] bg-white p-3 text-base leading-6 outline-none focus:border-[#0e4b69]"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm font-bold text-destructive">
                {error}
              </p>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="min-h-12 flex-1 rounded-2xl border-2 border-[#e4dfce] bg-white font-black"
              >
                キャンセル
              </button>
              <button
                type="submit"
                disabled={!canSubmit}
                className="min-h-12 flex-1 rounded-2xl border-2 border-[#0e4b69] bg-[#f7c94b] font-black shadow-[0_3px_0_#174d70] disabled:opacity-50 disabled:shadow-none"
              >
                {isPending ? '送信中…' : '送信'}
              </button>
            </div>

            <Link
              href="/reports"
              onClick={() => dialogRef.current?.close()}
              className="self-center text-sm font-bold text-[#0e4b69] underline underline-offset-4"
            >
              報告の一覧を見る
            </Link>
          </form>
        )}
      </dialog>
    </>
  )
}
