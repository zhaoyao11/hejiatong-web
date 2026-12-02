/**
 * API 封装层：集中管理所有后端接口调用。
 *
 * 设计原则：
 * - 每个 API 函数返回 Promise<T>（T 为 data 字段的具体类型），调用方直接拿到业务数据
 * - HTTP 错误、业务错误（code !== 0）由拦截器统一处理（弹 ElMessage），调用方无需重复 try/catch
 * - 调用方只需关注 loading 状态和成功后的 UI 逻辑
 */

import axios, { type AxiosInstance } from 'axios'
import { ElMessage } from 'element-plus'
import { store } from './store'
import type { ApiResult, BossOrderView, Customer, FragranceView, LoginVO, MaterialView, OrderLog, PageResult, StaffOrderView, SysUser } from './types'

/** 创建 axios 实例：cookie 模式，统一 { code, msg, data } 返回体 */
export const http: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 15000,
  withCredentials: true,
})

// ── 登录失效统一处理：清状态 + 跳登录页 ────────────────────────────────────────
function handleAuthExpired(msg: string): void {
  store.user = null
  if (location.pathname !== '/login') {
    ElMessage.warning(msg || '登录已过期，请重新登录')
    location.href = '/login'
  }
}

// ── 响应拦截器：统一拆 ApiResult，业务错误弹消息 ──────────────────────────────
http.interceptors.response.use(
  (resp) => {
    const body = resp.data as ApiResult
    if (body && typeof body.code === 'number') {
      if (body.code !== 0) {
        // 业务层返回 401（HTTP 200 + code=401）：登录态失效
        if (body.code === 401) {
          handleAuthExpired(body.msg)
          return Promise.reject(new Error(body.msg || '登录已失效'))
        }
        ElMessage.error(body.msg || '请求失败')
        return Promise.reject(new Error(body.msg || '请求失败'))
      }
      return body.data
    }
    return resp.data
  },
  (err) => {
    // HTTP 层 401（真正的 UNAUTHORIZED 状态码）
    if (err.response?.status === 401) {
      handleAuthExpired('登录已过期，请重新登录')
      return Promise.reject(err)
    }
    if (err.response?.status === 403) {
      ElMessage.error('无权操作')
      return Promise.reject(err)
    }
    if (!(err instanceof Error && err.message)) {
      ElMessage.error('网络异常，请稍后重试')
    }
    return Promise.reject(err)
  },
)

// ── 类型安全的请求封装：返回 data 字段 ────────────────────────────────────────
async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  return (await http.get<unknown, T>(url, { params })) as T
}
async function post<T>(url: string, body?: unknown): Promise<T> {
  return (await http.post<unknown, T>(url, body)) as T
}
async function put<T>(url: string, body?: unknown): Promise<T> {
  return (await http.put<unknown, T>(url, body)) as T
}

// ── 认证相关 ──────────────────────────────────────────────────────────────────
export const authApi = {
  login: (username: string, password: string) =>
    post<LoginVO>('/auth/login', { username, password }),
  me: () => get<LoginVO>('/auth/me'),
  logout: () => post<void>('/auth/logout'),
  checkPassword: (password: string) => post<boolean>('/auth/password/check', { password }),
  changePassword: (oldPassword: string, newPassword: string) =>
    put<void>('/auth/password', { oldPassword, newPassword }),
}

// ── 客户名册 ──────────────────────────────────────────────────────────────────
export const customerApi = {
  list: (params: { keyword?: string; page?: number; size?: number }) =>
    get<PageResult<Customer>>('/customers', params),
  create: (name: string, source: string, remark?: string) =>
    post<Customer>('/customers', { name, source, remark: remark || undefined }),
}

// ── 建单选项 ──────────────────────────────────────────────────────────────────
export const optionApi = {
  materials: (keyword?: string) =>
    get<MaterialView[]>('/options/materials', keyword ? { keyword } : undefined),
  fragrances: (keyword?: string) =>
    get<FragranceView[]>('/options/fragrances', keyword ? { keyword } : undefined),
}

// ── 核价单 ────────────────────────────────────────────────────────────────────
export const orderApi = {
  /** 分页列表：status 不传=全部, PENDING=待核价, DONE=已核价 */
  list: (params: { status?: 'PENDING' | 'DONE'; page?: number; size?: number }) =>
    get<PageResult<StaffOrderView>>('/orders', params),
  /** 员工详情 */
  detail: (id: number) => get<StaffOrderView>(`/orders/${id}`),
  /** 老板详情（含成本明细） */
  bossDetail: (id: number) => get<BossOrderView>(`/orders/${id}/boss`),
  /** 建单 */
  create: (data: {
    customerId: number
    qty: number
    materialIds: number[]
    scents: { code: string; dosage: number; essenceRatio: number; isoRatio: number }[]
    remark?: string
  }) => post<StaffOrderView>('/orders', data),
  /** 核价通过 */
  approve: (id: number) => post<void>(`/orders/${id}/approve`),
  /** 改价+反馈 */
  revise: (id: number, bossPrice: number, feedback: string, internalNote?: string) =>
    post<void>(`/orders/${id}/revise`, { bossPrice, feedback, internalNote }),
  /** 驳回 */
  reject: (id: number, reason: string) => post<void>(`/orders/${id}/reject`, { reason }),
  /** 驳回后重提（版本+1） */
  resubmit: (id: number, data: {
    customerId: number
    qty: number
    materialIds: number[]
    scents: { code: string; dosage: number; essenceRatio: number; isoRatio: number }[]
    remark?: string
  }) => post<StaffOrderView>(`/orders/${id}/resubmit`, data),
  /** 操作留痕 */
  logs: (id: number) => get<OrderLog[]>(`/orders/${id}/logs`),
}

// ── 账号管理（仅老板） ─────────────────────────────────────────────────────────
export const adminApi = {
  users: (params: { page?: number; size?: number }) =>
    get<PageResult<SysUser>>('/admin/users', params),
  createUser: (data: { username: string; realName: string; role: string; password: string }) =>
    post<SysUser>('/admin/users', data),
  toggleEnabled: (id: number) => put<void>(`/admin/users/${id}/enabled`),
  resetPassword: (id: number) => put<string>(`/admin/users/${id}/password`),
}
