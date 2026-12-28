import type {
  Aggregate,
  Behavior,
  BoundedContext,
  BusinessRule,
  CollabAsset,
  DomainObject,
  LibraryAsset,
  LifecycleStep,
  Notification,
} from './types';

export const businessScope = { name: '销售订单履约', code: 'BC-SALES-ORDER', version: 'V1.2.0' };

export const businessOptions = [
  { id: 'sales-order', name: '销售订单履约', desc: '订单 · 履约 · 支付' },
  { id: 'procurement', name: '采购协同', desc: '暂未开设计划' },
  { id: 'aftersale', name: '售后服务', desc: '暂未开设计划' },
  { id: 'member', name: '会员营销', desc: '暂未开设计划' },
];

export const initialContexts: BoundedContext[] = [
  {
    id: 'ctx-order',
    name: '订单上下文',
    code: 'ORDERING',
    subdomain: '核心域',
    team: '订单域设计组',
    definition:
      '负责销售订单的接收、校验、计价与状态流转，是销售履约链条的起点。对外提供订单创建与查询能力，对内维护订单聚合的强一致性边界，并通过领域事件向履约与支付上下文传递订单事实。',
    language: ['销售订单', '订单明细', '收货信息', '订单状态机', '优惠分摊'],
    status: 'designed',
    relations: [
      {
        targetId: 'ctx-fulfill',
        type: 'downstream',
        pattern: '发布/订阅事件',
        desc: '订单确认后发布 OrderConfirmed 事件，履约上下文据此生成履约计划。',
      },
      {
        targetId: 'ctx-pay',
        type: 'downstream',
        pattern: 'REST + 回调',
        desc: '调用支付上下文创建支付单，并通过回调接收支付结果。',
      },
    ],
    assetRefs: [],
    updatedAt: '12-26 14:20',
  },
  {
    id: 'ctx-fulfill',
    name: '履约上下文',
    code: 'FULFILLMENT',
    subdomain: '支撑域',
    team: '履约平台团队',
    definition:
      '接收订单事实并负责库存锁定、履约计划生成与发货执行。以履约计划聚合为核心，保证库存与发货的一致性，同时向订单上下文回传履约进度。',
    language: ['履约计划', '库存锁定', '发货单', '仓库', '履约状态'],
    status: 'designing',
    relations: [
      {
        targetId: 'ctx-order',
        type: 'upstream',
        pattern: '发布/订阅事件',
        desc: '订阅订单确认事件，并将库存锁定结果以事件形式回传订单上下文。',
      },
    ],
    assetRefs: [],
    updatedAt: '12-26 11:05',
  },
  {
    id: 'ctx-pay',
    name: '支付上下文',
    code: 'PAYMENT',
    subdomain: '通用域',
    team: '支付中台组',
    definition:
      '负责支付单与退款单的生命周期管理，对接外部支付渠道并处理异步回调。对订单上下文暴露支付发起与退款能力，不感知订单内部结构。',
    language: ['支付单', '退款单', '支付渠道', '回调通知', '幂等键'],
    status: 'designed',
    relations: [
      {
        targetId: 'ctx-order',
        type: 'upstream',
        pattern: 'REST + 回调',
        desc: '接收订单上下文的支付请求，并回调支付结果。',
      },
    ],
    assetRefs: [],
    updatedAt: '12-25 17:42',
  },
];

export const initialObjects: DomainObject[] = [
  {
    id: 'obj-order',
    name: '销售订单',
    type: 'aggregateRoot',
    aggregateId: 'agg-order',
    status: 'designed',
    desc: '销售履约的核心聚合根，承载订单金额、状态机与明细的强一致性约束。',
    fields: [
      { name: 'orderNo', type: 'String', required: true, desc: '订单唯一编号' },
      { name: 'customerId', type: 'String', required: true, desc: '客户编号' },
      { name: 'status', type: 'Enum', required: true, desc: '待确认 / 已确认 / 已拆分 / 已取消' },
      { name: 'totalAmount', type: 'Money', required: true, desc: '订单应付金额' },
      { name: 'discountAmount', type: 'Money', desc: '优惠金额' },
      { name: 'confirmedAt', type: 'DateTime', desc: '订单确认时间' },
    ],
    valueRules: ['订单金额 = Σ 明细金额 − 优惠金额', '已确认订单不允许直接修改明细'],
    updatedAt: '12-26 14:20',
    assetRefs: ['lib-01'],
  },
  {
    id: 'obj-item',
    name: '订单明细',
    type: 'entity',
    aggregateId: 'agg-order',
    status: 'designed',
    desc: '订单内的商品行，由订单聚合根统一维护，生命周期与订单一致。',
    fields: [
      { name: 'skuId', type: 'String', required: true, desc: '商品 SKU' },
      { name: 'skuName', type: 'String', required: true, desc: '商品名称快照' },
      { name: 'qty', type: 'Integer', required: true, desc: '购买数量' },
      { name: 'unitPrice', type: 'Money', required: true, desc: '成交单价' },
      { name: 'amount', type: 'Money', required: true, desc: '行金额' },
    ],
    updatedAt: '12-26 10:12',
    assetRefs: [],
  },
  {
    id: 'obj-addr',
    name: '收货信息',
    type: 'valueObject',
    aggregateId: 'agg-order',
    status: 'designed',
    desc: '不可变的收货地址值对象，通过整体替换而非逐字段修改。',
    fields: [
      { name: 'receiver', type: 'String', required: true, desc: '收货人' },
      { name: 'phone', type: 'String', required: true, desc: '联系电话' },
      { name: 'province', type: 'String', required: true, desc: '省' },
      { name: 'city', type: 'String', required: true, desc: '市' },
      { name: 'detail', type: 'String', required: true, desc: '详细地址' },
    ],
    valueRules: ['手机号需满足 11 位大陆号码格式', '地址变更需整体替换值对象'],
    updatedAt: '12-24 16:30',
    assetRefs: [],
  },
  {
    id: 'obj-customer',
    name: '客户档案',
    type: 'aggregateRoot',
    aggregateId: 'agg-customer',
    status: 'designed',
    desc: '下单客户的档案与信用信息，为订单计价与风控提供依据。',
    fields: [
      { name: 'customerNo', type: 'String', required: true, desc: '客户编号' },
      { name: 'name', type: 'String', required: true, desc: '客户名称' },
      { name: 'level', type: 'Enum', required: true, desc: '普通 / 银牌 / 金牌' },
      { name: 'status', type: 'Enum', required: true, desc: 'ACTIVE / FROZEN' },
      { name: 'creditLimit', type: 'Money', desc: '信用额度' },
    ],
    updatedAt: '12-22 09:48',
    assetRefs: [],
  },
  {
    id: 'obj-promo',
    name: '优惠策略',
    type: 'aggregateRoot',
    aggregateId: 'agg-promo',
    status: 'designing',
    desc: '订单可用优惠的规则载体，负责优惠计算与叠加约束。',
    fields: [
      { name: 'promoCode', type: 'String', required: true, desc: '优惠编码' },
      { name: 'name', type: 'String', required: true, desc: '优惠名称' },
      { name: 'type', type: 'Enum', required: true, desc: '满减 / 折扣 / 立减' },
      { name: 'threshold', type: 'Money', desc: '使用门槛' },
      { name: 'discount', type: 'Money', desc: '优惠金额' },
      { name: 'stackable', type: 'Boolean', required: true, desc: '是否可叠加' },
    ],
    updatedAt: '12-25 15:20',
    assetRefs: ['lib-08'],
  },
  {
    id: 'obj-pay',
    name: '支付单',
    type: 'aggregateRoot',
    aggregateId: 'agg-pay',
    status: 'designed',
    desc: '支付上下文的核心聚合，维护支付状态与外部渠道交互。',
    fields: [
      { name: 'payNo', type: 'String', required: true, desc: '支付单号' },
      { name: 'orderNo', type: 'String', required: true, desc: '关联订单号' },
      { name: 'amount', type: 'Money', required: true, desc: '支付金额' },
      { name: 'channel', type: 'Enum', required: true, desc: '支付宝 / 微信 / 银联' },
      { name: 'status', type: 'Enum', required: true, desc: '待支付 / 支付中 / 已支付 / 已关闭' },
      { name: 'paidAt', type: 'DateTime', desc: '支付完成时间' },
    ],
    valueRules: ['同一订单仅允许一个进行中的支付单'],
    updatedAt: '12-25 17:42',
    assetRefs: ['lib-05'],
  },
  {
    id: 'obj-refund',
    name: '退款单',
    type: 'aggregateRoot',
    aggregateId: 'agg-refund',
    status: 'designing',
    desc: '记录退款申请与执行结果，保证退款金额不超过原支付金额。',
    fields: [
      { name: 'refundNo', type: 'String', required: true, desc: '退款单号' },
      { name: 'payNo', type: 'String', required: true, desc: '原支付单号' },
      { name: 'amount', type: 'Money', required: true, desc: '退款金额' },
      { name: 'reason', type: 'String', desc: '退款原因' },
      { name: 'status', type: 'Enum', required: true, desc: '待审核 / 退款中 / 已退款 / 已拒绝' },
    ],
    updatedAt: '12-23 13:12',
    assetRefs: [],
  },
  {
    id: 'obj-stock',
    name: '库存锁定',
    type: 'aggregateRoot',
    aggregateId: 'agg-stock',
    status: 'designed',
    desc: '订单维度的库存锁定记录，锁定成功后进入待释放或待履约状态。',
    fields: [
      { name: 'lockNo', type: 'String', required: true, desc: '锁定单号' },
      { name: 'orderNo', type: 'String', required: true, desc: '关联订单号' },
      { name: 'skuId', type: 'String', required: true, desc: '锁定 SKU' },
      { name: 'qty', type: 'Integer', required: true, desc: '锁定数量' },
      { name: 'expireAt', type: 'DateTime', required: true, desc: '锁定过期时间' },
      { name: 'status', type: 'Enum', required: true, desc: '已锁定 / 已释放 / 已消耗' },
    ],
    updatedAt: '12-26 11:05',
    assetRefs: ['lib-07'],
  },
  {
    id: 'obj-plan',
    name: '履约计划',
    type: 'aggregateRoot',
    aggregateId: 'agg-plan',
    status: 'designing',
    desc: '按订单生成的履约执行计划，聚合发货单并驱动仓储作业。',
    fields: [
      { name: 'planNo', type: 'String', required: true, desc: '履约计划号' },
      { name: 'orderNo', type: 'String', required: true, desc: '关联订单号' },
      { name: 'warehouse', type: 'String', required: true, desc: '发货仓库' },
      { name: 'status', type: 'Enum', required: true, desc: '待作业 / 作业中 / 已发货 / 已完成' },
      { name: 'plannedShipAt', type: 'DateTime', desc: '计划发货时间' },
    ],
    updatedAt: '12-26 09:30',
    assetRefs: [],
  },
  {
    id: 'obj-ship',
    name: '发货单',
    type: 'entity',
    aggregateId: 'agg-plan',
    status: 'pending',
    desc: '履约计划内的发货记录，由履约计划聚合根统一创建与更新。',
    fields: [
      { name: 'shipNo', type: 'String', required: true, desc: '发货单号' },
      { name: 'carrier', type: 'String', desc: '承运商' },
      { name: 'trackingNo', type: 'String', desc: '运单号' },
      { name: 'shippedAt', type: 'DateTime', desc: '发货时间' },
    ],
    updatedAt: '12-20 10:00',
    assetRefs: [],
  },
  {
    id: 'obj-after',
    name: '售后工单',
    type: 'aggregateRoot',
    aggregateId: 'agg-after',
    status: 'pending',
    desc: '售后受理与处理记录，聚合售后动作与责任归属。',
    fields: [
      { name: 'ticketNo', type: 'String', required: true, desc: '工单号' },
      { name: 'orderNo', type: 'String', required: true, desc: '关联订单号' },
      { name: 'type', type: 'Enum', required: true, desc: '退货 / 换货 / 维修' },
      { name: 'status', type: 'Enum', required: true, desc: '待受理 / 处理中 / 已完成' },
      { name: 'owner', type: 'String', desc: '处理人' },
    ],
    updatedAt: '12-18 15:26',
    assetRefs: [],
  },
];

export const initialAggregates: Aggregate[] = [
  {
    id: 'agg-order',
    name: '销售订单聚合',
    description: '以销售订单为聚合根，统一维护订单明细与收货信息的一致性。',
    rootId: 'obj-order',
    memberIds: ['obj-order', 'obj-item', 'obj-addr'],
    consistency: '订单明细与收货信息在同一事务内变更；金额与状态仅由订单聚合根修改。',
    contextId: 'ctx-order',
    behaviorIds: ['b-01', 'b-02', 'b-03', 'b-04'],
    assetRefs: ['lib-02'],
    updatedAt: '12-26 14:20',
  },
  {
    id: 'agg-customer',
    name: '客户档案聚合',
    description: '维护客户基础信息、等级与信用状态。',
    rootId: 'obj-customer',
    memberIds: ['obj-customer'],
    consistency: '客户等级与信用额度变更需同步写入客户档案聚合。',
    contextId: 'ctx-order',
    behaviorIds: [],
    assetRefs: [],
    updatedAt: '12-22 09:48',
  },
  {
    id: 'agg-promo',
    name: '优惠策略聚合',
    description: '维护优惠策略定义及其叠加约束。',
    rootId: 'obj-promo',
    memberIds: ['obj-promo'],
    consistency: '优惠叠加约束在优惠策略聚合内校验，订单仅引用计算结果。',
    contextId: 'ctx-order',
    behaviorIds: ['b-08'],
    assetRefs: ['lib-08'],
    updatedAt: '12-25 15:20',
  },
  {
    id: 'agg-pay',
    name: '支付单聚合',
    description: '支付单及其渠道交互的一致性边界。',
    rootId: 'obj-pay',
    memberIds: ['obj-pay'],
    consistency: '同一订单仅允许一个进行中的支付单，回调需保证幂等。',
    contextId: 'ctx-pay',
    behaviorIds: ['b-07'],
    assetRefs: ['lib-05'],
    updatedAt: '12-25 17:42',
  },
  {
    id: 'agg-refund',
    name: '退款单聚合',
    description: '退款申请与执行的一致性边界。',
    rootId: 'obj-refund',
    memberIds: ['obj-refund'],
    consistency: '退款总额不得超过原支付金额。',
    contextId: 'ctx-pay',
    behaviorIds: ['b-09'],
    assetRefs: [],
    updatedAt: '12-23 13:12',
  },
  {
    id: 'agg-stock',
    name: '库存锁定聚合',
    description: '按订单维度记录库存锁定与释放。',
    rootId: 'obj-stock',
    memberIds: ['obj-stock'],
    consistency: '锁定与释放必须成对出现，过期自动释放。',
    contextId: 'ctx-fulfill',
    behaviorIds: ['b-05'],
    assetRefs: ['lib-07'],
    updatedAt: '12-26 11:05',
  },
  {
    id: 'agg-plan',
    name: '履约计划聚合',
    description: '履约计划与发货单的一致性边界。',
    rootId: 'obj-plan',
    memberIds: ['obj-plan', 'obj-ship'],
    consistency: '发货单由履约计划聚合根创建，发货状态以计划为准。',
    contextId: 'ctx-fulfill',
    behaviorIds: ['b-06'],
    assetRefs: [],
    updatedAt: '12-26 09:30',
  },
  {
    id: 'agg-after',
    name: '售后工单聚合',
    description: '售后工单受理与处理的一致性边界。',
    rootId: 'obj-after',
    memberIds: ['obj-after'],
    consistency: '售后工单状态变更需记录处理轨迹。',
    contextId: 'ctx-fulfill',
    behaviorIds: [],
    assetRefs: [],
    updatedAt: '12-18 15:26',
  },
];

export const orderScript = `// 确认订单 · 聚合脚本
// 入参: orderId, operator
def order = orderRepository.load(orderId)
assert order.status == "PENDING"

order.items.each { item ->
  inventoryClient.check(item.skuId, item.qty)
}

// 状态机守卫由聚合根统一实现
order.confirm(operator)
orderRepository.save(order)

eventBus.publish(new OrderConfirmed(
  orderNo: order.orderNo,
  confirmedAt: order.confirmedAt
))
return order`;

const cancelScript = `// 取消订单 · 聚合脚本
def order = orderRepository.load(orderId)
assert order.status in ["PENDING", "CONFIRMED"]

order.cancel(reason, operator)
orderRepository.save(order)

inventoryClient.release(order.orderNo)
eventBus.publish(new OrderCancelled(order.orderNo, reason))
return order`;

const payScript = `// 发起支付 · 聚合脚本
def exists = payRepository.findActiveByOrder(orderNo)
assert exists == null : "存在进行中的支付单"

def pay = Payment.create(orderNo, amount, channel)
payRepository.save(pay)

def credential = channelClient.prepare(pay)
return credential`;

const promoScript = `// 计算优惠 · 聚合脚本
def candidates = promoRepository.load(promoCodes)
def sorted = candidates.sortBy { it.stackable ? 0 : 1 }

def total = items.sum { it.amount }
def discount = sorted.inject(0) { acc, promo ->
  acc + promo.calculate(total - acc)
}
return new DiscountResult(discount)`;

const refundScript = `// 创建退款单 · 聚合脚本
def pay = payRepository.load(payNo)
def refunded = refundRepository.sumRefunded(payNo)
assert amount <= pay.amount - refunded : "退款金额超出可退范围"

def refund = Refund.create(pay, amount, reason)
refundRepository.save(refund)
return refund.refundNo`;

export const initialBehaviors: Behavior[] = [
  {
    id: 'b-01',
    name: '创建订单',
    type: 'orchestration',
    aggregateId: 'agg-order',
    trigger: '渠道提交订单（订单中心 API）',
    inputs: [
      { name: 'orderDraft', type: 'OrderDraft', desc: '渠道提交的订单草稿' },
      { name: 'operator', type: 'String', desc: '操作人' },
    ],
    outputs: [{ name: 'order', type: 'Order', desc: '创建后的订单聚合' }],
    stateChanges: [{ from: '未创建', to: '待确认', desc: '订单创建完成后进入待确认状态' }],
    logic:
      '编排动作：先校验客户状态与收货信息，按客户等级选择定价策略，锁定库存后创建订单聚合，并根据支付方式决定是否立即发起支付。',
    orchestration: {
      name: 'create-order-flow',
      version: 'v2.1',
      kind: 'flow',
      nodes: [
        { id: 'n1', kind: 'start', title: '接收订单草稿', desc: '渠道调用创建订单接口，传入 OrderDraft', tag: 'OrderAPI' },
        {
          id: 'n2',
          kind: 'condition',
          title: '客户状态校验',
          desc: '客户状态必须为 ACTIVE',
          tag: '校验',
          branches: [
            { label: '通过', hint: '继续定价' },
            { label: '拒绝', hint: '返回 CUSTOMER_FROZEN' },
          ],
        },
        {
          id: 'n3',
          kind: 'branch',
          title: '客户等级分支',
          desc: '根据客户等级选择定价策略',
          tag: '分支',
          branches: [
            { label: '金牌 / 银牌', hint: '应用协议价' },
            { label: '普通客户', hint: '应用标准价' },
          ],
        },
        { id: 'n4', kind: 'action', title: '锁定库存', desc: '按 SKU 逐项锁定，失败整体回滚', tag: '聚合动作' },
        { id: 'n5', kind: 'action', title: '创建订单聚合', desc: '生成订单号、金额并持久化', tag: '聚合动作' },
        {
          id: 'n6',
          kind: 'condition',
          title: '是否需要立即支付',
          desc: '在线支付方式进入支付编排',
          tag: '条件',
          branches: [
            { label: '是', hint: '发起支付' },
            { label: '否', hint: '结束，等待线下支付' },
          ],
        },
        { id: 'n7', kind: 'end', title: '返回订单号', desc: '返回 orderNo 与待支付金额', tag: '结束' },
      ],
      vars: [
        { name: 'orderDraft', type: 'OrderDraft', desc: '渠道入参' },
        { name: 'customer', type: 'Customer', desc: '客户档案快照' },
        { name: 'pricing', type: 'PricingResult', desc: '定价结果' },
        { name: 'order', type: 'Order', desc: '新建订单聚合' },
      ],
      outputs: ['order', 'payAmount'],
    },
    status: 'designed',
    updatedAt: '12-26 14:20',
    assetRefs: ['lib-04'],
  },
  {
    id: 'b-02',
    name: '确认订单',
    type: 'script',
    aggregateId: 'agg-order',
    trigger: '订单确认按钮 / 支付成功事件',
    inputs: [
      { name: 'orderId', type: 'String', desc: '订单编号' },
      { name: 'operator', type: 'String', desc: '确认人' },
    ],
    outputs: [{ name: 'order', type: 'Order', desc: '确认后的订单聚合' }],
    stateChanges: [{ from: '待确认', to: '已确认', desc: '确认后记录确认时间并发布领域事件' }],
    logic: '脚本动作：校验订单当前状态与支付结果，调用聚合根确认方法并发布 OrderConfirmed 事件。',
    script: orderScript,
    status: 'designed',
    updatedAt: '12-26 10:12',
    assetRefs: ['lib-03'],
  },
  {
    id: 'b-03',
    name: '拆分订单',
    type: 'orchestration',
    aggregateId: 'agg-order',
    trigger: '履约计划生成失败 / 人工拆分',
    inputs: [
      { name: 'orderId', type: 'String', desc: '待拆分订单' },
      { name: 'splitRule', type: 'SplitRule', desc: '拆单策略' },
    ],
    outputs: [{ name: 'subOrders', type: 'List<Order>', desc: '拆分后的子订单' }],
    stateChanges: [{ from: '已确认', to: '已拆分', desc: '原订单关闭，生成子订单继续履约' }],
    logic: '编排动作：按仓库与商品类型选择拆单策略，生成子订单并继承原订单的优惠分摊结果。',
    orchestration: {
      name: 'split-order-flow',
      version: 'v1.6',
      kind: 'flow',
      nodes: [
        { id: 'n1', kind: 'start', title: '接收拆单请求', desc: '入参为订单与拆单策略', tag: '触发' },
        { id: 'n2', kind: 'condition', title: '是否满足拆单条件', desc: '存在跨仓或不可履约明细时进入拆分', tag: '校验' },
        {
          id: 'n3',
          kind: 'branch',
          title: '选择拆分维度',
          desc: '按仓库 / 商品类型拆分',
          tag: '分支',
          branches: [
            { label: '按仓库', hint: '生成仓库级子订单' },
            { label: '按商品类型', hint: '生成品类级子订单' },
          ],
        },
        { id: 'n4', kind: 'action', title: '生成子订单', desc: '复制订单头并重组明细', tag: '聚合动作' },
        { id: 'n5', kind: 'action', title: '继承优惠分摊', desc: '按金额比例分摊父订单优惠', tag: '计算' },
        { id: 'n6', kind: 'end', title: '返回子订单', desc: '父订单置为已拆分', tag: '结束' },
      ],
      vars: [
        { name: 'order', type: 'Order', desc: '待拆分订单' },
        { name: 'splitRule', type: 'SplitRule', desc: '拆单策略' },
        { name: 'subOrders', type: 'List<Order>', desc: '拆分结果' },
      ],
      outputs: ['subOrders'],
    },
    status: 'designing',
    updatedAt: '12-25 16:40',
    assetRefs: [],
  },
  {
    id: 'b-04',
    name: '取消订单',
    type: 'script',
    aggregateId: 'agg-order',
    trigger: '用户取消 / 支付超时',
    inputs: [{ name: 'orderId', type: 'String', desc: '订单编号' }],
    outputs: [{ name: 'order', type: 'Order', desc: '取消后的订单' }],
    stateChanges: [{ from: '待确认 / 已确认', to: '已取消', desc: '取消后释放库存锁定' }],
    logic: '脚本动作：判断订单是否可取消，释放库存锁定并记录取消原因。',
    script: cancelScript,
    status: 'designed',
    updatedAt: '12-23 09:18',
    assetRefs: [],
  },
  {
    id: 'b-05',
    name: '锁定库存',
    type: 'orchestration',
    aggregateId: 'agg-stock',
    trigger: '订单创建编排 · 库存步骤',
    inputs: [
      { name: 'orderNo', type: 'String', desc: '订单号' },
      { name: 'items', type: 'List<OrderItem>', desc: '待锁定明细' },
    ],
    outputs: [{ name: 'lockResult', type: 'LockResult', desc: '锁定结果' }],
    stateChanges: [{ from: '未锁定', to: '已锁定', desc: '全部明细锁定成功后写入锁定记录' }],
    logic: '编排动作：按 SKU 检查可用库存，全部通过后生成锁定记录，任一项失败则回滚已锁定数量。',
    orchestration: {
      name: 'lock-stock-flow',
      version: 'v1.3',
      kind: 'flow',
      nodes: [
        { id: 'n1', kind: 'start', title: '接收锁定请求', desc: '订单号与待锁定明细', tag: '触发' },
        {
          id: 'n2',
          kind: 'condition',
          title: '可用库存是否充足',
          desc: '逐 SKU 校验可用库存',
          tag: '校验',
          branches: [
            { label: '充足', hint: '锁定库存' },
            { label: '不足', hint: '返回 LOCK_FAILED' },
          ],
        },
        { id: 'n3', kind: 'action', title: '锁减可用库存', desc: '调用库存服务锁定数量', tag: '外部能力' },
        { id: 'n4', kind: 'action', title: '写入锁定记录', desc: '生成库存锁定聚合', tag: '聚合动作' },
        { id: 'n5', kind: 'end', title: '返回锁定结果', desc: '失败时回滚已锁定数量', tag: '结束' },
      ],
      vars: [
        { name: 'items', type: 'List<OrderItem>', desc: '待锁定明细' },
        { name: 'lockResult', type: 'LockResult', desc: '锁定结果' },
      ],
      outputs: ['lockResult'],
    },
    status: 'designed',
    updatedAt: '12-26 11:05',
    assetRefs: ['lib-07'],
  },
  {
    id: 'b-06',
    name: '生成履约计划',
    type: 'orchestration',
    aggregateId: 'agg-plan',
    trigger: '订阅 OrderConfirmed 事件',
    inputs: [{ name: 'orderNo', type: 'String', desc: '订单号' }],
    outputs: [{ name: 'plan', type: 'FulfillmentPlan', desc: '履约计划' }],
    stateChanges: [{ from: '无计划', to: '待作业', desc: '计划生成后创建发货单并进入仓储作业' }],
    logic: '编排动作：根据订单明细与仓库库存选择发货仓，生成履约计划并创建发货单。',
    orchestration: {
      name: 'fulfillment-plan-flow',
      version: 'v1.2',
      kind: 'flow',
      nodes: [
        { id: 'n1', kind: 'start', title: '接收订单确认事件', desc: '事件驱动触发', tag: '事件' },
        {
          id: 'n2',
          kind: 'condition',
          title: '订单是否已确认',
          desc: '仅已确认订单可生成计划',
          tag: '校验',
          branches: [
            { label: '是', hint: '生成计划' },
            { label: '否', hint: '忽略事件' },
          ],
        },
        { id: 'n3', kind: 'action', title: '选择发货仓', desc: '按库存覆盖与距离选择仓库', tag: '决策' },
        { id: 'n4', kind: 'action', title: '生成履约计划', desc: '写入计划与计划发货时间', tag: '聚合动作' },
        { id: 'n5', kind: 'action', title: '创建发货单', desc: '在履约计划聚合内创建发货单', tag: '聚合动作' },
        { id: 'n6', kind: 'end', title: '发布计划已生成', desc: '通知仓储作业系统', tag: '结束' },
      ],
      vars: [
        { name: 'orderNo', type: 'String', desc: '订单号' },
        { name: 'plan', type: 'FulfillmentPlan', desc: '履约计划' },
      ],
      outputs: ['plan'],
    },
    status: 'designing',
    updatedAt: '12-26 09:30',
    assetRefs: [],
  },
  {
    id: 'b-07',
    name: '发起支付',
    type: 'script',
    aggregateId: 'agg-pay',
    trigger: '订单创建编排 · 支付步骤',
    inputs: [
      { name: 'orderNo', type: 'String', desc: '订单号' },
      { name: 'amount', type: 'Money', desc: '支付金额' },
      { name: 'channel', type: 'String', desc: '支付渠道' },
    ],
    outputs: [{ name: 'payNo', type: 'String', desc: '支付单号' }],
    stateChanges: [{ from: '未支付', to: '支付中', desc: '创建支付单并调用渠道下单' }],
    logic: '脚本动作：幂等创建支付单，调用渠道获取支付凭证，并注册回调。',
    script: payScript,
    status: 'designed',
    updatedAt: '12-25 17:42',
    assetRefs: ['lib-05'],
  },
  {
    id: 'b-08',
    name: '计算优惠',
    type: 'script',
    aggregateId: 'agg-promo',
    trigger: '订单定价步骤',
    inputs: [
      { name: 'items', type: 'List<OrderItem>', desc: '订单明细' },
      { name: 'promoCodes', type: 'List<String>', desc: '候选优惠' },
    ],
    outputs: [{ name: 'discount', type: 'Money', desc: '优惠金额' }],
    stateChanges: [],
    logic: '脚本动作：按可叠加性排序后依次计算优惠，返回最优优惠组合。',
    script: promoScript,
    status: 'designing',
    updatedAt: '12-24 14:02',
    assetRefs: ['lib-08'],
  },
  {
    id: 'b-09',
    name: '创建退款单',
    type: 'script',
    aggregateId: 'agg-refund',
    trigger: '售后审核通过',
    inputs: [
      { name: 'payNo', type: 'String', desc: '原支付单号' },
      { name: 'amount', type: 'Money', desc: '退款金额' },
    ],
    outputs: [{ name: 'refundNo', type: 'String', desc: '退款单号' }],
    stateChanges: [{ from: '未退款', to: '退款中', desc: '退款单创建后进入审核与执行流程' }],
    logic: '脚本动作：校验退款金额不超过原支付剩余可退金额，创建退款单。',
    script: refundScript,
    status: 'pending',
    updatedAt: '12-23 13:12',
    assetRefs: [],
  },
];

export const initialRules: BusinessRule[] = [
  {
    id: 'r-01',
    name: '订单金额计算规则',
    type: 'calculation',
    mode: 'simple',
    target: '销售订单',
    status: 'designed',
    desc: '根据明细金额与优惠金额计算订单应付金额，保证金额口径唯一。',
    conditions: [
      { field: '订单明细.amount', op: '求和', value: 'Σ(items.amount)' },
      { field: '订单.totalAmount', op: '>', value: '0' },
    ],
    expression: 'totalAmount = Σ(items.amount) - discountAmount',
    cases: [
      { name: '普通订单', input: 'items=[100, 200], discount=0', expected: '300.00', actual: '300.00', passed: true },
      { name: '含优惠订单', input: 'items=[100, 200], discount=30', expected: '270.00', actual: '270.00', passed: true },
    ],
    testRecords: [],
    updatedAt: '12-24 15:30',
    assetRefs: [],
  },
  {
    id: 'r-02',
    name: '订单状态流转约束',
    type: 'constraint',
    mode: 'complex',
    target: '销售订单',
    status: 'designed',
    desc: '约束订单状态机的合法迁移路径，禁止跨状态跳转并记录流转原因码。',
    conditions: [],
    expression: '',
    cases: [],
    engine: {
      name: 'order-status-machine',
      version: 'v1.4',
      kind: 'decision',
      decisions: [
        { id: 'row-1', when: '当前状态=待确认 且 目标=已确认 且 支付结果=已支付', then: '允许流转，写入 confirmedAt', priority: 1 },
        { id: 'row-2', when: '当前状态=待确认 且 目标=已取消', then: '允许流转，触发库存释放', priority: 2 },
        { id: 'row-3', when: '当前状态=已确认 且 目标=已拆分', then: '允许流转，生成子订单', priority: 3 },
        { id: 'row-4', when: '当前状态=已确认 且 目标=已取消 且 未发货', then: '允许流转，回收优惠', priority: 4 },
        { id: 'row-5', when: '其他', then: '拒绝流转，返回 STATE_TRANSITION_DENIED', priority: 99 },
      ],
      vars: [
        { name: 'currentStatus', type: 'Enum', desc: '当前订单状态' },
        { name: 'targetStatus', type: 'Enum', desc: '目标订单状态' },
        { name: 'payResult', type: 'Enum', desc: '支付结果' },
      ],
      outputs: ['是否允许流转', '拒绝原因码'],
    },
    testRecords: [
      { time: '12-26 15:20', name: '支付后确认', input: '待确认 → 已确认，支付=已支付', expected: '允许', actual: '允许', passed: true },
      { time: '12-26 15:20', name: '未支付确认', input: '待确认 → 已确认，支付=未支付', expected: '拒绝', actual: '拒绝', passed: true },
      { time: '12-26 15:21', name: '跨状态跳转', input: '待确认 → 已发货', expected: '拒绝', actual: '拒绝', passed: true },
    ],
    updatedAt: '12-26 15:21',
    assetRefs: ['lib-04'],
  },
  {
    id: 'r-03',
    name: '优惠叠加校验',
    type: 'validation',
    mode: 'complex',
    target: '优惠策略',
    status: 'designing',
    desc: '判断多个优惠是否可叠加使用，冲突时给出最优可用组合。',
    conditions: [],
    expression: '',
    cases: [],
    engine: {
      name: 'promotion-stacking',
      version: 'v1.1',
      kind: 'decision',
      decisions: [
        { id: 'row-1', when: '优惠均 stackable=true', then: '全部叠加，按优先级计算', priority: 1 },
        { id: 'row-2', when: '存在 stackable=false 且 已应用其他优惠', then: '仅保留不可叠加优惠', priority: 2 },
        { id: 'row-3', when: '优惠门槛未满足', then: '剔除该优惠并记录原因', priority: 3 },
      ],
      vars: [
        { name: 'promoCodes', type: 'List<String>', desc: '候选优惠' },
        { name: 'orderAmount', type: 'Money', desc: '订单金额' },
      ],
      outputs: ['可用优惠列表', '冲突说明'],
    },
    testRecords: [
      { time: '12-25 16:02', name: '满减 + 折扣叠加', input: '满100减10 + 9折', expected: '可用', actual: '可用', passed: true },
      { time: '12-25 16:03', name: '互斥优惠', input: '满减 + 秒杀价', expected: '冲突', actual: '冲突', passed: true },
    ],
    updatedAt: '12-25 16:03',
    assetRefs: [],
  },
  {
    id: 'r-04',
    name: '支付超时关闭规则',
    type: 'validation',
    mode: 'simple',
    target: '支付单',
    status: 'designed',
    desc: '支付单创建后超过 30 分钟未支付则自动关闭并释放订单。',
    conditions: [{ field: '支付单.createdAt', op: '早于', value: 'now() - 30min' }],
    expression: 'if (now() - createdAt > 30min) { close(); order.expire(); }',
    cases: [
      { name: '未超时', input: 'createdAt = now() - 10min', expected: '保持待支付', actual: '保持待支付', passed: true },
      { name: '已超时', input: 'createdAt = now() - 45min', expected: '关闭支付单', actual: '关闭支付单', passed: true },
    ],
    testRecords: [],
    updatedAt: '12-24 11:12',
    assetRefs: [],
  },
  {
    id: 'r-05',
    name: '库存锁定过期释放',
    type: 'calculation',
    mode: 'simple',
    target: '库存锁定',
    status: 'designing',
    desc: '库存锁定超过有效期后自动释放，避免库存长期占用。',
    conditions: [{ field: '库存锁定.expireAt', op: '<=', value: 'now()' }],
    expression: 'if (expireAt <= now()) { release(); status = "已释放"; }',
    cases: [{ name: '未过期', input: 'expireAt = now() + 2h', expected: '保持锁定', actual: '保持锁定', passed: true }],
    testRecords: [],
    updatedAt: '12-23 10:44',
    assetRefs: [],
  },
  {
    id: 'r-06',
    name: '售后受理权限规则',
    type: 'permission',
    mode: 'complex',
    target: '售后工单',
    status: 'pending',
    desc: '按工单类型与订单状态判定可受理角色，限制越权操作。',
    conditions: [],
    expression: '',
    cases: [],
    engine: {
      name: 'aftersale-permission',
      version: 'v0.9',
      kind: 'decision',
      decisions: [
        { id: 'row-1', when: '工单类型=退货 且 订单状态=已签收', then: '允许客服主管受理', priority: 1 },
        { id: 'row-2', when: '工单类型=维修 且 订单状态=已完成', then: '允许售后工程师受理', priority: 2 },
        { id: 'row-3', when: '订单状态=待发货', then: '仅允许取消订单', priority: 3 },
        { id: 'row-4', when: '其他', then: '拒绝受理，返回 NO_PERMISSION', priority: 99 },
      ],
      vars: [
        { name: 'ticketType', type: 'Enum', desc: '工单类型' },
        { name: 'orderStatus', type: 'Enum', desc: '订单状态' },
      ],
      outputs: ['是否允许受理', '可受理角色'],
    },
    testRecords: [],
    updatedAt: '12-19 14:00',
    assetRefs: ['lib-09'],
  },
  {
    id: 'r-07',
    name: '收货地址完整性校验',
    type: 'validation',
    mode: 'simple',
    target: '收货信息',
    status: 'designed',
    desc: '校验收货人、电话与详细地址是否完整，避免发货失败。',
    conditions: [
      { field: 'receiver', op: '!=', value: '空' },
      { field: 'phone', op: 'matches', value: '^1[3-9]\\d{9}$' },
      { field: 'detail', op: 'length >=', value: '8' },
    ],
    expression: 'valid = receiver && phone.matches() && detail.length >= 8',
    cases: [
      { name: '完整地址', input: '张三 / 13800001111 / 完整地址', expected: '通过', actual: '通过', passed: true },
      { name: '缺电话', input: '张三 / 空 / 完整地址', expected: '不通过', actual: '不通过', passed: true },
    ],
    testRecords: [],
    updatedAt: '12-24 16:30',
    assetRefs: ['lib-06'],
  },
];

export const initialCollabs: CollabAsset[] = [
  {
    id: 'c-01',
    name: '创建订单 API',
    type: 'api',
    contextId: 'ctx-order',
    peerContextId: 'ctx-fulfill',
    target: '销售订单',
    status: 'designed',
    desc: '面向渠道与上游系统的订单创建接口，返回订单号与待支付金额。',
    method: 'POST',
    path: '/api/orders',
    protocol: 'HTTPS · JSON',
    fields: [
      { name: 'orderNo', type: 'String', required: true, desc: '订单编号' },
      { name: 'customerId', type: 'String', required: true, desc: '客户编号' },
      { name: 'items', type: 'List<OrderItem>', required: true, desc: '订单明细' },
      { name: 'payAmount', type: 'Money', required: true, desc: '待支付金额' },
    ],
    mappings: [
      { externalSystem: '渠道商城', externalField: 'out_trade_no', externalAlias: '渠道订单号', internalField: '销售订单.orderNo', type: 'String', direction: 'in', required: true, transform: 'trim + 转大写' },
      { externalSystem: '渠道商城', externalField: 'buyer_nick', externalAlias: '买家昵称', internalField: '客户档案.name', type: 'String', direction: 'in', required: false, transform: '截断至 32 字符' },
      { externalSystem: '渠道商城', externalField: 'pay_amount', externalAlias: '支付金额（分）', internalField: '销售订单.totalAmount', type: 'Money', direction: 'in', required: true, transform: '分 → 元，保留两位小数' },
      { externalSystem: '渠道商城', externalField: 'receiver_info', externalAlias: '收货人信息', internalField: '收货信息', type: 'Object', direction: 'in', required: true, transform: '拆分并映射为值对象' },
    ],
    contextRelations: [
      { targetId: 'ctx-fulfill', type: 'downstream', pattern: '同步 REST', desc: '订单创建后同步锁定库存，并异步发布订单确认事件。' },
      { targetId: 'ctx-pay', type: 'downstream', pattern: 'REST + 回调', desc: '在线支付订单由订单上下文发起支付请求。' },
    ],
    updatedAt: '12-26 14:20',
    assetRefs: [],
  },
  {
    id: 'c-02',
    name: '支付结果回调 API',
    type: 'api',
    contextId: 'ctx-pay',
    peerContextId: 'ctx-order',
    target: '支付单',
    status: 'designed',
    desc: '支付渠道回调入口，校验签名后更新支付单并通知订单上下文。',
    method: 'POST',
    path: '/api/payments/callback',
    protocol: 'HTTPS · 签名校验',
    fields: [
      { name: 'payNo', type: 'String', required: true, desc: '支付单号' },
      { name: 'tradeStatus', type: 'Enum', required: true, desc: 'SUCCESS / FAILED' },
      { name: 'paidAt', type: 'DateTime', desc: '支付时间' },
    ],
    mappings: [
      { externalSystem: '支付宝', externalField: 'trade_no', externalAlias: '渠道交易号', internalField: '支付单.payNo', type: 'String', direction: 'in', required: true, transform: 'trim' },
      { externalSystem: '支付宝', externalField: 'trade_status', externalAlias: '交易状态', internalField: '支付单.status', type: 'Enum', direction: 'in', required: true, transform: 'SUCCESS→已支付，FAILED→支付失败' },
      { externalSystem: '订单中心', externalField: 'paymentResult', externalAlias: '支付结果', internalField: '销售订单.status', type: 'Enum', direction: 'out', required: true, transform: '已支付→已确认，失败→保持待确认' },
    ],
    contextRelations: [
      { targetId: 'ctx-order', type: 'upstream', pattern: '回调 + 事件', desc: '支付成功后回调订单上下文并发布 PaymentSucceeded 事件。' },
    ],
    updatedAt: '12-25 17:42',
    assetRefs: ['lib-05'],
  },
  {
    id: 'c-03',
    name: '订单已确认事件',
    type: 'event',
    contextId: 'ctx-order',
    peerContextId: 'ctx-fulfill',
    target: '销售订单',
    status: 'designed',
    desc: '订单确认后发布的领域事件，驱动履约计划生成。',
    eventName: 'OrderConfirmed',
    protocol: 'Kafka · at-least-once',
    fields: [
      { name: 'orderNo', type: 'String', required: true, desc: '订单编号' },
      { name: 'warehouseHint', type: 'String', desc: '推荐发货仓' },
      { name: 'confirmedAt', type: 'DateTime', required: true, desc: '确认时间' },
      { name: 'items', type: 'List<OrderItem>', required: true, desc: '订单明细快照' },
    ],
    mappings: [
      { externalSystem: '履约平台', externalField: 'event.order_no', externalAlias: '订单编号', internalField: '履约计划.orderNo', type: 'String', direction: 'out', required: true, transform: '直接映射' },
      { externalSystem: '履约平台', externalField: 'event.warehouse_hint', externalAlias: '推荐仓', internalField: '履约计划.warehouse', type: 'String', direction: 'out', required: false, transform: '为空时走仓库选择规则' },
    ],
    contextRelations: [
      { targetId: 'ctx-fulfill', type: 'downstream', pattern: '发布/订阅事件', desc: '履约上下文订阅该事件并生成履约计划。' },
    ],
    updatedAt: '12-26 10:40',
    assetRefs: [],
  },
  {
    id: 'c-04',
    name: '库存锁定结果事件',
    type: 'event',
    contextId: 'ctx-fulfill',
    peerContextId: 'ctx-order',
    target: '库存锁定',
    status: 'designing',
    desc: '库存锁定完成后回传结果，订单据此推进或回滚。',
    eventName: 'StockLocked',
    protocol: 'Kafka · at-least-once',
    fields: [
      { name: 'orderNo', type: 'String', required: true, desc: '订单编号' },
      { name: 'lockNo', type: 'String', required: true, desc: '锁定单号' },
      { name: 'success', type: 'Boolean', required: true, desc: '是否锁定成功' },
      { name: 'reason', type: 'String', desc: '失败原因' },
    ],
    mappings: [
      { externalSystem: '订单中心', externalField: 'lock_result.success', externalAlias: '锁定结果', internalField: '销售订单.status', type: 'Boolean', direction: 'out', required: true, transform: 'true→保持待确认，false→取消订单' },
    ],
    contextRelations: [
      { targetId: 'ctx-order', type: 'upstream', pattern: '发布/订阅事件', desc: '订单上下文订阅锁定结果并推进订单状态。' },
    ],
    updatedAt: '12-26 11:05',
    assetRefs: [],
  },
  {
    id: 'c-05',
    name: '订单-履约上下文映射',
    type: 'contextMap',
    contextId: 'ctx-order',
    peerContextId: 'ctx-fulfill',
    target: '销售订单',
    status: 'designed',
    desc: '描述订单与履约两个限界上下文之间的协作关系与集成模式。',
    protocol: '发布/订阅 + 防腐层',
    fields: [],
    mappings: [
      { externalSystem: '履约平台', externalField: 'OrderConfirmed', externalAlias: '订单已确认事件', internalField: '履约计划.生成入参', type: 'Event', direction: 'out', required: true, transform: '事件载荷 → 履约计划命令' },
      { externalSystem: '履约平台', externalField: 'StockLocked', externalAlias: '库存锁定结果', internalField: '销售订单.status', type: 'Event', direction: 'in', required: true, transform: '事件载荷 → 订单状态机输入' },
    ],
    contextRelations: [
      { targetId: 'ctx-fulfill', type: 'downstream', pattern: '发布/订阅 + 防腐层', desc: '订单上下文为上游，履约上下文通过防腐层消费订单事件，避免模型耦合。' },
    ],
    updatedAt: '12-25 09:20',
    assetRefs: [],
  },
  {
    id: 'c-06',
    name: '订单-支付上下文映射',
    type: 'contextMap',
    contextId: 'ctx-order',
    peerContextId: 'ctx-pay',
    target: '支付单',
    status: 'designing',
    desc: '描述订单与支付上下文之间的同步调用与回调协作模式。',
    protocol: 'REST + 回调',
    fields: [],
    mappings: [
      { externalSystem: '支付中心', externalField: 'POST /payments', externalAlias: '发起支付', internalField: '支付单.创建', type: 'API', direction: 'out', required: true, transform: '订单金额 → 支付金额' },
      { externalSystem: '支付中心', externalField: 'POST /payments/callback', externalAlias: '支付回调', internalField: '销售订单.status', type: 'API', direction: 'in', required: true, transform: '支付结果 → 订单状态机输入' },
    ],
    contextRelations: [
      { targetId: 'ctx-pay', type: 'downstream', pattern: '同步接口 + 回调', desc: '订单上下文调用支付能力，支付上下文通过回调回传结果，双方共享支付结果契约。' },
    ],
    updatedAt: '12-25 15:48',
    assetRefs: [],
  },
];

export const initialLibrary: LibraryAsset[] = [
  { id: 'lib-01', name: '通用金额对象', type: 'model', version: 'v1.2.0', desc: '标准金额值对象，含币种、精度与四舍五入规则。', owner: '领域资产组', usageCount: 12, fields: [{ name: 'amount', type: 'Decimal', required: true, desc: '金额数值' }, { name: 'currency', type: 'String', required: true, desc: '币种' }], updatedAt: '12-10 10:00' },
  { id: 'lib-02', name: '订单聚合模板', type: 'aggregate', version: 'v2.0.1', desc: '适用于交易类业务的订单聚合边界模板。', owner: '订单域设计组', usageCount: 5, updatedAt: '12-18 14:00' },
  { id: 'lib-03', name: '订单确认脚本', type: 'script', version: 'v1.4.2', desc: '含状态校验与事件发布的订单确认脚本片段。', owner: '订单域设计组', usageCount: 8, updatedAt: '12-20 11:20' },
  { id: 'lib-04', name: '订单状态规则集', type: 'ruleEngine', version: 'v1.4.0', desc: '订单状态机决策表，覆盖确认、取消、拆分等流转。', owner: '架构治理组', usageCount: 6, updatedAt: '12-22 09:30' },
  { id: 'lib-05', name: '支付回调 API 契约', type: 'api', version: 'v1.1.0', desc: '标准支付回调接口契约，含签名校验与幂等要求。', owner: '支付中台组', usageCount: 4, fields: [{ name: 'trade_no', type: 'String', required: true, desc: '渠道交易号' }, { name: 'trade_status', type: 'Enum', required: true, desc: '交易状态' }], updatedAt: '12-15 16:00' },
  { id: 'lib-06', name: '收货地址值对象', type: 'model', version: 'v1.0.3', desc: '标准收货地址值对象与手机号校验规则。', owner: '订单域设计组', usageCount: 3, updatedAt: '12-12 10:10' },
  { id: 'lib-07', name: '库存锁定聚合模板', type: 'aggregate', version: 'v1.0.0', desc: '库存锁定聚合边界与过期释放规则模板。', owner: '履约平台团队', usageCount: 2, updatedAt: '12-19 15:40' },
  { id: 'lib-08', name: '优惠计算脚本', type: 'script', version: 'v1.0.5', desc: '可叠加优惠的计算脚本片段。', owner: '营销域设计组', usageCount: 3, updatedAt: '12-21 13:25' },
  { id: 'lib-09', name: '售后受理决策表', type: 'ruleEngine', version: 'v0.9.0', desc: '按工单类型与订单状态判定受理角色的决策表。', owner: '售后平台组', usageCount: 1, updatedAt: '12-19 14:00' },
  { id: 'lib-10', name: '履约事件契约', type: 'api', version: 'v1.0.0', desc: 'OrderConfirmed / StockLocked 事件契约集合。', owner: '架构治理组', usageCount: 5, updatedAt: '12-23 09:15' },
];

export const initialLifecycle: LifecycleStep[] = [
  { id: 'lc-1', name: '业务调研', desc: '梳理销售履约全链路', status: 'done', note: '已完成 12 场业务访谈，输出履约流程泳道图。' },
  { id: 'lc-2', name: '领域划分', desc: '识别子域与限界上下文', status: 'done', note: '确认订单、履约、支付三个限界上下文。' },
  { id: 'lc-3', name: '战略设计', desc: '上下文映射与团队边界', status: 'current', note: '当前正在完善上下文映射与团队职责。' },
  { id: 'lc-4', name: '战术设计', desc: '聚合、对象与行为建模', status: 'todo', note: '聚合与领域对象已完成初稿，行为设计进行中。' },
  { id: 'lc-5', name: '规则梳理', desc: '业务规则与规则引擎设计', status: 'todo', note: '待完成复杂模式规则集的评审。' },
  { id: 'lc-6', name: '评审发布', desc: '设计评审与版本发布', status: 'todo', note: '计划在设计冻结后发起跨团队评审。' },
];

export const notifications: Notification[] = [
  { id: 'n1', title: '订单状态流转约束 已更新', desc: '林知远 修改了复杂模式决策表 row-4', time: '10 分钟前', unread: true },
  { id: 'n2', title: '履约上下文 等待评审', desc: '履约计划聚合新增 2 个对象待确认', time: '1 小时前', unread: true },
  { id: 'n3', title: '资产引用变更', desc: '支付回调 API 契约升级至 v1.1.0', time: '昨天 17:20', unread: false },
  { id: 'n4', title: '设计评论已回复', desc: '关于订单拆分编排节点 n3 的分支条件', time: '昨天 15:02', unread: false },
];
