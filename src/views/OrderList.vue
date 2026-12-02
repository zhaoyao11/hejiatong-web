<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { orderApi } from "../api";
import { store } from "../store";
import { fmtTime, tableText } from "../format";
import { ORDER_STATUS_MAP } from "../types";
import type { StaffOrderView } from "../types";

const route = useRoute();
const router = useRouter();
const loading = ref(false);
const list = ref<StaffOrderView[]>([]);
const total = ref(0);
const currentPage = ref(1);
const pageSize = ref(10);

// 从路由 meta 读取状态过滤：PENDING=待核价, DONE=已核价, 不传=全部
const statusFilter = computed(
  () => route.meta.status as "PENDING" | "DONE" | undefined,
);

// 标题随路由变化
const pageTitle = computed(() => {
  if (statusFilter.value === "PENDING") return "待核价";
  if (statusFilter.value === "DONE") return "已核价";
  return store.user?.role === "BOSS" ? "核价单管理" : "我的核价单";
});

const isBoss = computed(() => store.user?.role === "BOSS");

function statusInfo(status: string) {
  return ORDER_STATUS_MAP[status] ?? { label: status, type: "info" as const };
}

/** 格式化后端返回的 ISO 时间字符串为展示格式 */
function fmtCreatedAt(ts?: string): string {
  if (!ts) return "—";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  return fmtTime(d.getTime());
}

async function load(): Promise<void> {
  loading.value = true;
  try {
    const res = await orderApi.list({
      status: statusFilter.value,
      page: currentPage.value,
      size: pageSize.value,
    });
    list.value = res.records;
    total.value = res.total;
  } catch {
    // 拦截器已弹错误消息
  } finally {
    loading.value = false;
  }
}

/** 翻页 */
function handlePageChange(page: number): void {
  currentPage.value = page;
  load();
}

/** 每页条数变化 */
function handleSizeChange(size: number): void {
  pageSize.value = size;
  currentPage.value = 1;
  load();
}

/** 点击详情按钮跳转核价详情页 */
function goDetail(row: StaffOrderView): void {
  if (isBoss.value) {
    router.push(`/orders/${row.id}/review`);
  }
}

/** 业务员点击修改重提按钮跳转编辑页 */
function goEdit(row: StaffOrderView): void {
  router.push(`/orders/${row.id}/edit`);
}

/** 业务员点击详情按钮跳转自己的详情页 */
function goStaffDetail(row: StaffOrderView): void {
  router.push(`/orders/${row.id}/detail`);
}

onMounted(load);
watch(() => route.name, () => {
  currentPage.value = 1;
  load();
});
</script>

<template>
  <div class="page-card">
    <div class="toolbar">
      <h3 class="toolbar-title">{{ pageTitle }}</h3>
      <el-button type="primary" @click="$router.push('/orders/new')">
        <el-icon><Plus /></el-icon>&nbsp;新建核价单
      </el-button>
    </div>

    <el-table :data="list" v-loading="loading" stripe style="width: 100%">
      <template #empty>
        <el-empty
          :description="
            statusFilter === 'PENDING' ? '暂无待核价单' : '暂无核价单'
          "
        />
      </template>
      <el-table-column
        prop="orderNo"
        label="单号"
        min-width="150"
        show-overflow-tooltip
      >
        <template #default="{ row }">
          <span class="order-no">{{ row.orderNo }}</span>
        </template>
      </el-table-column>
      <el-table-column
        prop="customerName"
        label="客户"
        min-width="120"
        show-overflow-tooltip
        :formatter="tableText"
      />
      <el-table-column
        prop="salesName"
        label="业务员"
        min-width="90"
        show-overflow-tooltip
        :formatter="tableText"
      />
      <el-table-column prop="qty" label="数量(罐)" width="100" align="right" />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag
            :type="statusInfo(row.status).type"
            size="small"
            effect="light"
          >
            {{ statusInfo(row.status).label }}
          </el-tag>
        </template>
      </el-table-column>
      <!-- 已核价列表展示老板报价（员工也可见此价，用于报客户） -->
      <el-table-column
        v-if="statusFilter === 'DONE'"
        label="报价"
        width="120"
        align="right"
      >
        <template #default="{ row }">
          <span v-if="row.bossPrice" class="price"
            >¥{{ row.bossPrice.toFixed(2) }}</span
          >
          <span v-else>—</span>
        </template>
      </el-table-column>
      <el-table-column
        prop="feedback"
        label="反馈"
        min-width="160"
        show-overflow-tooltip
        :formatter="tableText"
      />
      <el-table-column
        prop="remark"
        label="备注"
        min-width="160"
        show-overflow-tooltip
        :formatter="tableText"
      />
      <el-table-column label="创建时间" min-width="160">
        <template #default="{ row }">{{
          fmtCreatedAt(row.createdAt)
        }}</template>
      </el-table-column>
      <!-- 操作栏 -->
      <el-table-column label="操作" width="100" align="center" fixed="right">
        <template #default="{ row }">
          <el-button v-if="isBoss" link type="primary" @click="goDetail(row)"
            >详情</el-button
          >
          <div v-else class="action-btns">
            <el-button link type="primary" @click="goStaffDetail(row)"
              >详情</el-button
            >
            <el-button
              v-if="row.status === 'REJECTED'"
              link
              type="warning"
              @click="goEdit(row)"
              >修改</el-button
            >
          </div>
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
  </div>
</template>

<style scoped>
.action-btns {
  display: flex;
  justify-content: center;
  gap: 4px;
}
.order-no {
  font-family: "SF Mono", "Monaco", "Consolas", monospace;
  font-size: 12px;
  color: var(--text-primary);
  font-weight: 500;
}
.price {
  font-weight: 600;
  color: var(--primary);
}
.pagination-wrapper {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
