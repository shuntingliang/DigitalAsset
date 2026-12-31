import type { CSSProperties } from 'react'
import type {
  ComponentDef,
  ComponentStyleMapping,
  DesignNode,
  PageDef,
  StyleSpec,
  ThemeDef,
} from '@/types'

export const SHADOW_MAP: Record<string, string> = {
  none: 'none',
  light: '0 1px 2px rgba(16, 24, 40, 0.06), 0 1px 3px rgba(16, 24, 40, 0.08)',
  medium: '0 8px 24px rgba(16, 24, 40, 0.12)',
}

export const SHADOW_LABEL: Record<string, string> = {
  none: '无阴影',
  light: '轻量阴影',
  medium: '中等阴影',
}

export type StyleSource = 'instance' | 'theme' | 'default'

export interface ResolvedStyleValue {
  value: string
  source: StyleSource
  themeCode?: string
  note?: string
}

export function getThemeVar(theme: ThemeDef | undefined, code: string, overrides?: Record<string, string>) {
  if (overrides && overrides[code]) {
    return { value: overrides[code], overridden: true }
  }
  const found = theme?.variables.find((item) => item.code === code)
  return found ? { value: found.value, overridden: false } : undefined
}

export function resolveMappingValue(
  mapping: ComponentStyleMapping,
  nodeStyles: Record<string, string> | undefined,
  theme: ThemeDef | undefined,
  overrides?: Record<string, string>,
): ResolvedStyleValue {
  const raw = nodeStyles?.[mapping.id]
  if (raw) {
    if (raw.startsWith('@')) {
      const code = raw.slice(1)
      const themeValue = getThemeVar(theme, code, overrides)
      if (themeValue) {
        return {
          value: themeValue.value,
          source: 'theme',
          themeCode: code,
          note: themeValue.overridden ? '页面级主题覆盖' : undefined,
        }
      }
    } else {
      return { value: raw, source: 'instance' }
    }
  }
  if (mapping.defaultValue.startsWith('@')) {
    const code = mapping.defaultValue.slice(1)
    const themeValue = getThemeVar(theme, code, overrides)
    if (themeValue) return { value: themeValue.value, source: 'theme', themeCode: code }
  }
  return { value: mapping.defaultValue, source: 'default' }
}

const SIMPLE_KEYS = new Set([
  'width',
  'height',
  'borderRadius',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'padding',
  'margin',
  'gap',
  'textAlign',
  'objectFit',
])

export interface ResolvedEntry {
  mapping: ComponentStyleMapping
  spec: StyleSpec
  resolved: ResolvedStyleValue
}

export function resolveComponentStyles(
  component: ComponentDef | undefined,
  node: DesignNode,
  theme: ThemeDef | undefined,
  overrides: Record<string, string> | undefined,
  specs: Record<string, StyleSpec>,
): { css: CSSProperties; entries: ResolvedEntry[] } {
  const css: CSSProperties = {}
  const entries: ResolvedEntry[] = []
  if (!component) return { css, entries }
  component.styleMappings.forEach((mapping) => {
    if (mapping.sinceVersion && node.componentVersion && compareVersion(node.componentVersion, mapping.sinceVersion) < 0) {
      return
    }
    const spec = specs[mapping.styleSpecId]
    if (!spec) return
    const resolved = resolveMappingValue(mapping, node.styles, theme, overrides)
    entries.push({ mapping, spec, resolved })
    const value = resolved.value
    if (spec.code === 'textColor') {
      css.color = value
      return
    }
    if (spec.code === 'backgroundColor') {
      css.backgroundColor = value
      return
    }
    if (spec.code === 'borderColor') {
      css.borderColor = value
      return
    }
    if (spec.code === 'boxShadow') {
      css.boxShadow = SHADOW_MAP[value] || value
      return
    }
    if (spec.code === 'opacity') {
      const num = parseFloat(value)
      css.opacity = Number.isNaN(num) ? undefined : Math.max(0, Math.min(1, num / 100))
      return
    }
    if (SIMPLE_KEYS.has(spec.code)) {
      // @ts-expect-error 动态样式键
      css[spec.code] = value
    }
  })
  return { css, entries }
}

export function getNodeById(nodes: DesignNode[], id: string): DesignNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node
    if (node.children) {
      const found = getNodeById(node.children, id)
      if (found) return found
    }
  }
  return undefined
}

export function findNodePath(nodes: DesignNode[], id: string, path: DesignNode[] = []): DesignNode[] | null {
  for (const node of nodes) {
    if (node.id === id) return [...path, node]
    if (node.children) {
      const result = findNodePath(node.children, id, [...path, node])
      if (result) return result
    }
  }
  return null
}

export function findParent(nodes: DesignNode[], id: string, parent: DesignNode | null = null): DesignNode | null {
  for (const node of nodes) {
    if (node.id === id) return parent
    if (node.children) {
      const result = findParent(node.children, id, node)
      if (result) return result
    }
  }
  return null
}

export function updateNode(nodes: DesignNode[], id: string, updater: (node: DesignNode) => DesignNode): DesignNode[] {
  return nodes.map((node) => {
    if (node.id === id) return updater(node)
    if (node.children) return { ...node, children: updateNode(node.children, id, updater) }
    return node
  })
}

export function removeNode(nodes: DesignNode[], id: string): DesignNode[] {
  return nodes
    .filter((node) => node.id !== id)
    .map((node) => (node.children ? { ...node, children: removeNode(node.children, id) } : node))
}

export function insertNode(
  nodes: DesignNode[],
  targetId: string,
  newNode: DesignNode,
  position: 'inside' | 'before' | 'after',
): DesignNode[] {
  const insertInto = (list: DesignNode[]): { result: DesignNode[]; done: boolean } => {
    for (let index = 0; index < list.length; index += 1) {
      const node = list[index]
      if (node.id === targetId) {
        const before = position === 'inside' ? [node] : position === 'before' ? [newNode, node] : [node, newNode]
        const targetNode =
          position === 'inside'
            ? { ...node, children: [...(node.children || []), newNode] }
            : undefined
        const result = position === 'inside'
          ? [...list.slice(0, index), targetNode as DesignNode, ...list.slice(index + 1)]
          : [...list.slice(0, index), ...before, ...list.slice(index + 1)]
        return { result, done: true }
      }
      if (node.children) {
        const child = insertInto(node.children)
        if (child.done) {
          return {
            result: [...list.slice(0, index), { ...node, children: child.result }, ...list.slice(index + 1)],
            done: true,
          }
        }
      }
    }
    return { result: list, done: false }
  }
  return insertInto(nodes).result
}

export function appendToParent(nodes: DesignNode[], parentId: string | null, newNode: DesignNode): DesignNode[] {
  if (!parentId) return [...nodes, newNode]
  return updateNode(nodes, parentId, (parent) => ({
    ...parent,
    children: [...(parent.children || []), newNode],
  }))
}

export function isDescendant(nodes: DesignNode[], ancestorId: string, targetId: string): boolean {
  const ancestor = getNodeById(nodes, ancestorId)
  if (!ancestor) return false
  const walk = (node: DesignNode): boolean => {
    if (node.id === targetId) return true
    return (node.children || []).some(walk)
  }
  return (ancestor.children || []).some(walk)
}

export const CONTAINER_CODES = ['Section', 'Grid', 'Card']

export function canContain(component: ComponentDef | undefined) {
  if (!component) return false
  return CONTAINER_CODES.includes(component.code)
}

export function countNodes(nodes: DesignNode[]): number {
  return nodes.reduce((total, node) => total + 1 + (node.children ? countNodes(node.children) : 0), 0)
}

export function pageTheme(page: PageDef, themes: ThemeDef[]) {
  return themes.find((theme) => theme.id === page.settings.themeId)
}

export interface ComponentUpgradeInfo {
  nodeId: string
  nodeName: string
  componentCode: string
  componentName: string
  currentVersion: string
  latestVersion: string
  changes: string[]
  addedProps: string[]
  addedStyles: string[]
}

export function getComponentUpgrades(
  nodes: DesignNode[],
  components: ComponentDef[],
  specs: Record<string, StyleSpec>,
): ComponentUpgradeInfo[] {
  const result: ComponentUpgradeInfo[] = []
  const walk = (list: DesignNode[]) => {
    list.forEach((node) => {
      if (node.kind === 'component' && node.componentCode) {
        const def = components.find((c) => c.code === node.componentCode)
        if (def && node.componentVersion && def.version !== node.componentVersion) {
          const newer = def.versionHistory.filter(
            (item) => compareVersion(item.version, node.componentVersion || '0.0.0') > 0,
          )
          if (newer.length > 0) {
            result.push({
              nodeId: node.id,
              nodeName: node.name,
              componentCode: def.code,
              componentName: def.name,
              currentVersion: node.componentVersion,
              latestVersion: def.version,
              changes: newer.flatMap((item) => item.changes),
              addedProps: newer.flatMap((item) => item.addedProps || []),
              addedStyles: newer
                .flatMap((item) => item.addedStyleSpecIds || [])
                .map((id) => specs[id]?.name || id),
            })
          }
        }
      }
      if (node.children) walk(node.children)
    })
  }
  walk(nodes)
  return result
}

export function compareVersion(a: string, b: string) {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0)
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] || 0) - (pb[i] || 0)
    if (diff !== 0) return diff
  }
  return 0
}
