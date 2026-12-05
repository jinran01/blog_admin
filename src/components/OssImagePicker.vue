<template>
  <el-dialog
      v-model="visible"
      :title="title"
      width="860px"
      destroy-on-close
      append-to-body
      class="oss-image-picker-dialog"
  >
    <!-- 顶部搜索与快捷上传栏 -->
    <div class="picker-toolbar">
      <div class="toolbar-left">
        <el-input
            v-model="queryParams.keyword"
            placeholder="搜索图片名称或路径..."
            clearable
            style="width: 240px"
            :prefix-icon="Search"
            @keyup.enter="handleSearch"
            @clear="handleSearch"
        />
        <el-button type="primary" :icon="Search" @click="handleSearch">搜索</el-button>
        <el-button :icon="Refresh" circle :loading="loading" @click="fetchImages" />
      </div>

      <div class="toolbar-right">
        <input
            ref="uploadInputRef"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            :multiple="multiple"
            style="display: none"
            @change="handleQuickUpload"
        />
        <el-button type="success" plain :icon="Upload" :loading="uploading" @click="triggerUpload">
          {{ uploading ? '上传中...' : '快捷上传' }}
        </el-button>
      </div>
    </div>

    <!-- 图片网格区域 -->
    <div v-loading="loading" class="picker-grid-wrapper">
      <div v-if="imageList.length > 0" class="picker-grid">
        <div
            v-for="item in imageList"
            :key="item.id"
            class="picker-card"
            :class="{ 'is-selected': isSelected(item) }"
            @click="handleToggleSelect(item)"
            @dblclick="handleDoubleClick(item)"
        >
          <div class="picker-thumb">
            <img :src="getThumbUrl(item)" :alt="item.originalName || item.fileKey" loading="lazy" />
            <div v-if="isSelected(item)" class="selected-badge">
              <el-icon><Check /></el-icon>
            </div>
          </div>
          <div class="picker-meta">
            <span class="picker-name" :title="item.originalName || item.fileKey">
              {{ item.originalName || item.fileKey }}
            </span>
            <span class="picker-size">{{ formatFileSize(item.fileSize) }}</span>
          </div>
        </div>
      </div>

      <el-empty v-else description="素材库暂无匹配的图片，可点击右上角快捷上传" :image-size="90" />
    </div>

    <!-- 底部分页 -->
    <div v-if="total > 0" class="picker-pagination">
      <el-pagination
          v-model:current-page="queryParams.current"
          v-model:page-size="queryParams.size"
          :page-sizes="[12, 24, 48]"
          layout="total, prev, pager, next"
          :total="total"
          small
          @current-change="fetchImages"
      />
    </div>

    <template #footer>
      <div class="picker-footer">
        <span class="selected-tip">
          已选择 <strong>{{ selectedItems.length }}</strong> 张图片
          <span v-if="!multiple" class="tip-hint">（双击图片可直接选中）</span>
        </span>
        <div class="footer-btns">
          <el-button @click="visible = false">取 消</el-button>
          <el-button type="primary" :disabled="selectedItems.length === 0" @click="handleConfirm">
            确认选择
          </el-button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Refresh, Upload, Check } from '@element-plus/icons-vue'
import { getOssFilePageAPI } from '@/api/oss'
import { getOssHost, getAbsoluteUrl, uploadToOSS } from '@/utils/oss'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_UPLOAD_SIZE_MB = 5

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: '从素材库选择图片'
  },
  multiple: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'select'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const uploadInputRef = ref(null)
const loading = ref(false)
const uploading = ref(false)
const imageList = ref([])
const total = ref(0)
const selectedItems = ref([])

const queryParams = reactive({
  current: 1,
  size: 12,
  bizType: 'image',
  keyword: ''
})

const getFullUrl = (item) => item?.fileUrl || getAbsoluteUrl(item?.fileKey)

const getThumbUrl = (item) => {
  const url = getFullUrl(item)
  if (!url || url.startsWith('data:') || url.includes('x-oss-process=')) return url
  if (/\.svg$/i.test(url)) return url
  return `${url}?x-oss-process=image/resize,w_320,m_lfit`
}

const formatFileSize = (bytes) => {
  const num = Number(bytes) || 0
  if (num < 1024) return `${num} B`
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`
  return `${(num / 1024 / 1024).toFixed(2)} MB`
}

const isSelected = (item) => selectedItems.value.some((s) => s.id === item.id)

const handleToggleSelect = (item) => {
  if (!props.multiple) {
    selectedItems.value = isSelected(item) ? [] : [item]
    return
  }
  if (isSelected(item)) {
    selectedItems.value = selectedItems.value.filter((s) => s.id !== item.id)
  } else {
    selectedItems.value = [...selectedItems.value, item]
  }
}

const handleDoubleClick = (item) => {
  if (!props.multiple) {
    selectedItems.value = [item]
    handleConfirm()
  }
}

const fetchImages = async () => {
  loading.value = true
  try {
    await getOssHost().catch(() => {})
    const res = await getOssFilePageAPI({
      current: queryParams.current,
      size: queryParams.size,
      bizType: 'image',
      keyword: queryParams.keyword.trim() || undefined
    })
    imageList.value = res?.records || []
    total.value = res?.total || 0
  } catch (error) {
    console.error('加载素材库图片失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  queryParams.current = 1
  fetchImages()
}

const triggerUpload = () => {
  uploadInputRef.value?.click()
}

const handleQuickUpload = async (event) => {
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
  try {
    let successCount = 0
    for (const file of validFiles) {
      try {
        await uploadToOSS(file, 'image', { awaitRecord: true })
        successCount++
      } catch (err) {
        console.error(`上传 ${file.name} 失败:`, err)
        ElMessage.error(`上传失败：${file.name}`)
      }
    }
    if (successCount > 0) {
      ElMessage.success(`成功上传 ${successCount} 张图片`)
      queryParams.current = 1
      await fetchImages()
    }
  } finally {
    uploading.value = false
  }
}

const handleConfirm = () => {
  if (selectedItems.value.length === 0) return
  const payload = selectedItems.value.map((item) => ({
    id: item.id,
    key: item.fileKey,
    url: getFullUrl(item),
    name: item.originalName || item.fileKey
  }))
  emit('select', props.multiple ? payload : payload[0])
  visible.value = false
}

watch(visible, (open) => {
  if (open) {
    selectedItems.value = []
    queryParams.current = 1
    queryParams.keyword = ''
    fetchImages()
  }
})
</script>

<style scoped>
.picker-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
}

.toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.picker-grid-wrapper {
  min-height: 300px;
  max-height: 440px;
  overflow-y: auto;
  padding: 4px 2px;
}

.picker-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.picker-card {
  border: 1.5px solid var(--el-border-color-light);
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  background-color: var(--el-bg-color-overlay);
  transition: all 0.2s ease;
}

.picker-card:hover {
  border-color: var(--el-color-primary-light-5);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.picker-card.is-selected {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 2px var(--el-color-primary-light-7);
}

.picker-thumb {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  background-color: var(--el-fill-color-light);
  overflow: hidden;
}

.picker-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.selected-badge {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background-color: var(--el-color-primary);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  box-shadow: 0 2px 6px rgba(180, 83, 9, 0.35);
}

.picker-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  font-size: 12px;
}

.picker-name {
  flex: 1;
  min-width: 0;
  color: var(--el-text-color-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.picker-size {
  flex-shrink: 0;
  color: var(--el-text-color-placeholder);
  font-family: monospace;
  font-size: 11px;
}

.picker-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}

.picker-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.selected-tip {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.tip-hint {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

.footer-btns {
  display: flex;
  gap: 10px;
}

@media (max-width: 768px) {
  .picker-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
