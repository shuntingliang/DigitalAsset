import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type {
  ComponentDef,
  ComponentEventDef,
  ComponentPropDef,
  ComponentSlotDef,
  ComponentStyleMapping,
  DesignVersion,
  FormDef,
  PageDef,
  StyleSpec,
  ThemeDef,
  ThemeVariable,
} from '@/types'
import { seedData } from '@/data/seed'
import { clone, formatDateTime, uid } from '@/lib/utils'
import { compareVersion } from '@/lib/design'

export const CURRENT_USER = '林晚晴'

function highestVersion(versions: DesignVersion[]) {
  return versions.reduce<DesignVersion | undefined>(
    (latest, item) => (!latest || compareVersion(item.version, latest.version) > 0 ? item : latest),
    undefined,
  )
}

function bumpMinor(version: string) {
  const [major, minor] = version.split('.').map((n) => parseInt(n, 10) || 0)
  return `${major}.${minor + 1}.0`
}

function bumpPatch(version: string) {
  const parts = version.split('.').map((n) => parseInt(n, 10) || 0)
  return `${parts[0]}.${parts[1]}.${(parts[2] || 0) + 1}`
}

export interface StyleSpecRef {
  componentName: string
  componentCode: string
  mappingId: string
}

interface StoreState {
  styleSpecs: StyleSpec[]
  components: ComponentDef[]
  themes: ThemeDef[]
  pages: PageDef[]
  forms: FormDef[]
  versions: DesignVersion[]

  resetAll: () => void

  // 样式规范
  addStyleSpec: (data: Omit<StyleSpec, 'id' | 'updatedAt'>) => StyleSpec
  updateStyleSpec: (id: string, patch: Partial<StyleSpec>) => void
  toggleStyleSpec: (id: string) => void
  deleteStyleSpec: (id: string) => { ok: boolean; refs: StyleSpecRef[] }

  // 组件
  addComponent: (data: Omit<ComponentDef, 'id' | 'updatedAt'>) => ComponentDef
  updateComponent: (id: string, patch: Partial<ComponentDef>) => void
  duplicateComponent: (id: string) => void
  toggleComponentStatus: (id: string) => void
  addComponentProp: (componentId: string, prop: Omit<ComponentPropDef, 'id'>) => void
  updateComponentProp: (componentId: string, propId: string, patch: Partial<ComponentPropDef>) => void
  deleteComponentProp: (componentId: string, propId: string) => void
  addStyleMapping: (componentId: string, mapping: Omit<ComponentStyleMapping, 'id'>) => void
  updateStyleMapping: (componentId: string, mappingId: string, patch: Partial<ComponentStyleMapping>) => void
  deleteStyleMapping: (componentId: string, mappingId: string) => void
  addComponentEvent: (componentId: string, event: Omit<ComponentEventDef, 'id'>) => void
  updateComponentEvent: (componentId: string, eventId: string, patch: Partial<ComponentEventDef>) => void
  deleteComponentEvent: (componentId: string, eventId: string) => void
  addComponentSlot: (componentId: string, slot: Omit<ComponentSlotDef, 'id'>) => void
  updateComponentSlot: (componentId: string, slotId: string, patch: Partial<ComponentSlotDef>) => void
  deleteComponentSlot: (componentId: string, slotId: string) => void

  // 主题
  addTheme: (data: Omit<ThemeDef, 'id' | 'history' | 'updatedAt' | 'version'>) => ThemeDef
  updateTheme: (id: string, patch: Partial<ThemeDef>) => void
  duplicateTheme: (id: string) => void
  setThemeStatus: (id: string, status: ThemeDef['status']) => void
  createThemeVersion: (id: string, note: string) => void
  restoreThemeVersion: (id: string, version: string) => void
  addThemeVariable: (themeId: string, variable: Omit<ThemeVariable, 'id'>) => void
  updateThemeVariable: (themeId: string, variableId: string, patch: Partial<ThemeVariable>) => void
  deleteThemeVariable: (themeId: string, variableId: string) => { ok: boolean; reason?: string }

  // 页面与表单
  updatePage: (id: string, page: PageDef) => void
  addPage: (page: PageDef) => void
  updateForm: (id: string, form: FormDef) => void

  // 设计版本
  createDesignVersion: (resourceType: '页面' | '表单', resourceId: string, note: string) => DesignVersion | null
  restoreDesignVersion: (versionId: string) => DesignVersion | null
}

/** 单文件 HTML 以 file:// 打开时 localStorage 可能不可用，回退到内存存储 */
function createSafeStorage(): Storage {
  try {
    const probe = '__lc_storage_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return window.localStorage
  } catch {
    const memory = new Map<string, string>()
    return {
      get length() {
        return memory.size
      },
      clear: () => memory.clear(),
      getItem: (key: string) => (memory.has(key) ? memory.get(key)! : null),
      key: (index: number) => Array.from(memory.keys())[index] ?? null,
      removeItem: (key: string) => {
        memory.delete(key)
      },
      setItem: (key: string, value: string) => {
        memory.set(key, value)
      },
    } as Storage
  }
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      ...clone(seedData),

      resetAll: () => set({ ...clone(seedData) }),

      // ======== 样式规范 ========
      addStyleSpec: (data) => {
        const spec: StyleSpec = { ...data, id: uid('ss'), updatedAt: formatDateTime() }
        set((s) => ({ styleSpecs: [spec, ...s.styleSpecs] }))
        return spec
      },
      updateStyleSpec: (id, patch) =>
        set((s) => ({
          styleSpecs: s.styleSpecs.map((item) =>
            item.id === id ? { ...item, ...patch, id, updatedAt: formatDateTime() } : item,
          ),
        })),
      toggleStyleSpec: (id) =>
        set((s) => ({
          styleSpecs: s.styleSpecs.map((item) =>
            item.id === id ? { ...item, enabled: !item.enabled, updatedAt: formatDateTime() } : item,
          ),
        })),
      deleteStyleSpec: (id) => {
        const { components } = get()
        const refs: StyleSpecRef[] = []
        components.forEach((component) => {
          component.styleMappings.forEach((mapping) => {
            if (mapping.styleSpecId === id) {
              refs.push({ componentName: component.name, componentCode: component.code, mappingId: mapping.id })
            }
          })
        })
        if (refs.length > 0) return { ok: false, refs }
        set((s) => ({ styleSpecs: s.styleSpecs.filter((item) => item.id !== id) }))
        return { ok: true, refs }
      },

      // ======== 组件 ========
      addComponent: (data) => {
        const component: ComponentDef = { ...data, id: uid('cmp'), updatedAt: formatDateTime() }
        set((s) => ({ components: [component, ...s.components] }))
        return component
      },
      updateComponent: (id, patch) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === id ? { ...c, ...patch, id, updatedAt: formatDateTime() } : c,
          ),
        })),
      duplicateComponent: (id) =>
        set((s) => {
          const source = s.components.find((c) => c.id === id)
          if (!source) return s
          const copy: ComponentDef = clone(source)
          copy.id = uid('cmp')
          copy.name = `${source.name} 副本`
          copy.code = `${source.code}Copy`
          copy.status = 'disabled'
          copy.version = '1.0.0'
          copy.props = copy.props.map((p) => ({ ...p, id: uid('cp') }))
          copy.styleMappings = copy.styleMappings.map((m) => ({ ...m, id: uid('cm') }))
          copy.events = copy.events.map((e) => ({ ...e, id: uid('ce') }))
          copy.slots = copy.slots.map((sl) => ({ ...sl, id: uid('cs') }))
          copy.updatedAt = formatDateTime()
          return { components: [copy, ...s.components] }
        }),
      toggleComponentStatus: (id) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === id
              ? { ...c, status: c.status === 'enabled' ? 'disabled' : 'enabled', updatedAt: formatDateTime() }
              : c,
          ),
        })),
      addComponentProp: (componentId, prop) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === componentId
              ? { ...c, props: [...c.props, { ...prop, id: uid('cp') }], updatedAt: formatDateTime() }
              : c,
          ),
        })),
      updateComponentProp: (componentId, propId, patch) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === componentId
              ? {
                  ...c,
                  props: c.props.map((p) => (p.id === propId ? { ...p, ...patch } : p)),
                  updatedAt: formatDateTime(),
                }
              : c,
          ),
        })),
      deleteComponentProp: (componentId, propId) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === componentId
              ? { ...c, props: c.props.filter((p) => p.id !== propId), updatedAt: formatDateTime() }
              : c,
          ),
        })),
      addStyleMapping: (componentId, mapping) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === componentId
              ? { ...c, styleMappings: [...c.styleMappings, { ...mapping, id: uid('cm') }], updatedAt: formatDateTime() }
              : c,
          ),
        })),
      updateStyleMapping: (componentId, mappingId, patch) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === componentId
              ? {
                  ...c,
                  styleMappings: c.styleMappings.map((m) => (m.id === mappingId ? { ...m, ...patch } : m)),
                  updatedAt: formatDateTime(),
                }
              : c,
          ),
        })),
      deleteStyleMapping: (componentId, mappingId) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === componentId
              ? {
                  ...c,
                  styleMappings: c.styleMappings.filter((m) => m.id !== mappingId),
                  updatedAt: formatDateTime(),
                }
              : c,
          ),
        })),
      addComponentEvent: (componentId, event) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === componentId
              ? { ...c, events: [...c.events, { ...event, id: uid('ce') }], updatedAt: formatDateTime() }
              : c,
          ),
        })),
      updateComponentEvent: (componentId, eventId, patch) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === componentId
              ? {
                  ...c,
                  events: c.events.map((e) => (e.id === eventId ? { ...e, ...patch } : e)),
                  updatedAt: formatDateTime(),
                }
              : c,
          ),
        })),
      deleteComponentEvent: (componentId, eventId) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === componentId
              ? { ...c, events: c.events.filter((e) => e.id !== eventId), updatedAt: formatDateTime() }
              : c,
          ),
        })),
      addComponentSlot: (componentId, slot) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === componentId
              ? { ...c, slots: [...c.slots, { ...slot, id: uid('cs') }], updatedAt: formatDateTime() }
              : c,
          ),
        })),
      updateComponentSlot: (componentId, slotId, patch) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === componentId
              ? {
                  ...c,
                  slots: c.slots.map((sl) => (sl.id === slotId ? { ...sl, ...patch } : sl)),
                  updatedAt: formatDateTime(),
                }
              : c,
          ),
        })),
      deleteComponentSlot: (componentId, slotId) =>
        set((s) => ({
          components: s.components.map((c) =>
            c.id === componentId
              ? { ...c, slots: c.slots.filter((sl) => sl.id !== slotId), updatedAt: formatDateTime() }
              : c,
          ),
        })),

      // ======== 主题 ========
      addTheme: (data) => {
        const theme: ThemeDef = {
          ...data,
          id: uid('theme'),
          version: '1.0.0',
          history: [
            {
              version: '1.0.0',
              date: formatDateTime(),
              note: '主题初始版本',
              variables: clone(data.variables),
            },
          ],
          updatedAt: formatDateTime(),
        }
        set((s) => ({ themes: [theme, ...s.themes] }))
        return theme
      },
      updateTheme: (id, patch) =>
        set((s) => ({
          themes: s.themes.map((t) => (t.id === id ? { ...t, ...patch, id, updatedAt: formatDateTime() } : t)),
        })),
      duplicateTheme: (id) =>
        set((s) => {
          const source = s.themes.find((t) => t.id === id)
          if (!source) return s
          const copy: ThemeDef = clone(source)
          copy.id = uid('theme')
          copy.name = `${source.name} 副本`
          copy.code = `${source.code}_copy`
          copy.status = 'disabled'
          copy.version = '1.0.0'
          copy.variables = copy.variables.map((v) => ({ ...v, id: uid('tv') }))
          copy.history = [
            {
              version: '1.0.0',
              date: formatDateTime(),
              note: `复制自「${source.name}」`,
              variables: clone(copy.variables),
            },
          ]
          copy.updatedAt = formatDateTime()
          return { themes: [copy, ...s.themes] }
        }),
      setThemeStatus: (id, status) =>
        set((s) => ({
          themes: s.themes.map((t) => (t.id === id ? { ...t, status, updatedAt: formatDateTime() } : t)),
        })),
      createThemeVersion: (id, note) =>
        set((s) => ({
          themes: s.themes.map((t) => {
            if (t.id !== id) return t
            const version = bumpMinor(t.version)
            const record = {
              version,
              date: formatDateTime(),
              note: note || '更新设计变量',
              variables: clone(t.variables),
            }
            return { ...t, version, history: [...t.history, record], updatedAt: formatDateTime() }
          }),
        })),
      restoreThemeVersion: (id, version) =>
        set((s) => ({
          themes: s.themes.map((t) => {
            if (t.id !== id) return t
            const target = t.history.find((h) => h.version === version)
            if (!target) return t
            const nextVersion = bumpMinor(t.version)
            return {
              ...t,
              variables: clone(target.variables),
              version: nextVersion,
              history: [
                ...t.history,
                {
                  version: nextVersion,
                  date: formatDateTime(),
                  note: `恢复自 v${version}`,
                  variables: clone(target.variables),
                },
              ],
              updatedAt: formatDateTime(),
            }
          }),
        })),
      addThemeVariable: (themeId, variable) =>
        set((s) => ({
          themes: s.themes.map((t) =>
            t.id === themeId
              ? { ...t, variables: [...t.variables, { ...variable, id: uid('tv') }], updatedAt: formatDateTime() }
              : t,
          ),
        })),
      updateThemeVariable: (themeId, variableId, patch) =>
        set((s) => ({
          themes: s.themes.map((t) =>
            t.id === themeId
              ? {
                  ...t,
                  variables: t.variables.map((v) => (v.id === variableId ? { ...v, ...patch } : v)),
                  updatedAt: formatDateTime(),
                }
              : t,
          ),
        })),
      deleteThemeVariable: (themeId, variableId) => {
        const theme = get().themes.find((t) => t.id === themeId)
        if (!theme) return { ok: false, reason: '主题不存在' }
        const target = theme.variables.find((v) => v.id === variableId)
        if (!target) return { ok: false, reason: '变量不存在' }
        const usedByPage = [...get().pages, ...get().forms].some((resource) =>
          JSON.stringify(resource).includes(`@${target.code}`),
        )
        if (usedByPage) return { ok: false, reason: '该变量已被页面样式引用，无法删除' }
        set((s) => ({
          themes: s.themes.map((t) =>
            t.id === themeId ? { ...t, variables: t.variables.filter((v) => v.id !== variableId) } : t,
          ),
        }))
        return { ok: true }
      },

      // ======== 页面与表单 ========
      updatePage: (id, page) =>
        set((s) => ({
          pages: s.pages.map((p) => (p.id === id ? { ...clone(page), updatedAt: formatDateTime() } : p)),
        })),
      addPage: (page) => set((s) => ({ pages: [page, ...s.pages] })),
      updateForm: (id, form) =>
        set((s) => ({
          forms: s.forms.map((f) => (f.id === id ? { ...clone(form), updatedAt: formatDateTime() } : f)),
        })),

      // ======== 设计版本 ========
      createDesignVersion: (resourceType, resourceId, note) => {
        const state = get()
        const resource =
          resourceType === '页面'
            ? state.pages.find((p) => p.id === resourceId)
            : state.forms.find((f) => f.id === resourceId)
        if (!resource) return null
        const existing = state.versions.filter((v) => v.resourceId === resourceId && v.resourceType === resourceType)
        const latest = highestVersion(existing)
        const version = latest ? bumpPatch(latest.version) : '1.0.0'
        const record: DesignVersion = {
          id: uid('ver'),
          resourceId,
          resourceName: resourceType === '页面' ? (resource as PageDef).settings.name : (resource as FormDef).name,
          resourceType,
          version,
          status: '当前',
          creator: CURRENT_USER,
          createdAt: formatDateTime(),
          publishedAt: '',
          note: note || '设计成果快照',
          snapshot: clone(resource),
        }
        set((s) => ({
          versions: [
            record,
            ...s.versions.map((v) =>
              v.resourceId === resourceId && v.resourceType === resourceType && v.status === '当前'
                ? { ...v, status: '历史' as const }
                : v,
            ),
          ],
        }))
        return record
      },
      restoreDesignVersion: (versionId) => {
        const state = get()
        const target = state.versions.find((v) => v.id === versionId)
        if (!target) return null
        const now = formatDateTime()
        const existing = state.versions.filter(
          (v) => v.resourceId === target.resourceId && v.resourceType === target.resourceType,
        )
        const latest = highestVersion(existing)
        const newVersion = latest ? bumpPatch(latest.version) : target.version
        const restoredSnapshot =
          target.resourceType === '页面'
            ? ({ ...clone(target.snapshot as PageDef), updatedAt: now } as PageDef)
            : ({ ...clone(target.snapshot as FormDef), updatedAt: now } as FormDef)
        const record: DesignVersion = {
          id: uid('ver'),
          resourceId: target.resourceId,
          resourceName: target.resourceName,
          resourceType: target.resourceType,
          version: newVersion,
          status: '当前',
          creator: CURRENT_USER,
          createdAt: now,
          publishedAt: '',
          note: `从 v${target.version} 恢复`,
          snapshot: clone(restoredSnapshot),
        }
        set((s) => ({
          pages:
            target.resourceType === '页面'
              ? s.pages.map((p) => (p.id === target.resourceId ? (restoredSnapshot as PageDef) : p))
              : s.pages,
          forms:
            target.resourceType === '表单'
              ? s.forms.map((f) => (f.id === target.resourceId ? (restoredSnapshot as FormDef) : f))
              : s.forms,
          versions: [
            record,
            ...s.versions.map((v) =>
              v.resourceId === target.resourceId && v.resourceType === target.resourceType
                ? v.status === '当前'
                  ? { ...v, status: '历史' as const }
                  : v
                : v,
            ),
          ],
        }))
        return record
      },
    }),
    {
      name: 'lowcode-design-center-v6',
      version: 1,
      storage: createJSONStorage(createSafeStorage),
    },
  ),
)
