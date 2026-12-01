<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { http } from '../router'
import { store } from '../store'
import type { ApiResult, LoginVO } from '../types'

const router = useRouter()
const loading = ref(false)
const form = reactive({ username: '', password: '' })

async function submit(): Promise<void> {
  if (!form.username || !form.password) {
    ElMessage.warning('请输入用户名和密码')
    return
  }
  loading.value = true
  try {
    const { data } = await http.post<ApiResult<LoginVO>>('/auth/login', form)
    if (data.code !== 0) {
      ElMessage.error(data.msg)
      return
    }
    store.user = data.data
    ElMessage.success(`欢迎，${data.data.realName}`)
    router.replace('/orders')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-bg">
    <el-card class="login-card">
      <h2 class="title">核价通</h2>
      <p class="sub">产品成本核价系统</p>
      <el-form @submit.prevent="submit">
        <el-form-item>
          <el-input v-model="form.username" placeholder="用户名" size="large" autofocus>
            <template #prefix><el-icon><User /></el-icon></template>
          </el-input>
        </el-form-item>
        <el-form-item>
          <el-input v-model="form.password" type="password" show-password placeholder="密码"
                    size="large" @keyup.enter="submit">
            <template #prefix><el-icon><Lock /></el-icon></template>
          </el-input>
        </el-form-item>
        <el-button type="primary" size="large" style="width:100%" :loading="loading" @click="submit">
          登 录
        </el-button>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.login-bg {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1f2d3d 0%, #2c3e50 100%);
}
.login-card { width: 360px; padding: 8px 12px; }
.title { margin: 4px 0 2px; text-align: center; }
.sub { margin: 0 0 18px; text-align: center; color: #909399; font-size: 13px; }
</style>
