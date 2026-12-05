<template>
  <div class="article-list-container">
    <!-- 顶部条件检索区域 -->
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef" class="filter-form">
        <el-form-item label="文章标题" prop="title">
          <el-input
              v-model="queryParams.title"
              placeholder="请输入文章标题"
              clearable
              style="width: 220px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item label="文章分类" prop="categoryId">
          <el-select v-model="queryParams.categoryId" placeholder="请选择分类" clearable style="width: 180px">
            <el-option
                v-for="cat in categoryList"
                :key="cat.id"
                :label="cat.categoryName"
                :value="cat.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="发布状态" prop="status">
          <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 140px">
            <el-option label="已发布" :value="1" />
            <el-option label="草稿" :value="0" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" @click="handleQuery">检索</el-button>
          <el-button :icon="Refresh" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 工具栏与列表数据表格 -->
    <el-card class="table-card" shadow="never" style="margin-top: 15px">
      <!-- 正常文章 / 回收站视图切换 -->
      <el-tabs v-model="activeViewTab" class="article-view-tabs" @tab-change="handleViewTabChange">
        <el-tab-pane label="全部文章" name="normal" />
        <el-tab-pane label="回收站" name="recycle" />
      </el-tabs>

      <!-- 回收站提示条 -->
      <el-alert
          v-if="isRecycleMode"
          type="warning"
          :closable="false"
          show-icon
          class="recycle-alert"
          title="回收站中的文章不会在前台展示，可随时恢复（原已发布文章将自动重建搜索索引）；「彻底清除」为不可逆物理删除。"
      />

      <!-- 顶部操作按钮 -->
      <div class="table-toolbar">
        <div class="left-btn-group">
          <template v-if="!isRecycleMode">
            <el-button
                type="primary"
                :icon="Plus"
                @click="handleCreateArticle"
            >
              撰写新文章
            </el-button>
            <el-button
                type="danger"
                plain
                :icon="Delete"
                :disabled="selectedIds.length === 0"
                :loading="batchOperating"
                @click="handleBatchDelete"
            >
              批量移入回收站{{ selectedIds.length > 0 ? ` (${selectedIds.length})` : '' }}
            </el-button>
          </template>
          <template v-else>
            <el-button
                type="success"
                :icon="RefreshLeft"
                :disabled="selectedIds.length === 0"
                :loading="batchOperating"
                @click="handleBatchRestore"
            >
              批量恢复{{ selectedIds.length > 0 ? ` (${selectedIds.length})` : '' }}
            </el-button>
            <el-button
                type="danger"
                :icon="Delete"
                :disabled="selectedIds.length === 0"
                :loading="batchOperating"
                @click="handleBatchPurge"
            >
              批量彻底清除{{ selectedIds.length > 0 ? ` (${selectedIds.length})` : '' }}
            </el-button>
          </template>
        </div>
        <div class="right-btn-group">
          <el-button :icon="Refresh" circle @click="fetchArticleList" />
        </div>
      </div>

      <!-- 数据展示表格 -->
      <el-table
          ref="tableRef"
          v-loading="loading"
          :data="articleList"
          style="width: 100%"
          border
          stripe
          @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="50" align="center" />
        <el-table-column label="序号" type="index" width="70" align="center" />
        <el-table-column label="文章ID" prop="id" width="80" align="center" />
<!--        <el-table-column label="序号" type="index" width="70" align="center" />-->
        <!-- 文章封面列（动态从相对路径解析为绝对可渲染路径） -->
        <el-table-column label="文章封面" width="140" align="center">
          <template #default="{ row }">
            <el-image
                v-if="row.coverUrl"
                :src="getAbsoluteUrl(row.coverUrl)"
                :preview-src-list="[getAbsoluteUrl(row.coverUrl)]"
                preview-teleported
                fit="cover"
                class="table-cover-preview"
            />
            <span v-else class="text-placeholder">无封面</span>
          </template>
        </el-table-column>

        <el-table-column label="文章标题" prop="title" :show-overflow-tooltip="true" min-width="180">
          <template #default="{ row }">
            <span class="article-title-click" @click="handleViewDetail(row)">{{ row.title }}</span>
          </template>
        </el-table-column>

        <el-table-column label="文章分类" prop="categoryName" width="130" align="center">
          <template #default="{ row }">
            <el-tag type="info" effect="plain">{{ row.categoryName || '未分类' }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="内容摘要" prop="summary" :show-overflow-tooltip="true" />

        <el-table-column label="作者" prop="authorName" width="120" align="center">
          <template #default="{ row }">
            <el-tag size="small">{{ row.authorName || '系统管理员' }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="置顶" prop="isTop" width="90" align="center">
          <template #default="{ row }">
            <el-switch
                v-if="!isRecycleMode"
                v-model="row.isTop"
                :active-value="1"
                :inactive-value="0"
                :loading="topLoadingId === row.id"
                :before-change="() => handleTopChange(row)"
            />
            <el-tag v-else size="small" :type="row.isTop === 1 ? 'warning' : 'info'" effect="plain">
              {{ row.isTop === 1 ? '已置顶' : '未置顶' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="发布状态" prop="status" width="120" align="center">
          <template #default="{ row }">
            <el-switch
                v-if="!isRecycleMode"
                v-model="row.status"
                :active-value="1"
                :inactive-value="0"
                inline-prompt
                active-text="发布"
                inactive-text="草稿"
                :loading="statusLoadingId === row.id"
                :before-change="() => handleStatusChange(row)"
            />
            <el-tag v-else size="small" :type="row.status === 1 ? 'success' : 'info'" effect="plain">
              {{ row.status === 1 ? '已发布' : '草稿' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="最后修改时间" prop="updateTime" width="170" align="center" />

        <!-- 动作操作栏 -->
        <el-table-column label="操作" :width="isRecycleMode ? 210 : 200" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="{ row }">
            <el-button type="primary" link :icon="View" @click="handleViewDetail(row)">
              预览
            </el-button>
            <template v-if="!isRecycleMode">
              <el-button type="warning" link :icon="Edit" @click="handleEditArticle(row)">
                编辑
              </el-button>
              <el-button type="danger" link :icon="Delete" @click="handleDeleteArticle(row)">
                移入回收站
              </el-button>
            </template>
            <template v-else>
              <el-button type="success" link :icon="RefreshLeft" @click="handleRestoreArticle(row)">
                恢复
              </el-button>
              <el-button type="danger" link :icon="Delete" @click="handlePurgeArticle(row)">
                彻底清除
              </el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页控制栏 -->
      <div class="pagination-container">
        <el-pagination
            v-model:current-page="queryParams.current"
            v-model:page-size="queryParams.size"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            :total="total"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 文章正文云端渲染预览（Drawer 抽屉式设计） -->
    <el-drawer
        v-model="drawerVisible"
        size="800px"
        direction="rtl"
        destroy-on-close
    >
      <template #header>
        <div class="drawer-header-bar">
          <span class="drawer-header-title">文章云端正文预览</span>
          <div class="drawer-header-actions">
            <el-button
                v-if="activeArticle.id"
                size="small"
                :icon="Download"
                :disabled="drawerLoading || !previewLoaded"
                @click="handleExportMarkdown"
            >
              导出 .md
            </el-button>
            <el-button
                v-if="activeArticle.id && !isRecycleMode"
                type="primary"
                size="small"
                :icon="Edit"
                @click="handleEditFromPreview"
            >
              编辑此文章
            </el-button>
            <el-button
                v-if="activeArticle.id && isRecycleMode"
                type="success"
                size="small"
                :icon="RefreshLeft"
                @click="handleRestoreFromPreview"
            >
              恢复此文章
            </el-button>
          </div>
        </div>
      </template>
      <div v-loading="drawerLoading" class="preview-drawer-content">
        <div class="preview-header">
          <h1 class="preview-title">{{ activeArticle.title }}</h1>
          <div class="preview-meta">
            <span>分类：<el-tag size="small" type="success" effect="plain">{{ activeArticle.categoryName }}</el-tag></span>
            <span class="meta-divider">|</span>
            <span>作者：{{ activeArticle.authorName || '系统管理员' }}</span>
            <span class="meta-divider">|</span>
            <span>更新时间：{{ activeArticle.updateTime }}</span>
          </div>
        </div>

        <el-divider />

        <!-- 🎯 预览核心：使用 MdPreview 无缝渲染从云端读取并复水补全后的明文 Markdown -->
        <div class="preview-body">
          <md-preview
              :model-value="previewMarkdownContent"
              :theme="editorTheme"
          />
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, RefreshLeft, Plus, Edit, Delete, View, Download } from '@element-plus/icons-vue'

// 🎯 导入 md-editor-v3 的预览专用小巧组件 MdPreview
import { MdPreview } from 'md-editor-v3'
import 'md-editor-v3/lib/preview.css'

// 导入后端接口
import {
  getArticleListAPI,
  getCategoryListAPI,
  deleteArticleAPI,
  batchDeleteArticlesAPI,
  restoreArticleAPI,
  batchRestoreArticlesAPI,
  purgeArticleAPI,
  batchPurgeArticlesAPI,
  updateArticleStatusAPI,
  updateArticleTopAPI
} from '@/api/article'
import { useDevice } from '@/composables/useDevice'
import { useAppStore } from '@/store/app'
import { useTodoStore } from '@/store/todo'
import { getOssHost, getAbsoluteUrl, transformContentToAbsolute } from '@/utils/oss'

const router = useRouter()
const route = useRoute()
const appStore = useAppStore()
const todoStore = useTodoStore()
const { isMobile } = useDevice()
const queryFormRef = ref(null)
const tableRef = ref(null)

// 视图模式：normal(正常文章 isDeleted=0) | recycle(回收站 isDeleted=1)
const activeViewTab = ref('normal')
const isRecycleMode = computed(() => activeViewTab.value === 'recycle')

// 响应式状态控制
const loading = ref(false)
const drawerLoading = ref(false)
const batchOperating = ref(false)
const statusLoadingId = ref(null)
const topLoadingId = ref(null)
const selectedIds = ref([])
const articleList = ref([])
const total = ref(0)
const categoryList = ref([])
const ossHost = ref('')

// 预览控制
const drawerVisible = ref(false)
const activeArticle = ref({})
const previewMarkdownContent = ref('')
const previewLoaded = ref(false)

// 查询参数封装 (继承自 BasePageParam)
const queryParams = reactive({
  current: 1,
  size: 10,
  title: '',
  categoryId: null,
  status: null,
  isDeleted: 0
})

// 响应式跟随全局暗黑模式
const editorTheme = computed(() => (appStore.isDark ? 'dark' : 'light'))

// ================== 🎯 列表业务处理 ==================

// 获取文章分页数据
const fetchArticleList = async () => {
  loading.value = true
  try {
    const res = await getArticleListAPI(queryParams)
    articleList.value = (res.records || []).map((item) => ({
      ...item,
      isTop: Number(item.isTop) === 1 || item.isTop === true ? 1 : 0,
      status: Number(item.status) === 1 || item.status === true ? 1 : 0
    }))
    total.value = res.total || 0
  } catch (error) {
    console.error('获取文章列表失败', error)
  } finally {
    loading.value = false
  }
}

// 切换正常文章 / 回收站视图
const handleViewTabChange = (tabName) => {
  queryParams.isDeleted = tabName === 'recycle' ? 1 : 0
  queryParams.current = 1
  selectedIds.value = []
  tableRef.value?.clearSelection()
  fetchArticleList()
}

// 检索查询
const handleQuery = () => {
  queryParams.current = 1
  fetchArticleList()
}

// 重置查询条件
const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  queryParams.current = 1
  fetchArticleList()
}

// 每页展现数变化
const handleSizeChange = (val) => {
  queryParams.size = val
  queryParams.current = 1
  fetchArticleList()
}

// 页数变化
const handleCurrentChange = (val) => {
  queryParams.current = val
  fetchArticleList()
}

// 撰写新文章
const handleCreateArticle = () => {
  router.push('/article/create')
}

// 编辑旧文章
const handleEditArticle = (row) => {
  router.push({
    path: '/article/create',
    query: { id: row.id }
  })
}

// 从预览抽屉直接进入编辑页
const handleEditFromPreview = () => {
  if (!activeArticle.value?.id) return
  drawerVisible.value = false
  handleEditArticle(activeArticle.value)
}

// 从预览抽屉直接恢复回收站文章
const handleRestoreFromPreview = () => {
  if (!activeArticle.value?.id) return
  const target = { ...activeArticle.value }
  drawerVisible.value = false
  handleRestoreArticle(target)
}

// 导出当前预览文章为本地 .md 文件
const handleExportMarkdown = () => {
  if (!previewLoaded.value || !previewMarkdownContent.value) {
    ElMessage.warning('暂无可导出的正文内容')
    return
  }
  const safeTitle = (activeArticle.value?.title || `article_${activeArticle.value?.id || 'export'}`)
    .replace(/[\\/:*?"<>|]/g, '_')
  const blob = new Blob([previewMarkdownContent.value], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${safeTitle}.md`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  ElMessage.success(`已导出 ${safeTitle}.md`)
}

// 表格勾选变化
const handleSelectionChange = (selection) => {
  selectedIds.value = selection.map((item) => item.id)
}

// 批量移入回收站（软删除）
const handleBatchDelete = () => {
  if (selectedIds.value.length === 0) return
  const ids = [...selectedIds.value]
  ElMessageBox.confirm(
      `确定要将选中的 ${ids.length} 篇文章移入回收站吗？移入后可在回收站中随时恢复。`,
      '批量移入回收站确认',
      {
        confirmButtonText: '移入回收站',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    batchOperating.value = true
    try {
      await batchDeleteArticlesAPI(ids)
      ElMessage.success(`已将 ${ids.length} 篇文章移入回收站`)
      selectedIds.value = []
      if (articleList.value.length === ids.length && queryParams.current > 1) {
        queryParams.current--
      }
      await fetchArticleList()
    } catch (e) {
      console.error('批量移入回收站失败:', e)
    } finally {
      batchOperating.value = false
    }
  }).catch(() => {})
}

// 批量从回收站恢复
const handleBatchRestore = () => {
  if (selectedIds.value.length === 0) return
  const ids = [...selectedIds.value]
  ElMessageBox.confirm(
      `确定要恢复选中的 ${ids.length} 篇文章吗？原已发布文章将自动重建搜索索引。`,
      '批量恢复确认',
      {
        confirmButtonText: '确定恢复',
        cancelButtonText: '取消',
        type: 'info'
      }
  ).then(async () => {
    batchOperating.value = true
    try {
      await batchRestoreArticlesAPI(ids)
      ElMessage.success(`已成功恢复 ${ids.length} 篇文章`)
      selectedIds.value = []
      if (articleList.value.length === ids.length && queryParams.current > 1) {
        queryParams.current--
      }
      await fetchArticleList()
    } catch (e) {
      console.error('批量恢复文章失败:', e)
    } finally {
      batchOperating.value = false
    }
  }).catch(() => {})
}

// 批量彻底清除（物理删除，不可逆）
const handleBatchPurge = () => {
  if (selectedIds.value.length === 0) return
  const ids = [...selectedIds.value]
  ElMessageBox.confirm(
      `高危操作：确定要彻底清除选中的 ${ids.length} 篇文章吗？清除后数据无法恢复！`,
      '批量彻底清除确认',
      {
        confirmButtonText: '彻底清除',
        cancelButtonText: '取消',
        type: 'error'
      }
  ).then(async () => {
    batchOperating.value = true
    try {
      await batchPurgeArticlesAPI(ids)
      ElMessage.success(`已彻底清除 ${ids.length} 篇文章`)
      selectedIds.value = []
      if (articleList.value.length === ids.length && queryParams.current > 1) {
        queryParams.current--
      }
      await fetchArticleList()
    } catch (e) {
      console.error('批量彻底清除文章失败:', e)
    } finally {
      batchOperating.value = false
    }
  }).catch(() => {})
}

// 快捷切换发布/草稿状态（before-change 仅在用户主动点击时触发）
const handleStatusChange = async (row) => {
  const newStatus = row.status === 1 ? 0 : 1
  statusLoadingId.value = row.id
  try {
    await updateArticleStatusAPI(row.id, newStatus)
    ElMessage.success(newStatus === 1 ? `文章《${row.title}》已发布` : `文章《${row.title}》已转为草稿`)
    todoStore.fetchTodoSummary()
    return true
  } catch (e) {
    console.error('切换文章状态失败:', e)
    return false
  } finally {
    statusLoadingId.value = null
  }
}

// 快捷切换置顶状态（before-change 仅在用户主动点击时触发）
const handleTopChange = async (row) => {
  const newTop = row.isTop === 1 ? 0 : 1
  topLoadingId.value = row.id
  try {
    await updateArticleTopAPI(row.id, newTop)
    ElMessage.success(newTop === 1 ? `文章《${row.title}》已置顶` : `文章《${row.title}》已取消置顶`)
    return true
  } catch (e) {
    console.error('切换文章置顶失败:', e)
    return false
  } finally {
    topLoadingId.value = null
  }
}

// 单篇移入回收站（软删除）
const handleDeleteArticle = (row) => {
  ElMessageBox.confirm(
      `确定要将文章《${row.title}》移入回收站吗？移入后可在回收站中随时恢复。`,
      '移入回收站确认',
      {
        confirmButtonText: '移入回收站',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    try {
      await deleteArticleAPI(row.id)
      ElMessage.success('文章已移入回收站')
      if (articleList.value.length === 1 && queryParams.current > 1) {
        queryParams.current--
      }
      fetchArticleList()
    } catch (e) {
      console.error(e)
    }
  }).catch(() => {})
}

// 单篇从回收站恢复
const handleRestoreArticle = (row) => {
  ElMessageBox.confirm(
      `确定要恢复文章《${row.title}》吗？原已发布文章将自动重建搜索索引。`,
      '恢复文章确认',
      {
        confirmButtonText: '确定恢复',
        cancelButtonText: '取消',
        type: 'info'
      }
  ).then(async () => {
    try {
      await restoreArticleAPI(row.id)
      ElMessage.success(`文章《${row.title}》已成功恢复`)
      if (articleList.value.length === 1 && queryParams.current > 1) {
        queryParams.current--
      }
      fetchArticleList()
    } catch (e) {
      console.error('恢复文章失败:', e)
    }
  }).catch(() => {})
}

// 单篇彻底清除（物理删除，不可逆）
const handlePurgeArticle = (row) => {
  ElMessageBox.confirm(
      `高危操作：确定要彻底清除文章《${row.title}》吗？该操作不可撤销，数据将永久丢失！`,
      '彻底清除确认',
      {
        confirmButtonText: '彻底清除',
        cancelButtonText: '取消',
        type: 'error'
      }
  ).then(async () => {
    try {
      await purgeArticleAPI(row.id)
      ElMessage.success('文章已彻底清除')
      if (articleList.value.length === 1 && queryParams.current > 1) {
        queryParams.current--
      }
      fetchArticleList()
    } catch (e) {
      console.error('彻底清除文章失败:', e)
    }
  }).catch(() => {})
}

// 🎯 查看详细预览（在抽屉内发起 OSS 的 GET 请求解密明文 Markdown）
const handleViewDetail = async (row) => {
  activeArticle.value = { ...row }
  previewLoaded.value = false
  previewMarkdownContent.value = '正在从云端 OSS 解包并读取文章正文，请稍候...'
  drawerVisible.value = true
  drawerLoading.value = true

  try {
    const contentPath = row.content
    const isOssPath = contentPath && contentPath.endsWith('.md') && contentPath.includes('/texts/')

    if (isOssPath) {
      const response = await fetch(getAbsoluteUrl(contentPath, ossHost.value))
      if (response.ok) {
        const rawText = await response.text()
        previewMarkdownContentPoints(rawText)
        previewLoaded.value = true
      } else {
        throw new Error('下载失败')
      }
    } else {
      previewMarkdownContent.value = contentPath || '该文章暂无正文内容。'
      previewLoaded.value = Boolean(contentPath)
    }
  } catch (error) {
    console.error('正文下载反序列化失败:', error)
    previewLoaded.value = false
    previewMarkdownContent.value = `### 💥 正文载入异常\n\n正文由于云端存储连接中断或 CORS 跨域限制，无法加载。 \n\n文件路径: \`${row.content}\``
  } finally {
    drawerLoading.value = false
  }
}

// 对预览内容进行绝对化转义提取
const previewMarkdownContentPoints = (rawText) => {
  previewMarkdownContent.value = transformContentToAbsolute(rawText)
}

const syncStatusFromQuery = () => {
  if (route.query.status !== undefined && route.query.status !== '') {
    const parsed = Number(route.query.status)
    if (!Number.isNaN(parsed)) {
      activeViewTab.value = 'normal'
      queryParams.isDeleted = 0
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
      fetchArticleList()
    }
  }
)

// 初始化生命周期（并行拉取配置、分类与首屏列表）
onMounted(async () => {
  syncStatusFromQuery()
  loading.value = true
  try {
    const [host, categories] = await Promise.all([
      getOssHost(),
      getCategoryListAPI(),
      fetchArticleList()
    ])
    ossHost.value = host
    categoryList.value = categories || []
  } catch (e) {
    console.error('初始化列表失败:', e)
    ElMessage.error('加载系统配置失败')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.article-list-container {
  padding: 5px;
}

.filter-card, .table-card {
  border-radius: 4px;
}

.article-view-tabs {
  margin-bottom: 12px;
}

:deep(.article-view-tabs .el-tabs__header) {
  margin-bottom: 0;
}

.recycle-alert {
  margin-bottom: 14px;
}

.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.table-cover-preview {
  width: 100px;
  height: 60px;
  border-radius: 4px;
  border: 1px solid var(--el-border-color-lighter);
  display: block;
  margin: 0 auto;
}

.article-title-click {
  cursor: pointer;
  font-weight: 500;
  color: var(--el-color-primary);
  transition: color 0.2s;
}

.article-title-click:hover {
  text-decoration: underline;
}

.text-placeholder {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 15px;
}

/* 抽屉预览样式 */
.drawer-header-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding-right: 12px;
}

.drawer-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.drawer-header-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.preview-drawer-content {
  padding: 10px 20px;
}

.preview-header {
  margin-bottom: 15px;
}

.preview-title {
  margin: 0 0 15px 0;
  font-size: 24px;
  font-weight: bold;
  color: var(--el-text-color-primary);
  line-height: 1.3;
}

.preview-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.meta-divider {
  color: var(--el-border-color-lighter);
}

.preview-body {
  margin-top: 10px;
}
</style>