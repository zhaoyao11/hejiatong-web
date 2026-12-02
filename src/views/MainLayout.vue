<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { logout, store } from '../store'
import { authApi } from '../api'
import { ROLE_TEXT } from '../types'

const router = useRouter()

async function doLogout(): Promise<void> {
  await logout()
  ElMessage.success('已退出登录')
  router.replace('/login')
}

/* ---------- 修改密码弹窗 ---------- */
const pwdDialog = ref(false)
const pwdFormRef = ref<FormInstance>()
const pwdSubmitting = ref(false)
const pwdForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })

const pwdRules: FormRules = {
  oldPassword: [
    { required: true, message: '请输入当前密码', trigger: 'blur' },
    {
      validator: async (_rule: unknown, value: string, callback: (e?: Error) => void) => {
        if (!value) return callback()
        try {
          const ok = await authApi.checkPassword(value)
          if (!ok) callback(new Error('当前密码不正确'))
          else callback()
        } catch {
          callback(new Error('校验失败，请重试'))
        }
      },
      trigger: 'blur',
    },
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 32, message: '新密码长度 6-32', trigger: 'blur' },
    {
      validator: (_rule: unknown, value: string, callback: (e?: Error) => void) => {
        if (value && value === pwdForm.oldPassword) {
          callback(new Error('新密码不能与当前密码相同'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_rule: unknown, value: string, callback: (e?: Error) => void) => {
        if (value !== pwdForm.newPassword) {
          callback(new Error('两次输入的新密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
}

function openPwdDialog(): void {
  pwdForm.oldPassword = ''
  pwdForm.newPassword = ''
  pwdForm.confirmPassword = ''
  pwdDialog.value = true
}

async function submitPwd(): Promise<void> {
  const valid = await pwdFormRef.value?.validate().catch(() => false)
  if (!valid) return
  pwdSubmitting.value = true
  try {
    await authApi.changePassword(pwdForm.oldPassword, pwdForm.newPassword)
    pwdDialog.value = false
    ElMessage.success('密码已修改，请重新登录')
    await logout()
    router.replace('/login')
  } catch {
    // 拦截器已弹错误消息
  } finally {
    pwdSubmitting.value = false
  }
}
</script>

<template>
  <el-container class="layout">
    <!-- 侧边栏 -->
    <el-aside :width="'var(--sidebar-width)'" class="sidebar">
      <div class="sidebar-brand">
        <div class="logo-icon">
          <el-icon :size="18"><Coin /></el-icon>
        </div>
        <span class="brand-text">核价通</span>
      </div>

      <el-menu router :default-active="$route.path" class="sidebar-menu">
        <!-- 老板端：待核价 / 已核价 分开 -->
        <template v-if="store.user?.role === 'BOSS'">
          <el-menu-item index="/orders/pending">
            <el-icon><Clock /></el-icon>
            <span>待核价</span>
          </el-menu-item>
          <el-menu-item index="/orders/done">
            <el-icon><CircleCheck /></el-icon>
            <span>已核价</span>
          </el-menu-item>
        </template>
        <!-- 业务员端：全部核价单 -->
        <el-menu-item v-else index="/orders">
          <el-icon><Document /></el-icon>
          <span>核价单</span>
        </el-menu-item>

        <el-menu-item index="/orders/new">
          <el-icon><Plus /></el-icon>
          <span>新建核价单</span>
        </el-menu-item>
        <el-menu-item index="/customers">
          <el-icon><Collection /></el-icon>
          <span>客户名册</span>
        </el-menu-item>
        <el-menu-item v-if="store.user?.role === 'BOSS'" index="/admin/users">
          <el-icon><Setting /></el-icon>
          <span>账号管理</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <!-- 主区域 -->
    <el-container>
      <el-header class="header">
        <div class="header-left">
          <span class="welcome">{{ store.user?.realName }}，你好</span>
        </div>
        <div class="header-right">
          <el-tag size="small" :type="store.user?.role === 'BOSS' ? 'danger' : 'info'" effect="light">
            {{ ROLE_TEXT[store.user?.role ?? ''] || store.user?.role }}
          </el-tag>
          <el-divider direction="vertical" />
          <el-button link type="primary" @click="openPwdDialog">
            <el-icon><Lock /></el-icon>&nbsp;修改密码
          </el-button>
          <el-button link type="danger" @click="doLogout">
            <el-icon><SwitchButton /></el-icon>&nbsp;退出
          </el-button>
        </div>
      </el-header>

      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>

    <!-- 修改密码弹窗 -->
    <el-dialog v-model="pwdDialog" title="修改密码" width="420px" :close-on-click-modal="false">
      <el-form ref="pwdFormRef" :model="pwdForm" :rules="pwdRules" label-width="96px">
        <el-form-item label="当前密码" prop="oldPassword">
          <el-input v-model="pwdForm.oldPassword" type="password" show-password
                    placeholder="请输入原密码" />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="pwdForm.newPassword" type="password" show-password
                    placeholder="6-32 位" />
        </el-form-item>
        <el-form-item label="确认新密码" prop="confirmPassword">
          <el-input v-model="pwdForm.confirmPassword" type="password" show-password
                    placeholder="请再次输入新密码" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pwdDialog = false">取消</el-button>
        <el-button type="primary" :loading="pwdSubmitting" @click="submitPwd">确认修改</el-button>
      </template>
    </el-dialog>
  </el-container>
</template>

<style scoped>
.layout { height: 100%; }

/* ── 侧边栏 ─────────────────────────────────────────────────────────────────── */
.sidebar {
  background: var(--sidebar-bg);
  display: flex;
  flex-direction: column;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 20px;
  height: var(--header-height);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.logo-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: linear-gradient(135deg, #2b6cff, #5b8dff);
  color: #fff;
  flex-shrink: 0;
}
.brand-text {
  color: #fff;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 1px;
}

.sidebar-menu {
  border: none;
  background: transparent;
  padding: 12px 10px;
}
:deep(.el-menu-item) {
  color: var(--sidebar-text);
  border-radius: 8px;
  margin-bottom: 4px;
  height: 44px;
  line-height: 44px;
  transition: all 0.2s;
}
:deep(.el-menu-item:hover) {
  color: var(--sidebar-active-text);
  background: rgba(255, 255, 255, 0.05);
}
:deep(.el-menu-item.is-active) {
  color: var(--sidebar-active-text);
  background: var(--sidebar-active);
  font-weight: 500;
}

/* ── 顶栏 ───────────────────────────────────────────────────────────────────── */
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--header-height) !important;
  background: #fff;
  border-bottom: 1px solid var(--border-color);
  padding: 0 24px;
}
.header-left .welcome {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
}
.header-right {
  display: flex;
  align-items: center;
  gap: 4px;
}

/* ── 主内容区 ───────────────────────────────────────────────────────────────── */
.main-content {
  padding: 20px 24px;
  background: var(--page-bg);
  overflow-y: auto;
}
</style>
