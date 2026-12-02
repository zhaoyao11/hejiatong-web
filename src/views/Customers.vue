<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { customerApi } from '../api'
import { fmtTime, tableText } from '../format'
import type { Customer } from '../types'

const loading = ref(false)
const keyword = ref('')
const list = ref<Customer[]>([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)

/* ---------- 新增客户弹窗 ---------- */
const dialogVisible = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({ name: '', source: '', remark: '' })

/** 常用来源；allow-create 允许顺手录新来源，不锁死枚举 */
const sourceOptions = ['老客户介绍', '展会获客', '线上询盘', '工厂自访', '其他']

/** 来源 → Tag 颜色映射，一眼区分渠道 */
function sourceTagType(source: string): 'primary' | 'success' | 'warning' | 'info' | 'danger' {
  const map: Record<string, 'primary' | 'success' | 'warning' | 'info' | 'danger'> = {
    '老客户介绍': 'success',
    '展会获客': 'primary',
    '线上询盘': 'warning',
    '工厂自访': 'info',
    '其他': 'info',
  }
  return map[source] ?? 'info'
}
const rules: FormRules = {
  name: [{ required: true, whitespace: true, message: '客户姓名不能为空', trigger: 'blur' }],
  source: [{ required: true, message: '客户来源不能为空', trigger: ['blur', 'change'] }],
}

onMounted(load)

async function load(): Promise<void> {
  loading.value = true
  try {
    const res = await customerApi.list({
      keyword: keyword.value || undefined,
      page: currentPage.value,
      size: pageSize.value,
    })
    list.value = res.records
    total.value = res.total
  } catch {
    // 拦截器已弹错误消息
  } finally {
    loading.value = false
  }
}

/** 搜索时重置到第一页 */
function search(): void {
  currentPage.value = 1
  load()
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
  form.name = ''
  form.source = ''
  form.remark = ''
  dialogVisible.value = true
}

async function submit(): Promise<void> {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    await customerApi.create(form.name.trim(), form.source.trim(), form.remark.trim() || undefined)
    ElMessage.success('已添加')
    dialogVisible.value = false
    load()
  } catch {
    // 拦截器已弹错误消息
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="page-card">
    <div class="toolbar">
      <h3 class="toolbar-title">客户名册</h3>
      <div class="toolbar-actions">
        <el-input v-model="keyword" placeholder="搜索客户名" clearable style="width:220px"
                  @keyup.enter="search" @clear="search">
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
        <el-button type="primary" @click="openAdd">
          <el-icon><Plus /></el-icon>&nbsp;新增客户
        </el-button>
      </div>
    </div>

    <el-table :data="list" v-loading="loading" stripe style="width:100%">
      <template #empty>
        <el-empty description="暂无客户记录" />
      </template>
      <el-table-column type="index" label="#" width="48" align="center" />
      <el-table-column prop="name" label="客户名" min-width="100" show-overflow-tooltip />
      <el-table-column prop="source" label="来源" min-width="110" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.source" size="small" effect="light" :type="sourceTagType(row.source)">
            {{ row.source }}
          </el-tag>
          <span v-else>—</span>
        </template>
      </el-table-column>
      <el-table-column prop="createdByName" label="录入人" min-width="90" show-overflow-tooltip :formatter="tableText" />
      <el-table-column label="录入时间" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">{{ fmtTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="160"
                       show-overflow-tooltip :formatter="tableText" />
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

    <!-- 新增客户弹窗 -->
    <el-dialog v-model="dialogVisible" title="新增客户" width="460px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="84px">
        <el-form-item label="客户姓名" prop="name">
          <el-input v-model="form.name" placeholder="与已有客户重名视为同一客户" maxlength="100" />
        </el-form-item>
        <el-form-item label="客户来源" prop="source">
          <el-select v-model="form.source" filterable allow-create default-first-option
                     placeholder="选择或输入来源" style="width:100%">
            <el-option v-for="s in sourceOptions" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="4" maxlength="500"
                    placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar-actions {
  display: flex;
  gap: 10px;
}
.pagination-wrapper {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
