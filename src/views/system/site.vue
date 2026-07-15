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
      <el-card class="control-card" shadow="never">
        <div class="control-toolbar">
          <div class="left-info">
            <h3 class="config-title">全局网站配置</h3>
            <p class="config-subtitle">管理前台门户站点的核心元数据、运营公告、SEO 优化及安全核心参数</p>
          </div>
          <div class="right-btn-group">
            <el-button :icon="Refresh" class="action-btn" @click="resetConfigForm">重置修改</el-button>
            <el-button
                type="primary"
                :icon="Check"
                class="save-btn"
                :loading="submitLoading"
                @click="submitConfigForm"
            >
              保存全局配置
            </el-button>
          </div>
        </div>
      </el-card>

      <el-row :gutter="16" style="margin-top: 16px;">
        <el-col :xs="24" :sm="24" :md="14" :lg="16" :xl="16">
          <el-card class="config-card" shadow="never">
            <template #header>
              <div class="card-header-title">
                <el-icon><Monitor /></el-icon>
                <span>基础信息配置</span>
              </div>
            </template>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="网站名称 (Site Name)" prop="siteName" required>
                  <el-input v-model="configForm.siteName" placeholder="如：极客聚合后台管理系统" maxlength="50" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="站点域名 (Domain)" prop="siteDomain" required>
                  <el-input v-model="configForm.siteDomain" placeholder="如：https://admin.geek.com" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="备案号 (ICP)" prop="icpRecord">
                  <el-input v-model="configForm.icpRecord" placeholder="如：京ICP备2026xxxx号-1" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="公安联网备案" prop="policeRecord">
                  <el-input v-model="configForm.policeRecord" placeholder="如：京公网安备 110xxxxx号" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="开站建站时间 (Establish Date)" prop="createSiteTime">
                  <el-date-picker
                      v-model="configForm.createSiteTime"
                      type="date"
                      placeholder="选择建站初始日期"
                      value-format="YYYY-MM-DD"
                      style="width: 100%"
                  />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="版权所有宣告 (Copyright)" prop="copyright">
                  <el-input v-model="configForm.copyright" placeholder="如：Copyright © 2026 GeekTeam." />
                </el-form-item>
              </el-col>
            </el-row>
          </el-card>

          <el-card class="config-card" shadow="never" style="margin-top: 16px;">
            <template #header>
              <div class="card-header-title">
                <el-icon><Notification /></el-icon>
                <span>全局公告与动态通知 (Notice)</span>
              </div>
            </template>

            <div class="switch-item" style="margin-bottom: 12px; padding: 0;">
              <div class="switch-label-group">
                <span class="switch-title">启用全站顶部公告条</span>
                <span class="switch-desc">开启后将在前台首页顶部以高亮跑马灯形式循环播放下方内容</span>
              </div>
              <el-form-item prop="enableNotice" label-width="0" style="margin-bottom: 0;">
                <el-switch v-model="configForm.enableNotice" active-value="1" inactive-value="0"/>
              </el-form-item>
            </div>

            <el-form-item label="公告详细内容" prop="noticeContent">
              <el-input
                  v-model="configForm.noticeContent"
                  type="textarea"
                  :rows="4"
                  placeholder="请输入面向全站读者的系统通知，支持简单纯文本或 HTML 标签..."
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

            <el-form-item label="核心检索关键词 (SEO Keywords)" prop="seoKeywords">
              <el-input
                  v-model="configForm.seoKeywords"
                  placeholder="多个关键词请用英文逗号隔开，如：后台框架, Vue3, SpringBoot"
                  maxlength="200"
              />
            </el-form-item>

            <el-form-item label="站点描述元数据 (SEO Description)" prop="seoDescription">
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

        <el-col :xs="24" :sm="24" :md="10" :lg="8" :xl="8">
          <el-card class="config-card" shadow="never">
            <template #header>
              <div class="card-header-title">
                <el-icon><Picture /></el-icon>
                <span>站点视觉资产</span>
              </div>
            </template>

            <el-form-item label="站点 LOGO" prop="siteLogo">
              <div class="media-uploader-wrapper" v-loading="logoUploading" element-loading-text="正在上传...">
                <div class="preview-logo-box" v-if="configForm.siteLogo">
                  <img :src="configForm.siteLogo" alt="Logo Preview" />
                </div>
                <el-input v-model="configForm.siteLogo" placeholder="请输入或上传图片 URL" style="margin-bottom: 8px;">
                  <template #append><span class="code-text select-all">URL</span></template>
                </el-input>
                <el-upload
                    action="#"
                    :show-file-list="false"
                    :http-request="handleLogoUpload"
                    accept="image/*"
                >
                  <el-button type="primary" plain size="small">点击上传新 LOGO</el-button>
                </el-upload>
              </div>
            </el-form-item>

            <el-divider style="margin: 16px 0;" />

            <el-form-item label="博客首页巨幕背景图 (Home Banner)" prop="homeBackgroundImage">
              <div class="media-uploader-wrapper" v-loading="bannerUploading" element-loading-text="正在上传...">
                <div class="preview-banner-box" v-if="configForm.homeBackgroundImage">
                  <img :src="configForm.homeBackgroundImage" alt="Banner Preview" />
                </div>
                <el-input v-model="configForm.homeBackgroundImage" placeholder="请输入或上传大图 URL" style="margin-bottom: 8px;">
                  <template #append><span class="code-text select-all">URL</span></template>
                </el-input>
                <el-upload
                    action="#"
                    :show-file-list="false"
                    :http-request="handleBannerUpload"
                    accept="image/*"
                >
                  <el-button type="success" plain size="small">更换主页背景图</el-button>
                </el-upload>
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
                <span class="switch-title">站点运行状态 (Site Status)</span>
                <span class="switch-desc">关闭后前台门户将阻断访问，进入系统维护页面</span>
              </div>
              <el-form-item prop="siteStatus" label-width="0">
                <el-switch v-model="configForm.siteStatus" active-value='1' inactive-value='0' />
              </el-form-item>
            </div>

            <el-divider style="margin: 14px 0;" />

            <div class="switch-item">
              <div class="switch-label-group">
                <span class="switch-title">
                  <el-icon style="vertical-align: middle; margin-right: 4px; color: var(--el-color-success)"><ChatDotSquare /></el-icon>
                  前台在线聊天框 (Live Chat)
                </span>
                <span class="switch-desc">控制前台右下角在线客服/实时聊天室组件的显示</span>
              </div>
              <el-form-item prop="showChatWidget" label-width="0">
                <el-switch v-model="configForm.showChatWidget" active-value='1' inactive-value='0' />
              </el-form-item>
            </div>

            <el-divider style="margin: 14px 0;" />

            <div class="switch-item">
              <div class="switch-label-group">
                <span class="switch-title">评论先审后发 (Audit Switch)</span>
                <span class="switch-desc">开启后用户评论需在后台人工审核后才会公开在前台显示</span>
              </div>
              <el-form-item prop="isAuditComment" label-width="0">
                <el-switch v-model="configForm.isAuditComment" active-value="1" inactive-value="0" />
              </el-form-item>
            </div>

            <el-divider style="margin: 14px 0;" />

            <div class="switch-item">
              <div class="switch-label-group">
                <span class="switch-title">文章赞赏功能 (Reward Function)</span>
                <span class="switch-desc">控制前台文章详情页末尾“打赏/赞赏”按钮的显示</span>
              </div>
              <el-form-item prop="enableReward" label-width="0">
                <el-switch v-model="configForm.enableReward" active-value="1" inactive-value="0" />
              </el-form-item>
            </div>

            <el-divider style="margin: 14px 0;" />

            <div class="switch-item">
              <div class="switch-label-group">
                <span class="switch-title">新用户注册开关</span>
                <span class="switch-desc">关闭后前台将隐藏注册入口，仅允许后台人工开户</span>
              </div>
              <el-form-item prop="allowRegister" label-width="0">
                <el-switch v-model="configForm.allowRegister" active-value="1" inactive-value="0" />
              </el-form-item>
            </div>

            <el-divider style="margin: 14px 0;" />

            <el-form-item label="全局技术支持邮箱" prop="adminEmail">
              <el-input v-model="configForm.adminEmail" placeholder="如：sys-support@geek.com" />
            </el-form-item>
          </el-card>
        </el-col>
      </el-row>
    </el-form>
  </div>
</template>

<script setup>
import {onMounted, reactive, ref} from 'vue'
import {ElMessage, ElMessageBox} from 'element-plus'
import {ChatDotSquare, Check, Monitor, Notification, Picture, Refresh, Search, Setting} from '@element-plus/icons-vue'
import {getConfig, getOSSSignatureAPI, saveConfig} from "@/api/system.js";

const configFormRef = ref(null)
const loading = ref(false)
const submitLoading = ref(false)

// 🎯 独立控制图片上传时的局部 Loading
const logoUploading = ref(false)
const bannerUploading = ref(false)

let configForm = reactive({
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
  enableNotice: "1",
  noticeContent: '',
  siteStatus: "1",
  showChatWidget: "1",
  commentNeedCheck: "1",
  enableReward: "1",
  allowRegister: "1",
  isAuditComment:"1",
  adminEmail: ''
})

const configRules = reactive({
  siteName: [{ required: true, message: '站点名称不能为空', trigger: 'blur' }],
  siteDomain: [
    { required: true, message: '站点访问域名不能为空', trigger: 'blur' },
    { type: 'url', message: '请输入合法有效的 URL 地址', trigger: 'blur' }
  ],
  adminEmail: [{ type: 'email', message: '请输入正确的电子邮箱格式', trigger: 'blur' }]
})

// ================== 🎯 核心：前端获取签名并直传 OSS 逻辑 ==================
const uploadFileToOssViaPolicy = async (file) => {
  // 1. 向后端请求 OSS 签名凭证
  const policyRes = await getOSSSignatureAPI({ type: 'image' })
  // 假设后端返回的标准结构里包含：host(存储桶外网地址), policy, signature, accessId, dir(指定上传目录)
  const credentials = policyRes.params || policyRes

  const { host, policy, signature, OSSAccessKeyId, dir } = credentials

  // 2. 动态生成文件名，防止重名覆盖（这里简单用时间戳+随机数，也可以保留原后缀）
  const suffix = file.name.substring(file.name.lastIndexOf('.'))
  const filename = `${dir}${new Date().getTime()}_${Math.floor(Math.random() * 10000)}${suffix}`
  // 3. 严格按照阿里云 OSS 要求组装 FormData
  // ⚠️ 注意：file 必须是表单的最后一项，顺序不能错！
  const formData = new FormData()
  formData.append('key', filename)                       // 存储在 OSS 的完整路径
  formData.append('policy', policy)                     // 策略
  formData.append('OSSAccessKeyId', OSSAccessKeyId)           // 签名
  formData.append('success_action_status', '200')       // 让 OSS 成功时返回 200 状态码
  formData.append('Signature', signature)               // 签名
  formData.append('file', file)                         // 真实的二机制文件对象

  // 4. 直接向阿里云 OSS 的 Host 地址发起 Post 请求
  await fetch(host, { method: 'POST', body: formData }, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })

  // 5. 拼接出最终可公开访问的图片绝对 URL 地址并返回
  // 有的项目 host 不带协议，需要注意拼上 https://
  return host.endsWith('/') ? `${host}${filename}` : `${host}/${filename}`
}

// 🎯 处理 LOGO 上传与回显
const handleLogoUpload = async (options) => {
  logoUploading.value = true
  try {
    const imgUrl = await uploadFileToOssViaPolicy(options.file)
    if (imgUrl) {
      configForm.siteLogo = imgUrl // 驱动页面实时回显
      ElMessage.success('LOGO 签名直传成功')
    }
  } catch (error) {
    console.error('LOGO上传失败:', error)
    ElMessage.error('获取签名或上传至 OSS 失败')
  } finally {
    logoUploading.value = false
  }
}

// 🎯 处理主页背景大图上传与回显
const handleBannerUpload = async (options) => {
  bannerUploading.value = true
  try {
    const imgUrl = await uploadFileToOssViaPolicy(options.file)
    if (imgUrl) {
      configForm.homeBackgroundImage = imgUrl // 驱动页面实时回显
      ElMessage.success('主页背景图签名直传成功')
    }
  } catch (error) {
    console.error('背景图上传失败:', error)
    ElMessage.error('背景图上传至 OSS 失败')
  } finally {
    bannerUploading.value = false
  }
}

// ================== 数据加载与更新 ==================

const fetchSiteConfig = async () => {
  loading.value = true
  try {
    const res = await getConfig()
    if (res) {
      Object.assign(configForm, res)
    }
      // 数据清洗避免后端类型不匹配带来的表单未激活问题
    //   const booleanKeys = ['enableNotice', 'showChatWidget', 'commentNeedCheck', 'enableReward', 'allowRegister']
    //   booleanKeys.forEach(key => {
    //     if (res[key] !== undefined) {
    //       configForm[key] = res[key] === 'true' || res[key] === true || res[key] === 1
    //     }
    //   })
    // }
    loading.value = false
  } catch (error) {
    console.error(error)
    loading.value = false
  }
}

const submitConfigForm = () => {
  if (!configFormRef.value) return
  configFormRef.value.validate(async (valid) => {
    if (valid) {
      if (configForm.siteStatus === "0") {
        try {
          await ElMessageBox.confirm(
              `警告：确定要执行「关闭全局网站」操作吗？<br/><br/>
            <span style="color: #ff2a6d; font-weight: bold;">
              [高危影响]：关闭站点后，外部公开门户将立刻切断用户访问，并全面展示系统维护提示！
            </span>`,
              '站点生产运行安全警告',
              { confirmButtonText: '确定关闭站点', cancelButtonText: '取消', type: 'warning', dangerouslyUseHTMLString: true }
          )
        } catch { return }
      }

      submitLoading.value = true
      try {
        await saveConfig(configForm)
        ElMessage.success("全局参数保存成功")
        submitLoading.value = false
      } catch (error) {
        submitLoading.value = false
      }
    }
  })
}

const resetConfigForm = () => {
  ElMessageBox.confirm('确定要放弃当前对表单做出的所有修改吗？', '重置确认', {
    confirmButtonText: '确定重置', cancelButtonText: '取消', type: 'info'
  }).then(() => { fetchSiteConfig() }).catch(() => {})
}

onMounted(() => { fetchSiteConfig() })
</script>

<style scoped>
.site-config-container {
  padding: 5px;
}

.control-card, .config-card {
  border-radius: 8px;
  border: 1px solid var(--el-border-color-light);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.015);
}

.control-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.config-title {
  margin: 0 0 4px 0;
  font-size: 16px;
  color: var(--el-text-color-primary);
  font-weight: 600;
}

.config-subtitle {
  margin: 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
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
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.15);
  transition: all 0.2s;
}

.save-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(64, 158, 255, 0.3);
}

.code-text {
  font-family: monospace;
  font-size: 12px;
  background-color: var(--el-fill-color-light);
  padding: 0 6px;
  color: var(--el-color-primary-dark-2);
}

.select-all {
  user-select: all;
}

.switch-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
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
  font-size: 11.5px;
  color: var(--el-text-color-placeholder);
}

.media-uploader-wrapper {
  width: 100%;
}

/* 🎯 LOGO 的小预览框样式 */
.preview-logo-box {
  width: 80px;
  height: 80px;
  border-radius: 6px;
  overflow: hidden;
  margin-bottom: 10px;
  border: 1px solid var(--el-border-color-lighter);
  background-color: var(--el-fill-color-light);
  display: flex;
  align-items: center;
  justify-content: center;
}

.preview-logo-box img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

/* 🎯 封面大图预览区样式 */
.preview-banner-box {
  width: 100%;
  height: 120px;
  border-radius: 6px;
  overflow: hidden;
  margin-bottom: 10px;
  border: 1px solid var(--el-border-color-lighter);
  background-color: var(--el-fill-color-light);
}

.preview-banner-box img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: all 0.3s;
}

.preview-banner-box img:hover {
  transform: scale(1.02);
}

:deep(.el-form-item__label) {
  font-weight: 500 !important;
  padding-bottom: 4px !important;
  font-size: 13px !important;
}
</style>