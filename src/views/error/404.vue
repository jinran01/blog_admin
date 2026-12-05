<template>
  <div class="editorial-404">
    <!-- 右上角主题切换按钮 -->
    <button
      type="button"
      class="theme-switch-btn"
      :title="appStore.isDark ? '切换为温暖浅纸模式' : '切换为暗夜炭灰模式'"
      @click="appStore.toggleDark"
    >
      <el-icon :size="15">
        <Sunny v-if="appStore.isDark" />
        <Moon v-else />
      </el-icon>
      <span>{{ appStore.isDark ? '温暖浅纸' : '暗夜炭灰' }}</span>
    </button>

    <div class="error-card">
      <!-- 极简折页书签线稿插图 -->
      <div class="illustration" aria-hidden="true">
        <svg width="78" height="78" viewBox="0 0 80 80" fill="none">
          <rect
            x="16"
            y="10"
            width="48"
            height="60"
            rx="6"
            fill="var(--ed-aside-bg)"
            stroke="var(--el-border-color-dark)"
            stroke-width="1.6"
          />
          <path
            d="M48 10V24H64"
            stroke="var(--el-color-primary)"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <line x1="26" y1="34" x2="52" y2="34" stroke="var(--el-border-color-darker)" stroke-width="1.8" stroke-linecap="round" />
          <line x1="26" y1="43" x2="46" y2="43" stroke="var(--el-border-color-darker)" stroke-width="1.8" stroke-linecap="round" />
          <line x1="26" y1="52" x2="38" y2="52" stroke="var(--el-border-color-dark)" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="3 3" />
          <circle cx="53" cy="54" r="9" fill="var(--el-bg-color)" stroke="var(--el-color-primary)" stroke-width="1.8" />
          <path d="M50 51L56 57M56 51L50 57" stroke="var(--el-color-primary)" stroke-width="1.8" stroke-linecap="round" />
        </svg>
      </div>

      <span class="error-pill">页面未找到</span>
      <h1 class="error-code">404</h1>
      <h2 class="error-title">这一页似乎被撕掉了</h2>
      <p class="error-desc">
        您访问的页面地址可能已更名、被移除，或当前账号暂无该页面的访问权限。
      </p>

      <div class="action-group">
        <el-button
          size="large"
          :icon="HomeFilled"
          class="ink-primary-btn"
          @click="goHome"
        >
          返回主页
        </el-button>
        <el-button
          size="large"
          :icon="RefreshLeft"
          class="paper-secondary-btn"
          @click="goLogin"
        >
          重新登录
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { HomeFilled, RefreshLeft, Moon, Sunny } from '@element-plus/icons-vue'
import { useAppStore } from '@/store/app'

const router = useRouter()
const appStore = useAppStore()

// 返回系统主页（默认会重定向到仪表盘）
const goHome = () => {
  router.push('/')
}

// 重新登录
const goLogin = () => {
  router.push('/login')
}
</script>

<style scoped>
.editorial-404 {
  min-height: 100vh;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
  background-color: var(--el-bg-color-page);
  background-image: radial-gradient(var(--ed-grid-dot) 1px, transparent 1px);
  background-size: 22px 22px;
  color: var(--el-text-color-primary);
  position: relative;
  transition: background-color 0.25s ease, color 0.25s ease;
}

.theme-switch-btn {
  position: fixed;
  top: 22px;
  right: 24px;
  z-index: 20;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 999px;
  border: 1px solid var(--el-border-color);
  background-color: var(--el-bg-color);
  color: var(--el-text-color-regular);
  font-size: 13px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(28, 25, 23, 0.04);
  transition: all 0.2s ease;
}

.theme-switch-btn:hover {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
}

.error-card {
  width: 100%;
  max-width: 490px;
  background-color: var(--el-bg-color);
  border: 1px solid var(--el-border-color);
  border-radius: 18px;
  box-shadow: var(--ed-card-shadow);
  padding: 46px 40px 42px;
  box-sizing: border-box;
  text-align: center;
  transition: background-color 0.25s ease, border-color 0.25s ease;
}

.illustration {
  display: flex;
  justify-content: center;
  margin-bottom: 18px;
}

.error-pill {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background-color: var(--ed-accent-soft);
  color: var(--el-color-primary);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.5px;
  margin-bottom: 10px;
}

.error-code {
  margin: 0;
  font-family: var(--ed-serif-font);
  font-size: 84px;
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: 2px;
  color: var(--el-text-color-primary);
}

.error-title {
  margin: 12px 0 10px;
  font-family: var(--ed-serif-font);
  font-size: 22px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}

.error-desc {
  margin: 0 auto 30px;
  max-width: 360px;
  font-size: 14px;
  line-height: 1.75;
  color: var(--el-text-color-secondary);
}

.action-group {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.ink-primary-btn {
  min-width: 142px;
  height: 44px;
  border-radius: 10px;
  border: 1px solid transparent;
  background-color: var(--ed-btn-ink-bg);
  color: var(--ed-btn-ink-text);
  font-weight: 600;
  margin: 0 !important;
  transition: background-color 0.2s ease, transform 0.15s ease;
}

.ink-primary-btn:hover,
.ink-primary-btn:focus {
  background-color: var(--ed-btn-ink-hover);
  color: var(--ed-btn-ink-text);
  border-color: transparent;
}

.paper-secondary-btn {
  min-width: 142px;
  height: 44px;
  border-radius: 10px;
  border: 1px solid var(--el-border-color);
  background-color: var(--el-fill-color-lighter);
  color: var(--el-text-color-primary);
  font-weight: 500;
  margin: 0 !important;
  transition: all 0.2s ease;
}

.paper-secondary-btn:hover,
.paper-secondary-btn:focus {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
  background-color: var(--ed-accent-soft);
}

@media (max-width: 560px) {
  .error-card {
    padding: 36px 24px 32px;
  }

  .error-code {
    font-size: 68px;
  }

  .action-group {
    flex-direction: column;
  }

  .ink-primary-btn,
  .paper-secondary-btn {
    width: 100%;
  }

  .theme-switch-btn {
    top: 14px;
    right: 14px;
    padding: 6px 12px;
    font-size: 12px;
  }
}
</style>
