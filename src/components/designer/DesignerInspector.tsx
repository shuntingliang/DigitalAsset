import React from 'react'
import {
  Frame,
  LayoutPanelLeft,
  Link2,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import type {
  ComponentDef,
  DesignNode,
  PageDef,
  PageSettings,
  StyleSpec,
  ThemeDef,
} from '@/types'
import { cn, numericValue, unitOf, withUnit } from '@/lib/utils'
import { getThemeVar, resolveComponentStyles, resolveMappingValue, type ResolvedEntry } from '@/lib/design'
import { Tabs } from '@/components/ui/Tabs'
import { Badge } from '@/components/ui/Badge'
import { Input, Select, Switch, Textarea } from '@/components/ui/Input'
import { Field } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { ColorField } from '@/components/ui/ColorField'
import { SpecValueInput } from '@/components/common/SpecValueInput'
import { EmptyState } from '@/components/ui/EmptyState'
import { ComponentIcon } from './ComponentIcon'

export interface UpgradeHint {
  latestVersion: string
  changes: string[]
}

interface InspectorProps {
  page: PageDef
  node: DesignNode | null
  parent: DesignNode | null
  component?: ComponentDef
  theme?: ThemeDef
  themes: ThemeDef[]
  specs: Record<string, StyleSpec>
  styleSpecs: StyleSpec[]
  hasUpgrade?: UpgradeHint
  onPropChange: (code: string, value: any) => void
  onStyleChange: (mappingId: string, value: string) => void
  onResetStyle: (mappingId: string) => void
  onResetAllStyles: (mode: 'theme' | 'component') => void
  onLayoutChange: (patch: Record<string, string>) => void
  onSettingsChange: (patch: Partial<PageSettings>) => void
  onThemeOverride: (code: string, value: string | null) => void
  onUpgrade: () => void
}

const APPEARANCE_TABS = [
  { key: 'props', label: '属性' },
  { key: 'style', label: '样式' },
  { key: 'layout', label: '布局' },
]

export function DesignerInspector(props: InspectorProps) {
  const { node, component, page, theme } = props
  const [tab, setTab] = React.useState('props')

  React.useEffect(() => {
    if (!node || tab === 'props') {
      // 选中组件类型变化时保持当前页签；页面配置无页签
    }
  }, [node, tab])

  if (!node || !component) {
    return <PageSettingsPanel {...props} />
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-[#EDF0F4] px-4 pb-0 pt-3.5">
        <div className="flex items-start gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#E6EBF2] bg-[#F7F9FC] text-ink-500">
            <ComponentIcon icon={component.icon} className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-[13px] font-semibold text-ink-900">{node.name}</h3>
              <Badge tone="blue" size="sm">
                v{node.componentVersion || component.version}
              </Badge>
            </div>
            <p className="mt-0.5 text-[10.5px] text-ink-400">
              {component.name} <span className="font-mono">· {component.code}</span>
            </p>
          </div>
        </div>
        {props.hasUpgrade && (
          <div className="mt-2 rounded-md border border-amber-100 bg-amber-50/70 px-2 py-1.5">
            <button onClick={props.onUpgrade} className="flex w-full items-center gap-1.5 text-left text-[10.5px] text-amber-800">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="flex-1">组件有新版本 v{props.hasUpgrade.latestVersion}，点击查看差异并升级</span>
              <span className="text-amber-600">升级</span>
            </button>
          </div>
        )}
        <div className="mt-3">
          <Tabs items={APPEARANCE_TABS} value={tab} onChange={setTab} variant="pills" className="mb-2.5 w-full" />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3.5">
        {tab === 'props' && <PropsPanel {...props} component={component} node={node} />}
        {tab === 'style' && <StylePanel {...props} component={component} node={node} />}
        {tab === 'layout' && <LayoutPanel {...props} node={node} component={component} />}
      </div>
    </div>
  )
}

function PropsPanel({ node, component, onPropChange }: InspectorProps & { component: ComponentDef; node: DesignNode }) {
  const isFormField = ['Input', 'Select', 'DatePicker', 'Radio'].includes(component.code)
  return (
    <div className="space-y-3.5">
      {isFormField && (
        <Field label="字段标签" hint="展示在组件上方的说明文字，仅影响当前实例">
          <Input
            value={node.props.label || ''}
            onChange={(e) => onPropChange('label', e.target.value)}
            placeholder="如 用户姓名"
          />
        </Field>
      )}

      {component.props.length === 0 && (
        <EmptyState compact title="该组件暂无可配置属性" description="可在 SD-078 组件管理中维护配置属性。" />
      )}

      {component.props.map((prop) => {
        const current = node.props[prop.code] !== undefined ? node.props[prop.code] : parseDefault(prop.dataType, prop.defaultValue)
        return (
          <Field key={prop.id} label={prop.name} hint={prop.description}>
            {prop.dataType === 'Boolean' ? (
              <div className="flex items-center gap-2">
                <Switch checked={!!current} onChange={(checked) => onPropChange(prop.code, checked)} />
                <span className="text-[11.5px] text-ink-500">{current ? 'true' : 'false'}</span>
              </div>
            ) : prop.dataType === 'Enum' ? (
              <Select
                value={String(current)}
                onChange={(e) => onPropChange(prop.code, e.target.value)}
                options={(prop.options || []).map((item) => ({ label: item.label, value: item.value }))}
                placeholder="请选择"
              />
            ) : prop.dataType === 'Number' ? (
              <Input
                type="number"
                value={current === undefined || current === null ? '' : String(current)}
                onChange={(e) => onPropChange(prop.code, e.target.value === '' ? '' : Number(e.target.value))}
              />
            ) : prop.dataType === 'Color' ? (
              <ColorField value={String(current)} onChange={(value) => onPropChange(prop.code, value)} />
            ) : prop.code === 'content' || prop.code === 'description' ? (
              <Input value={String(current)} onChange={(e) => onPropChange(prop.code, e.target.value)} />
            ) : (
              <Input value={String(current)} onChange={(e) => onPropChange(prop.code, e.target.value)} />
            )}
          </Field>
        )
      })}

      {node.componentCode === 'Table' && Array.isArray(node.props.columns) && (
        <div className="rounded-md border border-[#EDF0F4] bg-[#FAFBFC] p-3">
          <p className="text-[11px] font-medium text-ink-600">表格列配置</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {node.props.columns.map((col: { key: string; label: string }) => (
              <Badge key={col.key} tone="gray" size="sm">
                {col.label}
              </Badge>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-4 text-ink-400">
            列定义来自数据组件模板，可在数据源绑定中调整字段与列宽。
          </p>
        </div>
      )}
    </div>
  )
}

function parseDefault(dataType: string, value: string) {
  if (dataType === 'Boolean') return value === 'true'
  if (dataType === 'Number') {
    const num = Number(value)
    return Number.isNaN(num) ? '' : num
  }
  return value
}

function StylePanel({
  node,
  component,
  theme,
  specs,
  page,
  onStyleChange,
  onResetStyle,
  onResetAllStyles,
}: InspectorProps & { component: ComponentDef; node: DesignNode }) {
  const { entries } = resolveComponentStyles(component, node, theme, page.settings.themeOverrides, specs)
  const themeColorVars =
    theme?.variables
      .filter((item) => item.category === '颜色')
      .map((item) => ({
        code: item.code,
        name: item.name,
        value: getThemeVar(theme, item.code, page.settings.themeOverrides)?.value || item.value,
      })) || []

  const handleChange = (entry: ResolvedEntry, value: string) => {
    onStyleChange(entry.mapping.id, value)
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-start gap-2 rounded-md border border-brand-100 bg-brand-50/50 px-2.5 py-2 text-[10.5px] leading-4 text-brand-800">
        <SlidersHorizontal className="mt-0.5 h-3 w-3 shrink-0" />
        <span>
          样式项由组件映射（{component.code}）动态生成。优先使用实例配置，未配置时继承主题变量或组件默认值。
        </span>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          compact
          title="该组件未配置样式映射"
          description="请前往 SD-078 组件管理，在「样式映射」中为该组件添加样式项。"
        />
      ) : (
        entries.map((entry) => {
          const spec = entry.spec
          const source = entry.resolved.source
          const raw = node.styles[entry.mapping.id]
          const isColor = spec.dataType === 'Color'
          return (
            <div key={entry.mapping.id} className="rounded-md border border-[#EDF0F4] px-2.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11.5px] font-medium text-ink-700">{spec.name}</span>
                  {entry.mapping.required && <span className="text-[10px] text-red-400">*</span>}
                  <span className="text-[9.5px] text-ink-300">{spec.dataType}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span
                    className={cn(
                      'rounded px-1 py-0.5 text-[9px]',
                      source === 'instance'
                        ? 'bg-brand-50 text-brand-600'
                        : source === 'theme'
                          ? 'bg-violet-50 text-violet-600'
                          : 'bg-gray-100 text-ink-400',
                    )}
                    title={entry.resolved.note || ''}
                  >
                    {source === 'instance' ? '实例覆盖' : source === 'theme' ? `主题 @${entry.resolved.themeCode}` : '组件默认'}
                  </span>
                  {raw && (
                    <button
                      onClick={() => onResetStyle(entry.mapping.id)}
                      title="恢复默认值"
                      className="rounded p-0.5 text-ink-300 hover:bg-[#F3F6FA] hover:text-ink-600"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2">
                {isColor ? (
                  <ColorField
                    value={raw || entry.resolved.value}
                    resolved={entry.resolved.value}
                    onChange={(value) => handleChange(entry, value)}
                    themeVars={themeColorVars}
                    compact
                  />
                ) : spec.dataType === 'Number' ? (
                  <NumberUnitControl
                    value={entry.resolved.value}
                    units={spec.units}
                    min={spec.min}
                    max={spec.max}
                    onChange={(value) => handleChange(entry, value)}
                  />
                ) : spec.dataType === 'Enum' || spec.dataType === 'Shadow' ? (
                  <Select
                    value={entry.resolved.value}
                    onChange={(e) => handleChange(entry, e.target.value)}
                    options={(spec.options || []).map((item) => ({ label: item.label, value: item.value }))}
                    size="sm"
                  />
                ) : (
                  <Input
                    value={entry.resolved.value}
                    onChange={(e) => handleChange(entry, e.target.value)}
                    size="sm"
                  />
                )}
              </div>

              {source === 'theme' && entry.resolved.note && (
                <p className="mt-1 text-[9.5px] text-violet-500">{entry.resolved.note}</p>
              )}
            </div>
          )
        })
      )}

      {entries.length > 0 && (
        <div className="flex gap-2 border-t border-[#F0F2F5] pt-3">
          <Button
            size="sm"
            variant="secondary"
            className="flex-1"
            icon={<Sparkles className="h-3 w-3" />}
            onClick={() => onResetAllStyles('theme')}
          >
            恢复主题默认
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="flex-1"
            icon={<RotateCcw className="h-3 w-3" />}
            onClick={() => onResetAllStyles('component')}
          >
            恢复组件默认
          </Button>
        </div>
      )}
    </div>
  )
}

function NumberUnitControl({
  value,
  units,
  min,
  max,
  onChange,
}: {
  value: string
  units: string[]
  min?: number
  max?: number
  onChange: (value: string) => void
}) {
  const unitList = units.length ? units : ['px']
  const currentUnit = unitOf(value) || unitList[0]
  return (
    <div className="flex items-center gap-1.5">
      <Input
        type="number"
        value={numericValue(value)}
        min={min}
        max={max}
        onChange={(e) => onChange(withUnit(e.target.value, currentUnit))}
        size="sm"
        className="flex-1 font-mono text-[12px]"
      />
      {unitList.length > 1 ? (
        <Select
          value={currentUnit}
          onChange={(e) => onChange(withUnit(numericValue(value), e.target.value))}
          options={unitList.map((unit) => ({ label: unit, value: unit }))}
          size="sm"
          className="w-[76px] shrink-0"
        />
      ) : (
        <span className="w-7 shrink-0 text-[10.5px] text-ink-400">{unitList[0]}</span>
      )}
    </div>
  )
}

function LayoutPanel({ node, component, parent, onLayoutChange }: InspectorProps & { component: ComponentDef; node: DesignNode }) {
  const isContainer = ['Section', 'Card', 'Grid'].includes(component.code)
  const isGridChild = parent?.componentCode === 'Grid'
  return (
    <div className="space-y-3.5">
      <div className="flex items-start gap-2 rounded-md border border-[#EDF0F4] bg-[#FAFBFC] px-2.5 py-2 text-[10.5px] leading-4 text-ink-500">
        <LayoutPanelLeft className="mt-0.5 h-3 w-3 shrink-0" />
        <span>布局属性控制元素的位置与占位，尺寸与视觉样式请在「样式」页签配置，避免重复定义。</span>
      </div>

      {isContainer ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="排列方向">
              <Select
                value={node.layout.direction || 'column'}
                onChange={(e) => onLayoutChange({ direction: e.target.value })}
                options={[
                  { label: '纵向', value: 'column' },
                  { label: '横向', value: 'row' },
                ]}
                size="sm"
              />
            </Field>
            <Field label="自动换行">
              <Select
                value={node.layout.wrap || 'nowrap'}
                onChange={(e) => onLayoutChange({ wrap: e.target.value })}
                options={[
                  { label: '不换行', value: 'nowrap' },
                  { label: '自动换行', value: 'wrap' },
                ]}
                size="sm"
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="交叉轴对齐">
              <Select
                value={node.layout.alignItems || 'stretch'}
                onChange={(e) => onLayoutChange({ alignItems: e.target.value })}
                options={[
                  { label: '拉伸', value: 'stretch' },
                  { label: '起始', value: 'flex-start' },
                  { label: '居中', value: 'center' },
                  { label: '末尾', value: 'flex-end' },
                ]}
                size="sm"
              />
            </Field>
            <Field label="主轴对齐">
              <Select
                value={node.layout.justifyContent || 'flex-start'}
                onChange={(e) => onLayoutChange({ justifyContent: e.target.value })}
                options={[
                  { label: '起始', value: 'flex-start' },
                  { label: '居中', value: 'center' },
                  { label: '末尾', value: 'flex-end' },
                  { label: '两端对齐', value: 'space-between' },
                ]}
                size="sm"
              />
            </Field>
          </div>
          <Field label="元素间距" hint="如 12px">
            <Input value={node.layout.gap || ''} onChange={(e) => onLayoutChange({ gap: e.target.value })} size="sm" placeholder="12px" />
          </Field>
          <Field label="内边距" hint="如 16px 或 12px 16px">
            <Input value={node.layout.padding || ''} onChange={(e) => onLayoutChange({ padding: e.target.value })} size="sm" placeholder="16px" />
          </Field>
        </>
      ) : null}

      {isGridChild && (
        <Field label="栅格占比" hint="在父级栅格容器中占据的列数">
          <Select
            value={node.layout.span || '1'}
            onChange={(e) => onLayoutChange({ span: e.target.value })}
            options={Array.from({ length: 12 }).map((_, index) => ({
              label: `${index + 1} / 12`,
              value: String(index + 1),
            }))}
            size="sm"
          />
        </Field>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label="外边距">
          <Input value={node.layout.margin || ''} onChange={(e) => onLayoutChange({ margin: e.target.value })} size="sm" placeholder="0px" />
        </Field>
        <Field label="排列顺序">
          <Input
            type="number"
            value={node.layout.order || ''}
            onChange={(e) => onLayoutChange({ order: e.target.value })}
            size="sm"
            placeholder="0"
          />
        </Field>
      </div>

      <div className="rounded-md border border-[#EDF0F4] bg-[#FAFBFC] px-2.5 py-2">
        <p className="text-[10.5px] font-medium text-ink-600">布局生效范围</p>
        <p className="mt-0.5 text-[10px] leading-4 text-ink-400">
          {isContainer
            ? `当前组件为容器，可约束 ${node.children?.length || 0} 个子组件的位置与排列。`
            : `当前组件为叶子组件，布局属性仅作用于自身。`}
        </p>
      </div>
    </div>
  )
}

function PageSettingsPanel({
  page,
  theme,
  themes,
  styleSpecs,
  onSettingsChange,
  onThemeOverride,
}: InspectorProps) {
  const settings = page.settings
  const colorVars = theme?.variables.filter((item) => item.category === '颜色') || []
  const otherVars = theme?.variables.filter((item) => item.category !== '颜色') || []

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 border-b border-[#EDF0F4] px-4 py-3.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E6EBF2] bg-[#F7F9FC] text-ink-500">
          <Frame className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-[13px] font-semibold text-ink-900">页面设置</h3>
          <p className="text-[10.5px] text-ink-400">未选中组件时展示页面级配置</p>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3.5">
        <div>
          <SectionLabel icon={<Settings2 className="h-3.5 w-3.5" />}>基础信息</SectionLabel>
          <div className="space-y-3">
            <Field label="页面名称">
              <Input value={settings.name} onChange={(e) => onSettingsChange({ name: e.target.value })} size="sm" />
            </Field>
            <Field label="页面编码">
              <Input value={settings.code} onChange={(e) => onSettingsChange({ code: e.target.value })} size="sm" className="font-mono text-[12px]" />
            </Field>
            <Field label="页面类型">
              <Select
                value={settings.pageType}
                onChange={(e) => onSettingsChange({ pageType: e.target.value })}
                options={['列表页', '表单页', '详情页', '仪表盘', '自定义页面'].map((item) => ({ label: item, value: item }))}
                size="sm"
              />
            </Field>
            <Field label="页面描述">
              <Textarea
                value={settings.description}
                onChange={(e) => onSettingsChange({ description: e.target.value })}
                className="min-h-[60px] text-[12px]"
              />
            </Field>
          </div>
        </div>

        <div className="h-px bg-[#F0F2F5]" />

        <div>
          <SectionLabel icon={<LayoutPanelLeft className="h-3.5 w-3.5" />}>页面布局</SectionLabel>
          <div className="grid grid-cols-2 gap-3">
            <Field label="布局模式">
              <Select
                value={settings.layoutMode}
                onChange={(e) => onSettingsChange({ layoutMode: e.target.value as PageSettings['layoutMode'] })}
                options={[
                  { label: '流式布局', value: 'fluid' },
                  { label: '定宽居中', value: 'fixed' },
                ]}
                size="sm"
              />
            </Field>
            <Field label="页面方向">
              <Select
                value={settings.direction}
                onChange={(e) => onSettingsChange({ direction: e.target.value as PageSettings['direction'] })}
                options={[
                  { label: '纵向', value: 'column' },
                  { label: '横向', value: 'row' },
                ]}
                size="sm"
              />
            </Field>
            <Field label="内容宽度">
              <Input
                type="number"
                value={settings.contentWidth}
                onChange={(e) => onSettingsChange({ contentWidth: Number(e.target.value) })}
                size="sm"
                className="font-mono text-[12px]"
              />
            </Field>
            <Field label="页面内边距">
              <Input
                type="number"
                value={settings.padding}
                onChange={(e) => onSettingsChange({ padding: Number(e.target.value) })}
                size="sm"
                className="font-mono text-[12px]"
              />
            </Field>
            <Field label="区域间距">
              <Input
                type="number"
                value={settings.gap}
                onChange={(e) => onSettingsChange({ gap: Number(e.target.value) })}
                size="sm"
                className="font-mono text-[12px]"
              />
            </Field>
          </div>
        </div>

        <div className="h-px bg-[#F0F2F5]" />

        <div>
          <SectionLabel icon={<Sparkles className="h-3.5 w-3.5" />}>全局样式</SectionLabel>
          <div className="space-y-3">
            <Field label="页面背景颜色" hint="可引用主题变量，如 @color-background">
              <ColorField
                value={settings.backgroundColor}
                resolved={resolveThemeValue(settings.backgroundColor, theme, settings.themeOverrides)}
                onChange={(value) => onSettingsChange({ backgroundColor: value })}
                themeVars={colorVars.map((item) => ({
                  code: item.code,
                  name: item.name,
                  value: getThemeVar(theme, item.code, settings.themeOverrides)?.value || item.value,
                }))}
                compact
              />
            </Field>
            <Field label="全局字体">
              <Select
                value={settings.fontFamily}
                onChange={(e) => onSettingsChange({ fontFamily: e.target.value })}
                options={[
                  { label: 'PingFang SC / 苹方', value: '"PingFang SC", "Microsoft YaHei", sans-serif' },
                  { label: 'Microsoft YaHei / 微软雅黑', value: '"Microsoft YaHei", sans-serif' },
                  { label: 'Inter', value: 'Inter, sans-serif' },
                  { label: '系统默认', value: 'system-ui, -apple-system, sans-serif' },
                ]}
                size="sm"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="基础字号">
                <Input
                  type="number"
                  value={settings.baseFontSize}
                  onChange={(e) => onSettingsChange({ baseFontSize: Number(e.target.value) })}
                  size="sm"
                />
              </Field>
              <Field label="全局文本颜色">
                <ColorField
                  value={settings.textColor}
                  onChange={(value) => onSettingsChange({ textColor: value })}
                  compact
                />
              </Field>
            </div>
          </div>
        </div>

        <div className="h-px bg-[#F0F2F5]" />

        <div>
          <div className="mb-2 flex items-center justify-between">
            <SectionLabel icon={<Link2 className="h-3.5 w-3.5" />}>主题引用</SectionLabel>
            <Badge tone="purple" size="sm">
              {theme?.name || '未选择'}
            </Badge>
          </div>
          <Select
            value={settings.themeId}
            onChange={(e) => onSettingsChange({ themeId: e.target.value })}
            options={themes.map((item) => ({
              label: `${item.name}（v${item.version}）${item.status === 'disabled' ? ' · 已停用' : ''}`,
              value: item.id,
            }))}
            size="sm"
          />
          <p className="mt-1.5 text-[10px] leading-4 text-ink-400">
            主题变量作为样式解析的第三优先级。页面级覆盖将优先于主题变量生效。
          </p>

          <div className="mt-2.5 space-y-0.5 rounded-md border border-[#EDF0F4] p-2">
            {colorVars.map((variable) => {
              const overridden = settings.themeOverrides[variable.code] !== undefined
              const resolved = getThemeVar(theme, variable.code, settings.themeOverrides)?.value || variable.value
              return (
                <div key={variable.id} className="rounded px-1 py-1.5 hover:bg-[#FAFBFC]">
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 shrink-0 rounded border border-black/5" style={{ backgroundColor: resolved }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] text-ink-700">{variable.name}</p>
                      <p className="truncate font-mono text-[9px] text-ink-400">{variable.code}</p>
                    </div>
                    {overridden && <Badge tone="amber" size="sm">页面覆盖</Badge>}
                    <button
                      onClick={() => onThemeOverride(variable.code, overridden ? null : variable.value)}
                      className="text-[9.5px] text-brand-600 hover:text-brand-700"
                    >
                      {overridden ? '取消' : '覆盖'}
                    </button>
                  </div>
                  {overridden && (
                    <div className="mt-1.5">
                      <ColorField
                        value={settings.themeOverrides[variable.code]}
                        onChange={(value) => onThemeOverride(variable.code, value)}
                        compact
                      />
                    </div>
                  )}
                </div>
              )
            })}
            {otherVars.length > 0 && (
              <div className="border-t border-[#F0F2F5] px-1 pt-1.5">
                <p className="text-[9.5px] text-ink-400">
                  另有 {otherVars.length} 个字体 / 间距 / 圆角 / 阴影变量随主题生效
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {['font-size-base', 'font-size-sm', 'spacing-base', 'radius-base', 'shadow-card'].map((code) => {
                    const variable = otherVars.find((item) => item.code === code)
                    return (
                      <span key={code} className="rounded bg-[#F5F7FA] px-1.5 py-0.5 font-mono text-[9px] text-ink-500">
                        {variable?.code} · {variable?.value}
                      </span>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function SectionLabel({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink-700">
      <span className="text-ink-400">{icon}</span>
      {children}
    </div>
  )
}

function resolveThemeValue(value: string, theme: ThemeDef | undefined, overrides: Record<string, string>) {
  if (!value || !value.startsWith('@')) return value
  return getThemeVar(theme, value.slice(1), overrides)?.value || value
}
