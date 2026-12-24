# SD-01 领域设计工作台

面向产品经理、业务分析师与领域设计人员的高保真 Web 端原型，以「销售订单履约」为贯穿示例，覆盖领域结构建模、领域行为建模、业务规则设计、领域协作与治理四个设计上下文。

## 技术栈

- React 19 + TypeScript
- Vite
- Tailwind CSS
- Lucide React
- 本地模拟数据 + React State（无需后端）

## 运行

```bash
npm install
npm run dev      # 打开 http://localhost:5173
npm run build    # 类型检查 + 单文件构建
npm run preview  # 预览生产构建
```

构建产物 `dist/index.html` 已通过 `vite-plugin-singlefile` 将 JS/CSS 全部内联，可直接双击打开，无需任何服务；工作区根目录的 `sd-01-workbench.html` 为同一单文件版本。

## 核心交互

左侧选择设计上下文 → 中间展示该上下文的设计对象清单 → 选中对象 → 右侧查看并编辑属性、结构与关联关系。

- 领域结构建模支持按对象类型查看、按聚合查看、聚合边界维护与聚合根指定。
- 行为、规则、协作资产拥有独立清单与专属详情面板。
- 领域资产通过引用复用，可在资产库查看被引用情况。
- 关系查看采用独立弹窗，不打断中间清单的主工作区定位。
