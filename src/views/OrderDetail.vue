<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { orderApi, optionApi } from '../api'
import { fmtTime } from '../format'
import { LOG_ACTION_MAP, ORDER_STATUS_MAP } from '../types'
import type { FragranceView, MaterialView, OrderLog, StaffOrderView } from '../types'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const order = ref<StaffOrderView | null>(null)
const logs = ref<OrderLog[]>([])
const materials = ref<MaterialView[]>([])
const fragrances = ref<FragranceView[]>([])

// 解析 configSnapshot 中的材料和香味明细（无成本数据，权限安全）
const snapshot = computed<{
  qty?: number
  materialIds?: number[]
  scents?: { code: string; dosage: number; essenceRatio: number; isoRatio: number }[]
} | null>(() => {
  if (!order.value?.configSnapshot) return null
  try {
    return JSON.parse(order.value.configSnapshot)
  } catch {
    return null
  }
})

// 材料名列表：从 snapshot.materialIds 匹配选项库中的材料名
const materialNames = computed(() => {
  if (!snapshot.value?.materialIds?.length) return []
  return snapshot.value.materialIds
    .map((id) => materials.value.find((m) => m.id === id)?.name)
    .filter(Boolean) as string[]
})

// 香味明细：从 snapshot.scents 匹配香精编号获取名称
const scentRows = computed(() => {
  if (!snapshot.value?.scents?.length) return []
  return snapshot.value.scents.map((s) => {
    const f = fragrances.value.find((fr) => fr.code === s.code)
    return {
      code: s.code,
      name: f?.scentName || '—',
      factory: f?.factoryName || '—',
      dosage: s.dosage,
      essenceRatio: s.essenceRatio,
      isoRatio: s.isoRatio,
    }
  })
})

const isRejected = computed(() => order.value?.status === 'REJECTED')

function statusInfo(status: string) {
  return ORDER_STATUS_MAP[status] ?? { label: status, type: 'info' as const }
}

function logAction(action: string): string {
  return LOG_ACTION_MAP[action] ?? action
}

function fmtCreatedAt(ts?: string): string {
  if (!ts) return '—'
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return '—'
  return fmtTime(d.getTime())
}

async function load(): Promise<void> {
  const id = Number(route.params.id)
  loading.value = true
  try {
    const [o, l, m, f] = await Promise.all([
      orderApi.detail(id),
      orderApi.logs(id),
      optionApi.materials(),
      optionApi.fragrances(),
    ])
    order.value = o
    logs.value = l
    materials.value = m || []
    fragrances.value = f || []
  } catch {
    // 拦截器已弹错误消息
  } finally {
    loading.value = false
  }
}

function goEdit(): void {
  if (order.value) {
    router.push(`/orders/${order.value.id}/edit`)
  }
}

onMounted(load)
</script>

<template>
  <div v-loading="loading">
    <div class="page-card" v-if="order">
      <!-- 头部 -->
      <div class="detail-header">
        <div class="header-left">
          <h3 class="toolbar-title">核价单详情</h3>
          <el-tag :type="statusInfo(order.status).type" size="small" effect="light">
            {{ statusInfo(order.status).label }}
          </el-tag>
          <span class="order-no">{{ order.orderNo }}</span>
          <span class="version">v{{ order.version }}</span>
        </div>
        <div class="header-actions">
          <el-button v-if="isRejected" type="warning" @click="goEdit">
            <el-icon><EditPen /></el-icon>&nbsp;修改重提
          </el-button>
          <el-button @click="router.back()">
            <el-icon><Back /></el-icon>&nbsp;返回
          </el-button>
        </div>
      </div>

      <!-- 基本信息 -->
      <el-descriptions :column="3" border class="info-block">
        <el-descriptions-item label="客户">{{ order.customerName }}</el-descriptions-item>
        <el-descriptions-item label="数量">{{ order.qty }} 罐</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ fmtCreatedAt(order.createdAt) }}</el-descriptions-item>
      </el-descriptions>

      <!-- 核价结果 -->
      <el-divider content-position="left">核价结果</el-divider>
      <div class="result-section">
        <div v-if="order.bossPrice" class="result-card price-card">
          <p class="result-label">最终报价</p>
          <p class="result-value">¥{{ order.bossPrice.toFixed(2) }}<span class="unit">/罐</span></p>
        </div>
        <div v-if="order.feedback" class="result-card" :class="{ reject: isRejected }">
          <p class="result-label">{{ isRejected ? '驳回原因' : '老板反馈' }}</p>
          <p class="result-text">{{ order.feedback }}</p>
        </div>
        <div v-if="!order.bossPrice && !order.feedback" class="result-empty">
          <el-text type="info">暂无核价结果，单据待核价中</el-text>
        </div>
      </div>

      <!-- 材料明细（无成本，仅展示材料名） -->
      <template v-if="materialNames.length">
        <el-divider content-position="left">材料明细</el-divider>
        <div class="tag-list">
          <el-tag v-for="name in materialNames" :key="name" size="large" effect="plain">
            {{ name }}
          </el-tag>
        </div>
      </template>

      <!-- 香味明细（无成本，仅展示配方参数） -->
      <template v-if="scentRows.length">
        <el-divider content-position="left">香味明细（{{ scentRows.length }} 款）</el-divider>
        <el-table :data="scentRows" border size="small" style="width:100%">
          <el-table-column prop="code" label="香精编号" min-width="120" show-overflow-tooltip />
          <el-table-column prop="name" label="香味名" min-width="120" show-overflow-tooltip />
          <el-table-column prop="factory" label="工厂" min-width="80" show-overflow-tooltip />
          <el-table-column label="添加量" width="100" align="right">
            <template #default="{ row }">{{ row.dosage }}</template>
          </el-table-column>
          <el-table-column label="香精占比" width="90" align="right">
            <template #default="{ row }">{{ (row.essenceRatio * 100).toFixed(0) }}%</template>
          </el-table-column>
          <el-table-column label="异构占比" width="90" align="right">
            <template #default="{ row }">{{ (row.isoRatio * 100).toFixed(0) }}%</template>
          </el-table-column>
        </el-table>
      </template>

      <!-- 业务员备注 -->
      <el-divider content-position="left">备注</el-divider>
      <p class="remark-text">{{ order.remark || '—' }}</p>

      <!-- 操作留痕 -->
      <el-divider content-position="left">操作留痕</el-divider>
      <el-timeline>
        <el-timeline-item
          v-for="log in logs" :key="log.id"
          :timestamp="fmtTime(new Date(log.createdAt).getTime())"
          :type="log.action === 'REJECT' ? 'danger' : log.action === 'APPROVE' ? 'success' : 'primary'">
          <span class="log-operator">{{ log.operatorName }}</span>
          <el-tag size="small" :type="log.action === 'REJECT' ? 'danger' : log.action === 'APPROVE' ? 'success' : 'primary'">
            {{ logAction(log.action) }}
          </el-tag>
          <span v-if="log.priceBefore" class="log-price">
            ¥{{ log.priceBefore.toFixed(4) }}
            <span v-if="log.priceAfter"> → ¥{{ log.priceAfter.toFixed(4) }}</span>
          </span>
          <p v-if="log.feedback" class="log-feedback">{{ log.feedback }}</p>
        </el-timeline-item>
      </el-timeline>
    </div>
  </div>
</template>

<style scoped>
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.header-actions {
  display: flex;
  gap: 8px;
}
.order-no {
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  font-size: 13px;
  color: var(--text-secondary);
}
.version {
  font-size: 12px;
  color: var(--text-placeholder);
}

.info-block { margin-bottom: 8px; }

/* 核价结果区 */
.result-section {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}
.result-card {
  background: #f8f9fb;
  border-radius: 10px;
  padding: 16px 20px;
  border: 1px solid var(--border-color);
  flex: 1;
  min-width: 260px;
}
.result-card.reject {
  background: #fef0f0;
  border-color: #fbc4c4;
}
.price-card {
  background: linear-gradient(135deg, #eef4ff, #e8f0fe);
  border-color: #c3d4f5;
}
.result-label {
  margin: 0 0 8px;
  font-size: 13px;
  color: var(--text-secondary);
}
.result-value {
  margin: 0;
  font-size: 26px;
  font-weight: 700;
  color: var(--primary);
}
.result-value .unit {
  font-size: 14px;
  font-weight: 400;
  color: var(--text-placeholder);
  margin-left: 4px;
}
.result-text {
  margin: 0;
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.6;
}
.result-empty {
  padding: 20px 0;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.remark-text {
  margin: 0;
  padding: 12px 16px;
  background: #f8f9fb;
  border-radius: 8px;
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.6;
}

/* 操作留痕 */
.log-operator { font-weight: 600; margin-right: 8px; }
.log-price { margin-left: 12px; font-family: monospace; font-size: 13px; color: var(--text-secondary); }
.log-feedback { margin: 4px 0 0; font-size: 13px; color: var(--text-secondary); }

:deep(.el-divider__text) {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
}
:deep(.el-descriptions__label) {
  width: 100px;
}
</style>
