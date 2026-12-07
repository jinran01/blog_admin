import request from '@/utils/request'

/**
 * 后台分页/条件查询文章评论列表
 * @param {Object} params 过滤与分页条件 (pageNo, pageSize, status, articleId, username)
 * @returns {Promise<Object>} MyBatis-Plus 的 IPage 分页数据对象
 */
export function getCommentPageAPI(params) {
    return request({
        url: '/comment/page',
        method: 'get',
        params
    })
}

/**
 * 管理员批量或单条审核评论状态
 * @param {Object} data 审核表单数据 (包含评论 id 数组或单条 id，以及目标状态 status)
 * @returns {Promise<Boolean>} 是否审核成功
 */
export function auditCommentAPI(data) {
    return request({
        url: '/comment/audit',
        method: 'put',
        data
    })
}

/**
 * 根据 ID 删除评论（通常级联删除其下的子回复）
 * @param {Number} id 评论主键ID
 * @returns {Promise<Boolean>} 是否删除成功
 */
export function deleteCommentAPI(id) {
    return request({
        url: `/comment/delete/${id}`,
        method: 'delete'
    })
}

/**
 * 批量删除评论（事务内级联删除下属子回复，单次上限 100 条）
 * @param {Array<Number>} ids 评论主键 ID 数组
 * @returns {Promise<Boolean>}
 */
export function batchDeleteCommentAPI(ids) {
    return request({
        url: '/comment/delete',
        method: 'delete',
        data: ids
    })
}