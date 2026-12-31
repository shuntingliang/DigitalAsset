import type { LucideIcon } from 'lucide-react'
import { Boxes, ClipboardList, History, LayoutTemplate, Palette, SwatchBook } from 'lucide-react'

export type RouteKey = 'components' | 'styles' | 'themes' | 'pages' | 'forms' | 'versions'

export interface NavItem {
  key: RouteKey
  label: string
  icon: LucideIcon
  description: string
}

export const NAV_GROUPS: { code: string; title: string; items: NavItem[] }[] = [
  {
    code: 'SD-078',
    title: '组件规范管理',
    items: [
      { key: 'components', label: '组件管理', icon: Boxes, description: '维护标准组件、配置属性与样式映射' },
      { key: 'styles', label: '样式规范', icon: Palette, description: '统一管理平台视觉样式项' },
      { key: 'themes', label: '主题管理', icon: SwatchBook, description: '管理主题与设计变量' },
    ],
  },
  {
    code: 'SD-009',
    title: '页面与表单设计',
    items: [
      { key: 'pages', label: '页面设计', icon: LayoutTemplate, description: '可视化编排页面结构与样式' },
      { key: 'forms', label: '表单设计', icon: ClipboardList, description: '配置业务字段与表单组件' },
      { key: 'versions', label: '设计版本', icon: History, description: '查看设计快照与版本恢复' },
    ],
  },
]

export const ROUTE_TITLES: Record<RouteKey, string> = {
  components: '组件管理',
  styles: '样式规范',
  themes: '主题管理',
  pages: '页面设计',
  forms: '表单设计',
  versions: '设计版本',
}

export function isRouteKey(value: string): value is RouteKey {
  return ['components', 'styles', 'themes', 'pages', 'forms', 'versions'].includes(value)
}
