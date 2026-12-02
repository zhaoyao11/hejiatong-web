/**
 * 极简响应式全局状态：登录用户。够用就好，不上 Pinia。
 */
import { reactive } from 'vue'
import { authApi } from './api'
import type { LoginVO } from './types'

export const store = reactive<{ user: LoginVO | null }>({
  user: null,
})

/**
 * 退出登录：调后端清会话 + 清前端状态。
 * 调用方负责跳路由，这里只管状态清理 + 服务端通知。
 */
export async function logout(): Promise<void> {
  try {
    await authApi.logout()
  } catch {
    // 后端清会话失败不阻塞前端退出（网络异常等情况前端照退）
  } finally {
    store.user = null
  }
}
