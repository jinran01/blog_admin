import { ref } from 'vue'

const MOBILE_BREAKPOINT = 768

const windowWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1200)
const isMobile = ref(windowWidth.value < MOBILE_BREAKPOINT)

let listenerBound = false

const handleResize = () => {
    windowWidth.value = window.innerWidth
    isMobile.value = windowWidth.value < MOBILE_BREAKPOINT
}

/**
 * 全局共享的响应式屏幕断点检测 Composable
 * 仅在 window 上绑定一次 resize 监听，避免多组件重复监听
 */
export function useDevice() {
    if (typeof window !== 'undefined' && !listenerBound) {
        window.addEventListener('resize', handleResize, { passive: true })
        listenerBound = true
    }

    return {
        isMobile,
        windowWidth
    }
}
