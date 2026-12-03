<template>
  <div class="error-container">
    <!-- 动态背景特效层（与登录页保持风格一致） -->
    <div class="tech-bg-anim">
      <div class="glow-orb orb-1"></div>
      <div class="glow-orb orb-2"></div>
      <div class="grid-layer"></div>
    </div>

    <!-- 404 核心提示面板 -->
    <div class="error-box">
      <!-- 科技风四个边角装饰 -->
      <span class="corner top-left"></span>
      <span class="corner top-right"></span>
      <span class="corner bottom-left"></span>
      <span class="corner bottom-right"></span>

      <!-- 故障风404大字 -->
      <div class="glitch-wrapper">
        <h1 class="glitch-text" data-text="404">404</h1>
      </div>

      <!-- 错误状态描述 -->
      <div class="error-info">
        <h3 class="status-title">SIGNAL LOST // 信号丢失</h3>
        <p class="status-desc">
          [ 警告 ]：您请求的数据节点已漂移至未知星区，或者该路径已被系统安全协议封锁。
        </p>
      </div>

      <!-- 控制台返回按钮 -->
      <div class="btn-group">
        <el-button
            class="cyber-btn primary"
            size="large"
            :icon="HomeFilled"
            @click="goHome"
        >
          RETURN BASE // 返回主页
        </el-button>
        <el-button
            class="cyber-btn"
            size="large"
            :icon="RefreshLeft"
            @click="goLogin"
        >
          RE-AUTH // 重新认证
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { HomeFilled, RefreshLeft } from '@element-plus/icons-vue'

const router = useRouter()

// 返回系统主页（默认会重定向到 dashboard）
const goHome = () => {
  router.push('/')
}

// 重新登录
const goLogin = () => {
  router.push('/login')
}
</script>

<style scoped>
/* ================== 全局与背景层 ================== */
.error-container {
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
      linear-gradient(rgba(0, 229, 255, 0.08) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0, 229, 255, 0.08) 1px, transparent 1px);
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
  background: rgba(0, 229, 255, 0.12);
  top: -100px; left: -100px;
}
.orb-2 {
  width: 300px; height: 300px;
  background: rgba(138, 43, 226, 0.12);
  bottom: -50px; right: 10%;
  animation-delay: -4s;
}

@keyframes float {
  0% { transform: translateY(0px) scale(1); }
  100% { transform: translateY(40px) scale(1.15); }
}

/* ================== 核心面板 UI ================== */
.error-box {
  width: min(480px, calc(100vw - 32px));
  box-sizing: border-box;
  padding: 50px 40px;
  background: rgba(10, 16, 30, 0.65);
  backdrop-filter: blur(15px);
  border: 1px solid rgba(0, 229, 255, 0.25);
  box-shadow: 0 0 30px rgba(0, 229, 255, 0.1), inset 0 0 20px rgba(0, 229, 255, 0.05);
  position: relative;
  z-index: 10;
  text-align: center;
}

@media (max-width: 768px) {
  .error-box {
    padding: 32px 20px;
  }
  .glitch-text {
    font-size: 68px;
  }
  .error-info {
    margin-bottom: 24px;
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

/* ================== 故障风 (Glitch) 404 文字 ================== */
.glitch-wrapper {
  padding: 10px 0;
  margin-bottom: 20px;
}

.glitch-text {
  font-size: 96px;
  font-weight: 950;
  line-height: 1;
  margin: 0;
  color: #fff;
  position: relative;
  letter-spacing: 6px;
  text-shadow: 0 0 15px rgba(0, 229, 255, 0.6);
  animation: glitch 3s infinite;
}

.glitch-text::before,
.glitch-text::after {
  content: attr(data-text);
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: transparent;
}

.glitch-text::before {
  left: 2px;
  text-shadow: -2px 0 #ff2a6d;
  clip: rect(44px, 450px, 56px, 0);
  animation: glitch-anim 5s infinite linear alternate-reverse;
}

.glitch-text::after {
  left: -2px;
  text-shadow: -2px 0 #00e5ff, 0 2px 3px #ff2a6d;
  clip: rect(85px, 450px, 140px, 0);
  animation: glitch-anim2 5s infinite linear alternate-reverse;
}

@keyframes glitch {
  0%, 100% { transform: none; }
  92% { transform: skew(0.5deg); }
  94% { transform: skew(-1deg) scaleY(1.02); }
  96% { transform: skew(2deg); }
  98% { transform: skew(-0.5deg) scaleX(0.98); }
}

@keyframes glitch-anim {
  0% { clip: rect(15px, 9999px, 66px, 0); }
  20% { clip: rect(87px, 9999px, 5px, 0); }
  40% { clip: rect(6px, 9999px, 88px, 0); }
  60% { clip: rect(43px, 9999px, 12px, 0); }
  80% { clip: rect(98px, 9999px, 55px, 0); }
  100% { clip: rect(21px, 9999px, 79px, 0); }
}

@keyframes glitch-anim2 {
  0% { clip: rect(76px, 9999px, 5px, 0); }
  20% { clip: rect(22px, 9999px, 98px, 0); }
  40% { clip: rect(55px, 9999px, 33px, 0); }
  60% { clip: rect(89px, 9999px, 76px, 0); }
  80% { clip: rect(12px, 9999px, 9px, 0); }
  100% { clip: rect(67px, 9999px, 42px, 0); }
}

/* ================== 描述区域 ================== */
.error-info {
  margin-bottom: 40px;
}

.status-title {
  color: #ff2a6d;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 2px;
  margin-bottom: 15px;
  text-shadow: 0 0 8px rgba(255, 42, 109, 0.4);
}

.status-desc {
  color: rgba(255, 255, 255, 0.7);
  font-size: 13px;
  line-height: 1.8;
  padding: 0 10px;
  letter-spacing: 1px;
}

/* ================== 按钮组 ================== */
.btn-group {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.cyber-btn {
  width: 100%;
  height: 48px;
  margin: 0 !important; /* 消除 element-plus 按钮默认边距 */
  background: transparent;
  border: 1px solid rgba(0, 229, 255, 0.4);
  color: #00e5ff;
  font-size: 14px;
  font-weight: bold;
  letter-spacing: 2px;
  border-radius: 0;
  transition: all 0.3s;
}

.cyber-btn:hover {
  background: rgba(0, 229, 255, 0.1);
  color: #fff;
  box-shadow: 0 0 15px rgba(0, 229, 255, 0.4);
  border-color: #00e5ff;
}

/* 突出主按钮 */
.cyber-btn.primary {
  border-color: #00e5ff;
  background: rgba(0, 229, 255, 0.1);
  text-shadow: 0 0 5px rgba(0, 229, 255, 0.5);
}

.cyber-btn.primary:hover {
  background: rgba(0, 229, 255, 0.25);
  box-shadow: 0 0 25px rgba(0, 229, 255, 0.7);
}
</style>