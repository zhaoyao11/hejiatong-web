<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { customerApi, optionApi, orderApi } from '../api'
import { newScentRow, type Customer, type FragranceView, type MaterialView, type ScentRow } from '../types'

const route = useRoute()
const router = useRouter()
const submitting = ref(false)
const loading = ref(false)

const materials = ref<MaterialView[]>([])
const fragrances = ref<FragranceView[]>([])
const customers = ref<Customer[]>([])

// 是否重提模式（路由有 :id 参数 → 驳回后修改重提）
const editId = computed(() => {
  const id = route.params.id
  return id ? Number(id) : null
})
const isResubmit = computed(() => editId.value !== null)
const pageTitle = computed(() => isResubmit.value ? '修改核价单 · 重新提交' : '新建核价单 · 定制木块香罐')

const formRef = ref<FormInstance>()
const form = reactive({
  customerId: null as number | null,
  qty: 1000,
  remark: '',
  materialIds: [] as number[],
  scents: [newScentRow()] as ScentRow[],
})

const rules: FormRules = {
  customerId: [{ required: true, message: '请选择客户', trigger: 'change' }],
  qty: [{ required: true, type: 'number', min: 1, message: '数量必须大于 0', trigger: 'blur' }],
}

onMounted(async () => {
  loading.value = true
  try {
    const [m, f, c] = await Promise.all([
      optionApi.materials(),
      optionApi.fragrances(),
      customerApi.list({ page: 1, size: 999 }),
    ])
    materials.value = m || []
    fragrances.value = f || []
    customers.value = c.records || []

    // 重提模式：加载原单数据回填表单
    if (isResubmit.value) {
      const order = await orderApi.detail(editId.value!)
      if (order.status !== 'REJECTED') {
        ElMessage.error('只有被驳回的单据才能修改重提')
        router.back()
        return
      }
      form.qty = order.qty
      form.remark = order.remark || ''
      // 按客户名匹配 customerId
      const matched = customers.value.find((c) => c.name === order.customerName)
      if (matched) form.customerId = matched.id
      // 解析 configSnapshot 回填材料和香味明细
      if (order.configSnapshot) {
        try {
          const snap = JSON.parse(order.configSnapshot) as {
            qty?: number
            materialIds?: number[]
            scents?: { code: string; dosage: number; essenceRatio: number; isoRatio: number }[]
          }
          if (snap.materialIds?.length) form.materialIds = snap.materialIds
          if (snap.scents?.length) {
            form.scents = snap.scents.map((s) => ({
              code: s.code,
              dosage: s.dosage,
              essenceRatio: s.essenceRatio,
              isoRatio: s.isoRatio,
            }))
          }
        } catch {
          // snapshot 解析失败，使用默认空值
        }
      }
    }
  } catch {
    // 拦截器已弹错误消息
  } finally {
    loading.value = false
  }
})

function addScent(): void {
  form.scents.push(newScentRow())
}
function removeScent(i: number): void {
  if (form.scents.length > 1) form.scents.splice(i, 1)
  else ElMessage.warning('至少保留一款香味')
}

async function submit(): Promise<void> {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  if (!form.materialIds.length) {
    ElMessage.warning('请选择材料')
    return
  }
  if (form.scents.some((s) => !s.code)) {
    ElMessage.warning('存在未选择的香精编号')
    return
  }

  const confirmMsg = isResubmit.value
    ? '重新提交后进入待核价队列，版本号 +1，确认提交？'
    : '提交后进入待核价队列，由老板核算确认，确认提交？'

  try {
    await ElMessageBox.confirm(confirmMsg, isResubmit.value ? '重新提交' : '提交核价')
  } catch {
    return
  }

  submitting.value = true
  try {
    const payload = {
      customerId: form.customerId!,
      qty: form.qty,
      materialIds: form.materialIds,
      scents: form.scents,
      remark: form.remark || undefined,
    }

    if (isResubmit.value) {
      const data = await orderApi.resubmit(editId.value!, payload)
      ElMessage.success(`已重新提交：${data.orderNo}（v${data.version}）`)
    } else {
      const data = await orderApi.create(payload)
      ElMessage.success(`已提交：${data.orderNo}`)
    }
    router.push('/orders')
  } catch {
    // 拦截器已弹错误消息
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="page-card" v-loading="loading">
    <div class="toolbar">
      <h3 class="toolbar-title">{{ pageTitle }}</h3>
    </div>

    <!-- 重提模式下展示驳回原因 -->
    <el-alert
      v-if="isResubmit"
      type="warning" :closable="false" show-icon
      title="该单据已被老板驳回，修改后重新提交将生成新版本。"
      style="margin-bottom: 20px"
    />

    <el-form ref="formRef" :model="form" :rules="rules" label-width="90px" class="order-form">
      <el-form-item label="客户" prop="customerId">
        <el-select v-model="form.customerId" filterable placeholder="选择客户" style="width:300px">
          <el-option v-for="c in customers" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <span class="hint">没有的客户请先到「客户名册」添加</span>
      </el-form-item>
      <el-form-item label="总数量" prop="qty">
        <el-input-number v-model="form.qty" :min="100" :step="100" />
        <span class="hint">罐</span>
      </el-form-item>
      <el-form-item label="材料">
        <el-select v-model="form.materialIds" multiple filterable
                   placeholder="勾选材料项" style="width:600px">
          <el-option v-for="m in materials" :key="m.id" :label="m.name" :value="m.id" />
        </el-select>
      </el-form-item>
    </el-form>

    <el-divider content-position="left">香味明细（可多款，成本均摊）</el-divider>

    <div class="scent-section">
      <el-table :data="form.scents" border style="width:100%">
        <el-table-column label="香精编号" min-width="220">
          <template #default="{ row }">
            <el-select v-model="row.code" filterable placeholder="选择香精" style="width:100%">
              <el-option v-for="f in fragrances" :key="f.id"
                         :label="`${f.scentName}（${f.code}）`" :value="f.code" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="添加量" width="170">
          <template #default="{ row }">
            <el-input-number v-model="row.dosage" :min="0.001" :step="0.005" :precision="3" />
          </template>
        </el-table-column>
        <el-table-column label="香精占比" width="160">
          <template #default="{ row }">
            <el-input-number v-model="row.essenceRatio" :min="0" :max="1" :step="0.05" />
          </template>
        </el-table-column>
        <el-table-column label="异构占比" width="160">
          <template #default="{ row }">
            <el-input-number v-model="row.isoRatio" :min="0" :max="1" :step="0.05" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80" align="center">
          <template #default="{ $index }">
            <el-button link type="danger" @click="removeScent($index)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-button class="mt16" plain @click="addScent">
        <el-icon><Plus /></el-icon>&nbsp;添加一款香味
      </el-button>
    </div>

    <el-divider />

    <el-form :model="form" label-width="90px" class="order-form">
      <el-form-item label="备注">
        <el-input v-model="form.remark" type="textarea" :rows="4"
                  placeholder="定制说明、客户特殊要求等" maxlength="500" show-word-limit />
      </el-form-item>
    </el-form>

    <div class="submit-bar">
      <el-button @click="router.back()">取消</el-button>
      <el-button type="primary" size="large" :loading="submitting" @click="submit">
        {{ isResubmit ? '重新提交' : '提交核价' }}
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.order-form { max-width: 860px; }
.hint { color: var(--text-placeholder); font-size: 12px; margin-left: 10px; }

.scent-section { margin-bottom: 8px; }

.submit-bar {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

:deep(.el-divider__text) {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
}
</style>
