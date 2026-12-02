<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { orderApi } from '../api'
import { fmtTime } from '../format'
import { LOG_ACTION_MAP, ORDER_STATUS_MAP } from '../types'
import type { BossOrderView, CostDetail, OrderLog } from '../types'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const acting = ref(false)
const order = ref<BossOrderView | null>(null)
const logs = ref<OrderLog[]>([])

// 改价+反馈表单
const reviseForm = ref({ bossPrice: 0, feedback: '', internalNote: '' })
// 驳回表单
const rejectReason = ref('')

const costDetail = computed<CostDetail | null>(() => {
  if (!order.value?.costDetail) return null
  try {
    return JSON.parse(order.value.costDetail) as CostDetail
  } catch {
    return null
  }
})

const isSubmitted = computed(() => order.value?.status === 'SUBMITTED')

async function load(): Promise<void> {
  const id = Number(route.params.id)
  loading.value = true
  try {
    const [o, l] = await Promise.all([orderApi.bossDetail(id), orderApi.logs(id)])
    order.value = o
    logs.value = l
    // 初始化改价表单：默认用算价
    reviseForm.value.bossPrice = o.unitCost
  } catch {
    // 拦截器已弹错误消息
  } finally {
    loading.value = false
  }
}

function statusInfo(status: string) {
  return ORDER_STATUS_MAP[status] ?? { label: status, type: 'info' as const }
}

function logAction(action: string): string {
  return LOG_ACTION_MAP[action] ?? action
}

// ── 核价三动作 ────────────────────────────────────────────────────────────────

async function doApprove(): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确认通过？通过后价格 ¥${order.value!.unitCost} 即作为对客户报价生效。`,
      '核价通过',
    )
  } catch {
    return
  }
  acting.value = true
  try {
    await orderApi.approve(order.value!.id)
    ElMessage.success('已通过')
    router.push('/orders/done')
  } catch {
    // 拦截器已弹错误消息
  } finally {
    acting.value = false
  }
}

async function doRevise(): Promise<void> {
  if (reviseForm.value.bossPrice <= 0) {
    ElMessage.warning('报价必须大于 0')
    return
  }
  if (!reviseForm.value.feedback.trim()) {
    ElMessage.warning('请填写给业务员的反馈')
    return
  }
  try {
    await ElMessageBox.confirm(
      `确认改价为 ¥${reviseForm.value.bossPrice}？业务员将按此价格报客户。`,
      '改价+反馈',
    )
  } catch {
    return
  }
  acting.value = true
  try {
    await orderApi.revise(
      order.value!.id,
      reviseForm.value.bossPrice,
      reviseForm.value.feedback.trim(),
      reviseForm.value.internalNote.trim() || undefined,
    )
    ElMessage.success('已改价并通知业务员')
    router.push('/orders/done')
  } catch {
    // 拦截器已弹错误消息
  } finally {
    acting.value = false
  }
}

async function doReject(): Promise<void> {
  if (!rejectReason.value.trim()) {
    ElMessage.warning('请填写驳回原因')
    return
  }
  try {
    await ElMessageBox.confirm('确认驳回？驳回后业务员需修改后重新提交（版本+1）。', '驳回')
  } catch {
    return
  }
  acting.value = true
  try {
    await orderApi.reject(order.value!.id, rejectReason.value.trim())
    ElMessage.success('已驳回')
    router.push('/orders/done')
  } catch {
    // 拦截器已弹错误消息
  } finally {
    acting.value = false
  }
}

onMounted(load)
</script>

<template>
  <div v-loading="loading">
    <div class="page-card" v-if="order">
      <!-- 头部信息 -->
      <div class="review-header">
        <div class="header-left">
          <h3 class="toolbar-title">核价详情</h3>
          <el-tag :type="statusInfo(order.status).type" size="small" effect="light">
            {{ statusInfo(order.status).label }}
          </el-tag>
          <span class="order-no">{{ order.orderNo }}</span>
          <span class="version">v{{ order.version }}</span>
        </div>
        <el-button @click="router.back()">
          <el-icon><Back /></el-icon>&nbsp;返回
        </el-button>
      </div>

      <!-- 基本信息 -->
      <el-descriptions :column="3" border class="info-block">
        <el-descriptions-item label="客户">{{ order.customerName }}</el-descriptions-item>
        <el-descriptions-item label="业务员">{{ order.salesName }}</el-descriptions-item>
        <el-descriptions-item label="数量">{{ order.qty }} 罐</el-descriptions-item>
        <el-descriptions-item label="提交时间">{{ fmtTime(new Date(order.createdAt).getTime()) }}</el-descriptions-item>
        <el-descriptions-item label="核价人">{{ order.reviewerName || '—' }}</el-descriptions-item>
        <el-descriptions-item label="核价时间">{{ order.reviewedAt ? fmtTime(new Date(order.reviewedAt).getTime()) : '—' }}</el-descriptions-item>
      </el-descriptions>

      <el-divider content-position="left">成本明细</el-divider>

      <!-- 成本拆解 -->
      <div v-if="costDetail" class="cost-section">
        <el-row :gutter="16">
          <el-col :span="8">
            <div class="cost-card">
              <p class="cost-label">材料总成本</p>
              <p class="cost-value">¥{{ costDetail.materialTotal.toFixed(4) }}</p>
              <p class="cost-sub">× 损耗系数 1.05</p>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="cost-card">
              <p class="cost-label">香精平均成本</p>
              <p class="cost-value">¥{{ costDetail.scentAvg.toFixed(4) }}</p>
              <p class="cost-sub">{{ costDetail.scentDetails.length }} 款香味均摊 × 损耗 1.1</p>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="cost-card highlight">
              <p class="cost-label">单罐成本</p>
              <p class="cost-value big">¥{{ costDetail.unitCost.toFixed(4) }}</p>
              <p class="cost-sub">材料 + 香精</p>
            </div>
          </el-col>
        </el-row>

        <!-- 材料明细 -->
        <h4 class="sub-title">材料明细</h4>
        <el-table :data="costDetail.materials" border size="small" style="width:100%">
          <el-table-column prop="name" label="材料名" min-width="150" />
          <el-table-column label="单价(元/罐)" width="140" align="right">
            <template #default="{ row }">¥{{ row.unitPrice.toFixed(4) }}</template>
          </el-table-column>
        </el-table>

        <!-- 香味明细 -->
        <h4 class="sub-title">香味明细（{{ costDetail.scentDetails.length }} 款，成本均摊）</h4>
        <el-table :data="costDetail.scentDetails" border size="small" style="width:100%">
          <el-table-column prop="code" label="香精编号" min-width="120" />
          <el-table-column prop="name" label="香味名" min-width="100" />
          <el-table-column prop="factory" label="工厂" min-width="80" />
          <el-table-column label="添加量" width="100" align="right">
            <template #default="{ row }">{{ row.dosage }}</template>
          </el-table-column>
          <el-table-column label="香精占比" width="90" align="right">
            <template #default="{ row }">{{ (row.essenceRatio * 100).toFixed(0) }}%</template>
          </el-table-column>
          <el-table-column label="异构占比" width="90" align="right">
            <template #default="{ row }">{{ (row.isoRatio * 100).toFixed(0) }}%</template>
          </el-table-column>
          <el-table-column label="单款成本" width="120" align="right">
            <template #default="{ row }">¥{{ row.cost.toFixed(4) }}</template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 业务员备注 -->
      <el-divider content-position="left">业务员备注</el-divider>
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

      <!-- 核价操作区（仅待核价状态可操作） -->
      <template v-if="isSubmitted">
        <el-divider content-position="left">核价操作</el-divider>

        <div class="action-section">
          <!-- 动作 1：直接通过 -->
          <div class="action-card">
            <div class="action-header">
              <el-icon :size="20" color="#67c23a"><CircleCheckFilled /></el-icon>
              <span class="action-title">通过</span>
            </div>
            <p class="action-desc">按算价 ¥{{ order.unitCost.toFixed(4) }}/罐 作为对客户报价生效</p>
            <el-button type="success" :loading="acting" @click="doApprove">确认通过</el-button>
          </div>

          <!-- 动作 2：改价+反馈 -->
          <div class="action-card">
            <div class="action-header">
              <el-icon :size="20" color="#e6a23c"><EditPen /></el-icon>
              <span class="action-title">改价 + 反馈</span>
            </div>
            <el-form label-width="100px" class="revise-form">
              <el-form-item label="最终报价">
                <el-input-number v-model="reviseForm.bossPrice" :min="0" :precision="4" :step="0.1" />
                <span class="form-hint">元/罐</span>
              </el-form-item>
              <el-form-item label="给业务员反馈">
                <el-input v-model="reviseForm.feedback" type="textarea" :rows="4"
                          maxlength="500" show-word-limit />
              </el-form-item>
              <el-form-item label="内部备注">
                <el-input v-model="reviseForm.internalNote" type="textarea" :rows="4"
                          placeholder="仅老板可见，不透传给业务员"
                          maxlength="500" show-word-limit />
              </el-form-item>
            </el-form>
            <el-button type="warning" :loading="acting" @click="doRevise">确认改价</el-button>
          </div>

          <!-- 动作 3：驳回 -->
          <div class="action-card">
            <div class="action-header">
              <el-icon :size="20" color="#f56c6c"><CircleCloseFilled /></el-icon>
              <span class="action-title">驳回</span>
            </div>
            <p class="action-desc">员工修改后重新提交，版本号 +1</p>
            <el-input v-model="rejectReason" type="textarea" :rows="4"
                      placeholder="驳回原因（员工可见）"
                      maxlength="500" show-word-limit />
            <el-button type="danger" :loading="acting" @click="doReject">确认驳回</el-button>
          </div>
        </div>
      </template>

      <!-- 已核价的反馈展示 -->
      <template v-else-if="order.feedback">
        <el-divider content-position="left">核价反馈</el-divider>
        <el-alert :title="order.feedback" type="info" :closable="false" show-icon />
        <p v-if="order.internalNote" class="internal-note">
          <el-icon><Lock /></el-icon>&nbsp;内部备注：{{ order.internalNote }}
        </p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.review-header {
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

.cost-section { margin-bottom: 24px; }

.cost-card {
  background: #f8f9fb;
  border-radius: 10px;
  padding: 16px 20px;
  text-align: center;
  border: 1px solid var(--border-color);
}
.cost-card.highlight {
  background: linear-gradient(135deg, #eef4ff, #e8f0fe);
  border-color: #c3d4f5;
}
.cost-label { margin: 0 0 6px; font-size: 13px; color: var(--text-secondary); }
.cost-value { margin: 0 0 4px; font-size: 22px; font-weight: 700; color: var(--text-primary); }
.cost-value.big { font-size: 26px; color: var(--primary); }
.cost-sub { margin: 0; font-size: 11px; color: var(--text-placeholder); }

.sub-title {
  margin: 20px 0 10px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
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

/* 核价操作区 */
.action-section {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}
.action-card {
  flex: 1;
  min-width: 280px;
  background: #f8f9fb;
  border-radius: 12px;
  padding: 20px;
  border: 1px solid var(--border-color);
}
.action-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.action-title { font-size: 16px; font-weight: 600; }
.action-desc { font-size: 12px; color: var(--text-secondary); margin: 0 0 12px; }
.revise-form { margin-bottom: 12px; }
.form-hint { margin-left: 8px; font-size: 12px; color: var(--text-placeholder); }

.internal-note {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
}

:deep(.el-divider__text) {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
}
:deep(.el-descriptions__label) {
  width: 100px;
}
</style>
