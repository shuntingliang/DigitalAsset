export function cn(...args: Array<string | false | null | undefined>) {
  return args.filter(Boolean).join(' ')
}

let counter = 0
export function uid(prefix = 'id') {
  counter += 1
  return `${prefix}-${Date.now().toString(36)}-${counter}-${Math.random().toString(36).slice(2, 6)}`
}

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function pad(n: number) {
  return n < 10 ? `0${n}` : String(n)
}

export function formatDateTime(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`
}

export function formatDate(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function shortId(id: string) {
  return id.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase()
}

/** 样式值是否为主题变量引用：@color-primary */
export function isThemeRef(value?: string) {
  return !!value && value.trim().startsWith('@')
}

export function themeRefCode(value: string) {
  return value.trim().slice(1)
}

/** 从 "16px" | "50%" | "100" 中提取数字 */
export function numericValue(value?: string) {
  if (!value) return ''
  const match = String(value).match(/-?\d+(\.\d+)?/)
  return match ? match[0] : ''
}

export function unitOf(value?: string) {
  if (!value) return ''
  const match = String(value).match(/(px|%|vh|rem|em|deg)$/)
  return match ? match[1] : ''
}

export function withUnit(value: string, unit: string) {
  const num = String(value).replace(/(px|%|vh|rem|em|deg)$/, '')
  return `${num}${unit}`
}
