import { getOSSSignatureAPI } from '@/api/system'
import { useAppStore } from '@/store/app'

/**
 * 统一解析 OSS 签名响应结构，兼容 { params: { ... } } 与平铺结构
 */
const normalizeSignature = (res) => {
    const data = res?.params || res || {}
    return {
        host: data.host || '',
        policy: data.policy || '',
        signature: data.signature || '',
        dir: data.dir || '',
        OSSAccessKeyId: data.OSSAccessKeyId || data.accessId || ''
    }
}

/**
 * 获取并缓存全局 OSS 域名（多组件并发调用时共享同一次请求）
 */
export const getOssHost = async () => {
    const appStore = useAppStore()
    return appStore.fetchOSSHost()
}

/**
 * 相对路径转绝对 URL
 */
export const getAbsoluteUrl = (path, customHost) => {
    if (!path) return ''
    if (
        path.startsWith('http://') ||
        path.startsWith('https://') ||
        path.startsWith('//') ||
        path.startsWith('data:')
    ) {
        return path
    }
    const appStore = useAppStore()
    const host = (customHost || appStore.ossHost || '').replace(/\/+$/, '')
    if (!host) return path
    const cleanPath = path.replace(/^\/+/, '')
    return `${host}/${cleanPath}`
}

/**
 * 将 Markdown 正文中的绝对路径图片脱水为相对路径
 */
export const transformContentToRelative = (content, customHost) => {
    const appStore = useAppStore()
    const host = (customHost || appStore.ossHost || '').replace(/\/+$/, '')
    if (!content || !host) return content
    const escapedHost = host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`\\(${escapedHost}/`, 'g')
    return content.replace(regex, '(')
}

/**
 * 将 Markdown 正文中的相对路径图片复水为绝对路径
 */
export const transformContentToAbsolute = (content, customHost) => {
    const appStore = useAppStore()
    const host = (customHost || appStore.ossHost || '').replace(/\/+$/, '')
    if (!content || !host) return content
    const regex = /!\[.*?\]\(((?!https?:\/\/|data:|\/\/).*?)\)/g
    return content.replace(regex, (match, path) => {
        const cleanPath = path.replace(/^\/+/, '')
        return match.replace(path, `${host}/${cleanPath}`)
    })
}

/**
 * 统一的阿里云 OSS 表单直传方法
 * @param {File} file 待上传文件对象
 * @param {'image'|'text'} type 上传目录类型
 * @returns {Promise<{ url: string, key: string, host: string }>}
 */
export const uploadToOSS = async (file, type = 'image') => {
    const signatureRes = await getOSSSignatureAPI({ type })
    const { OSSAccessKeyId, policy, signature, dir, host } = normalizeSignature(signatureRes)

    if (!host || !policy || !signature || !OSSAccessKeyId) {
        throw new Error('OSS 签名参数不完整')
    }

    const appStore = useAppStore()
    appStore.setOssHost(host)

    const dotIndex = file.name.lastIndexOf('.')
    const suffix = dotIndex !== -1 ? file.name.substring(dotIndex) : ''
    const randomName = `${Date.now()}_${Math.floor(Math.random() * 10000)}`
    const key = `${dir}${randomName}${suffix}`

    const formData = new FormData()
    formData.append('key', key)
    formData.append('OSSAccessKeyId', OSSAccessKeyId)
    formData.append('policy', policy)
    formData.append('Signature', signature)
    formData.append('success_action_status', '200')
    formData.append('file', file)

    const response = await fetch(host, { method: 'POST', body: formData })
    if (!response.ok) {
        throw new Error(`OSS 上传失败，状态码：${response.status}`)
    }

    const cleanHost = host.replace(/\/+$/, '')
    return {
        url: `${cleanHost}/${key}`,
        key,
        host: cleanHost
    }
}
