<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { http } from '../router'
import type { ApiResult, StaffOrderView } from '../types'

const loading = ref(false)
const list = ref<StaffOrderView[]>([])
const statusText: Record<string, string> = { DRAFT: '草稿', SUBMITTED: '待核价' }

onMounted(load)

async function load(): Promise<void> {
  loading.value = true
  try {
    const { data } = await http.get<ApiResult<StaffOrderView[]>>('/orders')
    if (data.code !== 0) ElMessage.error(data.msg)
    list.value = data.data
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="page-card">
    <div class="toolbar">
      <h3 style="margin:0">我的核价单</h3>
      <el-button type="primary" @click="$router.push('/orders/new')">新建核价单</el-button>
    </div>
    <el-table :data="list" v-loading="loading" stripe>
      <el-table-column prop="orderNo" label="单号" width="160" />
      <el-table-column prop="customerName" label="客户" />
      <el-table-column prop="salesName" label="业务员" width="100" />
      <el-table-column prop="qty" label="数量(罐)" width="110" />
      <el-table-column label="状态" width="110">
        <template #default="{ row }">
          <el-tag :type="row.status === 'SUBMITTED' ? 'warning' : 'info'">
            {{ statusText[row.status] || row.status }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" show-overflow-tooltip />
    </el-table>
  </div>
</template>
