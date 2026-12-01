// 全局类型：与后端 DTO 一一对应（价格字段后端已裁剪，类型里同样不存在）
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

export interface Customer {
  id: number
  name: string
  remark?: string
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

export interface StaffOrderView {
  orderNo: string
  customerName: string
  salesName: string
  qty: number
  status: string
  remark?: string
  unitCost?: number
}

export interface SysUser {
  id: number
  username: string
  realName: string
  role: 'BOSS' | 'STAFF'
  enabled: number
  createdAt?: string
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
