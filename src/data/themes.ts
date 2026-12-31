import type { ThemeDef, ThemeVariable, ThemeVersionRecord } from '@/types'

function v(
  id: string,
  name: string,
  code: string,
  category: ThemeVariable['category'],
  styleSpecCode: string,
  value: string,
  description?: string,
): ThemeVariable {
  return { id, name, code, category, styleSpecCode, value, description }
}

const defaultVars: ThemeVariable[] = [
  v('tv-1', '品牌主色', 'color-primary', '颜色', 'backgroundColor', '#2563EB', '主操作、链接与强调色'),
  v('tv-2', '主色悬停', 'color-primary-hover', '颜色', 'backgroundColor', '#1D4ED8'),
  v('tv-3', '页面背景', 'color-background', '颜色', 'backgroundColor', '#F5F7FA'),
  v('tv-4', '卡片背景', 'color-surface', '颜色', 'backgroundColor', '#FFFFFF'),
  v('tv-5', '正文文字', 'color-text', '颜色', 'textColor', '#1F2937'),
  v('tv-6', '次要文字', 'color-text-secondary', '颜色', 'textColor', '#6B7280'),
  v('tv-7', '分割线', 'color-border', '颜色', 'borderColor', '#E5E7EB'),
  v('tv-8', '成功色', 'color-success', '颜色', 'textColor', '#16A34A'),
  v('tv-9', '警告色', 'color-warning', '颜色', 'textColor', '#D97706'),
  v('tv-10', '危险色', 'color-danger', '颜色', 'textColor', '#DC2626'),
  v('tv-11', '正文字号', 'font-size-base', '字体', 'fontSize', '14px'),
  v('tv-12', '辅助字号', 'font-size-sm', '字体', 'fontSize', '12px'),
  v('tv-13', '标题字号', 'font-size-lg', '字体', 'fontSize', '16px'),
  v('tv-14', '常规字重', 'font-weight-regular', '字体', 'fontWeight', '400'),
  v('tv-15', '标准间距', 'spacing-base', '间距', 'gap', '8px'),
  v('tv-16', '区块间距', 'spacing-md', '间距', 'gap', '16px'),
  v('tv-17', '大间距', 'spacing-lg', '间距', 'gap', '24px'),
  v('tv-18', '基础圆角', 'radius-base', '圆角', 'borderRadius', '6px'),
  v('tv-19', '卡片圆角', 'radius-card', '圆角', 'borderRadius', '8px'),
  v('tv-20', '卡片阴影', 'shadow-card', '阴影', 'boxShadow', 'light', '平台预设的轻量投影'),
]

function historyFrom(vars: ThemeVariable[]): ThemeVariable[] {
  return JSON.parse(JSON.stringify(vars)) as ThemeVariable[]
}

function defaultHistory(): ThemeVersionRecord[] {
  const v100 = historyFrom(defaultVars).map((item) =>
    item.code === 'color-primary' ? { ...item, value: '#1E6FD9' } : item,
  )
  const v110 = historyFrom(defaultVars).map((item) =>
    item.code === 'color-primary' ? { ...item, value: '#2563EB' } : item,
  )
  return [
    { version: '1.0.0', date: '2026-11-08 10:00', note: '主题初始版本', variables: v100 },
    { version: '1.1.0', date: '2026-11-29 15:30', note: '调整品牌主色，补充语义色变量', variables: v110 },
    { version: '1.2.0', date: '2026-12-22 11:20', note: '新增卡片阴影与间距变量', variables: historyFrom(defaultVars) },
  ]
}

const darkVars: ThemeVariable[] = [
  v('tv-d1', '品牌主色', 'color-primary', '颜色', 'backgroundColor', '#3B82F6'),
  v('tv-d2', '主色悬停', 'color-primary-hover', '颜色', 'backgroundColor', '#60A5FA'),
  v('tv-d3', '页面背景', 'color-background', '颜色', 'backgroundColor', '#0F172A'),
  v('tv-d4', '卡片背景', 'color-surface', '颜色', 'backgroundColor', '#1E293B'),
  v('tv-d5', '正文文字', 'color-text', '颜色', 'textColor', '#E2E8F0'),
  v('tv-d6', '次要文字', 'color-text-secondary', '颜色', 'textColor', '#94A3B8'),
  v('tv-d7', '分割线', 'color-border', '颜色', 'borderColor', '#334155'),
  v('tv-d8', '成功色', 'color-success', '颜色', 'textColor', '#22C55E'),
  v('tv-d9', '警告色', 'color-warning', '颜色', 'textColor', '#F59E0B'),
  v('tv-d10', '危险色', 'color-danger', '颜色', 'textColor', '#F87171'),
  v('tv-d11', '正文字号', 'font-size-base', '字体', 'fontSize', '14px'),
  v('tv-d12', '辅助字号', 'font-size-sm', '字体', 'fontSize', '12px'),
  v('tv-d13', '标题字号', 'font-size-lg', '字体', 'fontSize', '16px'),
  v('tv-d14', '常规字重', 'font-weight-regular', '字体', 'fontWeight', '400'),
  v('tv-d15', '标准间距', 'spacing-base', '间距', 'gap', '8px'),
  v('tv-d16', '区块间距', 'spacing-md', '间距', 'gap', '16px'),
  v('tv-d17', '大间距', 'spacing-lg', '间距', 'gap', '24px'),
  v('tv-d18', '基础圆角', 'radius-base', '圆角', 'borderRadius', '6px'),
  v('tv-d19', '卡片圆角', 'radius-card', '圆角', 'borderRadius', '8px'),
  v('tv-d20', '卡片阴影', 'shadow-card', '阴影', 'boxShadow', 'medium'),
]

const brandVars: ThemeVariable[] = [
  v('tv-b1', '品牌主色', 'color-primary', '颜色', 'backgroundColor', '#0F766E'),
  v('tv-b2', '主色悬停', 'color-primary-hover', '颜色', 'backgroundColor', '#115E59'),
  v('tv-b3', '页面背景', 'color-background', '颜色', 'backgroundColor', '#F7F9F9'),
  v('tv-b4', '卡片背景', 'color-surface', '颜色', 'backgroundColor', '#FFFFFF'),
  v('tv-b5', '正文文字', 'color-text', '颜色', 'textColor', '#172B2A'),
  v('tv-b6', '次要文字', 'color-text-secondary', '颜色', 'textColor', '#5F7371'),
  v('tv-b7', '分割线', 'color-border', '颜色', 'borderColor', '#DDE7E6'),
  v('tv-b8', '成功色', 'color-success', '颜色', 'textColor', '#0E9F6E'),
  v('tv-b9', '警告色', 'color-warning', '颜色', 'textColor', '#C27803'),
  v('tv-b10', '危险色', 'color-danger', '颜色', 'textColor', '#D03801'),
  v('tv-b11', '正文字号', 'font-size-base', '字体', 'fontSize', '14px'),
  v('tv-b12', '辅助字号', 'font-size-sm', '字体', 'fontSize', '12px'),
  v('tv-b13', '标题字号', 'font-size-lg', '字体', 'fontSize', '16px'),
  v('tv-b14', '常规字重', 'font-weight-regular', '字体', 'fontWeight', '400'),
  v('tv-b15', '标准间距', 'spacing-base', '间距', 'gap', '8px'),
  v('tv-b16', '区块间距', 'spacing-md', '间距', 'gap', '16px'),
  v('tv-b17', '大间距', 'spacing-lg', '间距', 'gap', '24px'),
  v('tv-b18', '基础圆角', 'radius-base', '圆角', 'borderRadius', '6px'),
  v('tv-b19', '卡片圆角', 'radius-card', '圆角', 'borderRadius', '8px'),
  v('tv-b20', '卡片阴影', 'shadow-card', '阴影', 'boxShadow', 'light'),
]

export const themes: ThemeDef[] = [
  {
    id: 'theme-default',
    name: '默认主题',
    code: 'theme_default',
    description: '平台默认视觉主题，适用于大多数企业后台管理场景。',
    status: 'enabled',
    version: '1.2.0',
    variables: defaultVars,
    history: defaultHistory(),
    updatedAt: '2026-12-22 11:20',
  },
  {
    id: 'theme-dark',
    name: '深色主题',
    code: 'theme_dark',
    description: '深色界面主题，适用于数据大屏与低光环境下的作业场景。',
    status: 'disabled',
    version: '1.0.0',
    variables: darkVars,
    history: [
      { version: '1.0.0', date: '2026-12-05 14:00', note: '深色主题首个版本', variables: historyFrom(darkVars) },
    ],
    updatedAt: '2026-12-05 14:00',
  },
  {
    id: 'theme-brand',
    name: '企业品牌主题',
    code: 'theme_brand',
    description: '基于企业品牌色定制的主题，用于对外门户与品牌化应用。',
    status: 'enabled',
    version: '1.0.0',
    variables: brandVars,
    history: [
      { version: '1.0.0', date: '2026-12-15 09:30', note: '品牌主题首个版本', variables: historyFrom(brandVars) },
    ],
    updatedAt: '2026-12-15 09:30',
  },
]

export const themeMap: Record<string, ThemeDef> = Object.fromEntries(themes.map((t) => [t.code, t]))
