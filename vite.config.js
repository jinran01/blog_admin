import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
    plugins: [vue()],
    base: '/',
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src') // 配置 @ 指向 src 目录
        }
    },
    server: {
        host: '0.0.0.0', // 允许局域网访问
        port: 5173,
        proxy: {
            // 跨域大桥：前端发向 /api/v1 的请求，Vite 会偷偷转给后端的 8080
            '/api/v1': {
                //上线后修改这里
                // target: 'http://localhost:8080',
                target: '',
                changeOrigin: true
            }
        }
    }
})