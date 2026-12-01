// 极简响应式全局状态：登录用户。够用就好，不上 Pinia。
import { reactive } from 'vue'
import type { LoginVO } from './types'

export const store = reactive<{ user: LoginVO | null }>({
  user: null,
})

export function logout(): void {
  store.user = null
}
