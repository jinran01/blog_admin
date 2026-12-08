<template>
  <div class="app-container">
    <el-card class="filter-container" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef" @submit.prevent>
        <el-form-item label="评论状态">
          <el-select
              v-model="queryParams.status"
              placeholder="全部状态"
              clearable
              style="width: 140px"
              @change="handleQuery"
          >
            <el-option label="待审核" :value="0" />
            <el-option label="已通过" :value="1" />
            <el-option label="未通过" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item label="文章标题">
          <el-input
              v-model="queryParams.articleTitle"
              placeholder="文章标题关键词"
              clearable
              style="width: 180px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="文章ID">
          <el-input
              v-model="queryParams.articleId"
              placeholder="请输入文章ID"
              clearable
              style="width: 130px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="用户昵称">
          <el-input
              v-model="queryParams.nickname"
              placeholder="发表者昵称"
              clearable
              style="width: 160px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
          <el-button icon="Refresh" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-container" shadow="never" style="margin-top: 15px">
      <div class="table-toolbar">
        <div class="left-btn-group">
          <el-button
              type="success"
              plain
              icon="Check"
              :disabled="selectedIds.length === 0"
              :loading="batchAuditing"
              @click="handleBatchAudit(1)"
          >
            批量通过{{ selectedIds.length > 0 ? ` (${selectedIds.length})` : '' }}
          </el-button>
          <el-button
              type="warning"
              plain
              icon="Close"
              :disabled="selectedIds.length === 0"
              :loading="batchAuditing"
              @click="handleBatchAudit(2)"
          >
            批量拒绝{{ selectedIds.length > 0 ? ` (${selectedIds.length})` : '' }}
          </el-button>
          <el-button
              type="danger"
              plain
              icon="Delete"
              :disabled="selectedIds.length === 0"
              :loading="batchDeleting"
              @click="handleBatchDelete"
          >
            批量删除{{ selectedIds.length > 0 ? ` (${selectedIds.length})` : '' }}
          </el-button>
        </div>
        <div class="right-btn-group">
          <el-tooltip content="刷新列表" placement="top">
            <el-button icon="Refresh" circle :loading="loading" @click="getList" />
          </el-tooltip>
        </div>
      </div>

      <el-table
          ref="tableRef"
          :data="commentList"
          v-loading="loading"
          border
          stripe
          @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" align="center" />
        <el-table-column label="序号" type="index" :index="getRowIndex" width="70" align="center" />
        <el-table-column label="所属文章" min-width="180">
          <template #default="scope">
            <el-tooltip
                v-if="scope.row.articleTitle"
                :content="`点击编辑文章（ID: ${scope.row.articleId}）`"
                placement="top"
            >
              <el-link
                  type="primary"
                  :underline="false"
                  class="article-title-link"
                  @click="goToArticle(scope.row.articleId)"
              >
                {{ scope.row.articleTitle }}
              </el-link>
            </el-tooltip>
            <span v-else class="deleted-article-text">
              文章 #{{ scope.row.articleId ?? '-' }}（已删除）
            </span>
          </template>
        </el-table-column>

        <el-table-column label="发表用户" width="160">
          <template #default="scope">
            <div class="user-cell">
              <el-avatar :size="30" :src="getAvatarUrl(scope.row.avatar)" icon="UserFilled" class="user-avatar" />
              <span class="user-nickname" :title="scope.row.nickname">{{ scope.row.nickname || '匿名用户' }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="评论内容" min-width="260">
          <template #default="scope">
            <div v-if="scope.row.parentId !== 0 && scope.row.replyNickname" style="margin-bottom: 5px;">
              <el-tag size="small" type="warning" effect="plain">
                @{{ scope.row.replyNickname }}
              </el-tag>
            </div>
            <div
                class="comment-content-text"
                :class="{ 'is-clamped': isLongContent(scope.row.content) && !expandedIds[scope.row.id] }"
            >
              {{ scope.row.content }}
            </div>
            <el-button
                v-if="isLongContent(scope.row.content)"
                type="primary"
                link
                size="small"
                class="expand-toggle-btn"
                @click="toggleExpand(scope.row.id)"
            >
              {{ expandedIds[scope.row.id] ? '收起' : '展开全文' }}
            </el-button>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="100" align="center">
          <template #default="scope">
            <el-tag :type="statusMap[scope.row.status]?.type || 'info'">
              {{ statusMap[scope.row.status]?.text || '未知' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="发表时间" prop="createTime" width="170" align="center">
          <template #default="scope">
            <span>{{ scope.row.createTime || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="220" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="scope">
            <template v-if="scope.row.status === 0">
              <el-button
                  type="success"
                  link
                  icon="Check"
                  :loading="auditingId === scope.row.id"
                  @click="handleAudit(scope.row.id, 1)"
              >
                通过
              </el-button>
              <el-button
                  type="warning"
                  link
                  icon="Close"
                  :loading="auditingId === scope.row.id"
                  @click="handleAudit(scope.row.id, 2)"
              >
                拒绝
              </el-button>
              <el-button
                  type="danger"
                  link
                  icon="Delete"
                  :loading="deletingId === scope.row.id"
                  @click="handleDelete(scope.row)"
              >
                删除
              </el-button>
            </template>
            <template v-else>
              <el-button
                  v-if="scope.row.status === 2"
                  type="success"
                  link
                  icon="RefreshLeft"
                  :loading="auditingId === scope.row.id"
                  @click="handleAudit(scope.row.id, 1)"
              >
                恢复通过
              </el-button>
              <el-button
                  v-if="scope.row.status === 1"
                  type="warning"
                  link
                  icon="Close"
                  :loading="auditingId === scope.row.id"
                  @click="handleAudit(scope.row.id, 2)"
              >
                驳回
              </el-button>
              <el-button
                  type="danger"
                  link
                  icon="Delete"
                  :loading="deletingId === scope.row.id"
                  @click="handleDelete(scope.row)"
              >
                删除
              </el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container-flex">
        <el-pagination
            v-model:current-page="queryParams.current"
            v-model:page-size="queryParams.size"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next, jumper"
            :total="total"
            @size-change="handleSizeChange"
            @current-change="getList"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCommentPageAPI, auditCommentAPI, deleteCommentAPI, batchDeleteCommentAPI } from '@/api/comment'
import { useDevice } from '@/composables/useDevice'
import { useTodoStore } from '@/store/todo'
import { getOssHost, getAbsoluteUrl } from '@/utils/oss'

const route = useRoute()
const router = useRouter()
const pagePath = route.path
const todoStore = useTodoStore()
const { isMobile } = useDevice()

const tableRef = ref(null)

// 状态字典映射
const statusMap = {
  0: { text: '待审核', type: 'info' },
  1: { text: '已通过', type: 'success' },
  2: { text: '未通过', type: 'danger' }
}

const loading = ref(false)
const auditingId = ref(null)
const deletingId = ref(null)
const batchAuditing = ref(false)
const batchDeleting = ref(false)
const selectedIds = ref([])
const commentList = ref([])
const total = ref(0)
const expandedIds = reactive({})

// 过滤参数
const queryParams = reactive({
  current: 1,
  size: 10,
  status: null,
  articleTitle: '',
  articleId: '',
  nickname: ''
})

const getAvatarUrl = (avatar) => getAbsoluteUrl(avatar)
const getRowIndex = (index) => (queryParams.current - 1) * queryParams.size + index + 1

const goToArticle = (articleId) => {
  if (!articleId) return
  router.push({
    path: '/article/create',
    query: { id: articleId }
  })
}

const isLongContent = (content) => {
  if (!content) return false
  return content.length > 100 || content.split('\n').length > 3
}

const toggleExpand = (id) => {
  expandedIds[id] = !expandedIds[id]
}

// 1. 加载分页数据
const getList = async () => {
  const rawArticleId = String(queryParams.articleId ?? '').trim()
  if (rawArticleId && !/^\d+$/.test(rawArticleId)) {
    ElMessage.warning('文章ID必须为纯数字')
    return
  }

  loading.value = true
  try {
    const params = {
      current: queryParams.current,
      size: queryParams.size,
      status: queryParams.status !== null && queryParams.status !== '' ? queryParams.status : undefined,
      articleTitle: queryParams.articleTitle.trim() || undefined,
      articleId: rawArticleId ? Number(rawArticleId) : undefined,
      nickname: queryParams.nickname.trim() || undefined
    }
    const res = await getCommentPageAPI(params)
    commentList.value = res?.records || []
    total.value = res?.total || 0
  } catch (err) {
    console.error('获取评论数据异常:', err)
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  queryParams.current = 1
  getList()
}

const handleSizeChange = () => {
  queryParams.current = 1
  getList()
}

const resetQuery = () => {
  queryParams.status = null
  queryParams.articleTitle = ''
  queryParams.articleId = ''
  queryParams.nickname = ''
  if (route.query.status !== undefined) {
    const nextQuery = { ...route.query }
    delete nextQuery.status
    router.replace({ path: route.path, query: nextQuery })
  }
  handleQuery()
}

const handleSelectionChange = (selection) => {
  selectedIds.value = selection.map((item) => item.id)
}

// 2. 核心：单条快速审核（通过/拒绝）
const handleAudit = async (id, targetStatus) => {
  if (auditingId.value === id) return
  auditingId.value = id
  try {
    await auditCommentAPI({ ids: [id], status: targetStatus })
    ElMessage.success('审批状态已变更')
    await getList()
    todoStore.fetchTodoSummary()
  } catch (err) {
    console.error('审批操作失败:', err)
  } finally {
    auditingId.value = null
  }
}

// 2.1 批量审核评论（1: 通过 / 2: 拒绝）
const handleBatchAudit = (targetStatus) => {
  if (selectedIds.value.length === 0) return
  const ids = [...selectedIds.value]
  const actionText = targetStatus === 1 ? '通过' : '拒绝'
  ElMessageBox.confirm(
      `确定要将选中的 ${ids.length} 条评论批量设为「${actionText}」吗？`,
      '批量审核确认',
      {
        confirmButtonText: `确定${actionText}`,
        cancelButtonText: '取消',
        type: targetStatus === 1 ? 'success' : 'warning'
      }
  ).then(async () => {
    batchAuditing.value = true
    try {
      await auditCommentAPI({ ids, status: targetStatus })
      ElMessage.success(`已批量${actionText} ${ids.length} 条评论`)
      selectedIds.value = []
      tableRef.value?.clearSelection()
      await getList()
      todoStore.fetchTodoSummary()
    } catch (err) {
      console.error(`批量${actionText}失败:`, err)
    } finally {
      batchAuditing.value = false
    }
  }).catch(() => {})
}

// 3. 物理删除单条评论
const handleDelete = (row) => {
  if (deletingId.value === row.id) return
  ElMessageBox.confirm(
      `确定要永久删除用户【${row.nickname || '匿名用户'}】的这条评论吗？如果是父级评论，可能会导致下属回复一并断开或级联删除！`,
      '高危警告',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
  ).then(async () => {
    deletingId.value = row.id
    try {
      await deleteCommentAPI(row.id)
      ElMessage.success('物理删除成功')
      if (commentList.value.length === 1 && queryParams.current > 1) {
        queryParams.current--
      }
      await getList()
      todoStore.fetchTodoSummary()
    } catch (err) {
      console.error('删除评论失败:', err)
    } finally {
      deletingId.value = null
    }
  }).catch(() => {})
}

// 3.1 批量删除评论（级联删除下属子回复）
const handleBatchDelete = () => {
  const ids = [...selectedIds.value]
  if (ids.length === 0 || batchDeleting.value) return
  ElMessageBox.confirm(
      `确定要永久删除选中的 ${ids.length} 条评论吗？包含父级评论时将同步级联删除其下属子回复，此操作不可撤销！`,
      '批量删除确认',
      {
        confirmButtonText: '确定批量删除',
        cancelButtonText: '取消',
        type: 'error'
      }
  ).then(async () => {
    batchDeleting.value = true
    try {
      await batchDeleteCommentAPI(ids)
      ElMessage.success(`已批量删除 ${ids.length} 条评论`)
      selectedIds.value = []
      tableRef.value?.clearSelection()
      if (commentList.value.length === ids.length && queryParams.current > 1) {
        queryParams.current--
      }
      await getList()
      todoStore.fetchTodoSummary()
    } catch (err) {
      console.error('批量删除评论失败:', err)
    } finally {
      batchDeleting.value = false
    }
  }).catch(() => {})
}

const syncStatusFromQuery = () => {
  if (route.query.status !== undefined && route.query.status !== '') {
    const parsed = Number(route.query.status)
    if (!Number.isNaN(parsed)) {
      queryParams.status = parsed
      queryParams.current = 1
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
      getList()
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
  await getList()
})
</script>

<style scoped>
.app-container {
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
.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}
.user-avatar {
  flex-shrink: 0;
}
.user-nickname {
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.article-title-link {
  display: inline-block;
  max-width: 100%;
  font-weight: 500;
  line-height: 1.5;
  text-align: left;
  word-break: break-word;
}
.deleted-article-text {
  color: var(--el-text-color-placeholder);
  font-size: 13px;
}
.comment-content-text {
  color: var(--el-text-color-regular);
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
.comment-content-text.is-clamped {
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
.pagination-container-flex {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding-bottom: 6px;
}
</style>
