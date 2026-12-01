<script setup lang="ts">
import { useRouter } from 'vue-router'
import { http } from '../router'
import { logout, store } from '../store'

const router = useRouter()
const roleText: Record<string, string> = { BOSS: '老板', STAFF: '业务员' }

async function doLogout(): Promise<void> {
  try {
    await http.post('/auth/logout')
  } finally {
    logout()
    router.replace('/login')
  }
}
</script>

<template>
  <el-container style="height:100%">
    <el-aside width="200px" class="aside">
      <div class="brand">核价通</div>
      <el-menu router :default-active="$route.path" class="menu">
        <el-menu-item index="/orders">
          <el-icon><Document /></el-icon>核价单
        </el-menu-item>
        <el-menu-item index="/orders/new">
          <el-icon><Plus /></el-icon>新建核价单
        </el-menu-item>
        <el-menu-item index="/customers">
          <el-icon><Collection /></el-icon>客户名册
        </el-menu-item>
        <el-menu-item v-if="store.user?.role === 'BOSS'" index="/admin/users">
          <el-icon><Setting /></el-icon>账号管理
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="header">
        <span class="who">
          {{ store.user?.realName }}
          <el-tag size="small" :type="store.user?.role === 'BOSS' ? 'danger' : 'info'">
            {{ roleText[store.user?.role ?? ''] || store.user?.role }}
          </el-tag>
        </span>
        <el-button link type="danger" @click="doLogout">退出登录</el-button>
      </el-header>
      <el-main style="padding:16px">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.aside { background: #001529; }
.brand { color: #fff; font-size: 18px; font-weight: 600; text-align: center; padding: 20px 0 12px; }
.menu { border: none; background: #001529; }
:deep(.el-menu-item) { color: #c0c4cc; }
:deep(.el-menu-item.is-active) { color: #409eff; background: #002744; }
.header {
  display: flex; align-items: center; justify-content: space-between;
  background: #fff; border-bottom: 1px solid #ebeef5;
}
.who { display: flex; gap: 8px; align-items: center; }
</style>
