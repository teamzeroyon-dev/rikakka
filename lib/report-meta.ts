// Shared by the report dialog (client), the server action and the /reports page.
// Keep this file free of server-only imports so it is safe to bundle for the client.

export const REPORT_CATEGORIES = ['layout', 'quality', 'content'] as const
export type ReportCategory = (typeof REPORT_CATEGORIES)[number]

export const REPORT_STATUSES = ['open', 'resolved'] as const
export type ReportStatus = (typeof REPORT_STATUSES)[number]

export const CATEGORY_INFO: Record<ReportCategory, { label: string; hint: string }> = {
  layout: { label: '表示が崩れている', hint: '重なり・はみ出し・文字化け・操作できない など' },
  quality: { label: 'クオリティが低い', hint: '絵・動き・言い回しが雑、わかりにくい など' },
  content: { label: '内容そのものが不十分', hint: '説明や問題が足りない、間違っている など' },
}

// Only same-origin absolute paths. Rejects "//host", backslashes and anything with a scheme,
// because the path is rendered as a link on the /reports page.
export const REPORT_PATH_PATTERN = /^\/(?!\/)[\w\-./%~]*$/
