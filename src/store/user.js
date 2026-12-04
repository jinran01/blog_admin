import { defineStore } from 'pinia'
import { ref } from 'vue'
import { updateProfileAPI } from '@/api/user'
import { formatDateTime } from '@/utils/date'

/**
 * 安全解析本地缓存的用户信息，防止异常 JSON 导致应用启动白屏
 */
const parseStoredUserInfo = () => {
    try {
        const raw = localStorage.getItem('blog_userInfo')
        const parsed = raw ? JSON.parse(raw) : {}
        if (parsed && typeof parsed === 'object') {
            if (parsed.createTime) {
                parsed.createTime = formatDateTime(parsed.createTime)
            }
            return parsed
        }
        return {}
    } catch {
        localStorage.removeItem('blog_userInfo')
        return {}
    }
}

/**
 * 全局用户身份与安全控制 Store
 */
export const useUserStore = defineStore('user', () => {
    // 1. 响应式状态：初始从 localStorage 中安全复水
    const token = ref(localStorage.getItem('blog_token') || '')
    const userInfo = ref(parseStoredUserInfo())

    /**
     * 设定 Token 并同步落盘
     */
    const setToken = (newToken) => {
        token.value = newToken
        localStorage.setItem('blog_token', newToken)
    }

    /**
     * 设定用户信息并同步落盘
     * @param {Object} info 用户信息片段或全量对象
     * @param {boolean} replace 是否全量覆盖（登录切换账号时建议为 true，防止残留旧账号字段）
     */
    const setUserInfo = (info = {}, replace = false) => {
        const base = replace ? {} : userInfo.value
        const pick = (key) => (info[key] !== undefined ? info[key] : base[key])

        userInfo.value = {
            id: pick('id'),
            username: pick('username'),
            nickname: pick('nickname'),
            avatar: pick('avatar'),
            phone: pick('phone'),
            email: pick('email'),
            roleName: pick('roleName'),
            createTime: formatDateTime(pick('createTime'))
        }
        localStorage.setItem('blog_userInfo', JSON.stringify(userInfo.value))
    }

    /**
     * 清除身份凭证 (登出或 401 拦截时调用)
     */
    const clearAuth = () => {
        token.value = ''
        userInfo.value = {}
        localStorage.removeItem('blog_token')
        localStorage.removeItem('blog_userInfo')
        localStorage.removeItem('article_draft') // 顺带清空草稿缓存
    }

    /**
     * 🎯 业务封装：更新个人资料
     * 统一在 Store 层处理 API 交互，并在成功后自动刷新 Store 响应式状态，全站界面自动瞬间同步！
     */
    const updateProfile = async (profileData) => {
        try {
            await updateProfileAPI(profileData)
            // 更新成功后，将最新的数据回写到 State 中，所有绑定 userInfo 的视图（如 Header）将无感更新！
            setUserInfo(profileData)
        } catch (error) {
            console.error('Store 更新个人资料失败:', error)
            throw error
        }
    }

    return {
        token,
        userInfo,
        setToken,
        setUserInfo,
        clearAuth,
        updateProfile
    }
})