/**
 * 表格展示统一口径：空值短横杠、时间戳转秒级字符串。
 * 全站表格共用，别在每个页面各写一份。
 */

/** 空值 → '—'：null / undefined / 纯空串都算空 */
export function fmtText(v: unknown): string {
  return v === null || v === undefined || String(v).trim() === '' ? '—' : String(v)
}

/** el-table formatter 直挂版：签名 (row, column, cellValue, index)，取 cellValue 判空 */
export function tableText(_row: unknown, _column: unknown, cellValue: unknown): string {
  return fmtText(cellValue)
}

/** 毫秒时间戳 → yyyy-MM-dd HH:mm:ss；空值返回 '—' */
export function fmtTime(ts?: number | null): string {
  if (!ts) return '—'
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return '—'
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} `
    + `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}
