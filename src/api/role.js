import request from '@/utils/request'

/**
 * 分页查询系统角色列表
 * @param {Object} params 包含 pageNum, pageSize, roleName, roleCode
 * @returns {Promise<Object>} 返回 IPage 分页大对象
 */
export function getRolePageAPI(params) {
    return request({
        url: '/sys/role/page',
        method: 'get',
        params
    })
}

/**
 * 获取全量未分页的角色列表 (用于用户分配角色下拉框)
 * @returns {Promise<Array>} 角色VO列表
 */
export function getRoleListAPI() {
    return request({
        url: '/sys/role/list',
        method: 'get'
    })
}

/**
 * 新增或修改保存角色
 * @param {Object} data 角色基本信息表单数据
 */
export function saveOrUpdateRoleAPI(data) {
    return request({
        url: '/sys/role/save',
        method: 'post',
        data
    })
}

/**
 * 根据角色 ID 物理删除角色主体
 * @param {Number} id 角色ID
 */
export function deleteRoleAPI(id) {
    return request({
        url: `/sys/role/${id}`,
        method: 'delete'
    })
}

/**
 * 根据角色 ID 获取该角色目前绑定的所有菜单路由 ID 集合
 * @param {Number} roleId 角色ID
 * @returns {Promise<Array>} 已绑定的菜单 ID 数组
 */
export function getRoleMenuIdsAPI(roleId) {
    return request({
        url: `/sys/role/menu/${roleId}`,
        method: 'get'
    })
}

/**
 * 为指定角色重新保存分配菜单路由权限
 * @param {Number} roleId 角色ID
 * @param {Array} menuIds 已勾选的菜单 ID 集合 (含半选父级ID)
 */
export function saveRoleMenusAPI(roleId, menuIds) {
    return request({
        url: `/sys/role/menu/${roleId}`,
        method: 'post',
        data: menuIds
    })
}

/**
 * 🎯 升级重构：根据角色 ID 获取该角色目前绑定的所有权限树 ID 集合
 * @param {Number} roleId 角色ID
 * @returns {Promise<Array>} 已绑定的权限 ID 数组
 */
export function getRolePermissionIdsAPI(roleId) {
    return request({
        url: `/sys/role/permission/${roleId}`,
        method: 'get'
    })
}
/**
 * 为指定角色重新保存分配资源权限权限
 * @param {Number} roleId 角色ID
 * @param {Array} permissionIds 已勾选的资源 ID 集合 (含半选父级ID)
 */
export function saveRolePermissionsAPI(roleId, permissionIds) {
    return request({
        url: `/sys/role/permission/${roleId}`,
        method: 'post',
        data: permissionIds
    })
}
