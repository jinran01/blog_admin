<template>
  <div class="user-manager-container">
    <!-- 顶部过滤检索区域 -->
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef" class="filter-form" @submit.prevent>
        <el-form-item label="用户名" prop="username">
          <el-input
              v-model="queryParams.username"
              placeholder="请输入账号 / 姓名"
              clearable
              style="width: 220px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item label="系统角色" prop="roleId">
          <el-select
              v-model="queryParams.roleId"
              placeholder="全部角色"
              clearable
              style="width: 150px"
              @change="handleQuery"
          >
            <el-option
                v-for="role in sysRoles"
                :key="role.id"
                :label="role.roleName"
                :value="role.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="状态" prop="status">
          <el-select
              v-model="queryParams.status"
              placeholder="全部状态"
              clearable
              style="width: 140px"
              @change="handleQuery"
          >
            <el-option label="正常" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" class="action-btn" @click="handleQuery">搜索</el-button>
          <el-button :icon="Refresh" class="action-btn" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 工具栏与数据表格 -->
    <el-card class="table-card" shadow="never" style="margin-top: 15px">
      <div class="table-toolbar">
        <div class="left-btn-group">
          <el-button
              type="primary"
              :icon="Plus"
              class="publish-btn"
              @click="handleAddUser"
          >
            新增用户
          </el-button>
        </div>
        <div class="right-btn-group">
          <el-tooltip content="刷新列表" placement="top">
            <el-button :icon="Refresh" circle :loading="loading" @click="fetchUserList" />
          </el-tooltip>
        </div>
      </div>

      <!-- 用户数据展示表格 -->
      <el-table
          v-loading="loading"
          :data="userList"
          style="width: 100%"
          border
          stripe
      >
        <el-table-column label="序号" type="index" :index="getRowIndex" width="70" align="center" />

        <!-- 头像列 -->
        <el-table-column label="头像" width="96" align="center">
          <template #default="{ row }">
            <el-avatar
                :size="42"
                :src="getAbsoluteUrl(row.avatar) || defaultAvatar"
                icon="UserFilled"
                class="table-user-avatar"
            />
          </template>
        </el-table-column>

        <el-table-column label="登录账号" prop="username" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span>{{ row.username }}</span>
            <el-tag v-if="isCurrentUser(row)" size="small" type="success" effect="plain" style="margin-left: 6px">
              当前
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="用户昵称" prop="nickname" min-width="140" show-overflow-tooltip />

        <el-table-column label="拥有的角色" prop="roleName" min-width="170">
          <template #default="{ row }">
            <div class="role-tags-group" v-if="Array.isArray(row.roleName) && row.roleName.length > 0">
              <el-tag
                  v-for="role in row.roleName"
                  :key="role"
                  size="small"
                  class="role-tag-item"
              >
                {{ role }}
              </el-tag>
            </div>
            <span v-else class="text-placeholder">-</span>
          </template>
        </el-table-column>

        <el-table-column label="登录类型" prop="loginType" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="loginTypeMap[row.loginType]?.type || 'info'">
              {{ loginTypeMap[row.loginType]?.text || '未知' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="登录IP" prop="loginIp" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            <span>{{ row.loginIp || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="在线状态" prop="online" width="96" align="center">
          <template #default="{ row }">
            <span class="online-status-badge" :class="row.online ? 'is-online' : 'is-offline'">
              <i class="status-dot" />
              {{ row.online ? '在线' : '离线' }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="状态" prop="status" width="100" align="center">
          <template #default="{ row }">
            <el-tooltip
                :content="isCurrentUser(row) ? '不能禁用当前登录账号' : (row.status === 1 ? '点击禁用该账号' : '点击启用该账号')"
                placement="top"
            >
              <el-switch
                  v-model="row.status"
                  :active-value="1"
                  :inactive-value="0"
                  :disabled="isCurrentUser(row)"
                  :loading="statusLoadingId === row.id"
                  :before-change="() => handleStatusChange(row)"
              />
            </el-tooltip>
          </template>
        </el-table-column>

        <el-table-column label="最后登录时间" prop="lastLoginTime" width="170" align="center">
          <template #default="{ row }">
            <span>{{ row.lastLoginTime || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="创建时间" prop="createTime" width="170" align="center">
          <template #default="{ row }">
            <span>{{ row.createTime || '-' }}</span>
          </template>
        </el-table-column>

        <!-- 动作操作栏 -->
        <el-table-column label="操作" width="265" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="{ row }">
            <el-button
                v-if="row.online && !isCurrentUser(row)"
                type="danger"
                link
                :icon="SwitchButton"
                :loading="kickoutLoadingId === row.id"
                @click="handleKickoutUser(row)"
            >
              下线
            </el-button>
            <el-button type="info" link :icon="Key" @click="handleResetPassword(row)">
              重置密码
            </el-button>
            <el-button type="warning" link :icon="Edit" @click="handleEditUser(row)">
              编辑
            </el-button>
            <el-tooltip v-if="isCurrentUser(row)" content="不能删除当前登录账号" placement="top">
              <span style="display: inline-flex">
                <el-button type="danger" link :icon="Delete" disabled>
                  删除
                </el-button>
              </span>
            </el-tooltip>
            <el-button
                v-else
                type="danger"
                link
                :icon="Delete"
                :loading="deletingId === row.id"
                @click="handleDeleteUser(row)"
            >
              删除
            </el-button>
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

    <!-- 用户新增/编辑弹窗 -->
    <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="520px"
        destroy-on-close
        append-to-body
        class="custom-dialog"
    >
      <el-form
          ref="userFormRef"
          :model="userForm"
          :rules="userRules"
          label-position="top"
          @submit.prevent="submitUserForm"
      >
        <!-- 头像上传/预览区 -->
        <el-form-item label="用户头像" class="avatar-form-item">
          <div class="user-avatar-upload-wrapper">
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
                    :size="90"
                    :src="getAbsoluteUrl(userForm.avatar) || defaultAvatar"
                    class="user-upload-avatar"
                />
                <div class="avatar-hover-mask">
                  <el-icon class="mask-icon"><Upload /></el-icon>
                  <span>{{ avatarUploading ? '上传中' : '更换' }}</span>
                </div>
              </div>
            </el-upload>
            <p class="upload-hint">支持 JPG/PNG/WebP 格式，大小不超过 2MB</p>
          </div>
        </el-form-item>

        <el-row :gutter="15">
          <!-- 账号 -->
          <el-col :xs="24" :sm="12">
            <el-form-item label="登录账号" prop="username" :required="userForm.id === null">
              <el-input
                  v-model="userForm.username"
                  placeholder="请输入登录账号"
                  :disabled="userForm.id !== null"
                  :maxlength="userForm.id === null ? 20 : undefined"
              />
            </el-form-item>
          </el-col>

          <!-- 密码 (仅在新增时必填且显示) -->
          <el-col :xs="24" :sm="12" v-if="userForm.id === null">
            <el-form-item label="初始密码" prop="password" required>
              <el-input
                  v-model="userForm.password"
                  type="password"
                  show-password
                  placeholder="密码不少于6位"
                  maxlength="20"
              />
            </el-form-item>
          </el-col>

          <!-- 昵称 -->
          <el-col :xs="24" :sm="12">
            <el-form-item label="用户昵称" prop="nickname" required>
              <el-input v-model="userForm.nickname" placeholder="请输入用户昵称" maxlength="30" />
            </el-form-item>
          </el-col>

          <!-- 角色分配 -->
          <el-col :xs="24" :sm="12">
            <el-form-item label="分配系统角色" prop="roleIds" required>
              <el-select
                  v-model="userForm.roleIds"
                  placeholder="请选择分配的角色"
                  multiple
                  collapse-tags
                  collapse-tags-tooltip
                  style="width: 100%"
              >
                <el-option
                    v-for="role in sysRoles"
                    :key="role.id"
                    :label="role.roleName"
                    :value="role.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button type="primary" :loading="submitLoading" :disabled="avatarUploading" @click="submitUserForm">
            确 定
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 密码重置专用弹窗 -->
    <el-dialog
        v-model="resetDialogVisible"
        title="重置用户密码"
        width="440px"
        destroy-on-close
        append-to-body
        class="custom-dialog"
    >
      <el-form
          ref="resetFormRef"
          :model="resetForm"
          :rules="resetRules"
          label-position="top"
          @submit.prevent="submitResetForm"
      >
        <el-form-item label="用户昵称">
          <el-input v-model="resetForm.nickname" disabled />
        </el-form-item>

        <el-form-item label="新密码" prop="password" required>
          <div class="reset-password-row">
            <el-input
                v-model="resetForm.password"
                type="password"
                show-password
                placeholder="请输入 6-20 位的新登录密码"
                maxlength="20"
            />
            <el-button plain :icon="CopyDocument" @click="handleGeneratePassword">
              随机生成
            </el-button>
          </div>
          <p class="form-item-hint">可点击「随机生成」自动创建 12 位高强度密码并复制到剪贴板。</p>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="resetDialogVisible = false">取 消</el-button>
          <el-button type="primary" :loading="resetSubmitLoading" @click="submitResetForm">确 定</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Edit, Delete, Upload, Key, CopyDocument, SwitchButton } from '@element-plus/icons-vue'
import { getUserPageAPI, saveOrUpdateUserAPI, deleteUserAPI, changeUserStatusAPI, resetUserPasswordAPI, kickoutUserAPI } from '@/api/user'
import { getRoleListAPI } from '@/api/role'
import { useDevice } from '@/composables/useDevice'
import { useUserStore } from '@/store/user'
import { getOssHost, getAbsoluteUrl, uploadToOSS } from '@/utils/oss'

const route = useRoute()
const router = useRouter()
const pagePath = route.path
const { isMobile } = useDevice()
const userStore = useUserStore()

const queryFormRef = ref(null)
const userFormRef = ref(null)
const resetFormRef = ref(null)

// 基础状态控制
const loading = ref(false)
const statusLoadingId = ref(null)
const deletingId = ref(null)
const kickoutLoadingId = ref(null)
const avatarUploading = ref(false)
const submitLoading = ref(false)
const userList = ref([])
const sysRoles = ref([])
const total = ref(0)
const dialogVisible = ref(false)
const dialogTitle = ref('')
const resetSubmitLoading = ref(false)

const currentUserId = computed(() => userStore.userInfo?.id)
const currentUsername = computed(() => userStore.userInfo?.username)
const isCurrentUser = (row) => {
  if (!row) return false
  if (currentUserId.value != null && row.id != null) {
    return Number(row.id) === Number(currentUserId.value)
  }
  return !!currentUsername.value && row.username === currentUsername.value
}

const defaultAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'

// 登录类型字典映射
const loginTypeMap = {
  1: { text: '普通', type: 'primary' },
  2: { text: 'QQ', type: 'warning' },
  3: { text: 'GitHub', type: 'info' }
}

// 过滤查询条件
const queryParams = reactive({
  current: 1,
  size: 10,
  username: '',
  roleId: null,
  status: null
})

// 弹框表单
const userForm = reactive({
  id: null,
  username: '',
  password: '',
  nickname: '',
  avatar: '',
  roleIds: []
})

// 重置密码表单
const resetDialogVisible = ref(false)
const resetForm = reactive({
  id: null,
  nickname: '',
  password: ''
})

const resetRules = reactive({
  password: [
    { required: true, message: '新密码不能为空', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度应在 6 至 20 个字符之间', trigger: 'blur' }
  ]
})

// 表单输入校验规则
const validateUsername = (rule, value, callback) => {
  // 编辑已有用户时账号为禁用状态（QQ / GitHub 等第三方登录账号可能为超长 OpenID），跳过长度校验
  if (userForm.id !== null) {
    return callback()
  }
  if (!value || !value.trim()) {
    return callback(new Error('请输入登录账号'))
  }
  if (value.length < 3 || value.length > 20) {
    return callback(new Error('账号长度应在 3 至 20 个字符之间'))
  }
  callback()
}

const userRules = reactive({
  username: [
    { validator: validateUsername, trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入初始密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度应在 6 至 20 个字符之间', trigger: 'blur' }
  ],
  nickname: [
    { required: true, message: '请输入用户昵称', trigger: 'blur' }
  ],
  roleIds: [
    { type: 'array', required: true, message: '请分配至少一个系统角色', trigger: 'change' }
  ]
})

const getRowIndex = (index) => (queryParams.current - 1) * queryParams.size + index + 1

// 获取分页用户列表
const fetchUserList = async () => {
  loading.value = true
  try {
    const params = {
      current: queryParams.current,
      size: queryParams.size,
      username: queryParams.username.trim() || undefined,
      roleId: queryParams.roleId !== null && queryParams.roleId !== '' ? queryParams.roleId : undefined,
      status: queryParams.status !== null && queryParams.status !== '' ? queryParams.status : undefined
    }
    const res = await getUserPageAPI(params)
    userList.value = (res?.records || []).map((item) => ({
      ...item,
      status: Number(item.status) === 1 || item.status === true ? 1 : 0
    }))
    total.value = res?.total || 0
  } catch (error) {
    console.error('加载用户分页列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 加载系统全量角色列表
const fetchSysRoles = async () => {
  try {
    const res = await getRoleListAPI()
    sysRoles.value = res || []
  } catch (error) {
    console.error('加载系统角色数据源失败:', error)
  }
}

const handleQuery = () => {
  queryParams.current = 1
  fetchUserList()
}

const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  queryParams.username = ''
  queryParams.roleId = null
  queryParams.status = null
  if (route.query.roleId !== undefined) {
    const nextQuery = { ...route.query }
    delete nextQuery.roleId
    router.replace({ path: route.path, query: nextQuery })
  }
  queryParams.current = 1
  fetchUserList()
}

const handleSizeChange = (val) => {
  queryParams.size = val
  queryParams.current = 1
  fetchUserList()
}

const handleCurrentChange = (val) => {
  queryParams.current = val
  fetchUserList()
}

// 状态快速切换
const handleStatusChange = async (row) => {
  if (isCurrentUser(row)) {
    ElMessage.warning('不能禁用当前登录账号')
    return false
  }
  const nextStatus = row.status === 1 ? 0 : 1
  statusLoadingId.value = row.id
  try {
    await changeUserStatusAPI(row.id, nextStatus)
    ElMessage.success(`用户「${row.nickname || row.username}」已成功${nextStatus === 1 ? '启用' : '禁用'}`)
    return true
  } catch (error) {
    console.error(error)
    return false
  } finally {
    statusLoadingId.value = null
  }
}

const handleAvatarChange = async (uploadFile) => {
  const rawFile = uploadFile.raw
  if (!rawFile) return

  if (rawFile.size / 1024 / 1024 > 2) {
    ElMessage.error('上传头像图片大小不能超过 2MB!')
    return
  }

  avatarUploading.value = true
  try {
    const uploadResult = await uploadToOSS(rawFile, 'image')
    userForm.avatar = uploadResult.key
    ElMessage.success('头像上传成功，提交表单后将永久生效')
  } catch (error) {
    ElMessage.error('头像上传至云端失败')
  } finally {
    avatarUploading.value = false
  }
}

// 新增与编辑操作
const handleAddUser = () => {
  fetchSysRoles()
  dialogTitle.value = '新增用户'
  userForm.id = null
  userForm.username = ''
  userForm.password = ''
  userForm.nickname = ''
  userForm.avatar = ''
  userForm.roleIds = []
  dialogVisible.value = true
}

const handleEditUser = (row) => {
  fetchSysRoles()
  dialogTitle.value = '编辑用户'
  userForm.id = row.id
  userForm.username = row.username
  userForm.nickname = row.nickname
  userForm.avatar = row.avatar
  userForm.roleIds = Array.isArray(row.roleIds) ? [...row.roleIds] : []
  dialogVisible.value = true
}

const submitUserForm = () => {
  if (!userFormRef.value || submitLoading.value || avatarUploading.value) return
  userFormRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        const postData = { ...userForm }
        if (postData.id !== null) {
          delete postData.password
        }
        await saveOrUpdateUserAPI(postData)
        ElMessage.success(`${dialogTitle.value}成功`)
        dialogVisible.value = false
        fetchUserList()
      } catch (error) {
        console.error(error)
      } finally {
        submitLoading.value = false
      }
    }
  })
}

// 重置密码逻辑
const handleResetPassword = (row) => {
  resetForm.id = row.id
  resetForm.nickname = row.nickname || row.username
  resetForm.password = ''
  resetDialogVisible.value = true
}

const handleGeneratePassword = async () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%'
  let pwd = ''
  for (let i = 0; i < 12; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  resetForm.password = pwd
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(pwd)
      ElMessage.success('已生成 12 位随机密码并复制到剪贴板')
    } else {
      ElMessage.success('已生成 12 位随机密码，请点击右侧小眼睛查看并复制')
    }
  } catch {
    ElMessage.success('已生成 12 位随机密码，请点击右侧小眼睛查看并复制')
  }
}

const submitResetForm = () => {
  if (!resetFormRef.value || resetSubmitLoading.value) return
  resetFormRef.value.validate(async (valid) => {
    if (valid) {
      resetSubmitLoading.value = true
      try {
        await resetUserPasswordAPI(resetForm.id, resetForm.password)
        ElMessage.success(`用户「${resetForm.nickname}」的密码已重置成功`)
        resetDialogVisible.value = false
      } catch (error) {
        console.error('密码重置失败:', error)
      } finally {
        resetSubmitLoading.value = false
      }
    }
  })
}

// 强制下线指定在线用户
const handleKickoutUser = (row) => {
  if (isCurrentUser(row) || kickoutLoadingId.value === row.id) return
  ElMessageBox.confirm(
      `确定要强制踢出用户「${row.nickname || row.username}」的在线会话吗？对方当前登录态将立即失效。`,
      '强制下线确认',
      {
        confirmButtonText: '确定下线',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    kickoutLoadingId.value = row.id
    try {
      await kickoutUserAPI(row.id)
      ElMessage.success(`已强制下线用户「${row.nickname || row.username}」`)
      await fetchUserList()
    } catch (error) {
      console.error('强制下线用户失败:', error)
    } finally {
      kickoutLoadingId.value = null
    }
  }).catch(() => {})
}

// 物理删除用户
const handleDeleteUser = (row) => {
  if (isCurrentUser(row)) {
    ElMessage.warning('不能删除当前登录账号')
    return
  }
  if (deletingId.value === row.id) return
  ElMessageBox.confirm(
      `警告：确定要永久注销并物理删除用户「${row.nickname || row.username}」吗？这一操作无法撤销！`,
      '高危注销审计确认',
      {
        confirmButtonText: '确定物理删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    deletingId.value = row.id
    try {
      await deleteUserAPI(row.id)
      ElMessage.success('用户已被成功安全注销移除')
      if (userList.value.length === 1 && queryParams.current > 1) {
        queryParams.current--
      }
      await fetchUserList()
    } catch (error) {
      console.error(error)
    } finally {
      deletingId.value = null
    }
  }).catch(() => {})
}

const syncRoleIdFromQuery = () => {
  if (route.query.roleId !== undefined && route.query.roleId !== '') {
    const parsed = Number(route.query.roleId)
    if (!Number.isNaN(parsed)) {
      queryParams.roleId = parsed
      queryParams.current = 1
      return true
    }
  }
  return false
}

watch(
  () => route.query.roleId,
  () => {
    if (route.path !== pagePath) return
    if (syncRoleIdFromQuery()) {
      fetchUserList()
    }
  }
)

onMounted(async () => {
  syncRoleIdFromQuery()
  try {
    await getOssHost()
  } catch (e) {
    console.error('加载OSS公共存储域失败:', e)
  }
  fetchUserList()
  fetchSysRoles()
})
</script>

<style scoped>
.user-manager-container {
  padding: 16px;
  background-color: var(--el-bg-color-page);
  min-height: calc(100vh - 84px);
}

.filter-card, .table-card {
  border-radius: 8px;
  border: 1px solid var(--el-border-color-light);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.015);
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

.action-btn {
  border-radius: 6px;
  font-weight: 500;
  transition: all 0.2s;
}

.publish-btn {
  border-radius: 6px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(180, 83, 9, 0.15);
  transition: all 0.2s;
}

.publish-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(180, 83, 9, 0.28);
}

.role-tags-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.role-tag-item {
  font-weight: 500;
  border-radius: 6px;
}

.online-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 500;
}

.online-status-badge .status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  display: inline-block;
}

.online-status-badge.is-online {
  color: var(--el-color-success);
}

.online-status-badge.is-online .status-dot {
  background-color: var(--el-color-success);
  box-shadow: 0 0 0 3px var(--el-color-success-light-8);
}

.online-status-badge.is-offline {
  color: var(--el-text-color-placeholder);
}

.online-status-badge.is-offline .status-dot {
  background-color: var(--el-text-color-placeholder);
}

.table-user-avatar {
  border: 1.5px solid var(--el-border-color-light);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.text-placeholder {
  color: var(--el-text-color-placeholder);
  font-size: 13px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  padding-bottom: 6px;
}

.avatar-form-item {
  margin-bottom: 24px !important;
}

.user-avatar-upload-wrapper {
  display: flex;
  align-items: center;
  gap: 20px;
  width: 100%;
}

.avatar-preview-container {
  width: 90px;
  height: 90px;
  position: relative;
  border-radius: 50%;
  overflow: hidden;
  cursor: pointer;
  border: 2px dashed var(--el-border-color);
  transition: all 0.25s ease-in-out;
}

.avatar-uploader:hover .avatar-preview-container {
  border-color: var(--el-color-primary);
}

.user-upload-avatar {
  background: none;
  width: 100%;
  height: 100%;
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
  gap: 4px;
  font-size: 11px;
  font-weight: 500;
  opacity: 0;
  transition: opacity 0.2s ease-in-out;
}

.avatar-preview-container:hover .avatar-hover-mask {
  opacity: 1;
}

.mask-icon {
  font-size: 16px;
}

.upload-hint {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
  line-height: 1.4;
}

.reset-password-row {
  display: flex;
  gap: 8px;
  width: 100%;
}

.form-item-hint {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
  margin: 6px 0 0;
  line-height: 1.4;
}

.custom-dialog {
  border-radius: 12px;
  overflow: hidden;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
