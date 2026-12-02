/**
 * 全局类型：与后端 DTO 一一对应。
 * 权限红线：业务员视图不含任何成本字段（后端 DTO 已裁剪，前端类型同步裁剪）。
 */

export interface LoginVO {
  token: string
  realName: string
  role: 'BOSS' | 'STAFF'
}

export interface ApiResult<T = unknown> {
  code: number
  msg: string
  data: T
}

/** 通用分页返回体（与后端 PageResult<T> 一一对应） */
export interface PageResult<T> {
  records: T[]
  total: number
  page: number
  size: number
}

export interface Customer {
  id: number
  name: string
  source: string
  remark?: string
  createdBy?: number
  createdByName?: string
  createdAt?: number // 毫秒时间戳，前端格式化展示
}

export interface MaterialView {
  id: number
  name: string
}

export interface FragranceView {
  id: number
  code: string
  factoryName: string
  scentName: string
}

/**
 * 员工视角的核价单：无任何成本字段。
 * bossPrice = 老板最终报价（员工可见，用于报客户）；feedback = 老板反馈（员工可见）。
 * unitCost 已从员工视图中移除（权限红线）。
 */
export interface StaffOrderView {
  id: number
  orderNo: string
  version: number
  customerName: string
  salesName: string
  qty: number
  status: string
  remark?: string
  feedback?: string
  bossPrice?: number
  createdAt?: string
  configSnapshot?: string
}

/** 成本明细 JSON（解析自 BossOrderView.costDetail 字符串） */
export interface CostDetail {
  materials: { name: string; unitPrice: number }[]
  materialTotal: number
  scentDetails: {
    code: string
    name: string
    factory: string
    dosage: number
    essenceRatio: number
    isoRatio: number
    cost: number
  }[]
  scentAvg: number
  unitCost: number
}

/** 老板视角的核价单：含成本明细 + 核价信息 */
export interface BossOrderView {
  id: number
  orderNo: string
  version: number
  customerName: string
  salesName: string
  qty: number
  status: string
  remark?: string
  unitCost: number
  bossPrice?: number
  feedback?: string
  internalNote?: string
  reviewerName?: string
  reviewedAt?: string
  configSnapshot: string
  costDetail: string
  createdAt: string
  updatedAt: string
}

/** 操作留痕 */
export interface OrderLog {
  id: number
  orderId: number
  version: number
  operatorId: number
  operatorName: string
  action: string
  priceBefore?: number
  priceAfter?: number
  feedback?: string
  createdAt: string
}

export interface SysUser {
  id: number
  username: string
  realName: string
  role: 'BOSS' | 'STAFF'
  enabled: number
  createdAt?: number // 毫秒时间戳，前端格式化展示
  updatedAt?: number // 改密/停启用都会更新，可看出账号最近一次变动
}

/** 建单香味行（含默认常用配方） */
export interface ScentRow {
  code: string
  dosage: number
  essenceRatio: number
  isoRatio: number
}

export function newScentRow(): ScentRow {
  return { code: '', dosage: 0.015, essenceRatio: 0.5, isoRatio: 0.45 }
}

// ── 常量映射 ──────────────────────────────────────────────────────────────────

/** 核价单状态 → 中文 + 颜色类型（用于 el-tag） */
export const ORDER_STATUS_MAP: Record<string, { label: string; type: 'info' | 'warning' | 'success' | 'danger' | '' }> = {
  DRAFT: { label: '草稿', type: 'info' },
  SUBMITTED: { label: '待核价', type: 'warning' },
  APPROVED: { label: '已通过', type: 'success' },
  REJECTED: { label: '已驳回', type: 'danger' },
}

/** 角色中文 */
export const ROLE_TEXT: Record<string, string> = { BOSS: '老板', STAFF: '业务员' }

/** 操作留痕动作中文 */
export const LOG_ACTION_MAP: Record<string, string> = {
  SUBMIT: '提交',
  APPROVE: '通过',
  REVISE: '改价',
  REJECT: '驳回',
}
