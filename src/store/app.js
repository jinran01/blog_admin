import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getOSSSignatureAPI, getMyMenuTreeAPI } from '@/api/system'

/**
 * 全局应用配置 Store
 * 🎯 升级：除了管理全屏、暗黑模式外，集成全局 Host 与动态 Menu 缓存，避免页面多处重复发起 API
 */
export const useAppStore = defineStore('app', () => {
    // 1. 响应式核心状态
    const isFullscreen = ref(false)
    const isDark = ref(localStorage.getItem('vueuse-color-scheme') === 'dark')

    // 🎯 新增全局参数缓存
    const ossHost = ref('') // 缓存云端 OSS 绝对域名，一次请求，终身共享
    const menuList = ref([]) // 缓存左侧动态菜单树

    /**
     * 一键切换全屏状态 (调用浏览器原生 API)
     */
    const toggleFullScreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.error(`系统安全拦截：无法开启全屏模式, ${err.message}`)
            })
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen()
            }
        }
    }

    /**
     * 一键切换黑白暗黑模式
     */
    const toggleDark = () => {
        isDark.value = !isDark.value
        if (isDark.value) {
            document.documentElement.classList.add('dark')
            localStorage.setItem('vueuse-color-scheme', 'dark')
        } else {
            document.documentElement.classList.remove('dark')
            localStorage.setItem('vueuse-color-scheme', 'light')
        }
    }

    /**
     * 🎯 极速复用：按需获取并全局缓存 OSS 域名
     * 页面挂载时调用此方法，如果是第一次调用则发起请求，后续调用直接返回 Store 缓存，零额外网络请求！
     */
    const fetchOSSHost = async () => {
        if (ossHost.value) {
            return ossHost.value
        }
        try {
            const sig = await getOSSSignatureAPI({ type: 'image' })
            ossHost.value = sig.host
            return sig.host
        } catch (e) {
            console.error('Pinia 获取 OSS Host 失败:', e)
            throw e
        }
    }

    /**
     * 🎯 极速复用：按需获取并全局缓存左侧动态菜单树
     */
    const fetchMyMenus = async () => {
        if (menuList.value && menuList.value.length > 0) {
            return menuList.value
        }
        try {
            const res = await getMyMenuTreeAPI()
            menuList.value = res || []
            return menuList.value
        } catch (error) {
            console.error('Pinia 获取菜单树失败:', error)
            throw error
        }
    }

    /**
     * 初始化全局系统级 DOM 监听器与样式状态复水
     * @returns {Function} 返回事件注销清理函数
     */
    const initListeners = () => {
        const handleFullscreenChange = () => {
            isFullscreen.value = !!document.fullscreenElement
        }

        document.addEventListener('fullscreenchange', handleFullscreenChange)

        if (isDark.value) {
            document.documentElement.classList.add('dark')
        } else {
            document.documentElement.classList.remove('dark')
        }

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange)
        }
    }

    /**
     * 登出时清空应用相关的临时缓存数据
     */
    const clearSystemState = () => {
        ossHost.value = ''
        menuList.value = []
    }

    return {
        isFullscreen,
        isDark,
        ossHost,
        menuList,
        toggleFullScreen,
        toggleDark,
        fetchOSSHost,
        fetchMyMenus,
        initListeners,
        clearSystemState
    }
})