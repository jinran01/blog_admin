<template>
  <div class="site-config-container">
    <el-form
      ref="configFormRef"
      :model="configForm"
      :rules="configRules"
      label-position="top"
      v-loading="loading"
      @submit.prevent
    >
      <!-- 顶部吸顶操作栏 -->
      <el-card class="control-card sticky-toolbar-card" shadow="never">
        <div class="control-toolbar">
          <div class="left-info">
            <div class="title-row">
              <h3 class="config-title">全局网站配置</h3>
              <el-tag
                v-if="hasUnsavedChanges"
                type="warning"
                size="small"
                effect="light"
                round
              >
                有未保存修改
              </el-tag>
            </div>
            <p class="config-subtitle">管理前台门户站点的核心元数据、运营公告、SEO 优化及安全核心参数</p>
          </div>
          <div class="right-btn-group">
            <el-button
              :icon="Refresh"
              class="action-btn"
              :disabled="!hasUnsavedChanges"
              @click="resetConfigForm"
            >
              重置修改
            </el-button>
            <el-button
              type="primary"
              :icon="Check"
              class="save-btn"
              title="快捷键 Ctrl+S 保存配置"
              :loading="submitLoading"
              @click="submitConfigForm"
            >
              保存全局配置
            </el-button>
          </div>
        </div>
      </el-card>

      <el-row :gutter="16" style="margin-top: 16px;">
        <!-- 左侧主配置区 -->
        <el-col :xs="24" :sm="24" :md="14" :lg="16" :xl="16">
          <el-card class="config-card" shadow="never">
            <template #header>
              <div class="card-header-title">
                <el-icon><Monitor /></el-icon>
                <span>基础信息配置</span>
              </div>
            </template>

            <el-row :gutter="20">
              <el-col :xs="24" :sm="12">
                <el-form-item label="网站名称" prop="siteName" required>
                  <el-input v-model="configForm.siteName" placeholder="如：我的个人博客" maxlength="50" />
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="12">
                <el-form-item label="站点域名" prop="siteDomain" required>
                  <el-input v-model="configForm.siteDomain" placeholder="如：https://blog.example.com" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :xs="24" :sm="12">
                <el-form-item label="ICP 备案号" prop="icpRecord">
                  <el-input v-model="configForm.icpRecord" placeholder="如：京ICP备2026xxxx号-1" />
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="12">
                <el-form-item label="公安联网备案" prop="policeRecord">
                  <el-input v-model="configForm.policeRecord" placeholder="如：京公网安备 110xxxxx号" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :xs="24" :sm="12">
                <el-form-item label="建站时间" prop="createSiteTime">
                  <el-date-picker
                    v-model="configForm.createSiteTime"
                    type="date"
                    placeholder="选择建站初始日期"
                    value-format="YYYY-MM-DD"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="12">
                <el-form-item label="版权声明" prop="copyright">
                  <el-input v-model="configForm.copyright" placeholder="如：版权所有 © 2026 个人博客" />
                </el-form-item>
              </el-col>
            </el-row>
          </el-card>

          <el-card class="config-card" shadow="never" style="margin-top: 16px;">
            <template #header>
              <div class="card-header-title">
                <el-icon><Notification /></el-icon>
                <span>全局公告与动态通知</span>
                <el-tag
                  v-if="configForm.enableNotice === '0'"
                  type="info"
                  size="small"
                  effect="plain"
                  style="margin-left: auto;"
                >
                  当前未启用展示
                </el-tag>
              </div>
            </template>

            <div class="switch-item" style="margin-bottom: 12px; padding: 0;">
              <div class="switch-label-group">
                <span class="switch-title">启用全站顶部公告条</span>
                <span class="switch-desc">开启后将在前台首页顶部以高亮提示条形式展示下方内容</span>
              </div>
              <el-form-item prop="enableNotice" label-width="0" class="switch-form-item">
                <el-switch v-model="configForm.enableNotice" active-value="1" inactive-value="0" />
              </el-form-item>
            </div>

            <el-form-item label="公告详细内容" prop="noticeContent">
              <el-input
                v-model="configForm.noticeContent"
                type="textarea"
                :rows="4"
                placeholder="请输入面向全站读者的系统通知，支持纯文本或简单 HTML 标签..."
                maxlength="1000"
                show-word-limit
              />
            </el-form-item>
          </el-card>

          <el-card class="config-card" shadow="never" style="margin-top: 16px;">
            <template #header>
              <div class="card-header-title">
                <el-icon><Search /></el-icon>
                <span>SEO 搜索引擎优化</span>
              </div>
            </template>

            <el-form-item label="SEO 关键词" prop="seoKeywords">
              <el-input
                v-model="configForm.seoKeywords"
                placeholder="多个关键词请用英文逗号隔开，如：个人博客, 技术分享, Vue3, SpringBoot"
                maxlength="200"
              />
            </el-form-item>

            <el-form-item label="SEO 站点描述" prop="seoDescription">
              <el-input
                v-model="configForm.seoDescription"
                type="textarea"
                :rows="3"
                placeholder="请简要描述当前站点的定位，利于百度/谷歌等搜索引擎收录抓取"
                maxlength="500"
                show-word-limit
              />
            </el-form-item>
          </el-card>
        </el-col>

        <!-- 右侧视觉资产与运行开关 -->
        <el-col :xs="24" :sm="24" :md="10" :lg="8" :xl="8">
          <el-card class="config-card" shadow="never">
            <template #header>
              <div class="card-header-title">
                <el-icon><Picture /></el-icon>
                <span>站点视觉资产</span>
              </div>
            </template>

            <el-form-item label="站点图标" prop="siteLogo">
              <div class="media-uploader-wrapper" v-loading="logoUploading" element-loading-text="正在上传...">
                <div class="preview-logo-box" v-if="logoPreviewUrl">
                  <el-image
                    :src="logoPreviewUrl"
                    :preview-src-list="[logoPreviewUrl]"
                    preview-teleported
                    fit="contain"
                    class="preview-img"
                  />
                </div>
                <el-input
                  v-model="configForm.siteLogo"
                  placeholder="请输入、上传或从素材库选择图标"
                  clearable
                  style="margin-bottom: 10px;"
                >
                  <template #append>
                    <el-button
                      :icon="TopRight"
                      :disabled="!logoPreviewUrl"
                      title="新窗口查看图片"
                      @click="openExternalUrl(logoPreviewUrl)"
                    />
                  </template>
                </el-input>
                <div class="media-action-row">
                  <el-upload
                    action="#"
                    :show-file-list="false"
                    :http-request="handleLogoUpload"
                    accept="image/*"
                  >
                    <el-button type="primary" plain size="small" :icon="Upload">上传新图标</el-button>
                  </el-upload>
                  <el-button size="small" :icon="Picture" @click="openImagePicker('logo')">
                    从素材库选择
                  </el-button>
                </div>
                <div class="media-hint">支持 PNG / JPG / WebP / SVG / ICO，建议大小不超过 2MB</div>
              </div>
            </el-form-item>

            <el-divider style="margin: 16px 0;" />

            <el-form-item label="博客首页背景图" prop="homeBackgroundImage">
              <div class="media-uploader-wrapper" v-loading="bannerUploading" element-loading-text="正在上传...">
                <div class="preview-banner-box" v-if="bannerPreviewUrl">
                  <el-image
                    :src="bannerPreviewUrl"
                    :preview-src-list="[bannerPreviewUrl]"
                    preview-teleported
                    fit="cover"
                    class="preview-img"
                  />
                </div>
                <el-input
                  v-model="configForm.homeBackgroundImage"
                  placeholder="请输入、上传或从素材库选择背景图"
                  clearable
                  style="margin-bottom: 10px;"
                >
                  <template #append>
                    <el-button
                      :icon="TopRight"
                      :disabled="!bannerPreviewUrl"
                      title="新窗口查看图片"
                      @click="openExternalUrl(bannerPreviewUrl)"
                    />
                  </template>
                </el-input>
                <div class="media-action-row">
                  <el-upload
                    action="#"
                    :show-file-list="false"
                    :http-request="handleBannerUpload"
                    accept="image/*"
                  >
                    <el-button type="primary" plain size="small" :icon="Upload">上传背景图</el-button>
                  </el-upload>
                  <el-button size="small" :icon="Picture" @click="openImagePicker('banner')">
                    从素材库选择
                  </el-button>
                </div>
                <div class="media-hint">支持 JPG / PNG / WebP / GIF，建议宽度 ≥ 1920px，不超过 5MB</div>
              </div>
            </el-form-item>

            <el-divider style="margin: 16px 0;" />

            <el-form-item label="留言板背景图" prop="messageBackgroundImage" style="margin-bottom: 0;">
              <div class="media-uploader-wrapper" v-loading="messageBannerUploading" element-loading-text="正在上传...">
                <div class="preview-banner-box" v-if="messageBannerPreviewUrl">
                  <el-image
                    :src="messageBannerPreviewUrl"
                    :preview-src-list="[messageBannerPreviewUrl]"
                    preview-teleported
                    fit="cover"
                    class="preview-img"
                  />
                </div>
                <el-input
                  v-model="configForm.messageBackgroundImage"
                  placeholder="留空则前台默认沿用首页背景图"
                  clearable
                  style="margin-bottom: 10px;"
                >
                  <template #append>
                    <el-button
                      :icon="TopRight"
                      :disabled="!messageBannerPreviewUrl"
                      title="新窗口查看图片"
                      @click="openExternalUrl(messageBannerPreviewUrl)"
                    />
                  </template>
                </el-input>
                <div class="media-action-row">
                  <el-upload
                    action="#"
                    :show-file-list="false"
                    :http-request="handleMessageBannerUpload"
                    accept="image/*"
                  >
                    <el-button type="primary" plain size="small" :icon="Upload">上传背景图</el-button>
                  </el-upload>
                  <el-button size="small" :icon="Picture" @click="openImagePicker('messageBanner')">
                    从素材库选择
                  </el-button>
                </div>
                <div class="media-hint">单独配置留言板背景图（支持 JPG / PNG / WebP / GIF，不超过 5MB）</div>
              </div>
            </el-form-item>
          </el-card>

          <el-card class="config-card" shadow="never" style="margin-top: 16px;">
            <template #header>
              <div class="card-header-title">
                <el-icon><Setting /></el-icon>
                <span>安全与运行维护</span>
              </div>
            </template>

            <div class="switch-item">
              <div class="switch-label-group">
                <span class="switch-title">
                  站点运行状态
                  <el-tag
                    v-if="configForm.siteStatus === '0'"
                    type="danger"
                    size="small"
                    effect="plain"
                    style="margin-left: 8px;"
                  >
                    维护模式
                  </el-tag>
                </span>
                <span class="switch-desc">关闭后前台门户将阻断访问，进入系统维护页面</span>
              </div>
              <el-form-item prop="siteStatus" label-width="0" class="switch-form-item">
                <el-switch
                  v-model="configForm.siteStatus"
                  active-value="1"
                  inactive-value="0"
                  @change="handleSiteStatusChange"
                />
              </el-form-item>
            </div>

            <!-- 维护模式时间配置（仅在关闭站点进入维护模式时展开） -->
            <div v-if="configForm.siteStatus === '0'" class="maintenance-time-panel">
              <el-form-item label="维护开始时间" prop="maintenanceStartTime">
                <el-date-picker
                  v-model="configForm.maintenanceStartTime"
                  type="datetime"
                  value-format="YYYY-MM-DD HH:mm:ss"
                  placeholder="留空则保存时自动记录当前时间"
                  clearable
                  style="width: 100%"
                  @change="handleStartTimeChange"
                />
              </el-form-item>

              <el-form-item label="预计恢复时间" prop="maintenanceEndTime" style="margin-bottom: 0;">
                <el-date-picker
                  v-model="configForm.maintenanceEndTime"
                  type="datetime"
                  value-format="YYYY-MM-DD HH:mm:ss"
                  placeholder="选择预计恢复时间（可选）"
                  clearable
                  style="width: 100%"
                />
              </el-form-item>
              <div class="media-hint">切回正常运行并保存后，后端会自动清空维护时间记录</div>
            </div>

            <el-divider style="margin: 14px 0;" />

            <div class="switch-item">
              <div class="switch-label-group">
                <span class="switch-title">
                  <el-icon style="vertical-align: middle; margin-right: 4px; color: var(--el-color-success)"><ChatDotSquare /></el-icon>
                  前台在线聊天框
                </span>
                <span class="switch-desc">控制前台右下角在线客服/实时聊天室组件的显示</span>
              </div>
              <el-form-item prop="showChatWidget" label-width="0" class="switch-form-item">
                <el-switch v-model="configForm.showChatWidget" active-value="1" inactive-value="0" />
              </el-form-item>
            </div>

            <el-divider style="margin: 14px 0;" />

            <div class="switch-item">
              <div class="switch-label-group">
                <span class="switch-title">评论先审后发</span>
                <span class="switch-desc">开启后用户评论需在后台人工审核后才会公开在前台显示</span>
              </div>
              <el-form-item prop="isAuditComment" label-width="0" class="switch-form-item">
                <el-switch v-model="configForm.isAuditComment" active-value="1" inactive-value="0" />
              </el-form-item>
            </div>

            <el-divider style="margin: 14px 0;" />

            <div class="switch-item">
              <div class="switch-label-group">
                <span class="switch-title">文章赞赏功能</span>
                <span class="switch-desc">控制前台文章详情页末尾“打赏/赞赏”按钮的显示</span>
              </div>
              <el-form-item prop="enableReward" label-width="0" class="switch-form-item">
                <el-switch v-model="configForm.enableReward" active-value="1" inactive-value="0" />
              </el-form-item>
            </div>

            <el-divider style="margin: 14px 0;" />

            <div class="switch-item">
              <div class="switch-label-group">
                <span class="switch-title">新用户注册开关</span>
                <span class="switch-desc">关闭后前台将隐藏注册入口，仅允许后台人工开户</span>
              </div>
              <el-form-item prop="allowRegister" label-width="0" class="switch-form-item">
                <el-switch v-model="configForm.allowRegister" active-value="1" inactive-value="0" />
              </el-form-item>
            </div>

            <el-divider style="margin: 14px 0;" />

            <el-form-item label="全局技术支持邮箱" prop="adminEmail" style="margin-bottom: 0;">
              <el-input v-model="configForm.adminEmail" placeholder="如：admin@example.com" />
            </el-form-item>
          </el-card>
        </el-col>
      </el-row>
    </el-form>

    <!-- 云端 OSS 素材库选择器 -->
    <OssImagePicker
      v-model="imagePickerVisible"
      :title="imagePickerTitle"
      @select="handleImagePicked"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ChatDotSquare,
  Check,
  Monitor,
  Notification,
  Picture,
  Refresh,
  Search,
  Setting,
  TopRight,
  Upload
} from '@element-plus/icons-vue'
import { getConfig, saveConfig } from '@/api/system.js'
import { getAbsoluteUrl, uploadToOSS } from '@/utils/oss'
import { doneProgress } from '@/utils/progress'
import OssImagePicker from '@/components/OssImagePicker.vue'

const configFormRef = ref(null)
const loading = ref(false)
const submitLoading = ref(false)
const logoUploading = ref(false)
const bannerUploading = ref(false)
const messageBannerUploading = ref(false)

const imagePickerVisible = ref(false)
const imagePickerMode = ref('logo') // 'logo' | 'banner' | 'messageBanner'
const imagePickerTitle = computed(() => {
  if (imagePickerMode.value === 'logo') return '从素材库选择站点图标'
  if (imagePickerMode.value === 'messageBanner') return '从素材库选择留言板背景图'
  return '从素材库选择首页背景图'
})

const ALLOWED_LOGO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon']
const ALLOWED_BANNER_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

const configForm = reactive({
  siteName: '',
  siteDomain: '',
  icpRecord: '',
  policeRecord: '',
  createSiteTime: '',
  copyright: '',
  seoKeywords: '',
  seoDescription: '',
  siteLogo: '',
  homeBackgroundImage: '',
  messageBackgroundImage: '',
  enableNotice: '1',
  noticeContent: '',
  siteStatus: '1',
  maintenanceStartTime: '',
  maintenanceEndTime: '',
  showChatWidget: '1',
  enableReward: '1',
  allowRegister: '1',
  isAuditComment: '1',
  adminEmail: ''
})

// 初始快照：用于精准识别未保存修改与快速重置
const initialSnapshot = ref('')

const serializeConfig = () => JSON.stringify(configForm)

const hasUnsavedChanges = computed(() => {
  return !!initialSnapshot.value && serializeConfig() !== initialSnapshot.value
})

const logoPreviewUrl = computed(() => getAbsoluteUrl(configForm.siteLogo))
const bannerPreviewUrl = computed(() => getAbsoluteUrl(configForm.homeBackgroundImage))
const messageBannerPreviewUrl = computed(() => getAbsoluteUrl(configForm.messageBackgroundImage))

const handleSiteStatusChange = (val) => {
  if (val === '1') {
    configFormRef.value?.clearValidate('maintenanceEndTime')
  }
}

const handleStartTimeChange = () => {
  if (configForm.maintenanceEndTime) {
    configFormRef.value?.validateField('maintenanceEndTime')
  }
}

const validateMaintenanceEndTime = (rule, value, callback) => {
  if (
    configForm.siteStatus === '0' &&
    value &&
    configForm.maintenanceStartTime &&
    value <= configForm.maintenanceStartTime
  ) {
    callback(new Error('预计恢复时间需晚于维护开始时间'))
  } else {
    callback()
  }
}

const configRules = reactive({
  siteName: [{ required: true, message: '站点名称不能为空', trigger: 'blur' }],
  siteDomain: [
    { required: true, message: '站点访问域名不能为空', trigger: 'blur' },
    { type: 'url', message: '请输入合法有效的 URL 地址', trigger: 'blur' }
  ],
  adminEmail: [{ type: 'email', message: '请输入正确的电子邮箱格式', trigger: 'blur' }],
  maintenanceEndTime: [{ validator: validateMaintenanceEndTime, trigger: 'change' }]
})

const validateImage = (file, allowedTypes, maxSizeMB) => {
  if (file.type && !allowedTypes.includes(file.type)) {
    ElMessage.warning('图片格式不支持，请重新选择')
    return false
  }
  if (file.size / 1024 / 1024 > maxSizeMB) {
    ElMessage.warning(`图片大小不能超过 ${maxSizeMB}MB`)
    return false
  }
  return true
}

const openExternalUrl = (url) => {
  if (!url) return
  window.open(url, '_blank', 'noopener,noreferrer')
}

const openImagePicker = (mode) => {
  imagePickerMode.value = mode
  imagePickerVisible.value = true
}

const handleImagePicked = (result) => {
  const pickedUrl = result?.url || result?.key
  if (!pickedUrl) return
  if (imagePickerMode.value === 'logo') {
    configForm.siteLogo = pickedUrl
    ElMessage.success('已从素材库选用站点图标')
  } else if (imagePickerMode.value === 'messageBanner') {
    configForm.messageBackgroundImage = pickedUrl
    ElMessage.success('已从素材库选用留言板背景图')
  } else {
    configForm.homeBackgroundImage = pickedUrl
    ElMessage.success('已从素材库选用首页背景图')
  }
}

// 处理站点图标上传与回显
const handleLogoUpload = async (options) => {
  if (!validateImage(options.file, ALLOWED_LOGO_TYPES, 2)) return
  logoUploading.value = true
  try {
    const { url: imgUrl } = await uploadToOSS(options.file, 'image')
    if (imgUrl) {
      configForm.siteLogo = imgUrl
      ElMessage.success('站点图标上传成功')
    }
  } catch (error) {
    console.error('站点图标上传失败:', error)
    ElMessage.error('获取签名或上传至 OSS 失败')
  } finally {
    logoUploading.value = false
  }
}

// 处理主页背景大图上传与回显
const handleBannerUpload = async (options) => {
  if (!validateImage(options.file, ALLOWED_BANNER_TYPES, 5)) return
  bannerUploading.value = true
  try {
    const { url: imgUrl } = await uploadToOSS(options.file, 'image')
    if (imgUrl) {
      configForm.homeBackgroundImage = imgUrl
      ElMessage.success('首页背景图上传成功')
    }
  } catch (error) {
    console.error('背景图上传失败:', error)
    ElMessage.error('背景图上传至 OSS 失败')
  } finally {
    bannerUploading.value = false
  }
}

// 处理留言板背景大图上传与回显
const handleMessageBannerUpload = async (options) => {
  if (!validateImage(options.file, ALLOWED_BANNER_TYPES, 5)) return
  messageBannerUploading.value = true
  try {
    const { url: imgUrl } = await uploadToOSS(options.file, 'image')
    if (imgUrl) {
      configForm.messageBackgroundImage = imgUrl
      ElMessage.success('留言板背景图上传成功')
    }
  } catch (error) {
    console.error('留言板背景图上传失败:', error)
    ElMessage.error('留言板背景图上传至 OSS 失败')
  } finally {
    messageBannerUploading.value = false
  }
}

// ================== 数据加载与更新 ==================

const fetchSiteConfig = async ({ silent = false } = {}) => {
  if (!silent) {
    loading.value = true
  }
  try {
    const res = await getConfig()
    if (res) {
      Object.assign(configForm, res, {
        messageBackgroundImage: res.messageBackgroundImage ?? '',
        maintenanceStartTime: res.maintenanceStartTime ?? '',
        maintenanceEndTime: res.maintenanceEndTime ?? ''
      })
    }
    initialSnapshot.value = serializeConfig()
  } catch (error) {
    console.error('获取站点配置失败:', error)
  } finally {
    if (!silent) {
      loading.value = false
    }
  }
}

const getSavedSiteStatus = () => {
  if (!initialSnapshot.value) return '1'
  try {
    return JSON.parse(initialSnapshot.value)?.siteStatus ?? '1'
  } catch {
    return '1'
  }
}

const submitConfigForm = () => {
  if (!configFormRef.value || submitLoading.value) return
  configFormRef.value.validate(async (valid) => {
    if (!valid) return

    // 仅在从「正常运行」切换为「关闭站点」时弹出高危确认，避免维护期间微调恢复时间反复弹窗
    if (configForm.siteStatus === '0' && getSavedSiteStatus() !== '0') {
      try {
        await ElMessageBox.confirm(
          `警告：确定要执行「关闭全局网站」操作吗？<br/><br/>
          <span style="color: var(--el-color-danger); font-weight: bold;">
            [高危影响]：关闭站点后，外部公开门户将立刻切断用户访问，并全面展示系统维护提示！
          </span>`,
          '站点生产运行安全警告',
          {
            confirmButtonText: '确定关闭站点',
            cancelButtonText: '取消',
            type: 'warning',
            dangerouslyUseHTMLString: true
          }
        )
      } catch {
        return
      }
    }

    submitLoading.value = true
    try {
      await saveConfig(configForm)
      // 先立即更新本地快照，防止后续静默回拉偶发网络抖动导致页面误判「仍有未保存修改」
      initialSnapshot.value = serializeConfig()
      // 静默回拉最新配置，不闪整页 loading 遮罩，同步后端自动补全/清空的维护时间字段
      await fetchSiteConfig({ silent: true })
      ElMessage.success('全局参数保存成功')
    } catch (error) {
      console.error('保存站点配置失败:', error)
    } finally {
      submitLoading.value = false
    }
  })
}

const resetConfigForm = () => {
  if (!hasUnsavedChanges.value) {
    ElMessage.info('当前配置未发生修改')
    return
  }
  ElMessageBox.confirm('确定要放弃当前对表单做出的所有未保存修改吗？', '重置确认', {
    confirmButtonText: '确定重置',
    cancelButtonText: '取消',
    type: 'info'
  }).then(() => {
    if (initialSnapshot.value) {
      Object.assign(configForm, JSON.parse(initialSnapshot.value))
      configFormRef.value?.clearValidate()
      ElMessage.success('已恢复至上次保存的配置')
    } else {
      fetchSiteConfig()
    }
  }).catch(() => {})
}

// 离开页面防丢失与 Ctrl+S 快捷键保存
const handleBeforeUnload = (e) => {
  if (!hasUnsavedChanges.value) return
  e.preventDefault()
  e.returnValue = ''
}

const handleKeyDown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    if (!loading.value && !submitLoading.value) {
      submitConfigForm()
    }
  }
}

onBeforeRouteLeave(async () => {
  if (!hasUnsavedChanges.value) return true
  try {
    await ElMessageBox.confirm(
      '站点配置还有未保存的修改，确定要离开当前页面吗？',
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

onMounted(() => {
  window.addEventListener('beforeunload', handleBeforeUnload)
  window.addEventListener('keydown', handleKeyDown)
  fetchSiteConfig()
})

onUnmounted(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
  window.removeEventListener('keydown', handleKeyDown)
})
</script>

<style scoped>
.site-config-container {
  padding: 5px;
}

.control-card,
.config-card {
  border-radius: 10px;
  border: 1px solid var(--el-border-color-light);
  box-shadow: 0 4px 12px rgba(28, 25, 23, 0.02);
}

/* 顶部操作栏吸顶，长页面修改后随时可保存 */
.sticky-toolbar-card {
  position: sticky;
  top: 0;
  z-index: 5;
  backdrop-filter: blur(8px);
}

.control-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 4px;
}

.config-title {
  margin: 0;
  font-family: var(--ed-serif-font);
  font-size: 18px;
  color: var(--el-text-color-primary);
  font-weight: 700;
}

.config-subtitle {
  margin: 0;
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
}

.right-btn-group {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.card-header-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.card-header-title .el-icon {
  color: var(--el-color-primary);
  font-size: 16px;
}

.action-btn {
  border-radius: 6px;
  font-weight: 500;
  transition: all 0.2s;
}

.save-btn {
  border-radius: 6px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(180, 83, 9, 0.15);
  transition: all 0.2s;
}

.save-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(180, 83, 9, 0.28);
}

.switch-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding: 4px 0;
}

.switch-form-item {
  margin-bottom: 0 !important;
  flex-shrink: 0;
}

.switch-label-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.switch-title {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--el-text-color-primary);
  display: inline-flex;
  align-items: center;
}

.switch-desc {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.maintenance-time-panel {
  margin-top: 12px;
  padding: 14px;
  border-radius: 8px;
  background-color: var(--el-color-danger-light-9);
  border: 1px dashed var(--el-color-danger-light-5);
}

.media-uploader-wrapper {
  width: 100%;
}

.media-action-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.media-hint {
  margin-top: 6px;
  font-size: 11.5px;
  color: var(--el-text-color-placeholder);
  line-height: 1.4;
}

.preview-logo-box {
  width: 84px;
  height: 84px;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 10px;
  border: 1px solid var(--el-border-color-lighter);
  background-color: var(--el-fill-color-light);
  display: flex;
  align-items: center;
  justify-content: center;
}

.preview-banner-box {
  width: 100%;
  height: 126px;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 10px;
  border: 1px solid var(--el-border-color-lighter);
  background-color: var(--el-fill-color-light);
}

.preview-img {
  width: 100%;
  height: 100%;
  display: block;
  cursor: zoom-in;
}

:deep(.el-form-item__label) {
  font-weight: 500 !important;
  padding-bottom: 4px !important;
  font-size: 13px !important;
}

@media (max-width: 768px) {
  .site-config-container {
    padding: 0;
  }
  .sticky-toolbar-card {
    position: static;
  }
  .control-toolbar {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  .control-toolbar .right-btn-group {
    width: 100%;
  }
  .control-toolbar .right-btn-group .el-button {
    flex: 1;
    margin-left: 0;
  }
  .switch-item {
    gap: 12px;
  }
}
</style>
