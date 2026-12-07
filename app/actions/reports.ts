'use server'

import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { reports } from '@/lib/db/schema'
import {
  REPORT_CATEGORIES,
  REPORT_PATH_PATTERN,
  REPORT_STATUSES,
  type ReportCategory,
  type ReportStatus,
} from '@/lib/report-meta'
import { getUserId } from '@/lib/session'

export type SubmitReportInput = {
  path: string
  screenTitle: string
  categories: string[]
  detail: string
  viewport: string
  userAgent: string
}

export type SubmitReportResult = { ok: true } | { ok: false; error: string }

const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

export async function submitReport(input: SubmitReportInput): Promise<SubmitReportResult> {
  const path = clip(input?.path, 300)
  if (!REPORT_PATH_PATTERN.test(path)) return { ok: false, error: '画面の情報が取れませんでした' }

  const picked = Array.isArray(input.categories) ? input.categories : []
  const categories = REPORT_CATEGORIES.filter((c): c is ReportCategory => picked.includes(c))
  if (categories.length === 0) return { ok: false, error: '種類を1つ以上えらんでください' }

  try {
    await db.insert(reports).values({
      userId: await getUserId(),
      path,
      screenTitle: clip(input.screenTitle, 200),
      categories,
      detail: clip(input.detail, 2000),
      viewport: clip(input.viewport, 30),
      userAgent: clip(input.userAgent, 300),
    })
  } catch (error) {
    console.error('[reports] failed to save report', error)
    return { ok: false, error: '保存できませんでした。もう一度ためしてください' }
  }

  revalidatePath('/reports')
  return { ok: true }
}

export async function setReportStatus(id: number, status: ReportStatus) {
  if (!Number.isInteger(id) || !REPORT_STATUSES.includes(status)) return
  await db.update(reports).set({ status }).where(eq(reports.id, id))
  revalidatePath('/reports')
}
