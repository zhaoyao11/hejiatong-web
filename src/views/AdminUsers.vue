<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { adminApi } from '../api'
import { fmtTime } from '../format'
import type { SysUser } from '../types'

const loading = ref(false)
const list = ref<SysUser[]>([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)

/* ---------- 开通账号弹窗（替代原来的 prompt 逗号分隔输入） ---------- */
const dialogVisible = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({
  username: '',
  realName: '',
  role: 'STAFF' as 'BOSS' | 'STAFF',
  password: '',
})

const rules: FormRules = {
  username: [{ required: true, message: '请输入登录名', trigger: 'blur' }],
  realName: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
  password: [
    { required: true, message: '请输入初始密码', trigger: 'blur' },
    { min: 6, max: 32, message: '密码长度 6-32', trigger: 'blur' },
  ],
}

onMounted(load)

async function load(): Promise<void> {
  loading.value = true
  try {
    const res = await adminApi.users({ page: currentPage.value, size: pageSize.value })
    list.value = res.records
    total.value = res.total
  } catch {
    // 拦截器已弹错误消息
  } finally {
    loading.value = false
  }
}

/** 翻页 */
function handlePageChange(page: number): void {
  currentPage.value = page
  load()
}

/** 每页条数变化 */
function handleSizeChange(size: number): void {
  pageSize.value = size
  currentPage.value = 1
  load()
}

function openAdd(): void {
  form.username = ''
  form.realName = ''
  form.role = 'STAFF'
  form.password = ''
  dialogVisible.value = true
}

async function submit(): Promise<void> {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    await adminApi.createUser({
      username: form.username.trim(),
      realName: form.realName.trim(),
      role: form.role,
      password: form.password,
    })
    ElMessage.success('已开通')
    dialogVisible.value = false
    load()
  } catch {
    // 拦截器已弹错误消息
  } finally {
    submitting.value = false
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
  try {
    await adminApi.toggleEnabled(row.id)
    ElMessage.success('已' + action)
    load()
  } catch {
    // 拦截器已弹错误消息
  }
}

async function resetPwd(row: SysUser): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `将「${row.realName}」的密码重置为初始密码（姓名+后缀），重置后该账号立即退出登录。`,
      '重置为初始密码',
    )
  } catch {
    return
  }
  try {
    const pwd = await adminApi.resetPassword(row.id)
    await ElMessageBox.alert(
      `「${row.realName}」的初始密码：${pwd}`,
      '重置成功（请转告员工，登录后建议自行修改）',
    )
  } catch {
    // 拦截器已弹错误消息
  }
}
</script>

<template>
  <div class="page-card">
    <div class="toolbar">
      <h3 class="toolbar-title">账号管理</h3>
      <el-button type="primary" @click="openAdd">
        <el-icon><Plus /></el-icon>&nbsp;开通账号
      </el-button>
    </div>

    <el-table :data="list" v-loading="loading" stripe style="width:100%">
      <template #empty>
        <el-empty description="暂无账号" />
      </template>
      <el-table-column prop="username" label="登录名" min-width="110" show-overflow-tooltip />
      <el-table-column prop="realName" label="姓名" min-width="90" show-overflow-tooltip />
      <el-table-column label="角色" width="88" align="center">
        <template #default="{ row }">
          <el-tag :type="row.role === 'BOSS' ? 'danger' : 'info'" size="small" effect="light">
            {{ row.role === 'BOSS' ? '老板' : '业务员' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="78" align="center">
        <template #default="{ row }">
          <el-tag :type="row.enabled === 1 ? 'success' : 'info'" size="small" effect="light">
            {{ row.enabled === 1 ? '启用' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">{{ fmtTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="更新时间" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">{{ fmtTime(row.updatedAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="200" align="center" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="resetPwd(row)">重置密码</el-button>
          <el-button link :type="row.enabled === 1 ? 'danger' : 'success'" @click="toggle(row)">
            {{ row.enabled === 1 ? '停用' : '启用' }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-wrapper">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        background
        @current-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </div>

    <!-- 开通账号弹窗 -->
    <el-dialog v-model="dialogVisible" title="开通账号" width="460px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="84px">
        <el-form-item label="登录名" prop="username">
          <el-input v-model="form.username" placeholder="英文/数字，如 lisi" maxlength="50" />
        </el-form-item>
        <el-form-item label="姓名" prop="realName">
          <el-input v-model="form.realName" placeholder="真实姓名" maxlength="50" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-radio-group v-model="form.role">
            <el-radio value="STAFF">业务员</el-radio>
            <el-radio value="BOSS">老板</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="初始密码" prop="password">
          <el-input v-model="form.password" show-password placeholder="6-32 位" maxlength="32" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">开通</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
:deep(.el-table) {
  .el-table__cell { padding: 10px 0; }
}
.pagination-wrapper {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
