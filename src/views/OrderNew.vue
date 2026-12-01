<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { http } from '../router'
import { newScentRow, type Customer, type FragranceView, type MaterialView, type ScentRow } from '../types'
import type { ApiResult, StaffOrderView } from '../types'

const submitting = ref(false)
const materials = ref<MaterialView[]>([])
const fragrances = ref<FragranceView[]>([])
const customers = ref<Customer[]>([])

const form = reactive({
  customerId: null as number | null,
  qty: 1000,
  remark: '',
  materialIds: [] as number[],
  scents: [newScentRow()] as ScentRow[],
})

onMounted(async () => {
  // 三组选项并行拉取（价格字段后端已裁剪，这里天然拿不到）
  const [m, f, c] = await Promise.all([
    http.get<ApiResult<MaterialView[]>>('/options/materials'),
    http.get<ApiResult<FragranceView[]>>('/options/fragrances'),
    http.get<ApiResult<Customer[]>>('/customers'),
  ])
  materials.value = m.data.data || []
  fragrances.value = f.data.data || []
  customers.value = c.data.data || []
})

function addScent(): void {
  form.scents.push(newScentRow())
}
function removeScent(i: number): void {
  if (form.scents.length > 1) form.scents.splice(i, 1)
  else ElMessage.warning('至少保留一款香味')
}

async function submit(): Promise<void> {
  if (!form.customerId) ElMessage.warning('请选择客户')
  if (!form.materialIds.length) ElMessage.warning('请选择材料')
  if (form.scents.some((s) => !s.code)) ElMessage.warning('存在未选择的香精编号')

  try {
    await ElMessageBox.confirm('提交后进入待核价队列，由老板核算确认，确认提交？', '提交核价')
  } catch {
    return
  }

  submitting.value = true
  try {
    const { data } = await http.post<ApiResult<StaffOrderView>>('/orders', form)
    if (data.code !== 0) ElMessage.error(data.msg)
    ElMessage.success(`已提交：${data.data.orderNo}`)
    location.hash = '#/orders'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="page-card">
    <div class="toolbar">
      <h3 style="margin:0">新建核价单 · 定制木块香罐</h3>
    </div>

    <el-form label-width="90px" style="max-width:860px">
      <el-form-item label="客户">
        <el-select v-model="form.customerId" filterable placeholder="选择客户" style="width:300px">
          <el-option v-for="c in customers" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <span class="hint">没有的客户请先到「客户名册」添加</span>
      </el-form-item>
      <el-form-item label="总数量">
        <el-input-number v-model="form.qty" :min="100" :step="100" />
        <span class="hint">罐</span>
      </el-form-item>
      <el-form-item label="材料">
        <el-select v-model="form.materialIds" multiple placeholder="勾选材料项" style="width:600px">
          <el-option v-for="m in materials" :key="m.id" :label="m.name" :value="m.id" />
        </el-select>
      </el-form-item>
    </el-form>

    <el-divider>香味明细（可多款，成本均摊）</el-divider>

    <el-table :data="form.scents" style="max-width:860px" border>
      <el-table-column label="香精编号" min-width="200">
        <template #default="{ row }">
          <el-select v-model="row.code" filterable placeholder="选择香精">
            <el-option v-for="f in fragrances" :key="f.id"
                       :label="`${f.scentName}（${f.code}）`" :value="f.code" />
          </el-select>
        </template>
      </el-table-column>
      <el-table-column label="添加量" width="160">
        <template #default="{ row }">
          <el-input-number v-model="row.dosage" :min="0.001" :step="0.005" :precision="3" />
        </template>
      </el-table-column>
      <el-table-column label="香精占比" width="150">
        <template #default="{ row }">
          <el-input-number v-model="row.essenceRatio" :min="0" :max="1" :step="0.05" />
        </template>
      </el-table-column>
      <el-table-column label="异构占比" width="150">
        <template #default="{ row }">
          <el-input-number v-model="row.isoRatio" :min="0" :max="1" :step="0.05" />
        </template>
      </el-table-column>
      <el-table-column width="110">
        <template #default="{ $index }">
          <el-button link type="danger" @click="removeScent($index)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-button class="mt16" @click="addScent">+ 添加一款香味</el-button>

    <el-divider />
    <el-form style="max-width:860px" label-width="90px">
      <el-form-item label="备注">
        <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="定制说明、客户特殊要求等" />
      </el-form-item>
    </el-form>

    <div style="max-width:860px; display:flex; justify-content:flex-end">
      <el-button :loading="submitting" type="primary" size="large" @click="submit">
        提交核价
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.hint { color: #909399; font-size: 12px; margin-left: 10px; }
</style>
