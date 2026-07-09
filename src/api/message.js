import request from '@/utils/request';

/**
 * 获取分页列表
 * @param {Object} data
 * @returns Promise 对象
 */
export function getMessageListAPI(data) {
    return request({
        url: '/message/page',
        method: 'get',
        params: data
    });
}


/**
 * 删除留言
 * @param {Object} data
 * @returns Promise 对象
 */
export function delMessageListAPI(data) {
    return request({
        url: '/message/delete',
        method: 'delete',
        data:data.ids
    });
}

/**
 * 审核留言
 * @param {Object} data
 * @returns Promise 对象
 */
export function changeStatus(data) {
    return request({
        url: '/message/status',
        method: 'post',
        data:data
    });
}