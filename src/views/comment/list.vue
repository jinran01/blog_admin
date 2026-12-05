<template>
  <div class="app-container">
    <el-card class="filter-container" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef">
        <el-form-item label="评论状态">
          <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 140px">
            <el-option label="待审核" :value="0" />
            <el-option label="已通过" :value="1" />
            <el-option label="未通过" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item label="文章ID">
          <el-input v-model="queryParams.articleId" placeholder="请输入文章ID" clearable style="width: 140px" />
        </el-form-item>
        <el-form-item label="用户昵称">
          <el-input v-model="queryParams.nickname" placeholder="发表者昵称" clearable style="width: 160px" />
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
        </div>
        <div class="right-btn-group">
          <el-tooltip content="刷新列表" placement="top">
            <el-button icon="Refresh" circle :loading="loading" @click="getList" />
          </el-tooltip>
        </div>
      </div>

      <el-table :data="commentList" v-loading="loading" border stripe @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="50" align="center" />
<!--        <el-table-column label="ID" prop="id" width="80" align="center" />-->
        <el-table-column label="序号" type="index" width="70" align="center" />
        <el-table-column label="文章ID" prop="articleId" width="90" align="center" />

        <el-table-column label="发表用户" width="160">
          <template #default="scope">
            <div style="display: flex; align-items: center; gap: 10px">
              <el-avatar :size="30" :src="getAvatarUrl(scope.row.avatar)" icon="UserFilled" />
              <span style="font-weight: 500;">{{ scope.row.nickname }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="评论内容" min-width="250">
          <template #default="scope">
            <div v-if="scope.row.parentId !== 0 && scope.row.replyNickname" style="margin-bottom: 5px;">
              <el-tag size="small" type="warning" effect="plain">
                @{{ scope.row.replyNickname }}
              </el-tag>
            </div>
            <div class="comment-content-text">{{ scope.row.content }}</div>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="100" align="center">
          <template #default="scope">
            <el-tag :type="statusMap[scope.row.status]?.type || 'info'">
              {{ statusMap[scope.row.status]?.text || '未知' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="发表时间" prop="createTime" width="170" align="center" />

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
              <el-button type="danger" link icon="Delete" @click="handleDelete(scope.row)">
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
              <el-button type="danger" link icon="Delete" @click="handleDelete(scope.row)">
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
            @size-change="getList"
            @current-change="getList"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCommentPageAPI, auditCommentAPI, deleteCommentAPI } from '@/api/comment'
import { useDevice } from '@/composables/useDevice'
import { useTodoStore } from '@/store/todo'
import { getOssHost, getAbsoluteUrl } from '@/utils/oss'

const route = useRoute()
const todoStore = useTodoStore()
const { isMobile } = useDevice()

// 状态字典映射
const statusMap = {
  0: { text: '待审核', type: 'info' },
  1: { text: '已通过', type: 'success' },
  2: { text: '未通过', type: 'danger' }
}

const loading = ref(false)
const auditingId = ref(null)
const batchAuditing = ref(false)
const selectedIds = ref([])
const commentList = ref([])
const total = ref(0)
const ossHost = ref('')

// 过滤参数
const queryParams = reactive({
  current: 1,
  size: 10,
  status: null,
  articleId: '',
  nickname: ''
})

const getAvatarUrl = (avatar) => getAbsoluteUrl(avatar)

// 1. 加载分页数据
const getList = async () => {
  loading.value = true
  try {
    const res = await getCommentPageAPI(queryParams)
    commentList.value = res.records
    total.value = res.total
  } catch (err) {
    ElMessage.error('获取评论数据异常')
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  queryParams.current = 1
  getList()
}

const resetQuery = () => {
  queryParams.status = null
  queryParams.articleId = ''
  queryParams.nickname = ''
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
    ElMessage.error('审批操作失败')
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
      await getList()
      todoStore.fetchTodoSummary()
    } catch (err) {
      ElMessage.error(`批量${actionText}失败`)
    } finally {
      batchAuditing.value = false
    }
  }).catch(() => {})
}

// 3. 物理删除评论
const handleDelete = (row) => {
  ElMessageBox.confirm(
      `确定要永久删除用户【${row.nickname}】的这条评论吗？如果是父级评论，可能会导致下属回复一并断开或级联删除！`,
      '高危警告',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error'
      }
  ).then(async () => {
    const res = await deleteCommentAPI(row.id)

    ElMessage.success('物理删除成功')
    await getList()
    todoStore.fetchTodoSummary()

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
    if (syncStatusFromQuery()) {
      getList()
    }
  }
)

onMounted(async () => {
  syncStatusFromQuery()
  await getList()
  try {
    ossHost.value = await getOssHost()
  } catch (e) {
    console.error('加载OSS上传域失败:', e)
  }
})
</script>

<style scoped>
.app-container {
  padding: 20px;
  background-color: var(--el-bg-color-page);
  min-height: calc(100vh - 84px);
}
.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}
.comment-content-text {
  color: var(--el-text-color-regular);
  font-size: 14px;
  white-space: pre-wrap; /* 保持评论换行格式 */
  word-break: break-all;
}
/* 🎨 仅放在表格卡片内部的右下角 */
.pagination-container-flex {
  display: flex;
  justify-content: flex-end; /* 水平方向：靠最右对齐 */
  margin-top: 20px;          /* 与上方表格拉开 20px 的视觉安全间距 */
  padding-bottom: 10px;      /* 距离卡片最底部留出 10px 呼吸空间 */
}
</style>