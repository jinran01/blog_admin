import request from '@/utils/request'

/**
 * 获取控制台首页全量统计指标及图表数据
 * @returns {Promise<Object>}
 */
export function getDashboardStatsAPI() {
    return request({
        url: '/sys/dashboard/statistics',
        method: 'get'
    })
}