<template>
  <div class="profile-container">
    <el-row :gutter="24" class="profile-layout" v-loading="pageLoading">
      <!-- 左侧：个人概览卡片 -->
      <el-col :xs="24" :lg="8" class="layout-aside">
        <el-card shadow="never" class="profile-card info-summary-card">
          <div class="user-avatar-wrapper">
            <!-- 鼠标悬停时展示的高科技更换头像遮罩层 -->
            <el-upload
                action="#"
                class="avatar-uploader"
                :show-file-list="false"
                :auto-upload="false"
                :disabled="avatarUploading"
                @change="handleAvatarChange"
            >
              <div class="avatar-preview-container" v-loading="avatarUploading">
                <el-avatar
                    :size="120"
                    :src="getAbsoluteUrl(userForm.avatar) || defaultAvatar"
                    class="user-large-avatar"
                />
                <div class="avatar-hover-mask">
                  <el-icon class="mask-icon"><Upload /></el-icon>
                  <span>更换头像</span>
                </div>
              </div>
            </el-upload>
          </div>

          <div class="user-meta-info">
            <h3 class="user-nickname">{{ userForm.nickname || '系统用户' }}</h3>
            <span class="user-role-badge" v-for="rn in userForm.roleName">
<!--              <el-icon class="role-icon"><Lock /></el-icon>-->
              {{ rn}}
            </span>
          </div>

          <el-divider class="card-divider" />

          <!-- 用户基本指标元数据列表 -->
          <div class="meta-list-details">
            <div class="meta-detail-item">
              <span class="item-label">登录账号</span>
              <span class="item-value monospace-font">{{ userForm.username }}</span>
            </div>
            <div class="meta-detail-item">
              <span class="item-label">绑定手机</span>
              <span class="item-value">{{ userForm.phone || '未绑定' }}</span>
            </div>
            <div class="meta-detail-item">
              <span class="item-label">密保邮箱</span>
              <span class="item-value">{{ userForm.email || '未绑定' }}</span>
            </div>
            <div class="meta-detail-item">
              <span class="item-label">注册时间</span>
              <span class="item-value monospace-font">{{ userForm.createTime || '-' }}</span>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 右侧：属性编辑和安全设置卡片 -->
      <el-col :xs="24" :lg="16" class="layout-main">
        <el-card shadow="never" class="profile-card settings-card">
          <el-tabs v-model="activeTab" class="custom-profile-tabs">
            <!-- 标签页 1：基本信息设置 -->
            <el-tab-pane label="基本设置" name="basic">
              <el-form
                  ref="basicFormRef"
                  :model="userForm"
                  :rules="basicRules"
                  label-position="top"
                  class="settings-form"
              >
                <el-form-item label="登录账号" prop="username">
                  <el-input v-model="userForm.username" disabled class="disabled-field-input" />
                  <p v-if="!userForm.hasPassword" class="form-item-hint">
                    当前为第三方快捷登录账号，尚未设置本地密码。
                    <el-button type="primary" link size="small" @click="activeTab = 'security'">
                      前往设置登录账号与密码
                    </el-button>
                  </p>
                  <p v-else class="form-item-hint">系统登录凭证，具有全局唯一性，不允许自主变更。</p>
                </el-form-item>

                <el-row :gutter="20">
                  <el-col :span="12" :xs="24">
                    <el-form-item label="用户昵称" prop="nickname" required>
                      <el-input v-model="userForm.nickname" placeholder="请起一个好听的名字" maxlength="30" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12" :xs="24">
                    <el-form-item label="绑定手机" prop="phone">
                      <el-input v-model="userForm.phone" placeholder="请输入11位手机号" maxlength="11" />
                    </el-form-item>
                  </el-col>
                </el-row>

                <el-form-item label="密保邮箱">
                  <div class="email-display-row">
                    <el-input
                        :model-value="userForm.email || '未绑定密保邮箱'"
                        disabled
                        class="disabled-field-input"
                    />
                    <el-button type="primary" plain @click="openEmailDialog">
                      {{ userForm.email ? '更换邮箱' : '绑定邮箱' }}
                    </el-button>
                  </div>
                  <p class="form-item-hint">为保障账户安全，绑定或更换密保邮箱需通过新邮箱 6 位验证码校验。</p>
                </el-form-item>

                <el-form-item class="form-submit-item">
                  <el-button
                      type="primary"
                      :loading="submitLoading"
                      class="save-profile-btn"
                      @click="handleSaveProfile"
                  >
                    保存基本设置
                  </el-button>
                </el-form-item>
              </el-form>
            </el-tab-pane>

            <!-- 标签页 2：安全设置（按 hasPassword 分支渲染） -->
            <el-tab-pane :label="userForm.hasPassword ? '修改密码' : '设置账号与密码'" name="security">
              <!-- 分支 A：第三方快捷登录用户首次设置登录账号与初始密码 -->
              <template v-if="!userForm.hasPassword">
                <el-alert
                    type="info"
                    :closable="false"
                    show-icon
                    class="credentials-alert"
                    title="您当前通过第三方快捷登录，设置登录账号和密码后，也可直接使用用户名/邮箱 + 密码登录"
                    description="修改用户名后，原 QQ / GitHub 一键登录仍绑定同一账号，不会丢失任何历史数据。"
                />

                <el-form
                    ref="credentialsFormRef"
                    :model="credentialsForm"
                    :rules="credentialsRules"
                    label-position="top"
                    class="settings-form"
                    @submit.prevent="handleSetupCredentials"
                >
                  <el-form-item label="登录用户名（可选修改）" prop="username">
                    <el-input
                        v-model="credentialsForm.username"
                        placeholder="留空则保留当前用户名"
                        maxlength="32"
                        clearable
                    />
                    <p class="form-item-hint">4~32 位字母、数字、下划线或短横线，仅首次设置密码时可自定义修改。</p>
                  </el-form-item>

                  <el-form-item label="设置登录密码" prop="newPassword" required>
                    <el-input
                        v-model="credentialsForm.newPassword"
                        type="password"
                        show-password
                        placeholder="请输入登录密码（6~20 位）"
                    />
                  </el-form-item>

                  <el-form-item label="确认登录密码" prop="confirmPassword" required>
                    <el-input
                        v-model="credentialsForm.confirmPassword"
                        type="password"
                        show-password
                        placeholder="请再次输入密码进行核对"
                        @keyup.enter="handleSetupCredentials"
                    />
                  </el-form-item>

                  <el-form-item class="form-submit-item">
                    <el-button
                        type="primary"
                        :loading="submitLoading"
                        class="save-profile-btn"
                        @click="handleSetupCredentials"
                    >
                      保存登录账号与密码
                    </el-button>
                  </el-form-item>
                </el-form>
              </template>

              <!-- 分支 B：已设密码用户的常规修改密码流程 -->
              <el-form
                  v-else
                  ref="passwordFormRef"
                  :model="passwordForm"
                  :rules="passwordRules"
                  label-position="top"
                  class="settings-form"
              >
                <el-form-item label="旧密码" prop="oldPassword" required>
                  <el-input
                      v-model="passwordForm.oldPassword"
                      type="password"
                      show-password
                      placeholder="请输入当前正在使用的安全密码"
                  />
                </el-form-item>

                <el-form-item label="新密码" prop="newPassword" required>
                  <el-input
                      v-model="passwordForm.newPassword"
                      type="password"
                      show-password
                      placeholder="请输入新的安全密码 (6~20 位)"
                  />
                </el-form-item>

                <el-form-item label="确认新密码" prop="confirmPassword" required>
                  <el-input
                      v-model="passwordForm.confirmPassword"
                      type="password"
                      show-password
                      placeholder="请再次输入新密码进行核对"
                  />
                </el-form-item>

                <el-form-item class="form-submit-item">
                  <el-button
                      type="danger"
                      :loading="submitLoading"
                      class="save-password-btn"
                      @click="handleSavePassword"
                  >
                    确认修改密码
                  </el-button>
                </el-form-item>
              </el-form>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </el-col>
    </el-row>

    <!-- 绑定 / 更换密保邮箱弹窗 -->
    <el-dialog
        v-model="emailDialogVisible"
        :title="userForm.email ? '更换密保邮箱' : '绑定密保邮箱'"
        width="440px"
        destroy-on-close
        append-to-body
    >
      <el-form
          ref="emailFormRef"
          :model="emailForm"
          :rules="emailRules"
          label-position="top"
          @submit.prevent="handleSubmitEmail"
      >
        <el-form-item v-if="userForm.email" label="当前已绑邮箱">
          <el-input :model-value="userForm.email" disabled />
        </el-form-item>

        <el-form-item label="新邮箱地址" prop="email" required>
          <el-input
              v-model="emailForm.email"
              placeholder="请输入要绑定的新电子邮箱"
              clearable
          />
        </el-form-item>

        <el-form-item label="邮箱验证码" prop="code" required>
          <div class="code-input-row">
            <el-input
                v-model="emailForm.code"
                placeholder="请输入 6 位数字验证码"
                maxlength="6"
                clearable
                @keyup.enter="handleSubmitEmail"
            />
            <el-button
                type="primary"
                plain
                :loading="sendingCode"
                :disabled="codeCountdown > 0"
                class="send-code-btn"
                @click="handleSendEmailCode"
            >
              {{ codeCountdown > 0 ? `${codeCountdown}s 后重发` : '获取验证码' }}
            </el-button>
          </div>
          <p class="form-item-hint">验证码 5 分钟内有效，请前往新邮箱查收（如未收到请检查垃圾邮件箱）。</p>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="emailDialogVisible = false">取 消</el-button>
        <el-button type="primary" :loading="emailSubmitting" @click="handleSubmitEmail">
          {{ userForm.email ? '确认更换' : '确认绑定' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { resetDynamicRoutes } from '@/router'
import { useUserStore } from '@/store/user'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Upload } from '@element-plus/icons-vue'

// 🎯 导入接口契约
import {
  getUserProfileAPI,
  updateProfileAPI,
  updatePasswordAPI,
  setupInitialCredentialsAPI,
  sendEmailCodeAPI,
  updateProfileEmailAPI
} from '@/api/user'
import { getOssHost, getAbsoluteUrl, uploadToOSS } from '@/utils/oss'

const router = useRouter()
const userStore = useUserStore()

const basicFormRef = ref(null)
const passwordFormRef = ref(null)
const credentialsFormRef = ref(null)
const emailFormRef = ref(null)

// 响应式状态控制
const pageLoading = ref(false)
const avatarUploading = ref(false)
const submitLoading = ref(false)
const activeTab = ref('basic')
const ossHost = ref('')

// 绑定/换绑邮箱弹窗状态
const emailDialogVisible = ref(false)
const sendingCode = ref(false)
const emailSubmitting = ref(false)
const codeCountdown = ref(0)
let countdownTimer = null

const emailForm = reactive({
  email: '',
  code: ''
})

const defaultAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'

// 个人基本资料表单
const userForm = reactive({
  id: null,
  username: '',
  nickname: '',
  phone: '',
  email: '',
  avatar: '',
  roleName: '',
  createTime: '',
  hasPassword: true
})

// 第三方快捷登录用户首次设置登录账号与初始密码表单
const credentialsForm = reactive({
  username: '',
  newPassword: '',
  confirmPassword: ''
})

// 安全密码表单
const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// ================== 🎯 前端输入规则验证 ==================

const basicRules = reactive({
  nickname: [
    { required: true, message: '用户昵称不能为空', trigger: 'blur' },
    { min: 1, max: 30, message: '昵称长度应在 1 至 30 个字符之间', trigger: 'blur' }
  ],
  phone: [
    { pattern: /^1[3-9]\d{9}$/, message: '请输入合法的11位手机号码', trigger: 'blur' }
  ]
})

const validateNewEmail = (rule, value, callback) => {
  const trimmed = (value || '').trim()
  if (!trimmed) {
    callback(new Error('请输入新的电子邮箱地址'))
  } else if (userForm.email && trimmed.toLowerCase() === userForm.email.trim().toLowerCase()) {
    callback(new Error('新邮箱不能与当前已绑定的邮箱相同'))
  } else {
    callback()
  }
}

const emailRules = reactive({
  email: [
    { required: true, validator: validateNewEmail, trigger: 'blur' },
    { type: 'email', message: '请输入合法的电子邮箱地址', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入 6 位数字验证码', trigger: 'blur' },
    { pattern: /^\d{6}$/, message: '验证码必须为 6 位数字', trigger: 'blur' }
  ]
})

// 二次密码一致性校验器
const validateConfirmPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请再次输入新密码进行确认'))
  } else if (value !== passwordForm.newPassword) {
    callback(new Error('两次输入的新密码不一致，请仔细核对'))
  } else {
    callback()
  }
};

const validateCredentialsUsername = (rule, value, callback) => {
  const trimmed = (value || '').trim()
  // 留空或保持与当前用户名一致时，不强制改名，由后端保留原用户名
  if (!trimmed || trimmed === userForm.username) {
    callback()
  } else if (!/^[a-zA-Z0-9_-]{4,32}$/.test(trimmed)) {
    callback(new Error('用户名需为 4~32 位字母、数字、下划线或短横线'))
  } else {
    callback()
  }
}

const validateCredentialsConfirmPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请再次输入密码进行确认'))
  } else if (value !== credentialsForm.newPassword) {
    callback(new Error('两次输入的密码不一致，请仔细核对'))
  } else {
    callback()
  }
}

const credentialsRules = reactive({
  username: [
    { validator: validateCredentialsUsername, trigger: 'blur' }
  ],
  newPassword: [
    { required: true, message: '请输入登录密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度应在 6 至 20 个字符之间', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, validator: validateCredentialsConfirmPassword, trigger: 'blur' }
  ]
})

const passwordRules = reactive({
  oldPassword: [
    { required: true, message: '请输入原密码', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度应在 6 至 20 个字符之间', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, validator: validateConfirmPassword, trigger: 'blur' }
  ]
})

// 变更头像事件
const handleAvatarChange = async (uploadFile) => {
  const rawFile = uploadFile.raw
  if (!rawFile) return

  // 前置大小限制拦截 (限制 2MB)
  if (rawFile.size / 1024 / 1024 > 2) {
    ElMessage.error('上传头像图片大小不能超过 2MB!')
    return
  }

  avatarUploading.value = true
  try {
    const uploadResult = await uploadToOSS(rawFile, 'image')
    userForm.avatar = uploadResult.key // 保存相对路径给表单对象

    // 🎯 核心交互亮点：自动调用更新接口，保存新头像
    await updateProfileAPI({
      id: userForm.id,
      nickname: userForm.nickname,
      phone: userForm.phone,
      avatar: userForm.avatar
    })

    ElMessage.success('头像已同步更新至云端')
    // 实时同步更新本地 Header 和 Sidebar 视图组件缓存
    syncLocalUserInfo()
  } catch (error) {
    ElMessage.error('更换头像失败，请检查配置')
  } finally {
    avatarUploading.value = false
  }
}

// ================== 🎯 密保邮箱验证码换绑 ==================

const startCodeCountdown = (seconds = 60) => {
  if (countdownTimer) clearInterval(countdownTimer)
  codeCountdown.value = seconds
  countdownTimer = setInterval(() => {
    if (codeCountdown.value <= 1) {
      clearInterval(countdownTimer)
      countdownTimer = null
      codeCountdown.value = 0
    } else {
      codeCountdown.value--
    }
  }, 1000)
}

const openEmailDialog = () => {
  emailForm.email = ''
  emailForm.code = ''
  emailDialogVisible.value = true
}

const handleSendEmailCode = async () => {
  if (!emailFormRef.value || sendingCode.value || codeCountdown.value > 0) return
  try {
    await emailFormRef.value.validateField('email')
  } catch {
    return
  }

  sendingCode.value = true
  try {
    await sendEmailCodeAPI(emailForm.email.trim())
    ElMessage.success('验证码已发送至新邮箱，请注意查收')
    startCodeCountdown(60)
  } catch (error) {
    console.error('发送邮箱验证码失败:', error)
  } finally {
    sendingCode.value = false
  }
}

const handleSubmitEmail = () => {
  if (!emailFormRef.value || emailSubmitting.value) return
  emailFormRef.value.validate(async (valid) => {
    if (!valid) return
    emailSubmitting.value = true
    try {
      const targetEmail = emailForm.email.trim()
      await updateProfileEmailAPI({
        email: targetEmail,
        code: emailForm.code.trim()
      })
      userForm.email = targetEmail
      syncLocalUserInfo()
      ElMessage.success('密保邮箱更新成功')
      emailDialogVisible.value = false
    } catch (error) {
      console.error('验证并更新邮箱失败:', error)
    } finally {
      emailSubmitting.value = false
    }
  })
}

// ================== 🎯 核心表单提交 ==================

// 1. 保存基本设置
const handleSaveProfile = () => {
  if (!basicFormRef.value) return
  basicFormRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        await updateProfileAPI({
          id: userForm.id,
          nickname: userForm.nickname.trim(),
          phone: userForm.phone,
          avatar: userForm.avatar
        })
        ElMessage.success('基本资料修改成功')
        syncLocalUserInfo() // 实时同步侧栏和顶部栏视图
      } catch (error) {
        console.error(error)
      } finally {
        submitLoading.value = false
      }
    }
  })
}

// 2. 第三方用户首次设置登录账号与初始密码
const handleSetupCredentials = () => {
  if (!credentialsFormRef.value || submitLoading.value) return
  credentialsFormRef.value.validate(async (valid) => {
    if (!valid) return
    submitLoading.value = true
    try {
      const trimmedUsername = (credentialsForm.username || '').trim()
      const payload = {
        newPassword: credentialsForm.newPassword
      }
      if (trimmedUsername && trimmedUsername !== userForm.username) {
        payload.username = trimmedUsername
      }

      await setupInitialCredentialsAPI(payload)
      ElMessage.success('设置成功，您现在也可使用用户名/邮箱 + 密码登录')

      credentialsForm.newPassword = ''
      credentialsForm.confirmPassword = ''
      await fetchUserProfile()
      syncLocalUserInfo()
    } catch (error) {
      console.error('首次设置登录凭证失败:', error)
    } finally {
      submitLoading.value = false
    }
  })
}

// 3. 修改密码提交
const handleSavePassword = () => {
  if (!passwordFormRef.value) return
  passwordFormRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        await updatePasswordAPI({
          oldPassword: passwordForm.oldPassword,
          newPassword: passwordForm.newPassword
        })

        // 密码修改成功后，由于安全校验失效，强制登出重新认证
        ElMessageBox.alert(
            '安全密码修改成功！为了保障账户安全，系统将即时退出当前会话，请使用新密码重新登录。',
            '安全控制提示',
            {
              confirmButtonText: '确定',
              type: 'success',
              callback: () => {
                userStore.clearAuth()
                resetDynamicRoutes()
                router.push('/login')
              }
            }
        )
      } catch (error) {
        console.error(error)
      } finally {
        submitLoading.value = false
      }
    }
  })
}

// ================== 🎯 视图与缓存实时同步 ==================

// 修改成功后，统一通过 Pinia Store 同步，Header 等视图会自动响应更新
const syncLocalUserInfo = () => {
  userStore.setUserInfo({
    id: userForm.id,
    username: userForm.username,
    nickname: userForm.nickname,
    phone: userForm.phone,
    email: userForm.email,
    avatar: userForm.avatar,
    roleName: userForm.roleName,
    createTime: userForm.createTime
  })
}

// 初始化加载个人资料
const fetchUserProfile = async () => {
  pageLoading.value = true
  try {
    const res = await getUserProfileAPI()
    Object.assign(userForm, res)
    userForm.hasPassword = res?.hasPassword !== false
    if (!userForm.hasPassword) {
      credentialsForm.username = userForm.username || ''
    }
  } catch (error) {
    console.error('获取个人资料失败:', error)
    // 降级兜底：从 Store 中拉取缓存信息，防止接口挂了页面空白
    if (userStore.userInfo && Object.keys(userStore.userInfo).length > 0) {
      Object.assign(userForm, userStore.userInfo)
    }
  } finally {
    pageLoading.value = false
  }
}

onMounted(async () => {
  try {
    ossHost.value = await getOssHost()
  } catch (e) {
    console.error('加载OSS上传域失败:', e)
  }
  await fetchUserProfile()
})

onUnmounted(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
})
</script>

<style scoped>
/* ================== 🌈 容器与卡片骨架调整 ================== */
.profile-container {
  padding: 24px;
  background-color: var(--el-bg-color-page);
  min-height: calc(100vh - 60px);
  box-sizing: border-box;
}

.profile-layout {
  align-items: stretch;
}

.profile-card {
  border-radius: 12px;
  border: 1px solid var(--el-border-color-light);
  background-color: var(--el-bg-color-overlay);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.02);
  height: 100%;
}

/* ================== 👤 左侧卡片美化 ================== */
.info-summary-card {
  text-align: center;
  padding: 24px 12px;
}

.user-avatar-wrapper {
  display: flex;
  justify-content: center;
  margin-bottom: 20px;
}

.avatar-preview-container {
  width: 120px;
  height: 120px;
  position: relative;
  border-radius: 50%;
  overflow: hidden;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.user-large-avatar {
  border: 2px solid var(--el-border-color-light);
  transition: transform 0.3s ease;
}

.avatar-hover-mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #fff;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  opacity: 0;
  transition: opacity 0.25s ease-in-out;
}

.avatar-preview-container:hover .avatar-hover-mask {
  opacity: 1;
}

.avatar-preview-container:hover .user-large-avatar {
  transform: scale(1.05);
}

.mask-icon {
  font-size: 20px;
}

.user-meta-info {
  margin-bottom: 24px;
}

.user-nickname {
  font-size: 20px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  margin: 0 0 10px 0;
}

.user-role-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
  border: 1px solid var(--el-color-primary-light-8);
  padding: 4px 12px;
  border-radius: 20px;
  font-weight: 600;
}

.role-icon {
  font-size: 13px;
}

.card-divider {
  margin: 20px 0;
}

.meta-list-details {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 0 12px;
}

.meta-detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13.5px;
}

.item-label {
  color: var(--el-text-color-secondary);
  font-weight: 500;
}

.item-value {
  color: var(--el-text-color-primary);
  font-weight: 600;
}

.monospace-font {
  font-family: monospace;
}

/* ================== ⚙️ 右侧卡片与 Tab 菜单 ================== */
.settings-card {
  padding: 12px 24px;
}

:deep(.custom-profile-tabs .el-tabs__item) {
  font-size: 15px;
  font-weight: 600;
  padding: 0 24px;
  height: 48px;
}

.credentials-alert {
  margin-top: 16px;
  border-radius: 10px;
}

.settings-form {
  padding: 24px 0 12px 0;
}

:deep(.settings-form .el-form-item__label) {
  font-weight: 600;
  color: var(--el-text-color-regular);
  padding-bottom: 8px;
  font-size: 13.5px;
}

:deep(.settings-form .el-input__inner) {
  height: 40px;
}

.disabled-field-input {
  cursor: not-allowed;
}

.email-display-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.code-input-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
}

.send-code-btn {
  flex-shrink: 0;
  min-width: 112px;
}

.form-item-hint {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
  margin: 6px 0 0 0;
  line-height: 1.4;
}

.form-submit-item {
  margin-top: 32px;
}

.save-profile-btn {
  border-radius: 8px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(180, 83, 9, 0.15);
  height: 40px;
  padding: 0 24px;
}

.save-password-btn {
  border-radius: 8px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(245, 108, 108, 0.15);
  height: 40px;
  padding: 0 24px;
}

@media (max-width: 768px) {
  .profile-container {
    padding: 0;
  }
  .layout-main {
    margin-top: 14px;
  }
  .settings-card {
    padding: 8px 12px;
  }
}
</style>