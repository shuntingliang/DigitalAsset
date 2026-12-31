import type { StyleSpec } from '@/types'
import { numericValue, unitOf, withUnit } from '@/lib/utils'
import { Input, Select } from '@/components/ui/Input'
import { ColorField, type ThemeColorOption } from '@/components/ui/ColorField'

export function SpecValueInput({
  spec,
  value,
  onChange,
  themeVars,
  resolved,
  compact,
}: {
  spec: StyleSpec | undefined
  value: string
  onChange: (value: string) => void
  themeVars?: ThemeColorOption[]
  resolved?: string
  compact?: boolean
}) {
  if (!spec) {
    return <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="请输入默认值" />
  }

  if (spec.dataType === 'Color') {
    return <ColorField value={value} onChange={onChange} themeVars={themeVars} resolved={resolved} compact={compact} />
  }

  if (spec.dataType === 'Enum' || spec.dataType === 'Shadow') {
    return (
      <Select
        value={value}
        options={(spec.options || []).map((item) => ({ label: item.label, value: item.value }))}
        onChange={(e) => onChange(e.target.value)}
        placeholder="请选择"
      />
    )
  }

  if (spec.dataType === 'Number') {
    const units = spec.units && spec.units.length > 0 ? spec.units : ['']
    const currentUnit = unitOf(value) || units[0]
    return (
      <div className="flex items-center gap-1.5">
        <Input
          type="number"
          value={numericValue(value)}
          min={spec.min}
          max={spec.max}
          onChange={(e) => onChange(withUnit(e.target.value, currentUnit))}
          placeholder={spec.defaultValue}
          className="flex-1 font-mono text-[12px]"
        />
        {units.length > 1 ? (
          <Select
            value={currentUnit}
            options={units.map((unit) => ({ label: unit, value: unit }))}
            onChange={(e) => onChange(withUnit(numericValue(value), e.target.value))}
            className="w-[74px] shrink-0"
          />
        ) : (
          units[0] && <span className="w-6 shrink-0 text-[11px] text-ink-400">{units[0]}</span>
        )}
      </div>
    )
  }

  return <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="请输入默认值" />
}
