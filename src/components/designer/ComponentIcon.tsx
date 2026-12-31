import type { LucideIcon } from 'lucide-react'
import {
  Box,
  CalendarDays,
  ChevronsUpDown,
  CircleDot,
  Download,
  Filter,
  Image as ImageIcon,
  LayoutGrid,
  LayoutTemplate,
  ListOrdered,
  MousePointerClick,
  Plus,
  RotateCcw,
  Search,
  Square,
  Table2,
  TextCursorInput,
  Type,
  Upload,
  ArrowRight,
  SlidersHorizontal,
  Settings,
  Trash2,
  MoreHorizontal,
  Check,
  X,
} from 'lucide-react'

const componentIcons: Record<string, LucideIcon> = {
  input: TextCursorInput,
  button: MousePointerClick,
  select: ChevronsUpDown,
  radio: CircleDot,
  calendar: CalendarDays,
  table: Table2,
  card: Square,
  text: Type,
  grid: LayoutGrid,
  image: ImageIcon,
  pagination: ListOrdered,
  section: LayoutTemplate,
}

const namedIcons: Record<string, LucideIcon> = {
  Search,
  Plus,
  Upload,
  Download,
  RotateCcw,
  ArrowRight,
  Filter,
  Settings,
  SlidersHorizontal,
  Trash2,
  MoreHorizontal,
  Check,
  X,
}

export function ComponentIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = componentIcons[icon] || Box
  return <Icon className={className} />
}

export function NamedIcon({ name, className }: { name: string; className?: string }) {
  const Icon = namedIcons[name]
  if (!Icon) return null
  return <Icon className={className} />
}
