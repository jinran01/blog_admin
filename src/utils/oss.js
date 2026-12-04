import SparkMD5 from 'spark-md5'
import { getOSSSignatureAPI } from '@/api/system'
import { checkOssFileAPI, recordOssFileAPI } from '@/api/oss'
import { useAppStore } from '@/store/app'

const MD5_CHUNK_SIZE = 2 * 1024 * 1024 // 2MB 分片计算 MD5，避免大文件阻塞主线程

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
 * 计算文件 32 位小写 MD5（分片增量计算）
 * @param {File|Blob} file
 * @returns {Promise<string>}
 */
export const computeFileMd5 = (file) => {
    return new Promise((resolve, reject) => {
        const chunks = Math.ceil(file.size / MD5_CHUNK_SIZE) || 1
        let currentChunk = 0
        const spark = new SparkMD5.ArrayBuffer()
        const fileReader = new FileReader()

        const loadNext = () => {
            const start = currentChunk * MD5_CHUNK_SIZE
            const end = Math.min(start + MD5_CHUNK_SIZE, file.size)
            fileReader.readAsArrayBuffer(file.slice(start, end))
        }

        fileReader.onload = (e) => {
            spark.append(e.target.result)
            currentChunk++
            if (currentChunk < chunks) {
                loadNext()
            } else {
                resolve(spark.end().toLowerCase())
            }
        }

        fileReader.onerror = () => {
            reject(new Error('文件 MD5 计算失败'))
        }

        loadNext()
    })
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
 * 统一的阿里云 OSS 表单直传方法（内置 MD5 秒传校验 + 上传后自动登记入库）
 * @param {File} file 待上传文件对象
 * @param {'image'|'text'} type 上传目录类型
 * @returns {Promise<{ url: string, key: string, host: string, instant: boolean }>}
 */
export const uploadToOSS = async (file, type = 'image') => {
    const appStore = useAppStore()

    // 1. 计算文件 MD5 并尝试秒传校验
    let fileMd5 = ''
    try {
        fileMd5 = await computeFileMd5(file)
        if (fileMd5) {
            const checkRes = await checkOssFileAPI(fileMd5, type)
            if (checkRes?.exists && checkRes?.file) {
                const hit = checkRes.file
                const hitKey = hit.fileKey
                const hitUrl = hit.fileUrl || getAbsoluteUrl(hitKey)
                const extractedHost = hitUrl && hitKey && hitUrl.endsWith(`/${hitKey}`)
                    ? hitUrl.slice(0, -(hitKey.length + 1))
                    : appStore.ossHost
                if (extractedHost) {
                    appStore.setOssHost(extractedHost)
                }
                return {
                    url: hitUrl,
                    key: hitKey,
                    host: extractedHost || '',
                    instant: true
                }
            }
        }
    } catch (checkErr) {
        // 秒传校验异常时自动降级走正常直传，不阻塞上传流程
        console.warn('MD5 秒传校验异常，降级为普通直传:', checkErr)
    }

    // 2. 获取阿里云 OSS Policy 签名并直传
    const signatureRes = await getOSSSignatureAPI({ type })
    const { OSSAccessKeyId, policy, signature, dir, host } = normalizeSignature(signatureRes)

    if (!host || !policy || !signature || !OSSAccessKeyId) {
        throw new Error('OSS 签名参数不完整')
    }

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
    const finalUrl = `${cleanHost}/${key}`

    // 3. 直传成功后向后端登记入库（异步失败不阻断本次上传返回值）
    if (fileMd5) {
        try {
            const recorded = await recordOssFileAPI({
                fileMd5,
                fileKey: key,
                fileUrl: finalUrl,
                originalName: file.name,
                fileSize: file.size,
                contentType: file.type || '',
                bizType: type
            })
            if (recorded?.fileKey) {
                return {
                    url: recorded.fileUrl || finalUrl,
                    key: recorded.fileKey,
                    host: cleanHost,
                    instant: false
                }
            }
        } catch (recordErr) {
            console.error('OSS 文件登记入库失败:', recordErr)
        }
    }

    return {
        url: finalUrl,
        key,
        host: cleanHost,
        instant: false
    }
}
