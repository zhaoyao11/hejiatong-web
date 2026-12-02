import { createRouter, createWebHistory, type Router } from 'vue-router'
import { ElMessage } from 'element-plus'
import { authApi } from '../api'
import { store } from '../store'

const router: Router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: () => import('../views/Login.vue') },
    {
      path: '/',
      component: () => import('../views/MainLayout.vue'),
      children: [
        { path: '', redirect: '/orders' },

        // 核价单列表：待核价 / 已核价 两个入口，复用同一组件
        { path: 'orders', name: 'orders', component: () => import('../views/OrderList.vue') },
        { path: 'orders/pending', name: 'orders-pending', component: () => import('../views/OrderList.vue'),
          meta: { status: 'PENDING' } },
        { path: 'orders/done', name: 'orders-done', component: () => import('../views/OrderList.vue'),
          meta: { status: 'DONE' } },

        // 核价详情（老板专属）
        { path: 'orders/:id/review', name: 'order-review', component: () => import('../views/OrderReview.vue'),
          meta: { role: 'BOSS' } },

        { path: 'orders/new', name: 'order-new', component: () => import('../views/OrderNew.vue') },
        // 驳回后重提编辑（业务员修改被驳回的单据）
        { path: 'orders/:id/edit', name: 'order-edit', component: () => import('../views/OrderNew.vue') },
        // 业务员详情页（查看核价反馈/驳回原因/留痕，无成本明细）
        { path: 'orders/:id/detail', name: 'order-detail', component: () => import('../views/OrderDetail.vue') },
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
      store.user = await authApi.me()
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
