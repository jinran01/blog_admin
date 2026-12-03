# Blog Admin 博客后台管理系统

基于 **Vue 3 + Vite + Pinia + Vue Router + Element Plus + ECharts + md-editor-v3** 构建的博客后台管理系统，支持桌面端与移动端竖屏响应式适配。

## 功能模块

- **数据看板**：站点核心指标、近七天趋势折线图、分类占比饼图、全国访客地域分布地图
- **内容管理**：Markdown 文章撰写/草稿/OSS 备份、文章列表与云端正文预览、分类管理、标签管理
- **互动管理**：评论审核、留言板管理、友情链接审核
- **权限与系统**：用户管理、角色管理（菜单权限 + API 权限）、菜单管理、权限资源管理、全局站点配置、操作日志审计、服务器运行监控

## 环境配置

- 开发环境：[.env.development](.env.development)（默认代理 `/api/v1` 到 `http://localhost:8080`）
- 生产环境：[.env.production](.env.production)（默认接口前缀 `/api/v1`）

## 本地开发与构建

```bash
# 安装依赖
npm install

# 启动开发服务器（支持局域网 / 手机预览）
npm run dev

# 生产构建（输出至 dist/）
npm run build

# 本地预览构建产物
npm run preview
```
