import request from '@/utils/request'

export function getMyMenuTreeAPI() {
    return request({
        url: '/sys/menu/user',
        method: 'get'
    })
}

export function getSysLogListAPI(params) {
    return request({
        url: '/sys/log/list',
        method: 'get',
        params
    })
}


export function deleteLogByIdsAPI(ids) {
    return request({
        url: '/sys/log/delete',
        method: 'delete',
        data:ids
    })
}

export function cleanLogAPI() {
    return request({
        url: '/sys/log/clean',
        method: 'delete',
    })
}
export function getOSSSignatureAPI(param) {
    return request({
        url: '/sys/oss/signature',
        method: 'get',
        params:param
    })
}

export function getConfig() {
    return request({
        url: '/public/config/all',
        method: 'get',
    })
}
export function saveConfig(data) {
    return request({
        url: '/config/save',
        method: 'post',
        data:data
    })
}

/**
 * 获取后台顶部待办提醒汇总
 * 返回: { total, pendingComments, pendingLinks, draftArticles, hiddenMessages }
 */
export function getTodoSummaryAPI() {
    return request({
        url: '/sys/todo/summary',
        method: 'get'
    })
}