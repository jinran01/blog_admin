<template>
  <div class="message-manager-container">
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef" class="filter-form" @submit.prevent>
        <el-form-item label="留言状态" prop="status">
          <el-select
              v-model="queryParams.status"
              placeholder="全部状态"
              clearable
              style="width: 140px"
              @change="handleQuery"
          >
            <el-option label="已通过" :value="0" />
            <el-option label="已隐藏" :value="1" />
          </el-select>
        </el-form-item>

        <el-form-item label="用户名" prop="nickname">
          <el-input
              v-model="queryParams.nickname"
              placeholder="请输入用户昵称"
              clearable
              style="width: 200px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item label="留言内容" prop="content">
          <el-input
              v-model="queryParams.content"
              placeholder="请输入留言模糊检索词"
              clearable
              style="width: 260px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" class="action-btn" @click="handleQuery">搜索</el-button>
          <el-button :icon="Refresh" class="action-btn" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-card" shadow="never" style="margin-top: 15px">
      <div class="table-toolbar">
        <div class="left-btn-group">
          <el-button
              type="success"
              plain
              :icon="Check"
              :disabled="selectedIds.length === 0"
              :loading="batchAuditing"
              @click="handleBatchStatus(0)"
          >
            批量通过{{ selectedIds.length > 0 ? ` (${selectedIds.length})` : '' }}
          </el-button>
          <el-button
              type="warning"
              plain
              :icon="Close"
              :disabled="selectedIds.length === 0"
              :loading="batchAuditing"
              @click="handleBatchStatus(1)"
          >
            批量隐藏{{ selectedIds.length > 0 ? ` (${selectedIds.length})` : '' }}
          </el-button>
          <el-button
              type="danger"
              plain
              :icon="Delete"
              :disabled="selectedIds.length === 0"
              :loading="batchDeleting"
              @click="handleBatchDelete"
          >
            批量删除{{ selectedIds.length > 0 ? ` (${selectedIds.length})` : '' }}
          </el-button>
        </div>
        <div class="right-btn-group">
          <el-tooltip content="刷新列表" placement="top">
            <el-button :icon="Refresh" circle :loading="loading" @click="fetchMessagePage" />
          </el-tooltip>
        </div>
      </div>

      <el-table
          ref="tableRef"
          v-loading="loading"
          :data="messagePageList"
          style="width: 100%"
          border
          stripe
          @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" align="center" />
        <el-table-column label="序号" type="index" :index="getRowIndex" width="70" align="center" />

        <el-table-column label="用户名" prop="nickname" width="180">
          <template #default="{ row }">
            <div class="avatar-user-cell">
              <el-avatar
                  v-if="isImgAvatar(row.avatar)"
                  :size="30"
                  :src="resolveAvatarUrl(row.avatar)"
                  icon="UserFilled"
                  class="mini-el-avatar"
              />
              <div v-else class="mini-avatar-wrapper">
                <span class="emoji-avatar">{{ row.avatar || '🛸' }}</span>
              </div>
              <span class="username-text" :title="row.nickname">{{ row.nickname || '匿名用户' }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="留言内容" prop="content" min-width="280">
          <template #default="{ row }">
            <div
                class="message-content-text"
                :class="{ 'is-clamped': isLongContent(row.content) && !expandedIds[row.id] }"
            >
              {{ row.content }}
            </div>
            <el-button
                v-if="isLongContent(row.content)"
                type="primary"
                link
                size="small"
                class="expand-toggle-btn"
                @click="toggleExpand(row.id)"
            >
              {{ expandedIds[row.id] ? '收起' : '展开全文' }}
            </el-button>
          </template>
        </el-table-column>

        <el-table-column label="状态" prop="status" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 0 ? 'success' : 'warning'">
              {{ row.status === 0 ? '已通过' : '已隐藏' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="发布时间" prop="createTime" width="170" align="center">
          <template #default="{ row }">
            <span>{{ row.createTime || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="160" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="{ row }">
            <el-button
                v-if="row.status !== 0"
                type="success"
                link
                :icon="Check"
                :loading="auditingId === row.id"
                @click="handleChangeStatus(row, 0)"
            >
              通过
            </el-button>
            <el-button
                v-else
                type="warning"
                link
                :icon="Close"
                :loading="auditingId === row.id"
                @click="handleChangeStatus(row, 1)"
            >
              隐藏
            </el-button>
            <el-button
                type="danger"
                link
                :icon="Delete"
                :loading="deletingId === row.id"
                @click="handleSingleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
            v-model:current-page="pagination.pageNum"
            v-model:page-size="pagination.pageSize"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            :total="pagination.total"
            @size-change="handleSizeChange"
            @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted, h } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Delete, Check, Close } from '@element-plus/icons-vue'
import { getOssHost, getAbsoluteUrl } from '@/utils/oss'
import {
  getMessageListAPI,
  delMessageListAPI,
  changeStatus
} from '@/api/message'
import { useDevice } from '@/composables/useDevice'
import { useTodoStore } from '@/store/todo'

const route = useRoute()
const router = useRouter()
const pagePath = route.path
const todoStore = useTodoStore()
const { isMobile } = useDevice()

const queryFormRef = ref(null)
const tableRef = ref(null)

const loading = ref(false)
const auditingId = ref(null)
const deletingId = ref(null)
const batchAuditing = ref(false)
const batchDeleting = ref(false)
const messagePageList = ref([])
const selectedIds = ref([])
const expandedIds = reactive({})

// 过滤搜索参数
const queryParams = reactive({
  status: null,
  nickname: '',
  content: ''
})

// 分页状态
const pagination = reactive({
  pageNum: 1,
  pageSize: 10,
  total: 0
})

const getRowIndex = (index) => (pagination.pageNum - 1) * pagination.pageSize + index + 1

const isLongContent = (content) => {
  if (!content) return false
  return content.length > 100 || content.split('\n').length > 3
}

const toggleExpand = (id) => {
  expandedIds[id] = !expandedIds[id]
}

// 单条审核：0 显示(通过) / 1 隐藏(拒绝)
const handleChangeStatus = async (row, targetStatus) => {
  if (auditingId.value === row.id) return
  auditingId.value = row.id
  try {
    await changeStatus({ ids: [row.id], status: targetStatus })
    ElMessage.success(targetStatus === 0 ? '留言已通过并显示' : '留言已隐藏')
    await fetchMessagePage()
    todoStore.fetchTodoSummary()
  } catch (error) {
    console.error('变更留言状态失败:', error)
  } finally {
    auditingId.value = null
  }
}

// 批量审核：0 显示(通过) / 1 隐藏(拒绝)
const handleBatchStatus = (targetStatus) => {
  if (selectedIds.value.length === 0) return
  const ids = [...selectedIds.value]
  const actionText = targetStatus === 0 ? '通过并显示' : '隐藏'
  ElMessageBox.confirm(
      `确定要将选中的 ${ids.length} 条留言批量设为「${actionText}」吗？`,
      '批量审核确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: targetStatus === 0 ? 'success' : 'warning'
      }
  ).then(async () => {
    batchAuditing.value = true
    try {
      await changeStatus({ ids, status: targetStatus })
      ElMessage.success(`已批量${actionText} ${ids.length} 条留言`)
      selectedIds.value = []
      tableRef.value?.clearSelection()
      await fetchMessagePage()
      todoStore.fetchTodoSummary()
    } catch (error) {
      console.error('批量审核留言失败:', error)
    } finally {
      batchAuditing.value = false
    }
  }).catch(() => {})
}

// 分页拉取留言列表
const fetchMessagePage = async () => {
  loading.value = true
  try {
    const params = {
      current: pagination.pageNum,
      size: pagination.pageSize,
      status: queryParams.status !== null && queryParams.status !== '' ? queryParams.status : undefined,
      nickname: queryParams.nickname.trim() || undefined,
      content: queryParams.content.trim() || undefined
    }
    const res = await getMessageListAPI(params)
    if (res && res.records) {
      messagePageList.value = res.records
      pagination.total = res.total || 0
    } else {
      messagePageList.value = res?.data?.records || []
      pagination.total = res?.data?.total || 0
    }
  } catch (error) {
    console.error('获取留言分页列表失败:', error)
    messagePageList.value = []
    pagination.total = 0
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  pagination.pageNum = 1
  fetchMessagePage()
}

const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  queryParams.status = null
  queryParams.nickname = ''
  queryParams.content = ''
  if (route.query.status !== undefined) {
    const nextQuery = { ...route.query }
    delete nextQuery.status
    router.replace({ path: route.path, query: nextQuery })
  }
  pagination.pageNum = 1
  fetchMessagePage()
}

const handleSelectionChange = (selection) => {
  selectedIds.value = selection.map((item) => item.id)
}

const handleSizeChange = (val) => {
  pagination.pageSize = val
  pagination.pageNum = 1
  fetchMessagePage()
}

const handlePageChange = (val) => {
  pagination.pageNum = val
  fetchMessagePage()
}

// 单条删除
const handleSingleDelete = (row) => {
  if (deletingId.value === row.id) return
  ElMessageBox.confirm(
      h('div', null, [
        h('p', { style: 'margin: 0 0 10px 0;' }, `警告：确定要永久删除用户「${row.nickname || '匿名用户'}」的这条留言吗？`),
        h('p', { style: 'margin: 0; color: var(--el-color-danger); font-weight: bold;' }, '[高危操作]：删除后将立即生效并同步清理前台留言缓存，此操作不可撤销。')
      ]),
      '删除留言确认',
      {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    deletingId.value = row.id
    try {
      await delMessageListAPI({ ids: [row.id] })
      ElMessage.success('留言已删除，缓存已同步更新')
      if (messagePageList.value.length === 1 && pagination.pageNum > 1) {
        pagination.pageNum--
      }
      await fetchMessagePage()
      todoStore.fetchTodoSummary()
    } catch (error) {
      console.error('删除留言失败:', error)
    } finally {
      deletingId.value = null
    }
  }).catch(() => {})
}

// 批量删除
const handleBatchDelete = () => {
  const ids = [...selectedIds.value]
  if (ids.length === 0 || batchDeleting.value) return
  ElMessageBox.confirm(
      h('div', null, [
        h('p', { style: 'margin: 0 0 10px 0;' }, `确定要永久删除选中的 ${ids.length} 条留言吗？`),
        h('p', { style: 'margin: 0; color: var(--el-color-danger); font-weight: bold;' }, '[高危操作]：批量物理删除不可逆，请仔细核对后再确认。')
      ]),
      '批量删除留言确认',
      {
        confirmButtonText: '确定批量删除',
        cancelButtonText: '取消',
        type: 'error'
      }
  ).then(async () => {
    batchDeleting.value = true
    try {
      await delMessageListAPI({ ids })
      ElMessage.success(`已成功删除 ${ids.length} 条留言`)
      selectedIds.value = []
      tableRef.value?.clearSelection()
      if (messagePageList.value.length === ids.length && pagination.pageNum > 1) {
        pagination.pageNum--
      }
      await fetchMessagePage()
      todoStore.fetchTodoSummary()
    } catch (error) {
      console.error('批量删除留言失败:', error)
    } finally {
      batchDeleting.value = false
    }
  }).catch(() => {})
}

// 头像解析
const isImgAvatar = (avatar) => {
  if (!avatar) return false
  return avatar.startsWith('http') || avatar.includes('/') || avatar.endsWith('.png') || avatar.endsWith('.jpg') || avatar.endsWith('.jpeg') || avatar.endsWith('.webp')
}

const resolveAvatarUrl = (avatar) => getAbsoluteUrl(avatar)

const syncStatusFromQuery = () => {
  if (route.query.status !== undefined && route.query.status !== '') {
    const parsed = Number(route.query.status)
    if (!Number.isNaN(parsed)) {
      queryParams.status = parsed
      pagination.pageNum = 1
      return true
    }
  }
  return false
}

watch(
  () => route.query.status,
  () => {
    if (route.path !== pagePath) return
    if (syncStatusFromQuery()) {
      fetchMessagePage()
    }
  }
)

onMounted(async () => {
  syncStatusFromQuery()
  try {
    await getOssHost()
  } catch (e) {
    console.error('加载OSS上传域失败:', e)
  }
  await fetchMessagePage()
})
</script>

<style scoped>
.message-manager-container {
  padding: 16px;
  background-color: var(--el-bg-color-page);
  min-height: calc(100vh - 84px);
}

.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
}

.left-btn-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.left-btn-group :deep(.el-button + .el-button) {
  margin-left: 0;
}

.action-btn {
  border-radius: 6px;
  font-weight: 500;
  transition: all 0.2s;
}

.avatar-user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mini-el-avatar {
  flex-shrink: 0;
}

.mini-avatar-wrapper {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  overflow: hidden;
  border: 1px solid var(--el-border-color-lighter);
  background-color: var(--el-fill-color-light);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.emoji-avatar {
  font-size: 14px;
}

.username-text {
  font-weight: 500;
  color: var(--el-text-color-primary);
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.message-content-text {
  color: var(--el-text-color-regular);
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}

.message-content-text.is-clamped {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.expand-toggle-btn {
  padding: 2px 0 0;
  height: auto;
  font-size: 12px;
}

.pagination-container {
  margin-top: 20px;
  padding-bottom: 6px;
  display: flex;
  justify-content: flex-end;
}
</style>
