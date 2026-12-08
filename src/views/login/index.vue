<template>
  <div class="editorial-login">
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

    <!-- 左侧编辑出版叙事区 -->
    <aside class="login-aside">
      <div class="brand-row">
        <div class="brand-mark" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 19l7-7 3 3-7 7-3-3z" />
            <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
            <path d="M2 2l7.586 7.586" />
            <circle cx="11" cy="11" r="2" />
          </svg>
        </div>
        <div class="brand-meta">
          <span class="brand-name">博客内容管理台</span>
          <span class="brand-sub">写作 · 整理 · 发布</span>
        </div>
      </div>

      <div class="aside-body">
        <span class="aside-badge">个人博客后台</span>
        <h1 class="aside-headline">
          静心写作，沉淀每一篇<span class="headline-accent">值得留存</span>的文字。
        </h1>
        <p class="aside-desc">
          回归内容本身的管理体验。在这里完成文章创作、图库整理、评论审核与站点日常维护，保持清晰、克制与高效。
        </p>

        <ul class="feature-list">
          <li>
            <span class="feature-index">01</span>
            <div>
              <strong>专注创作与图文编排</strong>
              <p>集成 Markdown 写作、云端图库复用与草稿回收站，灵感不再流失。</p>
            </div>
          </li>
          <li>
            <span class="feature-index">02</span>
            <div>
              <strong>评论、友链与待办一览</strong>
              <p>实时汇总待审核互动与站点数据，日常运维一目了然。</p>
            </div>
          </li>
          <li>
            <span class="feature-index">03</span>
            <div>
              <strong>温暖纸感 · 亮暗双主题</strong>
              <p>长时间阅读与编辑同样舒适，随时切换日间浅纸与夜间炭灰。</p>
            </div>
          </li>
        </ul>
      </div>

      <footer class="aside-footer">
        <span>博客后台管理系统</span>
        <span class="footer-dot">·</span>
        <span>编辑出版工作台</span>
      </footer>
    </aside>

    <!-- 右侧登录表单区 -->
    <main class="login-main">
      <div class="login-card">
        <!-- 移动端精简品牌头 -->
        <div class="mobile-brand">
          <div class="brand-mark small" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 19l7-7 3 3-7 7-3-3z" />
              <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
              <path d="M2 2l7.586 7.586" />
            </svg>
          </div>
          <span>博客内容管理台</span>
        </div>

        <header class="card-header">
          <h2 class="card-title">欢迎回来</h2>
          <p class="card-subtitle">请输入用户名或已绑定邮箱与密码以进入后台</p>
        </header>

        <el-form
          ref="loginFormRef"
          :model="loginForm"
          :rules="loginRules"
          label-position="top"
          class="editorial-form"
          @keyup.enter="handleLogin"
        >
          <el-form-item label="登录账号" prop="username">
            <el-input
              v-model="loginForm.username"
              placeholder="请输入用户名或已绑定邮箱"
              :prefix-icon="User"
              size="large"
              autocomplete="username"
              class="editorial-input"
            />
          </el-form-item>

          <el-form-item label="登录密码" prop="password">
            <el-input
              v-model="loginForm.password"
              type="password"
              placeholder="请输入登录密码"
              :prefix-icon="Lock"
              show-password
              size="large"
              autocomplete="current-password"
              class="editorial-input"
            />
          </el-form-item>

          <el-form-item class="submit-item">
            <el-button
              :loading="loading"
              size="large"
              class="ink-submit-btn"
              @click="handleLogin"
            >
              {{ loading ? '正在验证身份...' : '登录进入后台' }}
            </el-button>
          </el-form-item>
        </el-form>

        <div class="card-footnote">
          仅限授权管理员访问 · 支持回车键快速登录
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Moon, Sunny } from '@element-plus/icons-vue'
import { loginAPI } from '@/api/auth'
import { useUserStore } from '@/store/user'
import { useAppStore } from '@/store/app'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const appStore = useAppStore()
const loginFormRef = ref(null)
const loading = ref(false)

const loginForm = reactive({
  username: '',
  password: ''
})

const loginRules = reactive({
  username: [
    { required: true, message: '请输入用户名或已绑定邮箱', trigger: 'blur' },
    { min: 3, max: 100, message: '登录账号长度需在 3 至 100 个字符之间', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入登录密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度需在 6 至 20 个字符之间', trigger: 'blur' }
  ]
})

const handleLogin = () => {
  if (!loginFormRef.value) return
  loginFormRef.value.validate(async (valid) => {
    if (!valid) return
    try {
      loading.value = true
      const res = await loginAPI({
        username: loginForm.username.trim(),
        password: loginForm.password
      })

      userStore.setToken(res.token)
      userStore.setUserInfo({
        id: res.id ?? res.userId ?? null,
        username: res.username,
        nickname: res.nickname,
        avatar: res.avatar
      }, true)

      const displayName = res.nickname || res.username
      ElMessage.success(`登录成功，欢迎回来，${displayName}`)

      // 仅允许站内相对路径回跳，防止开放重定向
      const rawRedirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
      const safeRedirect = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') && !rawRedirect.startsWith('/login')
        ? rawRedirect
        : '/'
      router.push(safeRedirect)
    } catch (error) {
      console.error('登录验证失败:', error)
    } finally {
      loading.value = false
    }
  })
}
</script>

<style scoped>
.editorial-login {
  min-height: 100vh;
  width: 100%;
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  background-color: var(--el-bg-color-page);
  color: var(--el-text-color-primary);
  position: relative;
  transition: background-color 0.25s ease, color 0.25s ease;
}

/* 右上角主题切换按钮 */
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

/* ================== 左侧编辑出版区 ================== */
.login-aside {
  background-color: var(--ed-aside-bg);
  background-image: radial-gradient(var(--ed-grid-dot) 1px, transparent 1px);
  background-size: 22px 22px;
  border-right: 1px solid var(--el-border-color);
  padding: 44px 56px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: background-color 0.25s ease, border-color 0.25s ease;
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-mark {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background-color: var(--ed-btn-ink-bg);
  color: var(--ed-btn-ink-text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.brand-mark.small {
  width: 30px;
  height: 30px;
  border-radius: 8px;
}

.brand-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.brand-name {
  font-family: var(--ed-serif-font);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.4px;
  color: var(--el-text-color-primary);
}

.brand-sub {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.aside-body {
  max-width: 480px;
  margin: 32px 0;
}

.aside-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background-color: var(--ed-accent-soft);
  color: var(--el-color-primary);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.5px;
  margin-bottom: 20px;
}

.aside-headline {
  margin: 0 0 18px;
  font-family: var(--ed-serif-font);
  font-size: clamp(28px, 2.8vw, 38px);
  line-height: 1.38;
  font-weight: 700;
  color: var(--el-text-color-primary);
  letter-spacing: 0.3px;
}

.headline-accent {
  color: var(--el-color-primary);
  position: relative;
  display: inline-block;
}

.aside-desc {
  margin: 0 0 36px;
  font-size: 14px;
  line-height: 1.85;
  color: var(--el-text-color-secondary);
}

.feature-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.feature-list li {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.feature-index {
  font-family: var(--ed-serif-font);
  font-size: 13px;
  font-weight: 700;
  color: var(--el-color-primary);
  background-color: var(--ed-accent-soft);
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
}

.feature-list strong {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin-bottom: 4px;
}

.feature-list p {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}

.aside-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.footer-dot {
  opacity: 0.6;
}

/* ================== 右侧登录表单区 ================== */
.login-main {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
}

.login-card {
  width: 100%;
  max-width: 416px;
  background-color: var(--el-bg-color);
  border: 1px solid var(--el-border-color);
  border-radius: 16px;
  box-shadow: var(--ed-card-shadow);
  padding: 42px 38px 34px;
  box-sizing: border-box;
  transition: background-color 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
}

.mobile-brand {
  display: none;
  align-items: center;
  gap: 10px;
  margin-bottom: 22px;
  font-family: var(--ed-serif-font);
  font-size: 16px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}

.card-header {
  margin-bottom: 28px;
}

.card-title {
  margin: 0 0 8px;
  font-family: var(--ed-serif-font);
  font-size: 26px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  letter-spacing: 0.5px;
}

.card-subtitle {
  margin: 0;
  font-size: 13.5px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
}

.editorial-form :deep(.el-form-item__label) {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-regular);
  padding-bottom: 6px;
  line-height: 1.4;
}

.editorial-form :deep(.el-form-item) {
  margin-bottom: 20px;
}

.editorial-input :deep(.el-input__wrapper) {
  background-color: var(--ed-input-bg);
  border-radius: 10px;
  padding: 4px 12px;
  box-shadow: 0 0 0 1px var(--el-border-color) inset;
  transition: box-shadow 0.2s ease, background-color 0.2s ease;
}

.editorial-input :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px var(--el-border-color-dark) inset;
}

.editorial-input :deep(.el-input__wrapper.is-focus) {
  background-color: var(--el-bg-color);
  box-shadow: 0 0 0 1.5px var(--el-color-primary) inset, 0 0 0 4px var(--ed-accent-soft);
}

.submit-item {
  margin-top: 26px;
  margin-bottom: 0 !important;
}

.ink-submit-btn {
  width: 100%;
  height: 46px;
  border-radius: 10px;
  border: 1px solid transparent;
  background-color: var(--ed-btn-ink-bg);
  color: var(--ed-btn-ink-text);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 1px;
  transition: background-color 0.2s ease, transform 0.15s ease;
}

.ink-submit-btn:hover,
.ink-submit-btn:focus {
  background-color: var(--ed-btn-ink-hover);
  color: var(--ed-btn-ink-text);
  border-color: transparent;
}

.ink-submit-btn:active {
  transform: translateY(1px);
}

.card-footnote {
  margin-top: 24px;
  padding-top: 18px;
  border-top: 1px solid var(--el-border-color-lighter);
  text-align: center;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

/* ================== 响应式适配 ================== */
@media (max-width: 920px) {
  .editorial-login {
    grid-template-columns: 1fr;
    background-image: radial-gradient(var(--ed-grid-dot) 1px, transparent 1px);
    background-size: 22px 22px;
  }

  .login-aside {
    display: none;
  }

  .mobile-brand {
    display: flex;
  }

  .login-card {
    padding: 34px 24px 28px;
  }

  .theme-switch-btn {
    top: 14px;
    right: 14px;
    padding: 6px 12px;
    font-size: 12px;
  }
}
</style>
