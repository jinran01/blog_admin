import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getOSSSignatureAPI, getMyMenuTreeAPI } from '@/api/system'

/**
 * 全局应用配置 Store
 * 统一管理全屏、暗黑模式、OSS Host 与动态菜单缓存，并对并发请求做去重
 */
export const useAppStore = defineStore('app', () => {
    const isFullscreen = ref(false)
    const isDark = ref(localStorage.getItem('vueuse-color-scheme') === 'dark')

    const ossHost = ref('')
    const menuList = ref([])

    let ossHostPromise = null
    let menuListPromise = null

    const setOssHost = (host) => {
        if (host) {
            ossHost.value = host.replace(/\/+$/, '')
        }
    }

    const toggleFullScreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.error(`系统安全拦截：无法开启全屏模式, ${err.message}`)
            })
        } else if (document.exitFullscreen) {
            document.exitFullscreen()
        }
    }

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
     * 按需获取并全局缓存 OSS 域名（支持并发请求复用）
     */
    const fetchOSSHost = async () => {
        if (ossHost.value) {
            return ossHost.value
        }
        if (ossHostPromise) {
            return ossHostPromise
        }
        ossHostPromise = getOSSSignatureAPI({ type: 'image' })
            .then((sig) => {
                const host = (sig?.params?.host || sig?.host || '').replace(/\/+$/, '')
                ossHost.value = host
                return host
            })
            .catch((e) => {
                console.error('Pinia 获取 OSS Host 失败:', e)
                throw e
            })
            .finally(() => {
                ossHostPromise = null
            })
        return ossHostPromise
    }

    /**
     * 按需获取并全局缓存左侧动态菜单树（支持并发请求复用）
     */
    const fetchMyMenus = async (force = false) => {
        if (!force && menuList.value.length > 0) {
            return menuList.value
        }
        if (menuListPromise) {
            return menuListPromise
        }
        menuListPromise = getMyMenuTreeAPI()
            .then((res) => {
                menuList.value = res || []
                return menuList.value
            })
            .catch((error) => {
                console.error('Pinia 获取菜单树失败:', error)
                throw error
            })
            .finally(() => {
                menuListPromise = null
            })
        return menuListPromise
    }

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

    const clearSystemState = () => {
        ossHost.value = ''
        menuList.value = []
        ossHostPromise = null
        menuListPromise = null
    }

    return {
        isFullscreen,
        isDark,
        ossHost,
        menuList,
        setOssHost,
        toggleFullScreen,
        toggleDark,
        fetchOSSHost,
        fetchMyMenus,
        initListeners,
        clearSystemState
    }
})
