<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { http } from '../router'
import type { ApiResult, SysUser } from '../types'

const loading = ref(false)
const list = ref<SysUser[]>([])

onMounted(load)

async function load(): Promise<void> {
  loading.value = true
  try {
    const { data } = await http.get<ApiResult<SysUser[]>>('/admin/users')
    if (data.code !== 0) ElMessage.error(data.msg)
    list.value = data.data
  } finally {
    loading.value = false
  }
}

async function add(): Promise<void> {
  try {
    const { value } = await ElMessageBox.prompt('格式：登录名,姓名,角色(BOSS/STAFF),初始密码', '开通账号', {
      inputValue: 'lisi,李四,STAFF,123456',
      inputPattern: /^[\w]+,[^,]+,(BOSS|STAFF),\w{6,32}$/,
      inputErrorMessage: '格式：登录名,姓名,BOSS或STAFF,密码6-32位',
    })
    const [username, realName, role, password] = value.split(',')
    const { data } = await http.post<ApiResult<SysUser>>('/admin/users', {
      username, realName, role, password,
    })
    if (data.code !== 0) ElMessage.error(data.msg)
    ElMessage.success('已开通')
    load()
  } catch {
    /* 用户取消 */
  }
}

async function toggle(row: SysUser): Promise<void> {
  const action = row.enabled === 1 ? '停用' : '启用'
  try {
    await ElMessageBox.confirm(
      `${action}账号「${row.realName}」？${action === '停用' ? '停用后该账号登录立即失效，历史单据保留。' : ''}`,
      action,
    )
  } catch {
    return
  }
  const { data } = await http.put<ApiResult<void>>(`/admin/users/${row.id}/enabled`)
  if (data.code !== 0) ElMessage.error(data.msg)
  ElMessage.success('已' + action)
  load()
}

async function resetPwd(row: SysUser): Promise<void> {
  try {
    const { value } = await ElMessageBox.prompt(
      `重置「${row.realName}」的密码（6-32 位字母数字下划线）`,
      '重置密码',
      { inputPattern: /^\w{6,32}$/, inputErrorMessage: '密码需 6-32 位字母数字下划线' },
    )
    const { data } = await http.put<ApiResult<void>>(`/admin/users/${row.id}/password`, {
      password: value,
    })
    if (data.code !== 0) ElMessage.error(data.msg)
    ElMessage.success('已重置，该账号需重新登录')
  } catch {
    /* 用户取消 */
  }
}
</script>

<template>
  <div class="page-card">
    <div class="toolbar">
      <h3 style="margin:0">账号管理（仅老板）</h3>
      <el-button type="primary" @click="add">开通账号</el-button>
    </div>
    <el-table :data="list" v-loading="loading" stripe>
      <el-table-column prop="username" label="登录名" width="140" />
      <el-table-column prop="realName" label="姓名" width="120" />
      <el-table-column label="角色" width="110">
        <template #default="{ row }">
          <el-tag :type="row.role === 'BOSS' ? 'danger' : 'info'" size="small">
            {{ row.role === 'BOSS' ? '老板' : '业务员' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.enabled === 1 ? 'success' : 'info'" size="small">
            {{ row.enabled === 1 ? '启用' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="170" />
      <el-table-column label="操作" min-width="160">
        <template #default="{ row }">
          <el-button link type="primary" @click="resetPwd(row)">重置密码</el-button>
          <el-button link :type="row.enabled === 1 ? 'danger' : 'success'" @click="toggle(row)">
            {{ row.enabled === 1 ? '停用' : '启用' }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>
