import request from '@/utils/request'

/**
 * 获取全量菜单/权限树形列表 (用于管理表格渲染)
 * @param {Object} params 过滤条件 (可选，如 menuName)
 * @returns {Promise<Array>} 树形菜单集合
 */
export function getMenuTreeListAPI(params) {
    return request({
        url: '/sys/menu/tree',
        method: 'get',
        params
    })
}

/**
 * 获取用于下拉树选择的菜单树 (排除按钮权限，通常用于选择上级菜单)
 * @returns {Promise<Array>} 排除按钮后的菜单树
 */
export function getParentMenuTreeAPI() {
    return request({
        url: '/sys/menu/parent/tree',
        method: 'get'
    })
}

/**
 * 新增或修改保存菜单权限
 * @param {Object} data 菜单表单数据
 */
export function saveOrUpdateMenuAPI(data) {
    return request({
        url: '/sys/menu/save',
        method: 'post',
        data
    })
}

/**
 * 根据菜单 ID 物理或级联删除菜单项
 * @param {Number} id 菜单ID
 */
export function deleteMenuAPI(id) {
    return request({
        url: `/sys/menu/${id}`,
        method: 'delete'
    })
}