<template>
  <div class="publish-container">
    <!-- 顶部状态与操作栏 -->
    <div class="publish-header">
      <div class="header-left">
        <el-button :icon="Back" circle class="nav-back-btn" @click="goBack" />
        <h3 class="page-title">{{ articleId ? '编辑文章' : '撰写新文章' }}</h3>
        <span class="draft-status" :class="{ 'is-saving': isSaving }">
          <el-icon v-if="isSaving" class="is-loading"><Loading /></el-icon>
          <el-icon v-else class="success-icon"><CircleCheck /></el-icon>
          {{ saveStatusText }}
        </span>
      </div>
      <div class="header-right">
        <input
            ref="mdFileInputRef"
            type="file"
            accept=".md,.markdown,text/markdown"
            style="display: none"
            @change="handleImportMdFile"
        />
        <el-button :icon="Picture" class="action-btn" @click="openImagePicker('content')">插入素材图</el-button>
        <el-button :icon="FolderOpened" class="action-btn" @click="triggerImportMd">导入 MD</el-button>
        <!-- 备份当前 Markdown 文本至 OSS 文本目录的按钮 -->
        <el-button :icon="Upload" :loading="backingUp" class="action-btn" @click="handleBackupText">备份文本</el-button>
        <el-button :icon="Document" :loading="isSaving" class="action-btn" title="快捷键 Ctrl+S 保存草稿" @click="handleSaveDraft">保存草稿</el-button>
        <el-button type="primary" :icon="Promotion" :loading="publishing" class="publish-btn" @click="handlePublish">
          {{ articleId ? '保存修改' : '发布文章' }}
        </el-button>
      </div>
    </div>

    <!-- 主体内容区域 -->
    <el-row :gutter="20" class="publish-content" v-loading="pageLoading">
      <!-- 左侧编辑器与核心表单 -->
      <el-col :xs="24" :lg="17" class="editor-main-col">
        <el-card shadow="never" class="editor-card">
          <!-- 文章标题 -->
          <div class="title-input-wrapper">
            <input
                v-model="articleForm.title"
                type="text"
                placeholder="请输入文章标题..."
                class="huge-title-input"
                maxlength="100"
            />
            <div class="title-focus-line"></div>
          </div>

          <!-- md-editor-v3 编辑器核心集成 -->
          <div class="editor-wrapper">
            <md-editor
                ref="mdEditorRef"
                v-model="articleForm.content"
                :theme="editorTheme"
                :preview="!isMobile"
                :toolbars="customToolbars"
                placeholder="开始您的 Markdown 创作吧...支持拖拽或直接粘贴(Ctrl+V)截图直传至阿里云OSS"
                :style="{ height: isMobile ? '420px' : 'calc(100vh - 320px)', minHeight: isMobile ? '360px' : '500px' }"
                @on-upload-img="onUploadImg"
                @on-change="handleAutoSave"
                @on-save="handleSaveDraft"
            />
          </div>
        </el-card>
      </el-col>

      <!-- 右侧文章配置面板 -->
      <el-col :xs="24" :lg="7" class="config-aside-col">
        <el-card shadow="never" class="config-card">
          <template #header>
            <div class="card-header">
              <span class="header-tag"></span>
              <span class="header-text">文章设置</span>
            </div>
          </template>

          <el-form :model="articleForm" label-position="top" class="config-form">
            <!-- 分类选择 -->
            <el-form-item label="文章分类" required class="custom-form-item">
              <el-select v-model="articleForm.categoryId" placeholder="请选择文章分类" style="width: 100%" class="custom-select">
                <el-option v-for="cat in categoryList" :key="cat.id" :label="cat.categoryName" :value="cat.id" />
              </el-select>
            </el-form-item>

            <!-- 标签设置 -->
            <el-form-item label="标签设置" class="custom-form-item">
              <div class="tags-wrapper" style="width: 100%;">
                <!-- filterable 允许搜索，allow-create 允许输入新建 -->
                <el-select
                    v-model="articleForm.tags"
                    multiple
                    filterable
                    allow-create
                    default-first-option
                    placeholder="请选择已有标签，或输入新标签并回车"
                    style="width: 100%"
                >
                  <el-option
                      v-for="item in existingTags"
                      :key="item"
                      :label="item"
                      :value="item"
                  />
                </el-select>
              </div>
            </el-form-item>

            <!-- 封面图直传 -->
            <el-form-item label="文章封面" class="custom-form-item">
              <div class="cover-uploader-wrapper">
                <el-upload
                    action="#"
                    class="cover-uploader"
                    :show-file-list="false"
                    :auto-upload="false"
                    @change="handleCoverChange"
                >
                  <div v-if="articleForm.coverUrl" class="cover-preview-container">
                    <img :src="getAbsoluteUrl(articleForm.coverUrl)" class="cover-preview" alt="封面预览" />
                    <div class="cover-hover-mask">
                      <el-icon class="mask-icon"><Upload /></el-icon>
                      <span>点击更换封面图</span>
                    </div>
                  </div>
                  <div v-else class="uploader-placeholder">
                    <div class="placeholder-icon-wrapper">
                      <el-icon class="uploader-icon"><Plus /></el-icon>
                    </div>
                    <span class="placeholder-text">上传文章封面图</span>
                    <span class="placeholder-hint">支持 JPG/PNG，大小不超过 2MB</span>
                  </div>
                </el-upload>
                <div class="cover-action-bar">
                  <el-button type="primary" link size="small" :icon="Picture" @click="openImagePicker('cover')">
                    从素材库选择
                  </el-button>
                  <el-button v-if="articleForm.coverUrl" type="danger" link size="small" @click="articleForm.coverUrl = ''">
                    移除封面图
                  </el-button>
                </div>
              </div>
            </el-form-item>

            <!-- 内容摘要 -->
            <el-form-item label="内容摘要" class="custom-form-item">
              <el-input
                  v-model="articleForm.summary"
                  type="textarea"
                  :rows="4"
                  placeholder="请输入文章摘要，若留空将自动截取正文前100字..."
                  maxlength="200"
                  show-word-limit
                  class="custom-textarea"
              />
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>

    <!-- OSS 素材库图片选择弹窗（封面单选 / 正文多选） -->
    <OssImagePicker
        v-model="imagePickerVisible"
        :title="imagePickerMode === 'cover' ? '从素材库选择封面图' : '从素材库插入图片到正文'"
        :multiple="imagePickerMode === 'content'"
        @select="handleImagePicked"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onActivated, onUnmounted } from 'vue'
import { useRouter, useRoute, onBeforeRouteLeave } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Back, Document, Promotion, Loading, CircleCheck, Plus, Upload, FolderOpened, Picture } from '@element-plus/icons-vue'
import { MdEditor } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'
import OssImagePicker from '@/components/OssImagePicker.vue'
import { publishArticleAPI, getArticleDetailAPI, getCategoryListAPI, saveDraftAPI } from '@/api/article'
import { getTagsAPI } from '@/api/tag'
import { useDevice } from '@/composables/useDevice'
import { useAppStore } from '@/store/app'
import { useTabsStore } from '@/store/tabs'
import { doneProgress } from '@/utils/progress'
import {
  getOssHost,
  getAbsoluteUrl,
  transformContentToRelative,
  transformContentToAbsolute,
  uploadToOSS
} from '@/utils/oss'

const router = useRouter()
const route = useRoute()
const appStore = useAppStore()
const tabsStore = useTabsStore()
const { isMobile } = useDevice()

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_COVER_SIZE_MB = 2
const MAX_CONTENT_IMAGE_SIZE_MB = 5

const articleForm = reactive({
  title: '',
  content: '',
  categoryId: null,
  tags: [],
  coverUrl: '',
  summary: ''
})
const existingTags = ref([])
const pageLoading = ref(false)
const publishing = ref(false)
const isSaving = ref(false)
const backingUp = ref(false)
const saveStatusText = ref('草稿已就绪')
const articleId = ref(null)
const ossHost = ref('')
const categoryList = ref([])
const mdFileInputRef = ref(null)
const mdEditorRef = ref(null)
const imagePickerVisible = ref(false)
const imagePickerMode = ref('cover') // 'cover' | 'content'

const openImagePicker = (mode) => {
  imagePickerMode.value = mode
  imagePickerVisible.value = true
}

const handleImagePicked = (result) => {
  if (imagePickerMode.value === 'cover') {
    if (result?.key) {
      articleForm.coverUrl = result.key
      ElMessage.success('已选用素材库封面图')
    }
    return
  }

  const list = Array.isArray(result) ? result : [result]
  const mdSnippets = list
    .filter((item) => item?.url)
    .map((item) => `![${(item.name || 'image').replace(/[\[\]]/g, '')}](${item.url})`)
    .join('\n')

  if (!mdSnippets) return

  if (mdEditorRef.value?.insert) {
    mdEditorRef.value.insert(() => ({
      targetValue: `\n${mdSnippets}\n`,
      select: false,
      deviationStart: 0,
      deviationEnd: 0
    }))
  } else {
    articleForm.content = articleForm.content
      ? `${articleForm.content}\n\n${mdSnippets}\n`
      : `${mdSnippets}\n`
  }
  handleAutoSave()
  ElMessage.success(`已插入 ${list.length} 张素材图到正文`)
}

// 脏数据追踪：用于离开页面时防丢提示
const hasUnsavedChanges = ref(false)
let isInitializing = true

const editorTheme = computed(() => (appStore.isDark ? 'dark' : 'light'))

const customToolbars = [
  'bold', 'italic', 'underline', 'strikeThrough', '-', 'title', 'sub', 'sup', 'quote', 'unorderedList', 'orderedList', 'task', '-',
  'codeRow', 'code', 'link', 'image', 'table', 'mermaid', 'katex', '-', 'revoke', 'next', 'save', '=', 'pageFullscreen', 'fullscreen', 'preview', 'catalog'
]

watch(
  articleForm,
  () => {
    if (!isInitializing) {
      hasUnsavedChanges.value = true
      handleAutoSave()
    }
  },
  { deep: true }
)

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const validateImageFile = (file, maxSizeMB = MAX_COVER_SIZE_MB) => {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    ElMessage.warning('仅支持 JPG / PNG / WebP / GIF 格式的图片')
    return false
  }
  if (file.size / 1024 / 1024 > maxSizeMB) {
    ElMessage.warning(`图片大小不能超过 ${maxSizeMB}MB`)
    return false
  }
  return true
}

// ================== 🎯 导入本地 Markdown 解析引擎 ==================

const stripQuotes = (val = '') => val.trim().replace(/^(['"])(.*)\1$/, '$2').trim()

/**
 * 解析 Markdown 文件（支持 Typora / Obsidian / Hexo / Hugo 常见 YAML Front-Matter）
 */
const parseMarkdownFile = (rawText, fileName) => {
  const normalized = rawText.replace(/^\uFEFF/, '')
  const meta = { title: '', summary: '', tags: [], category: '' }
  let body = normalized
  let hasFrontMatter = false

  const fmMatch = normalized.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (fmMatch) {
    hasFrontMatter = true
    const fmBlock = fmMatch[1]
    body = normalized.slice(fmMatch[0].length)

    const lines = fmBlock.split(/\r?\n/)
    let currentListKey = ''

    for (const line of lines) {
      const listItemMatch = line.match(/^\s*-\s+(.+)$/)
      if (listItemMatch && currentListKey) {
        const val = stripQuotes(listItemMatch[1])
        if (val) {
          if (currentListKey === 'tags') meta.tags.push(val)
          if (currentListKey === 'category' && !meta.category) meta.category = val
        }
        continue
      }

      const kvMatch = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/)
      if (!kvMatch) {
        currentListKey = ''
        continue
      }

      const key = kvMatch[1].toLowerCase()
      const rawVal = kvMatch[2].trim()
      currentListKey = ''

      if (key === 'title') {
        meta.title = stripQuotes(rawVal)
      } else if (key === 'summary' || key === 'description' || key === 'excerpt') {
        meta.summary = stripQuotes(rawVal)
      } else if (key === 'category' || key === 'categories') {
        if (!rawVal) {
          currentListKey = 'category'
        } else if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
          const items = rawVal.slice(1, -1).split(',').map(stripQuotes).filter(Boolean)
          if (items[0]) meta.category = items[0]
        } else {
          meta.category = stripQuotes(rawVal)
        }
      } else if (key === 'tags' || key === 'tag') {
        if (!rawVal) {
          currentListKey = 'tags'
        } else if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
          meta.tags.push(...rawVal.slice(1, -1).split(',').map(stripQuotes).filter(Boolean))
        } else {
          meta.tags.push(...rawVal.split(/[,，]/).map(stripQuotes).filter(Boolean))
        }
      }
    }
  }

  // 若 Front-Matter 未提供标题，则优先取文件名（去掉 .md/.markdown 后缀）
  if (!meta.title) {
    meta.title = fileName.replace(/\.(md|markdown)$/i, '').trim()
  }

  // 去重标签
  meta.tags = [...new Set(meta.tags)]
  return { meta, body: body.trimStart(), hasFrontMatter }
}

const triggerImportMd = () => {
  mdFileInputRef.value?.click()
}

const handleImportMdFile = async (event) => {
  const input = event.target
  const file = input?.files?.[0]
  if (!file) return

  // 清空 input 值，保证重复选择同名文件也能触发 change
  input.value = ''

  if (!/\.(md|markdown)$/i.test(file.name)) {
    ElMessage.warning('请选择 .md 或 .markdown 格式的文件')
    return
  }
  if (file.size / 1024 / 1024 > 10) {
    ElMessage.warning('Markdown 文件大小不能超过 10MB')
    return
  }

  if (articleForm.title.trim() || articleForm.content.trim()) {
    try {
      await ElMessageBox.confirm(
        '当前编辑器已有内容，导入本地 Markdown 将覆盖标题与正文，是否继续？',
        '导入覆盖确认',
        {
          confirmButtonText: '覆盖导入',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
    } catch {
      return
    }
  }

  try {
    const rawText = await file.text()
    const { meta, body, hasFrontMatter } = parseMarkdownFile(rawText, file.name)

    articleForm.title = meta.title.slice(0, 100)
    articleForm.content = body
    if (meta.summary) {
      articleForm.summary = meta.summary.slice(0, 200)
    }
    if (meta.tags.length > 0) {
      articleForm.tags = [...new Set([...articleForm.tags, ...meta.tags])]
    }
    if (meta.category && categoryList.value.length > 0) {
      const matchedCat = categoryList.value.find(
        (cat) => cat.categoryName?.toLowerCase() === meta.category.toLowerCase()
      )
      if (matchedCat) {
        articleForm.categoryId = matchedCat.id
      }
    }

    hasUnsavedChanges.value = true
    handleAutoSave()
    ElMessage.success(
      hasFrontMatter
        ? `已导入《${articleForm.title}》（已自动解析 Front-Matter 元数据）`
        : `已导入《${articleForm.title}》`
    )
  } catch (error) {
    console.error('导入 Markdown 失败:', error)
    ElMessage.error('读取 Markdown 文件失败，请检查文件编码是否为 UTF-8')
  }
}

// ================== 🎯 核心业务逻辑 ==================

const onUploadImg = async (files, callback) => {
  const validFiles = files.filter((file) => validateImageFile(file, MAX_CONTENT_IMAGE_SIZE_MB))
  if (validFiles.length === 0) return

  try {
    isSaving.value = true
    const uploadResults = await Promise.all(validFiles.map((file) => uploadToOSS(file, 'image')))
    callback(uploadResults.map((res) => res.url))
  } catch (error) {
    ElMessage.error('图片上传失败')
  } finally {
    isSaving.value = false
  }
}

const loadArticleContent = async (contentStr) => {
  if (!contentStr) return
  const isOssPath = contentStr.endsWith('.md') && contentStr.includes('/texts/')

  if (isOssPath) {
    try {
      saveStatusText.value = '载入正文...'
      const response = await fetch(getAbsoluteUrl(contentStr, ossHost.value))
      if (response.ok) {
        const rawText = await response.text()
        articleForm.content = transformContentToAbsolute(rawText)
        saveStatusText.value = '正文载入成功'
      }
    } catch (e) {
      articleForm.content = contentStr
    }
  } else {
    articleForm.content = contentStr
  }
}

// 按新建/编辑隔离本地防丢失草稿键，避免编辑已有文章覆盖新建草稿
const getDraftStorageKey = (id = articleId.value) =>
  id ? `article_draft_edit_${id}` : 'article_draft'

const formatDraftTime = (ts) => {
  if (!ts) return ''
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

const clearLocalDraft = () => {
  localStorage.removeItem(getDraftStorageKey())
  localStorage.removeItem('article_draft')
}

// 自动保存机制（新建与编辑均支持本地防抖暂存）
let autoSaveTimer = null
let autoSaveFeedbackTimer = null
const handleAutoSave = () => {
  if (isInitializing) return

  saveStatusText.value = '有未保存修改...'
  if (autoSaveTimer) clearTimeout(autoSaveTimer)
  if (autoSaveFeedbackTimer) clearTimeout(autoSaveFeedbackTimer)

  autoSaveTimer = setTimeout(() => {
    try {
      const payload = {
        title: articleForm.title,
        content: articleForm.content,
        categoryId: articleForm.categoryId,
        tags: [...(articleForm.tags || [])],
        coverUrl: articleForm.coverUrl,
        summary: articleForm.summary,
        _savedAt: Date.now()
      }
      localStorage.setItem(getDraftStorageKey(), JSON.stringify(payload))
      saveStatusText.value = `已于 ${formatDraftTime(payload._savedAt).slice(6)} 暂存本地`
    } catch (e) {
      console.warn('本地草稿暂存失败（可能超出存储空间）:', e)
    }
  }, 1500)
}

// 保存草稿至云端
const handleSaveDraft = async () => {
  if (!articleForm.title.trim()) {
    ElMessage.warning('保存草稿前请先输入文章标题')
    return
  }

  isSaving.value = true
  saveStatusText.value = '正在打包草稿正文...'

  try {
    const relativeContent = transformContentToRelative(articleForm.content)

    const blob = new Blob([relativeContent], { type: 'text/markdown;charset=utf-8' })
    const file = new File([blob], `${articleForm.title}.md`, { type: 'text/markdown' })

    saveStatusText.value = '正在直传正文至OSS...'
    const uploadResult = await uploadToOSS(file, 'text')

    const submitData = {
      id: articleId.value || null,
      title: articleForm.title,
      content: uploadResult.key,
      categoryId: articleForm.categoryId,
      tags: articleForm.tags,
      coverUrl: articleForm.coverUrl,
      summary: articleForm.summary || articleForm.content.replace(/[#*`\-\n]/g, '').substring(0, 100),
      status: 0
    }

    saveStatusText.value = '正在写入云端草稿库...'
    const savedId = await saveDraftAPI(submitData)

    if (!articleId.value && savedId) {
      articleId.value = savedId
    }

    ElMessage.success('草稿已成功保存至云端')
    clearLocalDraft()
    hasUnsavedChanges.value = false
    saveStatusText.value = '云端草稿已保存'
    tabsStore.delCachedView('/article/list')
  } catch (error) {
    console.error('保存草稿至云端失败:', error)
    ElMessage.error('草稿同步失败，请检查网络连接')
    saveStatusText.value = '草稿同步失败'
  } finally {
    isSaving.value = false
  }
}

// 发布文章
const handlePublish = async () => {
  if (!articleForm.title.trim() || !articleForm.content.trim() || !articleForm.categoryId) {
    ElMessage.warning('请完善文章必要信息')
    return
  }

  publishing.value = true
  try {
    const relativeContent = transformContentToRelative(articleForm.content)

    saveStatusText.value = '打包正文...'
    const blob = new Blob([relativeContent], { type: 'text/markdown;charset=utf-8' })
    const file = new File([blob], `${articleForm.title}.md`, { type: 'text/markdown' })

    const uploadResult = await uploadToOSS(file, 'text')

    const submitData = {
      id: articleId.value,
      title: articleForm.title,
      content: uploadResult.key,
      categoryId: articleForm.categoryId,
      tags: articleForm.tags,
      coverUrl: articleForm.coverUrl,
      summary: articleForm.summary || articleForm.content.replace(/[#*`\-\n]/g, '').substring(0, 100),
      status: 1
    }

    await publishArticleAPI(submitData)
    ElMessage.success('发布成功')

    clearLocalDraft()
    hasUnsavedChanges.value = false
    tabsStore.delCachedView('/article/list')

    router.push('/article/list')
  } catch (error) {
    ElMessage.error('发布失败')
  } finally {
    publishing.value = false
  }
}

// 备份当前编辑文本
const handleBackupText = async () => {
  if (!articleForm.content.trim()) {
    ElMessage.warning('文章内容为空，无需备份')
    return
  }

  backingUp.value = true
  try {
    const blob = new Blob([articleForm.content], { type: 'text/markdown;charset=utf-8' })
    const file = new File([blob], `${articleForm.title || 'untitled'}.md`, { type: 'text/markdown' })

    const uploadResult = await uploadToOSS(file, 'text')
    const safeKey = escapeHtml(uploadResult.key)
    const safeUrl = escapeHtml(uploadResult.url)

    ElMessageBox.alert(
        `文章文本已成功备份至云端 OSS 文本专属目录！<br/>
      相对路径 (数据库存储项)：<code style="background:var(--el-fill-color);color:var(--el-text-color-primary);padding:2px 6px;border-radius:4px;">${safeKey}</code><br/>
      绝对地址：<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:var(--el-color-primary);text-decoration:underline;">点击预览/下载</a>`,
        '云端文本备份成功',
        {
          dangerouslyUseHTMLString: true,
          confirmButtonText: '确定',
          type: 'success'
        }
    )
  } catch (error) {
    ElMessage.error('文本备份至 OSS 失败')
  } finally {
    backingUp.value = false
  }
}

// 封面处理逻辑
const handleCoverChange = async (uploadFile) => {
  const rawFile = uploadFile.raw
  if (!rawFile || !validateImageFile(rawFile, MAX_COVER_SIZE_MB)) return
  try {
    const uploadResult = await uploadToOSS(rawFile, 'image')
    articleForm.coverUrl = uploadResult.key
    ElMessage.success('封面上传成功')
  } catch (e) {
    ElMessage.error('封面上传失败')
  }
}

const handleBeforeUnload = (e) => {
  if (!hasUnsavedChanges.value) return
  e.preventDefault()
  e.returnValue = ''
}

// 快捷键 Ctrl+S / Cmd+S 保存云端草稿
const handleKeyDown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    if (!isSaving.value && !publishing.value && !pageLoading.value) {
      handleSaveDraft()
    }
  }
}

let isRestoreDialogOpen = false
let hasMountedOnce = false

const tryRestoreLocalDraft = (targetId = null) => {
  if (isRestoreDialogOpen) return
  const storageKey = getDraftStorageKey(targetId)
  const raw = localStorage.getItem(storageKey)
  if (!raw) return

  let parsed = null
  try {
    parsed = JSON.parse(raw)
  } catch {
    localStorage.removeItem(storageKey)
    return
  }

  if (!parsed || (!parsed.title && !parsed.content && !parsed.summary)) {
    localStorage.removeItem(storageKey)
    return
  }

  // 编辑已有文章时，若本地暂存与云端内容一致则无需打扰
  if (targetId) {
    const isSame =
      (parsed.title || '') === (articleForm.title || '') &&
      (parsed.content || '') === (articleForm.content || '') &&
      (parsed.summary || '') === (articleForm.summary || '') &&
      (parsed.coverUrl || '') === (articleForm.coverUrl || '') &&
      (parsed.categoryId ?? null) === (articleForm.categoryId ?? null)
    if (isSame) {
      localStorage.removeItem(storageKey)
      return
    }
  }

  isRestoreDialogOpen = true
  const timeHint = parsed._savedAt ? `（暂存时间：${formatDraftTime(parsed._savedAt)}）` : ''
  ElMessageBox.confirm(
    `检测到上次未保存的本地暂存内容${timeHint}，是否恢复继续编辑？`,
    '本地草稿恢复',
    {
      confirmButtonText: '恢复暂存',
      cancelButtonText: '放弃并清空',
      distinguishCancelAndClose: true,
      type: 'info'
    }
  ).then(() => {
    const { _savedAt, ...rest } = parsed
    Object.assign(articleForm, rest)
    hasUnsavedChanges.value = true
    saveStatusText.value = '已恢复本地暂存内容'
  }).catch((action) => {
    // 仅当用户明确点击「放弃并清空」时销毁本地草稿；点击遮罩/右上角关闭/Esc 均保留草稿
    if (action === 'cancel') {
      localStorage.removeItem(storageKey)
      saveStatusText.value = '已清空本地暂存'
    }
  }).finally(() => {
    isRestoreDialogOpen = false
  })
}

onBeforeRouteLeave(async () => {
  if (!hasUnsavedChanges.value) return true
  try {
    await ElMessageBox.confirm(
      '当前文章有未保存的修改，确定要离开吗？',
      '离开确认',
      {
        confirmButtonText: '确定离开',
        cancelButtonText: '继续编辑',
        type: 'warning'
      }
    )
    return true
  } catch {
    doneProgress()
    return false
  }
})

const goBack = () => router.back()

onMounted(async () => {
  window.addEventListener('beforeunload', handleBeforeUnload)
  window.addEventListener('keydown', handleKeyDown)
  pageLoading.value = true
  isInitializing = true

  try {
    const id = route.query.id
    const [host, categories, tags, detail] = await Promise.all([
      getOssHost(),
      getCategoryListAPI(),
      getTagsAPI().catch((err) => {
        console.error('加载系统标签失败', err)
        return []
      }),
      id ? getArticleDetailAPI(Number(id)) : Promise.resolve(null)
    ])

    ossHost.value = host
    categoryList.value = categories || []
    existingTags.value = tags || []

    if (id && detail) {
      articleId.value = Number(id)
      Object.assign(articleForm, detail)
      await loadArticleContent(detail.content)
      tryRestoreLocalDraft(articleId.value)
    } else {
      tryRestoreLocalDraft(null)
    }
  } catch (e) {
    ElMessage.error('初始化失败')
  } finally {
    pageLoading.value = false
    isInitializing = false
    hasMountedOnce = true
  }
})

// keep-alive 再次切回编辑页时，若上次只是关闭弹窗未清空草稿且当前未修改，则重新提示恢复
onActivated(() => {
  if (!hasMountedOnce || isInitializing || hasUnsavedChanges.value) return
  tryRestoreLocalDraft(articleId.value)
})

onUnmounted(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
  window.removeEventListener('keydown', handleKeyDown)
  if (autoSaveTimer) clearTimeout(autoSaveTimer)
  if (autoSaveFeedbackTimer) clearTimeout(autoSaveFeedbackTimer)
})
</script>

<style scoped>
/* ================== 🌈 容器与卡片骨架调整 ================== */
.publish-container {
  padding: 24px;
  background-color: var(--el-bg-color-page);
  min-height: calc(100vh - 60px);
  box-sizing: border-box;
}

/* ================== 🚀 科技风毛玻璃顶部控制栏 ================== */
.publish-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  background-color: var(--el-bg-color-overlay);
  padding: 14px 24px;
  border-radius: 12px;
  border: 1px solid var(--el-border-color-light);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.nav-back-btn {
  transition: all 0.2s ease-in-out;
  border: 1px solid var(--el-border-color);
}

.nav-back-btn:hover {
  transform: translateX(-3px);
  background-color: var(--el-fill-color-light);
}

.page-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  letter-spacing: 0.5px;
}

.draft-status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  background-color: var(--el-fill-color-light);
  padding: 4px 12px;
  border-radius: 20px;
  border: 1px solid var(--el-border-color-lighter);
}

.draft-status .success-icon {
  color: var(--el-color-success);
}

.draft-status.is-saving {
  color: var(--el-color-primary);
  border-color: var(--el-color-primary-light-8);
  background-color: var(--el-color-primary-light-9);
}

/* 操作按钮 */
.action-btn {
  border-radius: 8px;
  border: 1px solid var(--el-border-color);
  font-weight: 500;
  transition: all 0.2s;
}

.action-btn:hover {
  background-color: var(--el-fill-color-light);
  border-color: var(--el-text-color-regular);
}

.publish-btn {
  border-radius: 8px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(180, 83, 9, 0.18);
  transition: all 0.2s;
}

.publish-btn:hover {
  box-shadow: 0 6px 16px rgba(180, 83, 9, 0.3);
}

/* ================== ✍️ 左侧编辑器骨架 ================== */
.editor-card {
  border-radius: 12px;
  border: 1px solid var(--el-border-color-light);
  background-color: var(--el-bg-color-overlay);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
  overflow: hidden;
}

:deep(.editor-card .el-card__body) {
  padding: 0; /* 极致无边框设计 */
}

/* 渐变底纹输入框包装 */
.title-input-wrapper {
  padding: 24px 28px 18px 28px;
  position: relative;
  background-color: var(--el-bg-color-overlay);
}

.huge-title-input {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  font-size: 28px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  line-height: 1.4;
  letter-spacing: -0.5px;
  padding: 0;
}

.huge-title-input::placeholder {
  color: var(--el-text-color-placeholder);
}

/* 输入框聚焦下划线动效 */
.title-focus-line {
  position: absolute;
  bottom: 0;
  left: 28px;
  right: 28px;
  height: 2px;
  background: linear-gradient(90deg, var(--el-color-primary) 0%, transparent 100%);
  transform: scaleX(0);
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  transform-origin: left;
}

.huge-title-input:focus ~ .title-focus-line {
  transform: scaleX(1);
}

/* 编辑器贴合优化，消除多余边框冲突 */
.editor-wrapper {
  padding: 0 16px 16px 16px;
  background-color: var(--el-bg-color-overlay);
}

:deep(.md-editor) {
  border: none !important; /* 彻底去除 md-editor 原生边框 */
  background-color: var(--el-bg-color-overlay) !important;
}

:deep(.md-editor-toolbar-wrapper) {
  border-bottom: 1px solid var(--el-border-color-lighter) !important;
}

/* ================== 🛠️ 右侧配置卡片 ================== */
.config-card {
  border-radius: 12px;
  border: 1px solid var(--el-border-color-light);
  background-color: var(--el-bg-color-overlay);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
}

:deep(.config-card .el-card__header) {
  padding: 18px 24px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-tag {
  width: 4px;
  height: 16px;
  background-color: var(--el-color-primary);
  border-radius: 2px;
}

.header-text {
  font-weight: 600;
  font-size: 15px;
  color: var(--el-text-color-primary);
}

.config-form {
  padding: 12px 6px;
}

.custom-form-item {
  margin-bottom: 24px;
}

:deep(.custom-form-item .el-form-item__label) {
  font-weight: 600;
  color: var(--el-text-color-regular);
  padding-bottom: 8px;
  font-size: 13.5px;
}

/* 下拉菜单和文本框 */
:deep(.custom-select .el-select__wrapper) {
  border-radius: 8px;
  padding: 10px 12px;
}

:deep(.custom-textarea .el-textarea__inner) {
  border-radius: 8px;
  padding: 12px;
  font-family: inherit;
  transition: all 0.2s;
}

/* ================== 🏷️ 标签管理区优化 ================== */
.tags-wrapper {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  background-color: var(--el-fill-color-blank);
  padding: 10px;
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  min-height: 42px;
}

.tag-item {
  margin: 0;
  font-weight: 500;
  transition: all 0.2s;
}

.tag-item:hover {
  transform: translateY(-1px);
}

.tag-input-field {
  width: 100px;
}

:deep(.tag-input-field .el-input__wrapper) {
  border-radius: 6px;
  padding: 2px 8px;
}

.add-tag-btn {
  border-style: dashed;
  font-weight: 500;
  transition: all 0.2s;
}

.add-tag-btn:hover {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}

/* ================== 🖼️ 现代化封面图拖拽上传区 ================== */
.cover-uploader-wrapper {
  width: 100%;
}

.cover-uploader {
  width: 100%;
  border: 1.5px dashed var(--el-border-color);
  border-radius: 10px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: all 0.25s ease-in-out;
  background-color: var(--el-fill-color-blank);
}

.cover-uploader:hover {
  border-color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}

/* 🎯 极其关键的样式修正：强制内层触发容器以 flex 布局在容器内垂直水平绝对居中 */
:deep(.cover-uploader .el-upload) {
  display: flex !important;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100% !important;
  height: 100%;
  border: none;
  background: none;
  padding: 0;
  margin: 0;
}

/* 占位展示状态 */
.uploader-placeholder {
  width: 100%;
  padding: 32px 16px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 12px;
  box-sizing: border-box;
}

.placeholder-icon-wrapper {
  width: 48px;
  height: 48px;
  background-color: var(--el-fill-color-light);
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  color: var(--el-text-color-regular);
  transition: all 0.25s;
}

.cover-uploader:hover .placeholder-icon-wrapper {
  background-color: var(--el-color-primary-light-8);
  color: var(--el-color-primary);
  transform: scale(1.08);
}

.uploader-icon {
  font-size: 20px;
}

.placeholder-text {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.placeholder-hint {
  font-size: 11px;
  color: var(--el-text-color-placeholder);
}

/* 封面已有预览与悬停遮罩层 */
.cover-preview-container {
  width: 100%;
  height: 160px;
  position: relative;
  overflow: hidden;
  display: flex;
  justify-content: center;
  align-items: center;
}

.cover-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}

.cover-hover-mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.45);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #fff;
  gap: 8px;
  font-size: 13px;
  font-weight: 500;
  opacity: 0;
  backdrop-filter: blur(2px);
  transition: all 0.25s ease-in-out;
}

.cover-preview-container:hover .cover-hover-mask {
  opacity: 1;
}

.cover-preview-container:hover .cover-preview {
  transform: scale(1.04);
}

.mask-icon {
  font-size: 22px;
}

.cover-action-bar {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}

@media (max-width: 768px) {
  .publish-container {
    padding: 0;
  }
  .publish-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 14px;
    margin-bottom: 14px;
  }
  .header-left {
    width: 100%;
    flex-wrap: wrap;
    gap: 10px;
  }
  .header-right {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .header-right .el-button {
    margin-left: 0;
    flex: 1;
    min-width: 96px;
  }
  .title-input-wrapper {
    padding: 14px 14px 12px;
  }
  .huge-title-input {
    font-size: 20px;
  }
  .editor-wrapper {
    padding: 0 8px 12px;
  }
  .config-aside-col {
    margin-top: 14px;
  }
}
</style>