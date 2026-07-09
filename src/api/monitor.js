import request from '@/utils/request'

/**
 * 获取后端真实的服务器及运行期 JVM 核心监控数据
 * @returns {Promise<Object>} 返回服务器 OS、CPU、RAM、JVM、DISK 全量度量衡数据
 */
export function getSystemMetricsAPI() {
    return request({
        url: '/sys/monitor/data',
        method: 'get'
    })
}

/**
 * 强行触发后端 JVM 执行 Garbage Collection (GC)
 */
export function triggerBackendGCAPI() {
    return request({
        url: '/sys/monitor/gc',
        method: 'post'
    })
}