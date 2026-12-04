import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '')
    const apiPrefix = env.VITE_API_BASE_URL || '/api/v1'
    const proxyTarget = env.VITE_PROXY_TARGET || 'http://localhost:8080'

    return {
        plugins: [
            vue(),
            Components({
                dts: false,
                resolvers: [
                    ElementPlusResolver({
                        importStyle: 'css',
                        directives: true
                    })
                ]
            })
        ],
        base: '/',
        resolve: {
            alias: {
                '@': path.resolve(__dirname, './src')
            }
        },
        server: {
            host: '0.0.0.0',
            port: 5173,
            proxy: {
                [apiPrefix]: {
                    target: proxyTarget,
                    changeOrigin: true
                }
            }
        },
        build: {
            rolldownOptions: {
                output: {
                    codeSplitting: {
                        groups: [
                            {
                                name: 'vue-vendor',
                                priority: 25,
                                test: /preload-helper|[\\/]node_modules[\\/](vue|vue-router|pinia|axios)[\\/]/
                            },
                            {
                                name: 'element-core',
                                priority: 20,
                                test: /[\\/]node_modules[\\/](element-plus[\\/]es[\\/](hooks|utils|tokens|constants|locale|components[\\/](config-provider|button|input|form|icon|message|message-box|loading))|@element-plus[\\/]icons-vue|@floating-ui|async-validator|dayjs|lodash-es)[\\/]/
                            },
                            {
                                name: 'echarts',
                                priority: 10,
                                test: /[\\/]node_modules[\\/](echarts|zrender)[\\/]/
                            },
                            {
                                name: 'md-editor',
                                priority: 10,
                                test: /[\\/]node_modules[\\/]md-editor-v3[\\/]/
                            }
                        ]
                    }
                }
            }
        }
    }
})
