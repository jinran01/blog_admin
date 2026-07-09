import request from '@/utils/request'

/**
 * 后台分页/条件查询所有友情链接 (规范化分页标准)
 * @param {Object} params 过滤与分页条件 (如 pageNo, pageSize, status, keywords)
 * @returns {Promise<Object>} MyBatis-Plus 的 IPage 分页数据对象
 */
export function getLinkPageAPI(params) {
    return request({
        url: '/links/page',
        method: 'get',
        params
    })
}

/**
 * 管理员修改或审批友情链接信息
 * @param {Object} data 友链表单数据 (包含状态 status、审批寄语/拒绝原因 linkIntro)
 * @returns {Promise<Boolean>} 是否保存成功
 */
export function updateLinkAPI(data) {
    return request({
        url: '/links/update',
        method: 'put',
        data
    })
}

/**
 * 根据 ID 物理删除友情链接
 * @param {Number} id 友链主键ID
 * @returns {Promise<Boolean>} 是否删除成功
 */
export function deleteLinkAPI(id) {
    return request({
        url: `/links/delete/${id}`,
        method: 'delete'
    })
}