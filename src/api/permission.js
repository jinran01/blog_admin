import request from '@/utils/request'

/**
 * 获取多级嵌套权限树 (不分页，支持 name & permissionCode 过滤)
 * @param {Object} params 包含 name, permissionCode
 * @returns {Promise<Array>} 返回层级嵌套权限树
 */
export function getPermissionTreeAPI(params) {
    return request({
        url: '/sys/permission/tree',
        method: 'get',
        params
    })
}

/**
 * 获取用于下拉树选择的权限树
 * @returns {Promise<Array>}
 */
export function getParentPermissionTreeAPI() {
    return request({
        url: '/sys/permission/parent/tree',
        method: 'get'
    })
}

/**
 * 新增或更新保存权限树记录
 * @param {Object} data 权限表单数据 (id, parentId, name, permissionCode, uri, method, description)
 */
export function saveOrUpdatePermissionAPI(data) {
    return request({
        url: '/sys/permission/save',
        method: 'post',
        data
    })
}

/**
 * 根据 ID 级联删除权限节点
 * @param {Number} id 权限ID
 */
export function deletePermissionAPI(id) {
    return request({
        url: `/sys/permission/${id}`,
        method: 'delete'
    })
}