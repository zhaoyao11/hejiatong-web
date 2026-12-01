import { createRouter, createWebHistory, type Router } from 'vue-router'
import axios, { type AxiosInstance } from 'axios'
import { ElMessage } from 'element-plus'
import { store } from '../store'

// axios 实例：cookie 模式（withCredentials），统一 { code, msg, data } 返回体
export const http: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 15000,
  withCredentials: true,
})

const router: Router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: () => import('../views/Login.vue') },
    {
      path: '/',
      component: () => import('../views/MainLayout.vue'),
      children: [
        { path: '', redirect: '/orders' },
        { path: 'orders', name: 'orders', component: () => import('../views/OrderList.vue') },
        { path: 'orders/new', name: 'order-new', component: () => import('../views/OrderNew.vue') },
        { path: 'customers', name: 'customers', component: () => import('../views/Customers.vue') },
        {
          path: 'admin/users',
          name: 'admin-users',
          component: () => import('../views/AdminUsers.vue'),
          meta: { role: 'BOSS' },
        },
      ],
    },
  ],
})

// 全局守卫：未登录跳登录页；BOSS 页面角色拦截（前端体验层，后端注解才是真防线）
router.beforeEach(async (to) => {
  if (to.path === '/login') return true
  if (!store.user) {
    try {
      const { data } = await http.get('/auth/me')
      if (data.code !== 0) throw new Error(data.msg)
      store.user = data.data
    } catch {
      return '/login'
    }
  }
  if (to.meta.role && store.user?.role !== to.meta.role) {
    ElMessage.warning('该页面仅老板可用')
    return '/orders'
  }
  return true
})

export default router
