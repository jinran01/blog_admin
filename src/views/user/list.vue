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

        <el-form-item label="状态" prop="status">
          <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 140px">
            <el-option label="正常" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" class="action-btn" @click="handleQuery">检索</el-button>
          <el-button :icon="Refresh" class="action-btn" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 工具栏与数据表格 -->
    <el-card class="table-card" shadow="never" style="margin-top: 16px">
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
          <el-button :icon="Refresh" circle @click="fetchUserList" />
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
<!--        <el-table-column label="用户ID" prop="id" width="100" align="center" />-->
        <el-table-column label="序号" type="index" width="70" align="center" />
        <!-- 头像列 -->
        <el-table-column label="头像" width="110" align="center">
          <template #default="{ row }">
            <el-avatar
                :size="44"
                :src="getAbsoluteUrl(row.avatar) || defaultAvatar"
                class="table-user-avatar"
            />
          </template>
        </el-table-column>

        <el-table-column label="登录账号 (Username)" prop="username" min-width="150" />

        <el-table-column label="用户昵称" prop="nickname" min-width="150" />

        <el-table-column label="拥有的角色" prop="roleName" min-width="180">
          <template #default="{ row }">
            <!-- 支持多角色渲染为优雅的标签列表 -->
            <div class="role-tags-group" v-if="row.roleName">
              <el-tag
                  v-for="role in row.roleName"
                  size="small"
                  class="role-tag-item"
              >
                {{ role}}
              </el-tag>
            </div>
            <span v-else class="text-placeholder">-</span>
          </template>
        </el-table-column>
        <el-table-column label="登录类型" prop="loginType" width="120" align="center">
          <template #default="scope">
            <el-tag :type="loginTypeMap[scope.row.loginType]?.type || 'info'">
              {{ loginTypeMap[scope.row.loginType]?.text || '未知' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="登录IP" prop="loginIp" />
        <el-table-column label="状态" prop="status" width="100" align="center">
          <template #default="{ row }">
            <el-switch
                v-model="row.status"
                :active-value="1"
                :inactive-value="0"
                @change="handleStatusChange(row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="最后登录时间" prop="lastLoginTime" width="180" align="center" />
        <el-table-column label="创建时间" prop="createTime" width="180" align="center" />

        <!-- 动作操作栏 -->
        <el-table-column label="操作" width="200" align="center" fixed="right">
          <template #default="{ row }">
            <!-- 🎯 优化操作：新增重置密码按钮 -->
            <el-button type="info" link :icon="Key" @click="handleResetPassword(row)">
              重置密码
            </el-button>
            <el-button type="warning" link :icon="Edit" @click="handleEditUser(row)">
              编辑
            </el-button>
            <el-button type="danger" link :icon="Delete" @click="handleDeleteUser(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页控制栏 -->
      <div class="pagination-container">
        <el-pagination
            v-model:current-page="queryParams.pageNum"
            v-model:page-size="queryParams.pageSize"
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
                @change="handleAvatarChange"
            >
              <div class="avatar-preview-container">
                <el-avatar
                    :size="90"
                    :src="getAbsoluteUrl(userForm.avatar) || defaultAvatar"
                    class="user-upload-avatar"
                />
                <div class="avatar-hover-mask">
                  <el-icon class="mask-icon"><Upload /></el-icon>
                  <span>更换</span>
                </div>
              </div>
            </el-upload>
            <p class="upload-hint">支持 JPG/PNG 格式，大小不超过 2MB</p>
          </div>
        </el-form-item>

        <el-row :gutter="15">
          <!-- 账号 -->
          <el-col :span="12">
            <el-form-item label="登录账号 (Username)" prop="username" required>
              <el-input
                  v-model="userForm.username"
                  placeholder="请输入登录账号"
                  :disabled="userForm.id !== null"
                  maxlength="20"
              />
            </el-form-item>
          </el-col>

          <!-- 密码 (仅在新增时必填且显示) -->
          <el-col :span="12" v-if="userForm.id === null">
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
          <el-col :span="12">
            <el-form-item label="用户昵称" prop="nickname" required>
              <el-input v-model="userForm.nickname" placeholder="请输入用户昵称" maxlength="30" />
            </el-form-item>
          </el-col>

          <!-- 角色分配 (🎯 核心优化：开启 multiple 选项以实现支持多选绑定角色，绑定到 roleIds 数组中) -->
          <el-col :span="12">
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
          <el-button type="primary" :loading="submitLoading" @click="submitUserForm">确 定</el-button>
        </div>
      </template>
    </el-dialog>
    <!-- 🎯 新增：密码重置专用弹窗 -->
    <el-dialog
        v-model="resetDialogVisible"
        title="重置用户密码"
        width="420px"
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
          <el-input
              v-model="resetForm.password"
              type="password"
              show-password
              placeholder="请输入 6-20 位的新登录密码"
              maxlength="20"
          />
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
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Edit, Delete, Upload, Key} from '@element-plus/icons-vue'

// 导入接口契约
import { getUserPageAPI, saveOrUpdateUserAPI, deleteUserAPI, changeUserStatusAPI,resetUserPasswordAPI } from '@/api/user'
import { getRoleListAPI } from '@/api/role'
import { getOSSSignatureAPI } from '@/api/system'

const queryFormRef = ref(null)
const userFormRef = ref(null)
const resetFormRef = ref(null)

// 基础状态控制
const loading = ref(false)
const submitLoading = ref(false)
const userList = ref([])
const sysRoles = ref([])
const total = ref(0)
const ossHost = ref('')
const dialogVisible = ref(false)
const dialogTitle = ref('')
const resetSubmitLoading = ref(false)

const defaultAvatar = 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'
// 🎯 登录类型字典映射
const loginTypeMap = {
  1: { text: '普通', type: 'primary' }, // 蓝色标签
  2: { text: 'QQ', type: 'warning' },   // 黄色/橙色标签
  3: { text: 'Github', type: 'dark' }       // 或者是 'info' 灰色标签
}
// 过滤查询条件
const queryParams = reactive({
  pageNum: 1,
  pageSize: 10,
  username: '',
  status: null
})

// 弹框表单（🎯 核心优化：roleId 字段替换为 roleIds 数组结构，完美支持多选操作）
const userForm = reactive({
  id: null,
  username: '',
  password: '',
  nickname: '',
  avatar: '',
  roleIds: []
})
// 🎯 新增：重置密码响应式状态与表单数据绑定
const resetDialogVisible = ref(false)
const resetForm = reactive({
  id: null,
  nickname: '',
  password: ''
})

// 🎯 新增：密码独立重置校验规则
const resetRules = reactive({
  password: [
    { required: true, message: '新密码不能为空', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度应在 6 至 20 个字符之间', trigger: 'blur' }
  ]
})
// 表单输入校验规则
const userRules = reactive({
  username: [
    { required: true, message: '请输入登录账号', trigger: 'blur' },
    { min: 3, max: 20, message: '账号长度应在 3 至 20 个字符之间', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入初始密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度应在 6 至 20 个字符之间', trigger: 'blur' }
  ],
  nickname: [
    { required: true, message: '请输入用户昵称', trigger: 'blur' }
  ],
  roleIds: [
    // 🎯 核心优化：将多选的数组型验证契约类型调整为 array 类型
    { type: 'array', required: true, message: '请分配至少一个系统角色', trigger: 'change' }
  ]
})

// ================== 🎯 相对路径转绝对 URL 引擎 ==================

const getAbsoluteUrl = (path) => {
  if (!path) return ''
  if (path.startsWith('http') || path.startsWith('data:')) return path
  return `${ossHost.value}/${path}`
}

// ================== 🎯 列表数据加载 ==================

// 获取分页用户列表
const fetchUserList = async () => {
  loading.value = true
  try {
    const res = await getUserPageAPI(queryParams)
    userList.value = res.records || []
    total.value = res.total || 0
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

// 查询检索
const handleQuery = () => {
  queryParams.pageNum = 1
  fetchUserList()
}

// 重置检索条件
const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  queryParams.pageNum = 1
  fetchUserList()
}

// 分页展现数变化
const handleSizeChange = (val) => {
  queryParams.pageSize = val
  fetchUserList()
}

// 当前页码变化
const handleCurrentChange = (val) => {
  queryParams.pageNum = val
  fetchUserList()
}

// ================== 🎯 状态快速切换接口 ==================

const handleStatusChange = async (row) => {
  try {
    await changeUserStatusAPI(row.id, row.status)
    ElMessage.success(`用户「${row.nickname}」已成功${row.status === 1 ? '开启' : '封禁/禁用'}`)
  } catch (error) {
    row.status = row.status === 1 ? 0 : 1
    console.error(error)
  }
}

// ================== 🎯 头像 OSS 上传引擎 ==================

const uploadToOSS = async (file) => {
  try {
    const signatureRes = await getOSSSignatureAPI({ type: 'image' })
    const { accessId, policy, signature, dir, host } = signatureRes
    ossHost.value = host

    const suffix = file.name.substring(file.name.lastIndexOf('.'))
    const randomName = `${new Date().getTime()}_${Math.floor(Math.random() * 10000)}`
    const key = `${dir}${randomName}${suffix}`

    const formData = new FormData()
    formData.append('key', key)
    formData.append('OSSAccessKeyId', accessId)
    formData.append('policy', policy)
    formData.append('Signature', signature)
    formData.append('success_action_status', '200')
    formData.append('file', file)

    const response = await fetch(host, { method: 'POST', body: formData })
    if (response.status === 200) {
      return { url: `${host}/${key}`, key: key }
    }
    throw new Error('OSS直传拒绝')
  } catch (error) {
    throw new Error('直传授权异常')
  }
}

const handleAvatarChange = async (uploadFile) => {
  const rawFile = uploadFile.raw
  if (!rawFile) return

  if (rawFile.size / 1024 / 1024 > 2) {
    ElMessage.error('上传头像图片大小不能超过 2MB!')
    return
  }

  try {
    submitLoading.value = true
    const uploadResult = await uploadToOSS(rawFile)
    userForm.avatar = uploadResult.key
    ElMessage.success('头像临时上传成功，提交表单后将永久生效')
  } catch (error) {
    ElMessage.error('头像上传至云端失败')
  } finally {
    submitLoading.value = false
  }
}

// ================== 🎯 新增与编辑操作 ==================

const handleAddUser = () => {
  dialogTitle.value = '新增用户'
  userForm.id = null
  userForm.username = ''
  userForm.password = ''
  userForm.nickname = ''
  userForm.avatar = ''
  userForm.roleIds = [] // 🎯 初始化为空数组
  dialogVisible.value = true
}

const handleEditUser = (row) => {
  dialogTitle.value = '编辑用户'
  userForm.id = row.id
  userForm.username = row.username
  userForm.nickname = row.nickname
  userForm.avatar = row.avatar
  // 🎯 核心回显：从返回的行信息中提取用户对应的角色 ID 数组（确保后端 UserVO 已同步支持了 List<Long> roleIds）
  userForm.roleIds = row.roleIds || []
  dialogVisible.value = true
}

const submitUserForm = () => {
  if (!userFormRef.value) return
  userFormRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        const postData = { ...userForm }
        if (postData.id !== null) {
          delete postData.password // 编辑状态不回传明文初始密码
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
// ================== 🎯 重置密码逻辑实现 ==================

// 唤起重置密码弹层
const handleResetPassword = (row) => {
  resetForm.id = row.id
  resetForm.nickname = row.nickname
  resetForm.password = ''
  resetDialogVisible.value = true
}

// 提交密码重置
const submitResetForm = () => {
  if (!resetFormRef.value) return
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
// ================== 🎯 物理删除用户 ==================

const handleDeleteUser = (row) => {
  ElMessageBox.confirm(
      `警告：确定要永久注销并物理删除用户「${row.nickname}」吗？这一操作无法撤销！`,
      '高危注销审计确认',
      {
        confirmButtonText: '确定物理删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    try {
      await deleteUserAPI(row.id)
      ElMessage.success('用户已被成功安全注销移除')
      if (userList.value.length === 1 && queryParams.pageNum > 1) {
        queryParams.pageNum--
      }
      fetchUserList()
    } catch (error) {
      console.error(error)
    }
  }).catch(() => {})
}

// 初始化周期
onMounted(async () => {
  try {
    //TODO 改为获取oss-host
    const sig = await getOSSSignatureAPI({ type: 'image' })
    ossHost.value = sig.params.host
  } catch (e) {
    console.error('加载OSS公共存储域失败:', e)
  }
  fetchUserList()
  fetchSysRoles()
})
</script>

<style scoped>
/* ================== 🌈 布局与表格样式美化 ================== */
.user-manager-container {
  padding: 5px;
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
  margin-bottom: 16px;
}

/* 按钮微动效 */
.action-btn {
  border-radius: 6px;
  font-weight: 500;
  transition: all 0.2s;
}

.publish-btn {
  border-radius: 6px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.15);
  transition: all 0.2s;
}

.publish-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(64, 158, 255, 0.3);
}

/* 角色标签美化 */
.role-tags-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.role-tag-item {
  font-weight: 500;
  border-radius: 6px;
}

.table-user-avatar {
  border: 1.5px solid var(--el-border-color-light);
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.text-placeholder {
  color: var(--el-text-color-placeholder);
  font-size: 13px;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

/* ================== 👤 弹窗及头像直传上传区域 ================== */
.avatar-form-item {
  margin-bottom: 28px !important;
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