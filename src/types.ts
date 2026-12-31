// ============ 通用 ============
export type ComponentTypeKey = 'basic' | 'form' | 'layout' | 'data'

export const COMPONENT_TYPE_LABEL: Record<ComponentTypeKey, string> = {
  basic: '基础组件',
  form: '表单组件',
  layout: '布局组件',
  data: '数据组件',
}

export type DataType = 'String' | 'Number' | 'Boolean' | 'Enum' | 'Color' | 'Date' | 'Reference'

export type StyleDataType = 'Number' | 'Enum' | 'Color' | 'Shadow' | 'String'

export type StyleCategory = '尺寸类' | '字体类' | '颜色类' | '边框类' | '背景类' | '阴影类' | '间距类' | '布局类'

export interface EnumOption {
  label: string
  value: string
}

// ============ SD-078 样式规范 ============
export interface StyleSpec {
  id: string
  name: string
  code: string
  category: StyleCategory
  dataType: StyleDataType
  units: string[]
  defaultValue: string
  min?: number
  max?: number
  options?: EnumOption[]
  description?: string
  enabled: boolean
  updatedAt: string
}

// ============ SD-078 组件 ============
export interface ComponentPropDef {
  id: string
  name: string
  code: string
  dataType: DataType
  defaultValue: string
  required?: boolean
  options?: EnumOption[]
  description?: string
}

export interface ComponentStyleMapping {
  id: string
  styleSpecId: string
  defaultValue: string
  required: boolean
  constraint?: string
  sinceVersion?: string
}

export interface ComponentEventDef {
  id: string
  name: string
  code: string
  description: string
}

export interface ComponentSlotDef {
  id: string
  name: string
  code: string
  description: string
  allowMultiple: boolean
  allowedComponents: string[]
}

export interface ComponentVersionRecord {
  version: string
  date: string
  note: string
  changes: string[]
  addedProps?: string[]
  addedStyleSpecIds?: string[]
}

export interface ComponentDef {
  id: string
  name: string
  code: string
  type: ComponentTypeKey
  description: string
  icon: string
  status: 'enabled' | 'disabled'
  version: string
  props: ComponentPropDef[]
  styleMappings: ComponentStyleMapping[]
  events: ComponentEventDef[]
  slots: ComponentSlotDef[]
  versionHistory: ComponentVersionRecord[]
  updatedAt: string
}

// ============ SD-078 主题 ============
export type ThemeVarCategory = '颜色' | '字体' | '间距' | '圆角' | '阴影'

export interface ThemeVariable {
  id: string
  name: string
  code: string
  category: ThemeVarCategory
  styleSpecCode: string
  value: string
  description?: string
}

export interface ThemeVersionRecord {
  version: string
  date: string
  note: string
  variables: ThemeVariable[]
}

export interface ThemeDef {
  id: string
  name: string
  code: string
  description: string
  status: 'enabled' | 'disabled'
  version: string
  variables: ThemeVariable[]
  history: ThemeVersionRecord[]
  updatedAt: string
}

// ============ SD-009 页面设计 ============
export type DesignNodeKind = 'section' | 'component'

export interface DesignNode {
  id: string
  kind: DesignNodeKind
  componentCode?: string
  name: string
  componentVersion?: string
  props: Record<string, any>
  styles: Record<string, string>
  layout: Record<string, string>
  children?: DesignNode[]
  hidden?: boolean
}

export interface PageSettings {
  name: string
  code: string
  description: string
  pageType: string
  layoutMode: 'fluid' | 'fixed'
  direction: 'column' | 'row'
  contentWidth: number
  padding: number
  gap: number
  backgroundColor: string
  fontFamily: string
  baseFontSize: number
  textColor: string
  themeId: string
  themeOverrides: Record<string, string>
}

export interface PageDef {
  id: string
  settings: PageSettings
  status: 'draft' | 'published'
  nodes: DesignNode[]
  createdAt: string
  updatedAt: string
}

// ============ SD-009 表单设计 ============
export interface ValidationRule {
  id: string
  type: 'minLength' | 'maxLength' | 'pattern' | 'min' | 'max'
  value: string
  message: string
}

export interface FormField {
  id: string
  name: string
  code: string
  dataType: DataType
  componentCode: string
  required: boolean
  defaultValue: string
  placeholder: string
  helpText?: string
  colSpan: number
  options?: EnumOption[]
  rules: ValidationRule[]
  styles: Record<string, string>
  props: Record<string, any>
}

export interface FormDef {
  id: string
  name: string
  code: string
  description: string
  entity: string
  columns: number
  labelPosition: 'top' | 'left'
  labelWidth: number
  size: 'small' | 'default' | 'large'
  themeId: string
  fields: FormField[]
  updatedAt: string
}

// ============ 设计版本 ============
export type DesignResourceType = '页面' | '表单'
export type DesignVersionStatus = '当前' | '已发布' | '历史'

export interface DesignVersion {
  id: string
  resourceId: string
  resourceName: string
  resourceType: DesignResourceType
  version: string
  status: DesignVersionStatus
  creator: string
  createdAt: string
  publishedAt?: string
  note: string
  snapshot: PageDef | FormDef
}
