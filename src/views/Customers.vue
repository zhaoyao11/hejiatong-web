<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { http } from '../router'
import type { ApiResult, Customer } from '../types'

const loading = ref(false)
const keyword = ref('')
const list = ref<Customer[]>([])

onMounted(load)

async function load(): Promise<void> {
  loading.value = true
  try {
    const { data } = await http.get<ApiResult<Customer[]>>('/customers', {
      params: { keyword: keyword.value },
    })
    if (data.code !== 0) ElMessage.error(data.msg)
    list.value = data.data
  } finally {
    loading.value = false
  }
}

async function add(): Promise<void> {
  try {
    const { value } = await ElMessageBox.prompt('客户名（与已有客户重名即视为同一客户）', '新增客户', {
      inputPattern: /\S+/,
      inputErrorMessage: '客户名不能为空',
    })
    const { data } = await http.post<ApiResult<Customer>>('/customers', { name: value.trim() })
    if (data.code !== 0) ElMessage.error(data.msg)
    ElMessage.success('已添加')
    load()
  } catch {
    /* 用户取消 */
  }
}
</script>

<template>
  <div class="page-card">
    <div class="toolbar">
      <h3 style="margin:0">客户名册</h3>
      <div style="display:flex; gap:10px">
        <el-input v-model="keyword" placeholder="搜索客户名" clearable style="width:220px"
                  @keyup.enter="load" @clear="load" />
        <el-button type="primary" @click="add">新增客户</el-button>
      </div>
    </div>
    <el-table :data="list" v-loading="loading" stripe>
      <el-table-column prop="name" label="客户名" />
      <el-table-column prop="remark" label="备注" show-overflow-tooltip />
    </el-table>
  </div>
</template>
