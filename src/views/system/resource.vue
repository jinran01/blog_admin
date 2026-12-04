<template>
  <div class="resource-manager-container">
    <!-- 顶部检索过滤区域 -->
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef" class="filter-form" @submit.prevent>
        <el-form-item label="素材类型" prop="bizType">
          <el-select v-model="queryParams.bizType" placeholder="全部类型" clearable style="width: 150px" @change="handleQuery">
            <el-option label="图片素材" value="image" />
            <el-option label="Markdown 文本" value="text" />
          </el-select>
        </el-form-item>

        <el-form-item label="文件名称" prop="keyword">
          <el-input
              v-model="queryParams.keyword"
              placeholder="请输入原始文件名关键词"
              clearable
              style="width: 240px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" class="action-btn" @click="handleQuery">检索</el-button>
          <el-button :icon="Refresh" class="action-btn" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 工具栏与素材展示区 -->
    <el-card class="table-card" shadow="never" style="margin-top: 16px">
      <div class="table-toolbar">
        <div class="left-btn-group">
          <input
              ref="uploadInputRef"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              style="display: none"
              @change="handleBatchUpload"
          />
          <el-button
              type="primary"
              :icon="Upload"
              :loading="uploading"
              class="publish-btn"
              @click="triggerUpload"
          >
            {{ uploading ? '上传中...' : '上传图片' }}
          </el-button>
          <el-button
              type="danger"
              plain
              :icon="Delete"
              :disabled="selectedIds.length === 0"
              :loading="deleting"
              @click="handleBatchDelete"
          >
            批量删除{{ selectedIds.length > 0 ? ` (${selectedIds.length})` : '' }}
          </el-button>
          <el-button
              type="info"
              plain
              :icon="RefreshRight"
              :loading="syncing"
              @click="handleSyncOss"
          >
            同步历史文件
          </el-button>
          <el-button
              type="warning"
              plain
              :icon="Brush"
              @click="openOrphanDrawer"
          >
            扫描孤儿素材
          </el-button>
        </div>

        <div class="right-btn-group">
          <el-checkbox
              v-if="viewMode === 'grid' && fileList.length > 0"
              :model-value="isAllPageSelected"
              :indeterminate="isIndeterminate"
              @change="handleToggleSelectAll"
          >
            全选本页
          </el-checkbox>
          <el-radio-group v-model="viewMode" size="small">
            <el-radio-button value="grid">
              <el-icon><Grid /></el-icon>
            </el-radio-button>
            <el-radio-button value="list">
              <el-icon><List /></el-icon>
            </el-radio-button>
          </el-radio-group>
          <el-tooltip content="刷新列表" placement="top">
            <el-button :icon="Refresh" circle :loading="loading" @click="fetchFilePage" />
          </el-tooltip>
        </div>
      </div>

      <!-- 网格卡片视图 -->
      <div v-if="viewMode === 'grid'" v-loading="loading" class="resource-grid-wrapper">
        <el-empty v-if="!loading && fileList.length === 0" description="暂无素材文件，可点击「上传图片」或「同步历史文件」" />
        <div v-else class="resource-grid">
          <div
              v-for="item in fileList"
              :key="item.id"
              class="resource-card"
              :class="{ 'is-selected': selectedIds.includes(item.id) }"
          >
            <!-- 顶部勾选与类型角标 -->
            <div class="card-top-bar">
              <el-checkbox
                  :model-value="selectedIds.includes(item.id)"
                  @change="(checked) => toggleSelectItem(item.id, checked)"
              />
              <el-tag size="small" :type="isImageFile(item) ? 'success' : 'info'" effect="light">
                {{ isImageFile(item) ? '图片' : '文本' }}
              </el-tag>
            </div>

            <!-- 媒体预览区 -->
            <div class="media-preview-box">
              <el-image
                  v-if="isImageFile(item)"
                  :src="getThumbUrl(item)"
                  :preview-src-list="imagePreviewList"
                  :initial-index="getImagePreviewIndex(item)"
                  preview-teleported
                  fit="cover"
                  lazy
                  class="media-thumb"
              >
                <template #error>
                  <div class="media-fallback">
                    <el-icon><Picture /></el-icon>
                    <span>加载失败</span>
                  </div>
                </template>
              </el-image>
              <div v-else class="media-text-placeholder" @click="openFileUrl(item)">
                <el-icon class="doc-icon"><Document /></el-icon>
                <span class="doc-ext">{{ getFileExt(item.originalName || item.fileKey) }}</span>
              </div>
            </div>

            <!-- 文件信息 -->
            <div class="card-meta">
              <div class="file-name" :title="item.originalName">{{ item.originalName || item.fileKey }}</div>
              <div class="file-sub">
                <span>{{ formatFileSize(item.fileSize) }}</span>
                <span>{{ formatShortDate(item.createTime) }}</span>
              </div>
            </div>

            <!-- 底部快捷动作 -->
            <div class="card-actions">
              <el-tooltip content="复制完整 URL" placement="top">
                <el-button type="primary" link size="small" :icon="Link" @click="copyText(getFullUrl(item), '图片 URL')">
                  URL
                </el-button>
              </el-tooltip>
              <el-tooltip :content="isImageFile(item) ? '复制 Markdown 图片语法' : '复制相对路径 Key'" placement="top">
                <el-button
                    type="success"
                    link
                    size="small"
                    :icon="CopyDocument"
                    @click="isImageFile(item)
                      ? copyText(`![${item.originalName || 'image'}](${getFullUrl(item)})`, 'Markdown 语法')
                      : copyText(item.fileKey, '相对路径')"
                >
                  {{ isImageFile(item) ? 'MD' : 'Key' }}
                </el-button>
              </el-tooltip>
              <el-button type="danger" link size="small" :icon="Delete" @click="handleSingleDelete(item)">
                删除
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 表格列表视图 -->
      <el-table
          v-else
          ref="tableRef"
          v-loading="loading"
          :data="fileList"
          row-key="id"
          style="width: 100%"
          border
          stripe
          @selection-change="handleTableSelectionChange"
      >
        <el-table-column type="selection" width="50" align="center" />
        <el-table-column label="预览" width="90" align="center">
          <template #default="{ row }">
            <el-image
                v-if="isImageFile(row)"
                :src="getThumbUrl(row)"
                :preview-src-list="imagePreviewList"
                :initial-index="getImagePreviewIndex(row)"
                preview-teleported
                fit="cover"
                class="table-thumb"
            />
            <el-icon v-else class="table-doc-icon"><Document /></el-icon>
          </template>
        </el-table-column>
        <el-table-column label="原始文件名" prop="originalName" min-width="180" show-overflow-tooltip />
        <el-table-column label="类型" prop="bizType" width="90" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="isImageFile(row) ? 'success' : 'info'">
              {{ isImageFile(row) ? '图片' : '文本' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="大小" prop="fileSize" width="100" align="center">
          <template #default="{ row }">
            {{ formatFileSize(row.fileSize) }}
          </template>
        </el-table-column>
        <el-table-column label="OSS 相对路径" prop="fileKey" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="code-text">{{ row.fileKey }}</span>
          </template>
        </el-table-column>
        <el-table-column label="上传时间" prop="createTime" width="170" align="center" />
        <el-table-column label="操作" width="220" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="{ row }">
            <el-button type="primary" link :icon="Link" @click="copyText(getFullUrl(row), '完整 URL')">
              复制URL
            </el-button>
            <el-button
                v-if="isImageFile(row)"
                type="success"
                link
                :icon="CopyDocument"
                @click="copyText(`![${row.originalName || 'image'}](${getFullUrl(row)})`, 'Markdown 语法')"
            >
              MD
            </el-button>
            <el-button type="danger" link :icon="Delete" @click="handleSingleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页栏 -->
      <div class="pagination-container">
        <el-pagination
            v-model:current-page="queryParams.current"
            v-model:page-size="queryParams.size"
            :page-sizes="[12, 24, 48, 96]"
            layout="total, sizes, prev, pager, next, jumper"
            :total="total"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 孤儿素材扫描与清理抽屉 -->
    <el-drawer
        v-model="orphanDrawerVisible"
        title="孤儿素材扫描与清理"
        size="780px"
        direction="rtl"
        destroy-on-close
    >
      <div v-loading="orphanScanning" element-loading-text="正在扫描全库引用与文章正文，请稍候..." class="orphan-drawer-body">
        <!-- 扫描范围控制栏 -->
        <div class="orphan-toolbar">
          <div class="orphan-scope">
            <span class="scope-label">扫描范围：</span>
            <el-radio-group v-model="orphanBizType" size="small" @change="runOrphanScan">
              <el-radio-button value="">全部</el-radio-button>
              <el-radio-button value="image">仅图片</el-radio-button>
              <el-radio-button value="text">仅文本</el-radio-button>
            </el-radio-group>
          </div>
          <el-button
              type="primary"
              plain
              size="small"
              :icon="Refresh"
              :loading="orphanScanning"
              @click="runOrphanScan"
          >
            重新扫描
          </el-button>
        </div>

        <!-- 正文拉取异常告警 -->
        <el-alert
            v-if="orphanResult.warning || orphanResult.failedMarkdownCount > 0"
            type="warning"
            show-icon
            :closable="false"
            class="orphan-warning-alert"
            :title="orphanResult.warning || `有 ${orphanResult.failedMarkdownCount} 篇文章正文拉取失败，其内嵌插图可能无法识别，请谨慎核对后再删除！`"
        />

        <!-- 扫描汇总指标 -->
        <div class="orphan-stats">
          <div class="stat-box">
            <span class="stat-label">已扫描素材</span>
            <span class="stat-value">{{ orphanResult.totalScanned }}</span>
          </div>
          <div class="stat-box is-warning">
            <span class="stat-label">孤儿素材数</span>
            <span class="stat-value">{{ orphanResult.orphanCount }}</span>
          </div>
          <div class="stat-box is-primary">
            <span class="stat-label">可释放空间</span>
            <span class="stat-value">{{ formatFileSize(orphanResult.totalOrphanSize) }}</span>
          </div>
        </div>

        <!-- 孤儿素材明细表 -->
        <el-empty
            v-if="!orphanScanning && orphanResult.orphans.length === 0"
            description="太棒了！当前未发现未被引用的孤儿素材"
        />
        <el-table
            v-else
            ref="orphanTableRef"
            :data="orphanResult.orphans"
            row-key="id"
            border
            stripe
            max-height="calc(100vh - 360px)"
            @selection-change="handleOrphanSelectionChange"
        >
          <el-table-column type="selection" width="48" align="center" />
          <el-table-column label="预览" width="76" align="center">
            <template #default="{ row }">
              <el-image
                  v-if="isImageFile(row)"
                  :src="getThumbUrl(row)"
                  :preview-src-list="orphanImagePreviewList"
                  :initial-index="getOrphanImagePreviewIndex(row)"
                  preview-teleported
                  fit="cover"
                  class="orphan-thumb"
              />
              <el-icon v-else class="table-doc-icon"><Document /></el-icon>
            </template>
          </el-table-column>
          <el-table-column label="文件名" prop="originalName" min-width="150" show-overflow-tooltip />
          <el-table-column label="类型" width="76" align="center">
            <template #default="{ row }">
              <el-tag size="small" :type="isImageFile(row) ? 'success' : 'info'">
                {{ isImageFile(row) ? '图片' : '文本' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="大小" width="90" align="center">
            <template #default="{ row }">
              {{ formatFileSize(row.fileSize) }}
            </template>
          </el-table-column>
          <el-table-column label="上传时间" prop="createTime" width="155" align="center" />
          <el-table-column label="操作" width="76" align="center">
            <template #default="{ row }">
              <el-button type="primary" link size="small" @click="copyText(getFullUrl(row), '素材 URL')">
                复制
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <template #footer>
        <div class="orphan-footer">
          <span class="orphan-selected-summary">
            已选 <strong>{{ selectedOrphanRows.length }}</strong> 项，预计释放
            <strong>{{ formatFileSize(selectedOrphanSize) }}</strong>
          </span>
          <div class="orphan-footer-btns">
            <el-button @click="orphanDrawerVisible = false">关闭</el-button>
            <el-button
                type="danger"
                :icon="Delete"
                :disabled="selectedOrphanRows.length === 0"
                :loading="orphanDeleting"
                @click="handleCleanSelectedOrphans"
            >
              清理选中孤儿 ({{ selectedOrphanRows.length }})
            </el-button>
          </div>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Search, Refresh, Upload, Delete, RefreshRight, Grid, List,
  Picture, Document, Link, CopyDocument, Brush
} from '@element-plus/icons-vue'
import {
  getOssFilePageAPI,
  deleteOssFilesAPI,
  syncOssFilesAPI,
  scanOrphanOssFilesAPI
} from '@/api/oss'
import { getOssHost, getAbsoluteUrl, uploadToOSS } from '@/utils/oss'
import { useDevice } from '@/composables/useDevice'

const { isMobile } = useDevice()

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_UPLOAD_SIZE_MB = 5

const queryFormRef = ref(null)
const uploadInputRef = ref(null)
const tableRef = ref(null)

const loading = ref(false)
const uploading = ref(false)
const deleting = ref(false)
const syncing = ref(false)
const viewMode = ref('grid')

const fileList = ref([])
const total = ref(0)
const selectedIds = ref([])

// 孤儿素材扫描抽屉状态
const orphanDrawerVisible = ref(false)
const orphanScanning = ref(false)
const orphanDeleting = ref(false)
const orphanBizType = ref('')
const orphanTableRef = ref(null)
const selectedOrphanRows = ref([])
const orphanResult = reactive({
  totalScanned: 0,
  orphanCount: 0,
  totalOrphanSize: 0,
  failedMarkdownCount: 0,
  warning: null,
  orphans: []
})

const queryParams = reactive({
  current: 1,
  size: 24,
  bizType: '',
  keyword: ''
})

// 判断是否为图片素材
const isImageFile = (item) => {
  if (!item) return false
  if (item.bizType === 'image') return true
  if (item.contentType && item.contentType.startsWith('image/')) return true
  return /\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i.test(item.fileKey || item.originalName || '')
}

const getFullUrl = (item) => item?.fileUrl || getAbsoluteUrl(item?.fileKey)

// 缩略图使用阿里云 OSS 图片处理参数大幅节省带宽，放大预览时展示原图
const getThumbUrl = (item) => {
  const url = getFullUrl(item)
  if (!url || url.startsWith('data:') || url.includes('x-oss-process=')) return url
  if (/\.svg$/i.test(url)) return url
  return `${url}?x-oss-process=image/resize,w_320,m_lfit`
}

const imageItems = computed(() => fileList.value.filter(isImageFile))
const imagePreviewList = computed(() => imageItems.value.map(getFullUrl))

const getImagePreviewIndex = (item) => {
  const idx = imageItems.value.findIndex((img) => img.id === item.id)
  return idx >= 0 ? idx : 0
}

const orphanImageItems = computed(() => orphanResult.orphans.filter(isImageFile))
const orphanImagePreviewList = computed(() => orphanImageItems.value.map(getFullUrl))
const getOrphanImagePreviewIndex = (item) => {
  const idx = orphanImageItems.value.findIndex((img) => img.id === item.id)
  return idx >= 0 ? idx : 0
}
const selectedOrphanSize = computed(() => {
  return selectedOrphanRows.value.reduce((sum, item) => sum + (Number(item.fileSize) || 0), 0)
})

const isAllPageSelected = computed(() => {
  return fileList.value.length > 0 && fileList.value.every((item) => selectedIds.value.includes(item.id))
})

const isIndeterminate = computed(() => {
  const count = fileList.value.filter((item) => selectedIds.value.includes(item.id)).length
  return count > 0 && count < fileList.value.length
})

const formatFileSize = (bytes) => {
  const num = Number(bytes) || 0
  if (num < 1024) return `${num} B`
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`
  return `${(num / 1024 / 1024).toFixed(2)} MB`
}

const formatShortDate = (timeStr) => {
  if (!timeStr) return '-'
  return String(timeStr).replace('T', ' ').substring(0, 10)
}

const getFileExt = (name = '') => {
  const idx = name.lastIndexOf('.')
  return idx !== -1 ? name.slice(idx).toUpperCase() : 'FILE'
}

// ================== 数据查询 ==================

const fetchFilePage = async () => {
  loading.value = true
  try {
    const params = {
      current: queryParams.current,
      size: queryParams.size,
      bizType: queryParams.bizType || undefined,
      keyword: queryParams.keyword.trim() || undefined
    }
    const res = await getOssFilePageAPI(params)
    fileList.value = res?.records || []
    total.value = res?.total || 0
    selectedIds.value = []
  } catch (error) {
    console.error('获取素材列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  queryParams.current = 1
  fetchFilePage()
}

const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  queryParams.bizType = ''
  queryParams.keyword = ''
  queryParams.current = 1
  fetchFilePage()
}

const handleSizeChange = (val) => {
  queryParams.size = val
  queryParams.current = 1
  fetchFilePage()
}

const handleCurrentChange = (val) => {
  queryParams.current = val
  fetchFilePage()
}

// ================== 选择控制 ==================

const toggleSelectItem = (id, checked) => {
  if (checked) {
    if (!selectedIds.value.includes(id)) {
      selectedIds.value.push(id)
    }
  } else {
    selectedIds.value = selectedIds.value.filter((item) => item !== id)
  }
}

const handleToggleSelectAll = (checked) => {
  selectedIds.value = checked ? fileList.value.map((item) => item.id) : []
}

const handleTableSelectionChange = (selection) => {
  selectedIds.value = selection.map((item) => item.id)
}

// ================== 批量上传（自动走 MD5 秒传 + 登记入库） ==================

const triggerUpload = () => {
  uploadInputRef.value?.click()
}

const handleBatchUpload = async (event) => {
  const input = event.target
  const files = Array.from(input?.files || [])
  if (files.length === 0) return
  input.value = ''

  const validFiles = files.filter((file) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      ElMessage.warning(`跳过不支持的格式：${file.name}`)
      return false
    }
    if (file.size / 1024 / 1024 > MAX_UPLOAD_SIZE_MB) {
      ElMessage.warning(`跳过超大图片（>${MAX_UPLOAD_SIZE_MB}MB）：${file.name}`)
      return false
    }
    return true
  })

  if (validFiles.length === 0) return

  uploading.value = true
  let successCount = 0
  let instantCount = 0

  try {
    // 使用 3 并发工作池批量上传，并等待入库登记完成，确保下方刷新列表能立刻看到新素材
    const CONCURRENCY = 3
    let cursor = 0
    const worker = async () => {
      while (cursor < validFiles.length) {
        const file = validFiles[cursor++]
        try {
          const result = await uploadToOSS(file, 'image', { awaitRecord: true })
          successCount++
          if (result.instant) instantCount++
        } catch (err) {
          console.error(`上传 ${file.name} 失败:`, err)
          ElMessage.error(`上传失败：${file.name}`)
        }
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(CONCURRENCY, validFiles.length) }, () => worker())
    )

    if (successCount > 0) {
      const msg = instantCount > 0
        ? `成功处理 ${successCount} 张图片（其中 ${instantCount} 张命中 MD5 秒传）`
        : `成功上传 ${successCount} 张图片`
      ElMessage.success(msg)
      queryParams.current = 1
      await fetchFilePage()
    }
  } finally {
    uploading.value = false
  }
}

// ================== 删除与历史同步 ==================

const handleSingleDelete = (item) => {
  ElMessageBox.confirm(
      `确定要永久删除素材「${item.originalName || item.fileKey}」吗？若该素材正被文章或头像引用，系统将自动拦截。`,
      '删除素材确认',
      {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    deleting.value = true
    try {
      await deleteOssFilesAPI([item.id])
      ElMessage.success('素材已删除')
      if (fileList.value.length === 1 && queryParams.current > 1) {
        queryParams.current--
      }
      await fetchFilePage()
    } catch (error) {
      console.error('删除素材失败:', error)
    } finally {
      deleting.value = false
    }
  }).catch(() => {})
}

const handleBatchDelete = () => {
  const ids = [...selectedIds.value]
  if (ids.length === 0) return

  ElMessageBox.confirm(
      `确定要永久删除选中的 ${ids.length} 个素材吗？该操作将同步清理阿里云 OSS 云端文件，不可撤销。`,
      '批量删除素材确认',
      {
        confirmButtonText: '确定批量删除',
        cancelButtonText: '取消',
        type: 'error'
      }
  ).then(async () => {
    deleting.value = true
    try {
      await deleteOssFilesAPI(ids)
      ElMessage.success(`已成功删除 ${ids.length} 个素材`)
      selectedIds.value = []
      if (fileList.value.length === ids.length && queryParams.current > 1) {
        queryParams.current--
      }
      await fetchFilePage()
    } catch (error) {
      console.error('批量删除素材失败:', error)
    } finally {
      deleting.value = false
    }
  }).catch(() => {})
}

const handleSyncOss = () => {
  ElMessageBox.confirm(
      '将扫描阿里云 OSS 存量目录（图片与文本），自动补录尚未登记的历史文件，已存在的记录将自动跳过。是否继续？',
      '同步 OSS 历史文件',
      {
        confirmButtonText: '开始同步',
        cancelButtonText: '取消',
        type: 'info'
      }
  ).then(async () => {
    syncing.value = true
    try {
      const res = await syncOssFilesAPI()
      const synced = res?.syncedCount ?? 0
      const skipped = res?.skippedCount ?? 0
      ElMessage.success(`同步完成：新增 ${synced} 条记录，跳过已存在 ${skipped} 条`)
      queryParams.current = 1
      await fetchFilePage()
    } catch (error) {
      console.error('同步 OSS 历史文件失败:', error)
    } finally {
      syncing.value = false
    }
  }).catch(() => {})
}

// ================== 孤儿素材扫描与清理 ==================

const openOrphanDrawer = () => {
  orphanDrawerVisible.value = true
  runOrphanScan()
}

const runOrphanScan = async () => {
  orphanScanning.value = true
  selectedOrphanRows.value = []
  try {
    const res = await scanOrphanOssFilesAPI(orphanBizType.value)
    orphanResult.totalScanned = res?.totalScanned ?? 0
    orphanResult.orphanCount = res?.orphanCount ?? 0
    orphanResult.totalOrphanSize = res?.totalOrphanSize ?? 0
    orphanResult.failedMarkdownCount = res?.failedMarkdownCount ?? 0
    orphanResult.warning = res?.warning || null
    orphanResult.orphans = res?.orphans || []
  } catch (error) {
    console.error('扫描孤儿素材失败:', error)
  } finally {
    orphanScanning.value = false
  }
}

const handleOrphanSelectionChange = (selection) => {
  selectedOrphanRows.value = selection
}

const handleCleanSelectedOrphans = () => {
  const ids = selectedOrphanRows.value.map((item) => item.id)
  if (ids.length === 0) return

  const sizeText = formatFileSize(selectedOrphanSize.value)
  ElMessageBox.confirm(
      `确定要永久清理选中的 ${ids.length} 个孤儿素材（约 ${sizeText}）吗？将同步删除数据库记录与阿里云 OSS 云端文件，不可撤销。`,
      '清理孤儿素材确认',
      {
        confirmButtonText: '确定清理',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    orphanDeleting.value = true
    try {
      await deleteOssFilesAPI(ids)
      ElMessage.success(`成功清理 ${ids.length} 个孤儿素材，释放空间约 ${sizeText}`)
      const idSet = new Set(ids)
      orphanResult.orphans = orphanResult.orphans.filter((item) => !idSet.has(item.id))
      orphanResult.orphanCount = orphanResult.orphans.length
      orphanResult.totalOrphanSize = orphanResult.orphans.reduce(
        (sum, item) => sum + (Number(item.fileSize) || 0),
        0
      )
      selectedOrphanRows.value = []
      await fetchFilePage()
    } catch (error) {
      console.error('清理孤儿素材失败:', error)
    } finally {
      orphanDeleting.value = false
    }
  }).catch(() => {})
}

// ================== 快捷复制与打开 ==================

const copyText = async (text, label) => {
  if (!text) {
    ElMessage.warning(`暂无可复制的${label}`)
    return
  }
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success(`已复制${label}`)
  } catch {
    ElMessage.error('复制失败，请检查浏览器剪贴板权限')
  }
}

const openFileUrl = (item) => {
  const url = getFullUrl(item)
  if (url) {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}

onMounted(async () => {
  try {
    await getOssHost()
  } catch {
    // 忽略初始化 host 失败，列表接口通常已返回完整 fileUrl
  }
  fetchFilePage()
})
</script>

<style scoped>
.resource-manager-container {
  padding: 5px;
}

.filter-card,
.table-card {
  border-radius: 8px;
  border: 1px solid var(--el-border-color-light);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.015);
}

.table-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.left-btn-group,
.right-btn-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.action-btn {
  border-radius: 6px;
  font-weight: 500;
}

.publish-btn {
  border-radius: 6px;
  font-weight: 600;
}

/* 网格卡片布局 */
.resource-grid-wrapper {
  min-height: 240px;
}

.resource-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}

.resource-card {
  position: relative;
  display: flex;
  flex-direction: column;
  border-radius: 10px;
  border: 1px solid var(--el-border-color-light);
  background-color: var(--el-bg-color-overlay);
  overflow: hidden;
  transition: all 0.2s ease;
}

.resource-card:hover {
  border-color: var(--el-color-primary-light-5);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.06);
  transform: translateY(-2px);
}

.resource-card.is-selected {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 2px var(--el-color-primary-light-8);
}

.card-top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  border-bottom: 1px solid var(--el-border-color-extra-light);
}

.media-preview-box {
  width: 100%;
  height: 140px;
  background-color: var(--el-fill-color-light);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.media-thumb {
  width: 100%;
  height: 100%;
  display: block;
}

.media-fallback,
.media-text-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  height: 100%;
  color: var(--el-text-color-secondary);
}

.media-text-placeholder {
  cursor: pointer;
}

.media-text-placeholder:hover {
  color: var(--el-color-primary);
}

.doc-icon {
  font-size: 36px;
}

.doc-ext {
  font-size: 12px;
  font-weight: 600;
  font-family: monospace;
}

.card-meta {
  padding: 10px 10px 6px;
}

.file-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-bottom: 4px;
}

.file-sub {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  font-family: monospace;
}

.card-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  border-top: 1px solid var(--el-border-color-extra-light);
  background-color: var(--el-fill-color-blank);
}

/* 列表视图样式 */
.table-thumb {
  width: 56px;
  height: 40px;
  border-radius: 4px;
  display: block;
  margin: 0 auto;
}

.table-doc-icon {
  font-size: 24px;
  color: var(--el-text-color-secondary);
}

.code-text {
  font-family: monospace;
  font-size: 12px;
  color: var(--el-text-color-regular);
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

/* 孤儿素材抽屉样式 */
.orphan-drawer-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 240px;
}

.orphan-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.orphan-scope {
  display: flex;
  align-items: center;
  gap: 8px;
}

.scope-label {
  font-size: 13px;
  color: var(--el-text-color-regular);
}

.orphan-warning-alert {
  border-radius: 8px;
}

.orphan-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.stat-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 14px;
  border-radius: 8px;
  background-color: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
}

.stat-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  font-family: monospace;
}

.stat-box.is-warning .stat-value {
  color: var(--el-color-warning);
}

.stat-box.is-primary .stat-value {
  color: var(--el-color-primary);
}

.orphan-thumb {
  width: 48px;
  height: 36px;
  border-radius: 4px;
  display: block;
  margin: 0 auto;
}

.orphan-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.orphan-selected-summary {
  font-size: 13px;
  color: var(--el-text-color-regular);
}

.orphan-footer-btns {
  display: flex;
  gap: 10px;
}

@media (max-width: 768px) {
  .resource-manager-container {
    padding: 0;
  }
  .resource-grid {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 10px;
  }
  .media-preview-box {
    height: 116px;
  }
  .orphan-stats {
    grid-template-columns: 1fr;
  }
}
</style>
