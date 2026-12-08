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
              @click="handleAddRole"
          >
            新增角色
          </el-button>
        </div>
        <div class="right-btn-group">
          <el-tooltip content="刷新列表" placement="top">
            <el-button :icon="Refresh" circle :loading="loading" @click="fetchRoleList" />
          </el-tooltip>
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
        <el-table-column label="序号" type="index" :index="getRowIndex" width="70" align="center" />
        <el-table-column label="角色名称" prop="roleName" min-width="150" show-overflow-tooltip />

        <el-table-column label="角色标识" prop="roleCode" min-width="150">
          <template #default="{ row }">
            <span class="code-text select-all">{{ row.roleCode }}</span>
            <el-tag v-if="isBuiltInAdmin(row)" size="small" type="danger" effect="plain" style="margin-left: 6px">
              内置
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="描述" prop="description" min-width="200" :show-overflow-tooltip="true">
          <template #default="{ row }">
            <span>{{ row.description || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column label="绑定用户" prop="userCount" width="110" align="center">
          <template #default="{ row }">
            <el-tooltip
                v-if="Number(row.userCount) > 0"
                content="点击前往用户管理查看该角色下的用户"
                placement="top"
            >
              <el-button type="primary" link @click="goToRoleUsers(row)">
                {{ row.userCount }} 人
              </el-button>
            </el-tooltip>
            <span v-else class="user-count-zero">0 人</span>
          </template>
        </el-table-column>

        <el-table-column label="创建时间" prop="createTime" width="170" align="center">
          <template #default="{ row }">
            <span>{{ row.createTime || '-' }}</span>
          </template>
        </el-table-column>

        <!-- 动作操作栏 -->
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
            <el-tooltip
                v-if="isBuiltInAdmin(row) || Number(row.userCount) > 0"
                :content="isBuiltInAdmin(row) ? '内置超管角色不允许删除' : `该角色下仍有 ${row.userCount} 位绑定用户，请先解绑后再删除`"
                placement="top"
            >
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
                @click="handleDeleteRole(row)"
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

    <!-- 抽屉 1：分配菜单路由权限 -->
    <el-drawer
        v-model="menuDrawerVisible"
        title="分配角色菜单权限"
        :size="isMobile ? '100%' : '460px'"
        direction="rtl"
        destroy-on-close
    >
      <div class="drawer-content" v-loading="menuDrawerLoading">
        <div class="drawer-header-info">
          <h4 class="active-role-title">当前配置角色：<span class="highlight">{{ activeRole.roleName }}</span></h4>
          <p class="drawer-subtitle">请在下方树形图勾选该角色允许访问的前端菜单导航：</p>
        </div>

        <el-input
            v-model="menuFilterText"
            placeholder="输入菜单名称快速过滤..."
            clearable
            :prefix-icon="Search"
            size="small"
            class="tree-search-input"
        />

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
              :filter-node-method="filterMenuNode"
              default-expand-all
              class="custom-menu-tree"
          >
            <template #default="{ data }">
              <div class="tree-node-row">
                <span class="tree-node-label">{{ data.title }}</span>
                <span v-if="data.path" class="tree-node-meta">{{ data.path }}</span>
              </div>
            </template>
          </el-tree>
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

    <!-- 抽屉 2：分配 API 资源及功能权限 -->
    <el-drawer
        v-model="permissionDrawerVisible"
        title="分配角色功能与 API 权限"
        :size="isMobile ? '100%' : '540px'"
        direction="rtl"
        destroy-on-close
    >
      <div class="drawer-content" v-loading="permissionDrawerLoading">
        <div class="drawer-header-info">
          <h4 class="active-role-title">当前配置角色：<span class="highlight">{{ activeRole.roleName }}</span></h4>
          <p class="drawer-subtitle">请在下方权限资源树中，勾选当前角色允许调用的后端 API 接口动作：</p>
        </div>

        <el-input
            v-model="permissionFilterText"
            placeholder="输入权限名称、标识或接口路径过滤..."
            clearable
            :prefix-icon="Search"
            size="small"
            class="tree-search-input"
        />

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
              :filter-node-method="filterPermissionNode"
              default-expand-all
              class="custom-menu-tree"
          >
            <template #default="{ data }">
              <div class="tree-node-row">
                <span class="tree-node-label">{{ data.name }}</span>
                <div class="tree-node-tags">
                  <el-tag
                      v-if="data.method && data.method !== '*'"
                      :type="getMethodTagType(data.method)"
                      size="small"
                      effect="plain"
                      class="mini-method-tag"
                  >
                    {{ data.method }}
                  </el-tag>
                  <span v-if="data.permissionCode" class="tree-node-code" :title="data.uri || data.permissionCode">
                    {{ data.permissionCode }}
                  </span>
                </div>
              </div>
            </template>
          </el-tree>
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
import { ref, reactive, watch, onMounted, nextTick, h } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Plus, Edit, Delete, Menu, Lock } from '@element-plus/icons-vue'
import {
  getRolePageAPI,
  saveOrUpdateRoleAPI,
  deleteRoleAPI,
  getRoleMenuIdsAPI,
  saveRoleMenusAPI,
  getRolePermissionIdsAPI,
  saveRolePermissionsAPI
} from '@/api/role'
import { getMenuTreeListAPI } from '@/api/menu'
import { getPermissionTreeAPI } from '@/api/permission'
import { useDevice } from '@/composables/useDevice'
import { useAppStore } from '@/store/app'

const router = useRouter()
const { isMobile } = useDevice()
const appStore = useAppStore()

const queryFormRef = ref(null)
const roleFormRef = ref(null)
const menuTreeRef = ref(null)
const permissionTreeRef = ref(null)

// 基础列表状态
const loading = ref(false)
const deletingId = ref(null)
const submitLoading = ref(false)
const roleList = ref([])
const total = ref(0)
const activeRole = ref({})

// 菜单分配状态
const menuDrawerVisible = ref(false)
const menuDrawerLoading = ref(false)
const menuSubmitLoading = ref(false)
const menuTreeData = ref([])
const menuFilterText = ref('')

// 功能权限分配状态
const permissionDrawerVisible = ref(false)
const permissionDrawerLoading = ref(false)
const permissionSubmitLoading = ref(false)
const permissionTreeData = ref([])
const permissionFilterText = ref('')

// 查询检索条件
const queryParams = reactive({
  current: 1,
  size: 10,
  roleName: '',
  roleCode: ''
})

// 弹框表单
const dialogVisible = ref(false)
const dialogTitle = ref('新增角色')
const roleForm = reactive({
  id: null,
  roleName: '',
  roleCode: '',
  description: ''
})

// 表单输入校验规则
const roleRules = reactive({
  roleName: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
  roleCode: [
    { required: true, message: '请输入角色全局唯一标识', trigger: 'blur' },
    { pattern: /^[a-z_]+$/, message: '标识只能由英文小写字母与下划线组成', trigger: 'blur' }
  ]
})

const isBuiltInAdmin = (row) => {
  const code = String(row?.roleCode || '').toLowerCase()
  return code === 'admin' || code === 'super_admin'
}

const getRowIndex = (index) => (queryParams.current - 1) * queryParams.size + index + 1

const findUserListPath = () => {
  const walk = (list = []) => {
    for (const item of list) {
      const comp = String(item?.component || '').toLowerCase()
      const path = String(item?.path || '')
      if (comp.includes('user/list') && path) {
        return path
      }
      if (item?.children?.length) {
        const found = walk(item.children)
        if (found) return found
      }
    }
    return ''
  }
  return walk(appStore.menuList) || '/system/user'
}

const goToRoleUsers = (row) => {
  if (!row?.id) return
  router.push({
    path: findUserListPath(),
    query: { roleId: String(row.id) }
  })
}

const getMethodTagType = (method) => {
  switch (String(method || '').toUpperCase()) {
    case 'GET': return 'primary'
    case 'POST': return 'success'
    case 'PUT': return 'warning'
    case 'DELETE': return 'danger'
    default: return 'info'
  }
}

watch(menuFilterText, (val) => {
  menuTreeRef.value?.filter(val)
})

watch(permissionFilterText, (val) => {
  permissionTreeRef.value?.filter(val)
})

const filterMenuNode = (value, data) => {
  if (!value) return true
  const kw = value.trim().toLowerCase()
  return (
    String(data.title || '').toLowerCase().includes(kw) ||
    String(data.path || '').toLowerCase().includes(kw)
  )
}

const filterPermissionNode = (value, data) => {
  if (!value) return true
  const kw = value.trim().toLowerCase()
  return (
    String(data.name || '').toLowerCase().includes(kw) ||
    String(data.permissionCode || '').toLowerCase().includes(kw) ||
    String(data.uri || '').toLowerCase().includes(kw)
  )
}

// 获取分页角色列表
const fetchRoleList = async () => {
  loading.value = true
  try {
    const params = {
      current: queryParams.current,
      size: queryParams.size,
      roleName: queryParams.roleName.trim() || undefined,
      roleCode: queryParams.roleCode.trim() || undefined
    }
    const res = await getRolePageAPI(params)
    roleList.value = res?.records || []
    total.value = res?.total || 0
  } catch (error) {
    console.error('获取系统角色分页失败:', error)
  } finally {
    loading.value = false
  }
}

// 通用叶子回显过滤算法（防父子联动回显误全选）
const getCheckedLeafKeys = (treeData, activeIds) => {
  const leafKeys = []
  const findLeaf = (nodes) => {
    nodes.forEach((node) => {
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
  queryParams.roleName = ''
  queryParams.roleCode = ''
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

// 角色属性维护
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
  if (!roleFormRef.value || submitLoading.value) return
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

// 分配菜单路由
const handleAssignMenu = async (row) => {
  activeRole.value = { ...row }
  menuFilterText.value = ''
  menuDrawerVisible.value = true
  menuDrawerLoading.value = true

  try {
    const [menuTree, activeMenuIds] = await Promise.all([
      getMenuTreeListAPI(),
      getRoleMenuIdsAPI(row.id)
    ])
    menuTreeData.value = menuTree || []

    await nextTick()
    if (menuTreeRef.value) {
      const leafKeys = getCheckedLeafKeys(menuTreeData.value, activeMenuIds || [])
      menuTreeRef.value.setCheckedKeys(leafKeys)
    }
  } catch (error) {
    console.error('加载关联菜单权限失败:', error)
  } finally {
    menuDrawerLoading.value = false
  }
}

const submitRoleMenus = async () => {
  if (!menuTreeRef.value || menuSubmitLoading.value) return

  menuSubmitLoading.value = true
  try {
    const checkedKeys = menuTreeRef.value.getCheckedKeys(false)
    const halfCheckedKeys = menuTreeRef.value.getHalfCheckedKeys()
    const mergedMenuIds = [...checkedKeys, ...halfCheckedKeys]

    await saveRoleMenusAPI(activeRole.value.id, mergedMenuIds)
    ElMessage.success(`角色「${activeRole.value.roleName}」的导航菜单权限已成功更新`)
    menuDrawerVisible.value = false
    appStore.fetchMyMenus(true).catch(() => {})
  } catch (error) {
    console.error('保存菜单配置失败:', error)
  } finally {
    menuSubmitLoading.value = false
  }
}

// 分配 API 及按钮权限
const handleAssignPermission = async (row) => {
  activeRole.value = { ...row }
  permissionFilterText.value = ''
  permissionDrawerVisible.value = true
  permissionDrawerLoading.value = true

  try {
    const [permissionTree, activePermissionIds] = await Promise.all([
      getPermissionTreeAPI(),
      getRolePermissionIdsAPI(row.id)
    ])
    permissionTreeData.value = permissionTree || []

    await nextTick()
    if (permissionTreeRef.value) {
      const leafKeys = getCheckedLeafKeys(permissionTreeData.value, activePermissionIds || [])
      permissionTreeRef.value.setCheckedKeys(leafKeys)
    }
  } catch (error) {
    console.error('加载系统功能权限失败:', error)
  } finally {
    permissionDrawerLoading.value = false
  }
}

const submitRolePermissions = async () => {
  if (!permissionTreeRef.value || permissionSubmitLoading.value) return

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

// 物理删除角色
const handleDeleteRole = (row) => {
  if (isBuiltInAdmin(row)) {
    ElMessage.warning('内置超管角色不允许删除')
    return
  }
  if (deletingId.value === row.id) return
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
    deletingId.value = row.id
    try {
      await deleteRoleAPI(row.id)
      ElMessage.success('角色已成功移除')
      if (roleList.value.length === 1 && queryParams.current > 1) {
        queryParams.current--
      }
      await fetchRoleList()
    } catch (error) {
      console.error(error)
    } finally {
      deletingId.value = null
    }
  }).catch(() => {})
}

onMounted(() => {
  fetchRoleList()
})
</script>

<style scoped>
.role-manager-container {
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

.user-count-zero {
  color: var(--el-text-color-placeholder);
  font-size: 13px;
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
  padding-bottom: 6px;
}

.drawer-content {
  padding: 10px 20px;
}

.drawer-header-info {
  margin-bottom: 16px;
  background-color: var(--el-fill-color-light);
  padding: 14px 16px;
  border-radius: 8px;
  border: 1px solid var(--el-border-color-lighter);
}

.active-role-title {
  margin: 0 0 6px 0;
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

.tree-search-input {
  margin-bottom: 10px;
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
  padding: 12px;
  max-height: calc(100vh - 320px);
  overflow-y: auto;
  background-color: var(--el-fill-color-blank);
}

.custom-menu-tree {
  font-size: 14px;
}

.tree-node-row {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-right: 6px;
}

.tree-node-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree-node-meta {
  font-family: monospace;
  font-size: 11px;
  color: var(--el-text-color-placeholder);
  flex-shrink: 0;
}

.tree-node-tags {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  max-width: 55%;
}

.mini-method-tag {
  font-size: 10px;
  height: 18px;
  padding: 0 5px;
}

.tree-node-code {
  font-family: monospace;
  font-size: 11px;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  padding: 1px 5px;
  border-radius: 3px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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
