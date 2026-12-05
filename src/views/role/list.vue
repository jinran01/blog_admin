<template>
  <div class="role-manager-container">
    <!-- 顶部过滤条件搜索区域 -->
    <el-card class="filter-card" shadow="never">
      <el-form :inline="true" :model="queryParams" ref="queryFormRef" class="filter-form" @submit.prevent>
        <el-form-item label="角色名称" prop="roleName">
          <el-input
              v-model="queryParams.roleName"
              placeholder="请输入角色名称"
              clearable
              style="width: 200px"
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item label="角色标识" prop="roleCode">
          <el-input
              v-model="queryParams.roleCode"
              placeholder="如：admin, editor"
              clearable
              style="width: 200px"
              @keyup.enter="handleQuery"
          />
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
              @click="handleAddRole"
          >
            新增角色
          </el-button>
        </div>
        <div class="right-btn-group">
          <el-button :icon="Refresh" circle @click="fetchRoleList" />
        </div>
      </div>

      <!-- 数据展示表格 -->
      <el-table
          v-loading="loading"
          :data="roleList"
          style="width: 100%"
          border
          stripe
      >
<!--        <el-table-column label="角色ID" prop="id" width="100" align="center" />-->
        <el-table-column label="序号" type="index" width="70" align="center" />
        <el-table-column label="角色名称" prop="roleName" min-width="150" />

        <el-table-column label="角色标识" prop="roleCode" min-width="150">
          <template #default="{ row }">
            <span class="code-text select-all">{{ row.roleCode }}</span>
          </template>
        </el-table-column>

        <el-table-column label="描述" prop="description" min-width="200" :show-overflow-tooltip="true" />

        <el-table-column label="创建时间" prop="createTime" width="180" align="center" />

        <!-- 动作操作栏：🎯 已经完美解耦为：分配菜单、分配权限 两个平行操作 -->
        <el-table-column label="操作" width="260" align="center" :fixed="isMobile ? false : 'right'">
          <template #default="{ row }">
            <el-button type="primary" link :icon="Menu" @click="handleAssignMenu(row)">
              菜单
            </el-button>
            <el-button type="success" link :icon="Lock" @click="handleAssignPermission(row)">
              权限
            </el-button>
            <el-button type="warning" link :icon="Edit" @click="handleEditRole(row)">
              编辑
            </el-button>
            <el-button type="danger" link :icon="Delete" @click="handleDeleteRole(row)">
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

    <!-- 弹窗：角色信息新增/编辑 -->
    <el-dialog
        v-model="dialogVisible"
        :title="dialogTitle"
        width="500px"
        destroy-on-close
        append-to-body
        class="custom-dialog"
    >
      <el-form
          ref="roleFormRef"
          :model="roleForm"
          :rules="roleRules"
          label-position="top"
          @submit.prevent="submitRoleForm"
      >
        <el-form-item label="角色名称" prop="roleName" required>
          <el-input v-model="roleForm.roleName" placeholder="如：首席架构师、运营主编" maxlength="50" />
        </el-form-item>

        <el-form-item label="角色标识" prop="roleCode" required>
          <el-input
              v-model="roleForm.roleCode"
              placeholder="英文小写标识，如：admin, editor"
              :disabled="roleForm.id !== null"
              maxlength="30"
          />
          <p class="form-item-hint">系统内部路由及按钮鉴权唯一标识，创建后不支持修改。</p>
        </el-form-item>

        <el-form-item label="角色描述" prop="description">
          <el-input
              v-model="roleForm.description"
              type="textarea"
              :rows="3"
              placeholder="请简要配置当前角色的分工与权限边界说明"
              maxlength="200"
              show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取 消</el-button>
          <el-button type="primary" :loading="submitLoading" @click="submitRoleForm">确 定</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 🎯 独立的抽屉 1：分配菜单路由权限 -->
    <el-drawer
        v-model="menuDrawerVisible"
        title="分配角色菜单权限"
        size="450px"
        direction="rtl"
        destroy-on-close
    >
      <div class="drawer-content" v-loading="menuDrawerLoading">
        <div class="drawer-header-info">
          <h4 class="active-role-title">当前配置角色：<span class="highlight">{{ activeRole.roleName }}</span></h4>
          <p class="drawer-subtitle">请在下方树形图勾选该角色允许访问的前端菜单导航：</p>
        </div>

        <div class="tree-actions">
          <el-button size="small" plain @click="handleTreeCheckAll(menuTreeRef, menuTreeData)">全选</el-button>
          <el-button size="small" plain @click="handleTreeClear(menuTreeRef)">清空</el-button>
          <el-button size="small" plain @click="handleTreeExpand(menuTreeRef, true)">展开全部</el-button>
          <el-button size="small" plain @click="handleTreeExpand(menuTreeRef, false)">折叠全部</el-button>
        </div>

        <div class="tree-wrapper">
          <el-tree
              ref="menuTreeRef"
              :data="menuTreeData"
              show-checkbox
              node-key="id"
              :props="{ label: 'title', children: 'children' }"
              default-expand-all
              class="custom-menu-tree"
          />
        </div>
      </div>
      <template #footer>
        <div class="drawer-footer-buttons">
          <el-button @click="menuDrawerVisible = false">取 消</el-button>
          <el-button type="primary" :loading="menuSubmitLoading" @click="submitRoleMenus">
            保存菜单配置
          </el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 🎯 独立的抽屉二：分配 API 资源及功能权限 (Permission) -->
    <el-drawer
        v-model="permissionDrawerVisible"
        title="分配角色功能与 API 权限"
        size="480px"
        direction="rtl"
        destroy-on-close
    >
      <div class="drawer-content" v-loading="permissionDrawerLoading">
        <div class="drawer-header-info">
          <h4 class="active-role-title">当前配置角色：<span class="highlight">{{ activeRole.roleName }}</span></h4>
          <p class="drawer-subtitle">请在下方权限资源树中，勾选当前角色允许调用的后端 API 接口动作：</p>
        </div>

        <div class="tree-actions">
          <el-button size="small" plain @click="handleTreeCheckAll(permissionTreeRef, permissionTreeData)">全选</el-button>
          <el-button size="small" plain @click="handleTreeClear(permissionTreeRef)">清空</el-button>
          <el-button size="small" plain @click="handleTreeExpand(permissionTreeRef, true)">展开全部</el-button>
          <el-button size="small" plain @click="handleTreeExpand(permissionTreeRef, false)">折叠全部</el-button>
        </div>

        <div class="tree-wrapper">
          <el-tree
              ref="permissionTreeRef"
              :data="permissionTreeData"
              show-checkbox
              node-key="id"
              :props="{ label: 'name', children: 'children' }"
              default-expand-all
              class="custom-menu-tree"
          />
        </div>
      </div>
      <template #footer>
        <div class="drawer-footer-buttons">
          <el-button @click="permissionDrawerVisible = false">取 消</el-button>
          <el-button type="primary" :loading="permissionSubmitLoading" @click="submitRolePermissions">
            保存权限配置
          </el-button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick, h } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Edit, Delete, Share, Menu, Lock } from '@element-plus/icons-vue'

// 导入角色全量 API
import {
  getRolePageAPI,
  saveOrUpdateRoleAPI,
  deleteRoleAPI,
  getRoleMenuIdsAPI,
  saveRoleMenusAPI,
  getRolePermissionIdsAPI,
  saveRolePermissionsAPI
} from '@/api/role'

// 导入菜单树与全新权限树数据源
import { getMenuTreeListAPI } from '@/api/menu'
import { getPermissionTreeAPI } from '@/api/permission' // 🎯 引入自关联权限树 API
import { useDevice } from '@/composables/useDevice'

const { isMobile } = useDevice()

const queryFormRef = ref(null)
const roleFormRef = ref(null)

// 两套 Tree 组件的 DOM 钩子引用
const menuTreeRef = ref(null)
const permissionTreeRef = ref(null)

// 基础列表状态
const loading = ref(false)
const submitLoading = ref(false)
const roleList = ref([])
const total = ref(0)
const activeRole = ref({})

// 🎯 菜单分配状态机
const menuDrawerVisible = ref(false)
const menuDrawerLoading = ref(false)
const menuSubmitLoading = ref(false)
const menuTreeData = ref([])

// 🎯 功能权限 (Permission) 分配状态机
const permissionDrawerVisible = ref(false)
const permissionDrawerLoading = ref(false)
const permissionSubmitLoading = ref(false)
const permissionTreeData = ref([])

// 查询检索条件
const queryParams = reactive({
  current: 1,
  size: 10,
  roleName: '',
  roleCode: ''
})

// 表单输入校验规则
const roleRules = reactive({
  roleName: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
  roleCode: [
    { required: true, message: '请输入角色全局唯一标识', trigger: 'blur' },
    { pattern: /^[a-z_]+$/, message: '标识只能由英文小写字母与下划线组成', trigger: 'blur' }
  ]
})

// ================== 🎯 基础检索与辅助递归算法 ==================

// 获取分页角色列表
const fetchRoleList = async () => {
  loading.value = true
  try {
    const res = await getRolePageAPI(queryParams)
    roleList.value = res.records || []
    total.value = res.total || 0
  } catch (error) {
    console.error('获取系统角色分页失败:', error)
  } finally {
    loading.value = false
  }
}

// 🎯 通用叶子回显过滤算法（完美防父子联动回显 Bug）
// 联动（check-strictly=false）状态下，只需给底层叶子节点传打勾状态，el-tree 会自动反向渲染横线（半选）或打勾（全选）
const getCheckedLeafKeys = (treeData, activeIds) => {
  const leafKeys = []
  const findLeaf = (nodes) => {
    nodes.forEach(node => {
      // 判定是否是没有子节点的末端叶子
      if (!node.children || node.children.length === 0) {
        if (activeIds.includes(node.id)) {
          leafKeys.push(node.id)
        }
      } else {
        findLeaf(node.children)
      }
    })
  }
  findLeaf(treeData)
  return leafKeys
}

const getAllNodeIds = (treeData) => {
  const ids = []
  const walk = (nodes) => {
    nodes.forEach((node) => {
      ids.push(node.id)
      if (node.children && node.children.length > 0) {
        walk(node.children)
      }
    })
  }
  walk(treeData || [])
  return ids
}

const handleTreeCheckAll = (treeRef, treeData) => {
  if (!treeRef) return
  treeRef.setCheckedKeys(getAllNodeIds(treeData))
}

const handleTreeClear = (treeRef) => {
  if (!treeRef) return
  treeRef.setCheckedKeys([])
}

const handleTreeExpand = (treeRef, expanded) => {
  if (!treeRef || !treeRef.store) return
  const nodesMap = treeRef.store.nodesMap || {}
  Object.values(nodesMap).forEach((node) => {
    node.expanded = expanded
  })
}

const handleQuery = () => {
  queryParams.current = 1
  fetchRoleList()
}

const resetQuery = () => {
  if (queryFormRef.value) {
    queryFormRef.value.resetFields()
  }
  queryParams.current = 1
  fetchRoleList()
}

const handleSizeChange = (val) => {
  queryParams.size = val
  queryParams.current = 1
  fetchRoleList()
}

const handleCurrentChange = (val) => {
  queryParams.current = val
  fetchRoleList()
}

// ================== 🎯 角色实体属性维护 ==================

const handleAddRole = () => {
  dialogTitle.value = '新增角色'
  roleForm.id = null
  roleForm.roleName = ''
  roleForm.roleCode = ''
  roleForm.description = ''
  dialogVisible.value = true
}

const handleEditRole = (row) => {
  dialogTitle.value = '编辑角色'
  roleForm.id = row.id
  roleForm.roleName = row.roleName
  roleForm.roleCode = row.roleCode
  roleForm.description = row.description
  dialogVisible.value = true
}

const submitRoleForm = () => {
  if (!roleFormRef.value) return
  roleFormRef.value.validate(async (valid) => {
    if (valid) {
      submitLoading.value = true
      try {
        await saveOrUpdateRoleAPI(roleForm)
        ElMessage.success(`${dialogTitle.value}成功`)
        dialogVisible.value = false
        fetchRoleList()
      } catch (error) {
        console.error(error)
      } finally {
        submitLoading.value = false
      }
    }
  })
}

// ================== 🎯 功能 1 实现：分配菜单路由 ==================

// 打开分配菜单抽屉
const handleAssignMenu = async (row) => {
  activeRole.value = { ...row }
  menuDrawerVisible.value = true
  menuDrawerLoading.value = true

  try {
    // 1. 加载全局前端导航菜单树
    const menuTree = await getMenuTreeListAPI()
    menuTreeData.value = menuTree || []

    // 2. 异步请求后端，拿到该角色绑定的菜单关联 ID 数组
    const activeMenuIds = await getRoleMenuIdsAPI(row.id)

    // 3. 回显叶子节点
    await nextTick()
    if (menuTreeRef.value) {
      const leafKeys = getCheckedLeafKeys(menuTreeData.value, activeMenuIds || [])
      menuTreeRef.value.setCheckedKeys(leafKeys)
    }
  } catch (error) {
    console.error('加载关联菜单权限失败:', error)
    ElMessage.error('无法载入当前角色的菜单元数据')
  } finally {
    menuDrawerLoading.value = false
  }
}

// 提交保存菜单权限
const submitRoleMenus = async () => {
  if (!menuTreeRef.value) return

  menuSubmitLoading.value = true
  try {
    const checkedKeys = menuTreeRef.value.getCheckedKeys(false)
    const halfCheckedKeys = menuTreeRef.value.getHalfCheckedKeys()
    const mergedMenuIds = [...checkedKeys, ...halfCheckedKeys]

    await saveRoleMenusAPI(activeRole.value.id, mergedMenuIds)
    ElMessage.success(`角色「${activeRole.value.roleName}」的导航菜单权限已成功更新`)
    menuDrawerVisible.value = false
  } catch (error) {
    console.error('保存菜单配置失败:', error)
  } finally {
    menuSubmitLoading.value = false
  }
}

// ================== 🎯 功能 2 实现：分配 API 及按钮权限 ==================

// 打开分配功能权限抽屉
const handleAssignPermission = async (row) => {
  activeRole.value = { ...row }
  permissionDrawerVisible.value = true
  permissionDrawerLoading.value = true

  try {
    // 1. 请求后端获取最新的自关联多级功能权限树 (tb_permission)
    const permissionTree = await getPermissionTreeAPI()
    permissionTreeData.value = permissionTree || []

    // 2. 异步请求后端，拿到该角色已绑定的所有权限标识 ID 集合 (tb_role_permission)
    const activePermissionIds = await getRolePermissionIdsAPI(row.id)

    // 3. 回显叶子节点
    await nextTick()
    if (permissionTreeRef.value) {
      const leafKeys = getCheckedLeafKeys(permissionTreeData.value, activePermissionIds || [])
      permissionTreeRef.value.setCheckedKeys(leafKeys)
    }
  } catch (error) {
    console.error('加载系统功能权限失败:', error)
    ElMessage.error('无法载入当前角色的功能权限资源')
  } finally {
    permissionDrawerLoading.value = false
  }
}

// 提交保存 API 接口权限
const submitRolePermissions = async () => {
  if (!permissionTreeRef.value) return

  permissionSubmitLoading.value = true
  try {
    const checkedKeys = permissionTreeRef.value.getCheckedKeys(false)
    const halfCheckedKeys = permissionTreeRef.value.getHalfCheckedKeys()
    const mergedPermissionIds = [...checkedKeys, ...halfCheckedKeys]

    await saveRolePermissionsAPI(activeRole.value.id, mergedPermissionIds)
    ElMessage.success(`角色「${activeRole.value.roleName}」的功能接口权限已成功保存`)
    permissionDrawerVisible.value = false
  } catch (error) {
    console.error('保存接口权限配置失败:', error)
  } finally {
    permissionSubmitLoading.value = false
  }
}

// ================== 🎯 物理删除角色 ==================

const handleDeleteRole = (row) => {
  ElMessageBox.confirm(
      h('div', null, [
        h('p', { style: 'margin: 0 0 10px 0;' }, `警告：确定要永久删除角色「${row.roleName}」吗？`),
        h('p', { style: 'margin: 0; color: var(--el-color-danger); font-weight: bold;' }, '[高危影响]：删除角色属于物理操作，删除后对应名下已绑定该角色的所有用户账号将自动失去全部路由导航与后端接口调用的权限！')
      ]),
      '系统角色安全警告',
      {
        confirmButtonText: '确定删除角色',
        cancelButtonText: '取消',
        type: 'warning'
      }
  ).then(async () => {
    try {
      await deleteRoleAPI(row.id)
      ElMessage.success('角色已成功移除')
      if (roleList.value.length === 1 && queryParams.current > 1) {
        queryParams.current--
      }
      fetchRoleList()
    } catch (error) {
      console.error(error)
    }
  }).catch(() => {})
}

// 弹框表单
const dialogVisible = ref(false)
const dialogTitle = ref('新增角色')
const roleForm = reactive({
  id: null,
  roleName: '',
  roleCode: '',
  description: ''
})

onMounted(() => {
  fetchRoleList()
})
</script>

<style scoped>
/* ================== 🌈 容器与布局美化 ================== */
.role-manager-container {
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

/* 按钮微交互 */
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

/* 科技感代码文本 */
.code-text {
  font-family: monospace;
  font-size: 12.5px;
  background-color: var(--el-fill-color-light);
  padding: 3px 7px;
  border-radius: 4px;
  border: 1px solid var(--el-border-color-lighter);
  color: var(--el-color-primary-dark-2);
}

.select-all {
  user-select: all;
}

.form-item-hint {
  font-size: 11.5px;
  color: var(--el-text-color-placeholder);
  margin: 6px 0 0 0;
  line-height: 1.4;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

/* 权限分配抽屉内部细节 */
.drawer-content {
  padding: 10px 24px;
}

.drawer-header-info {
  margin-bottom: 24px;
  background-color: var(--el-fill-color-light);
  padding: 16px;
  border-radius: 8px;
  border: 1px solid var(--el-border-color-lighter);
}

.active-role-title {
  margin: 0 0 8px 0;
  font-size: 15px;
  color: var(--el-text-color-primary);
}

.active-role-title .highlight {
  color: var(--el-color-primary);
  font-weight: 700;
}

.drawer-subtitle {
  margin: 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.tree-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.tree-actions .el-button {
  margin-left: 0;
}

.tree-wrapper {
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  padding: 16px;
  max-height: calc(100vh - 300px);
  overflow-y: auto;
  background-color: var(--el-fill-color-blank);
}

.custom-menu-tree {
  font-size: 14px;
}

.drawer-footer-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 10px 24px;
  border-top: 1px solid var(--el-border-color-lighter);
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