const ISO_DATETIME_REGEX = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/

const pad2 = (n) => String(n).padStart(2, '0')

/**
 * 将 ISO-8601 时间字符串统一格式化为 YYYY-MM-DD HH:mm:ss（去掉 T 及多余毫秒）
 * - 本地无时区时间（如 Spring Boot LocalDateTime: 2026-12-04T18:30:00）直接替换 T 为空格
 * - 带时区偏移（Z 或 +08:00 / -05:00 等）自动转换为浏览器本地时区
 */
export const formatDateTime = (value) => {
    if (typeof value !== 'string') return value
    const match = ISO_DATETIME_REGEX.exec(value)
    if (!match) return value

    const [, datePart, timePart, tz] = match
    if (tz) {
        const d = new Date(value)
        if (!Number.isNaN(d.getTime())) {
            return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
        }
    }
    return `${datePart} ${timePart}`
}

/**
 * 递归清洗接口响应对象/数组中的 ISO 时间字符串，全站统一去掉 T 显示
 */
export const normalizeDateTimeFields = (data) => {
    if (typeof data === 'string') {
        return formatDateTime(data)
    }
    if (Array.isArray(data)) {
        for (let i = 0; i < data.length; i++) {
            data[i] = normalizeDateTimeFields(data[i])
        }
        return data
    }
    if (data && typeof data === 'object' && Object.prototype.toString.call(data) === '[object Object]') {
        for (const key of Object.keys(data)) {
            data[key] = normalizeDateTimeFields(data[key])
        }
        return data
    }
    return data
}
