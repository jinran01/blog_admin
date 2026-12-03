<template>
  <div class="login-container">
    <!-- 动态背景特效层 -->
    <div class="tech-bg-anim">
      <div class="glow-orb orb-1"></div>
      <div class="glow-orb orb-2"></div>
      <div class="grid-layer"></div>
    </div>

    <!-- 登录面板主体 -->
    <div class="login-box">
      <!-- 科技风四个边角装饰 -->
      <span class="corner top-left"></span>
      <span class="corner top-right"></span>
      <span class="corner bottom-left"></span>
      <span class="corner bottom-right"></span>

      <!-- 头部标题区 -->
      <div class="login-header">
        <h2 class="cyber-title" data-text="SYSTEM LOGIN">SYSTEM LOGIN</h2>
        <p class="subtitle">博客系统 / 核心控制台</p>
      </div>

      <!-- 表单区 -->
      <el-form
          ref="loginFormRef"
          :model="loginForm"
          :rules="loginRules"
          class="login-form"
          @keyup.enter="handleLogin"
      >
        <!-- 用户名 -->
        <el-form-item prop="username">
          <el-input
              v-model="loginForm.username"
              placeholder="请输入访问凭证 (Username)"
              :prefix-icon="User"
              size="large"
              class="cyber-input"
          />
        </el-form-item>

        <!-- 密码 -->
        <el-form-item prop="password">
          <el-input
              v-model="loginForm.password"
              type="password"
              placeholder="请输入安全密钥 (Password)"
              :prefix-icon="Lock"
              show-password
              size="large"
              class="cyber-input"
          />
        </el-form-item>

        <!-- 登录按钮 -->
        <el-form-item>
          <el-button
              :loading="loading"
              class="cyber-btn"
              size="large"
              @click="handleLogin"
          >
            {{ loading ? 'INITIALIZING...' : '登录' }}
          </el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { loginAPI } from '@/api/auth'
import { useUserStore } from '@/store/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const loginFormRef = ref(null)
const loading = ref(false)

const loginForm = reactive({
  username: '',
  password: ''
})

const loginRules = reactive({
  username: [
    { required: true, message: '数据流中断：缺失访问凭证', trigger: 'blur' },
    { min: 3, max: 20, message: '凭证长度异常 (3-20 characters)', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '数据流中断：缺失安全密钥', trigger: 'blur' },
    { min: 6, max: 20, message: '密钥完整度受损 (<6 characters)', trigger: 'blur' }
  ]
})

const handleLogin = () => {
  loginFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        loading.value = true
        const res = await loginAPI(loginForm)

        userStore.setToken(res.token)
        userStore.setUserInfo({
          username: res.username,
          nickname: res.nickname,
          avatar: res.avatar
        }, true)

        ElMessage({
          message: res.nickname!=null?`访问授权成功。欢迎回来, ${res.nickname}。`:`访问授权成功。欢迎回来, ${res.username}。`,
          type: 'success',
          customClass: 'cyber-toast'
        })

        // 仅允许站内相对路径回跳，防止开放重定向
        const rawRedirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
        const safeRedirect = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') && !rawRedirect.startsWith('/login')
          ? rawRedirect
          : '/'
        router.push(safeRedirect)
      } catch (error) {
        console.error('认证被拒绝', error)
      } finally {
        loading.value = false
      }
    } else {
      return false
    }
  })
}
</script>

<style scoped>
/* ================== 全局与背景层 ================== */
.login-container {
  height: 100vh;
  width: 100vw;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #050914;
  position: relative;
  overflow: hidden;
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
}

/* 动态网格背景 */
.grid-layer {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background-image:
      linear-gradient(rgba(0, 229, 255, 0.1) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0, 229, 255, 0.1) 1px, transparent 1px);
  background-size: 40px 40px;
  transform: perspective(500px) rotateX(60deg) translateY(-100px) translateZ(-200px);
  animation: gridMove 10s linear infinite;
  z-index: 1;
}

@keyframes gridMove {
  0% { transform: perspective(500px) rotateX(60deg) translateY(0) translateZ(-200px); }
  100% { transform: perspective(500px) rotateX(60deg) translateY(40px) translateZ(-200px); }
}

/* 动态发光球体 */
.glow-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  z-index: 0;
  animation: float 8s ease-in-out infinite alternate;
}
.orb-1 {
  width: 400px; height: 400px;
  background: rgba(0, 229, 255, 0.15);
  top: -100px; left: -100px;
}
.orb-2 {
  width: 300px; height: 300px;
  background: rgba(138, 43, 226, 0.15);
  bottom: -50px; right: 10%;
  animation-delay: -4s;
}

@keyframes float {
  0% { transform: translateY(0px) scale(1); }
  100% { transform: translateY(50px) scale(1.2); }
}

/* ================== 核心面板 UI ================== */
.login-box {
  width: min(420px, calc(100vw - 32px));
  box-sizing: border-box;
  padding: 50px 40px;
  background: rgba(10, 16, 30, 0.6);
  backdrop-filter: blur(15px);
  border: 1px solid rgba(0, 229, 255, 0.3);
  box-shadow: 0 0 30px rgba(0, 229, 255, 0.1), inset 0 0 20px rgba(0, 229, 255, 0.05);
  position: relative;
  z-index: 10;
}

@media (max-width: 768px) {
  .login-box {
    padding: 32px 22px;
  }
  .cyber-title {
    font-size: 24px;
    letter-spacing: 2px;
  }
  .login-header {
    margin-bottom: 28px;
  }
}

/* 科技风四角装饰线 */
.corner {
  position: absolute;
  width: 15px; height: 15px;
  border-color: #00e5ff;
  border-style: solid;
}
.top-left { top: -1px; left: -1px; border-width: 2px 0 0 2px; }
.top-right { top: -1px; right: -1px; border-width: 2px 2px 0 0; }
.bottom-left { bottom: -1px; left: -1px; border-width: 0 0 2px 2px; }
.bottom-right { bottom: -1px; right: -1px; border-width: 0 2px 2px 0; }

/* ================== 标题文字区 ================== */
.login-header { text-align: center; margin-bottom: 40px; }

.cyber-title {
  margin: 0;
  font-size: 32px;
  font-weight: 900;
  color: #fff;
  letter-spacing: 4px;
  text-shadow: 0 0 10px rgba(0, 229, 255, 0.8), 0 0 20px rgba(0, 229, 255, 0.4);
}

.subtitle {
  margin: 10px 0 0;
  font-size: 13px;
  color: #00e5ff;
  letter-spacing: 2px;
  opacity: 0.8;
}

/* ================== 表单输入框深度定制 (覆盖 Element Plus) ================== */
.login-form { margin-top: 20px; }

:deep(.cyber-input .el-input__wrapper) {
  background-color: rgba(0, 229, 255, 0.05);
  border: 1px solid rgba(0, 229, 255, 0.2);
  box-shadow: none !important; /* 抹除原生阴影 */
  border-radius: 0; /* 科技风直角 */
  transition: all 0.3s;
}

:deep(.cyber-input .el-input__wrapper.is-focus) {
  border-color: #00e5ff;
  box-shadow: 0 0 15px rgba(0, 229, 255, 0.4) !important;
  background-color: rgba(0, 229, 255, 0.1);
}

:deep(.cyber-input .el-input__inner) {
  color: #fff;
  font-family: monospace;
  letter-spacing: 1px;
}

/* 占位符颜色 */
:deep(.cyber-input .el-input__inner::placeholder) {
  color: rgba(255, 255, 255, 0.3);
}

/* 图标颜色 */
:deep(.cyber-input .el-input__prefix-inner),
:deep(.cyber-input .el-input__suffix-inner) {
  color: #00e5ff;
}

/* 错误提示文字 */
:deep(.el-form-item__error) {
  color: #ff2a6d;
}

/* ================== 炫酷按钮 ================== */
.cyber-btn {
  width: 100%;
  height: 50px;
  margin-top: 15px;
  background: transparent;
  border: 1px solid #00e5ff;
  color: #00e5ff;
  font-size: 16px;
  font-weight: bold;
  letter-spacing: 3px;
  border-radius: 0;
  position: relative;
  overflow: hidden;
  transition: all 0.3s;
}

/* 按钮内部的发光扫光效果 */
.cyber-btn::before {
  content: '';
  position: absolute;
  top: 0; left: -100%; width: 100%; height: 100%;
  background: linear-gradient(90deg, transparent, rgba(0, 229, 255, 0.4), transparent);
  transition: all 0.5s;
}

.cyber-btn:hover {
  background: rgba(0, 229, 255, 0.2);
  color: #fff;
  box-shadow: 0 0 20px rgba(0, 229, 255, 0.6);
  border-color: #fff;
}

.cyber-btn:hover::before {
  left: 100%;
  transition: all 0.5s ease-in-out;
}
</style>