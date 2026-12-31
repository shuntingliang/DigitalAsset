import type { DesignVersion, FormDef, PageDef } from '@/types'
import { components } from './components'
import { styleSpecs } from './styleSpecs'
import { themes } from './themes'
import { seedForm, seedPage } from './pages'
import { clone } from '@/lib/utils'

const pageV10 = clone(seedPage)
pageV10.status = 'published'
pageV10.nodes = pageV10.nodes.filter((n) => ['node-header', 'node-query', 'node-table-section'].includes(n.id))
const queryV10 = pageV10.nodes.find((n) => n.id === 'node-query')
if (queryV10?.children) {
  queryV10.children = queryV10.children.filter((c) => c.id !== 'node-select-status')
}

const pageV11 = clone(seedPage)
pageV11.status = 'published'
const queryV11 = pageV11.nodes.find((n) => n.id === 'node-query')
if (queryV11?.children) {
  queryV11.children = queryV11.children.filter((c) => c.id !== 'node-select-status')
}

const formV10: FormDef = clone(seedForm)
formV10.fields = formV10.fields.filter((f) => f.id !== 'field-mobile')

export const seedVersions: DesignVersion[] = [
  {
    id: 'ver-page-100',
    resourceId: seedPage.id,
    resourceName: seedPage.settings.name,
    resourceType: '页面',
    version: '1.0.0',
    status: '历史',
    creator: '陈思远',
    createdAt: '2026-12-10 10:24',
    publishedAt: '2026-12-10 15:00',
    note: '用户管理页面首个版本，完成查询与列表基础结构',
    snapshot: pageV10,
  },
  {
    id: 'ver-page-110',
    resourceId: seedPage.id,
    resourceName: seedPage.settings.name,
    resourceType: '页面',
    version: '1.1.0',
    status: '已发布',
    creator: '陈思远',
    createdAt: '2026-12-18 16:40',
    publishedAt: '2026-12-19 09:30',
    note: '新增批量操作与分页区域，优化查询条件布局',
    snapshot: pageV11,
  },
  {
    id: 'ver-page-120',
    resourceId: seedPage.id,
    resourceName: seedPage.settings.name,
    resourceType: '页面',
    version: '1.2.0',
    status: '当前',
    creator: '林晚晴',
    createdAt: '2026-12-31 09:15',
    publishedAt: '',
    note: '调整查询区域组件样式，输入框升级至 1.1.0 待确认',
    snapshot: clone(seedPage),
  },
  {
    id: 'ver-form-100',
    resourceId: seedForm.id,
    resourceName: seedForm.name,
    resourceType: '表单',
    version: '1.0.0',
    status: '历史',
    creator: '林晚晴',
    createdAt: '2026-12-12 11:05',
    publishedAt: '2026-12-12 18:20',
    note: '用户信息表单初始字段结构',
    snapshot: formV10,
  },
  {
    id: 'ver-form-110',
    resourceId: seedForm.id,
    resourceName: seedForm.name,
    resourceType: '表单',
    version: '1.1.0',
    status: '当前',
    creator: '林晚晴',
    createdAt: '2026-12-28 15:40',
    publishedAt: '',
    note: '补充手机号字段与格式校验规则',
    snapshot: clone(seedForm),
  },
]

export const seedData = {
  styleSpecs,
  components,
  themes,
  pages: [clone(seedPage)] as PageDef[],
  forms: [clone(seedForm)] as FormDef[],
  versions: clone(seedVersions),
}
