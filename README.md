# Blog Admin 博客后台管理系统

基于 **Vue 3 + Vite 8 + Pinia + Vue Router + Element Plus + ECharts + md-editor-v3** 构建的现代化个人博客内容管理后台。全站采用 **温暖编辑出版风（Notion / Medium 风格）亮/暗双主题设计**，支持桌面端与移动端响应式适配，并针对首屏加载、Markdown 写作体验、阿里云 OSS 素材复用与 RBAC 动态权限进行了深度打磨。

---

## 核心亮点

- **温暖编辑出版风双主题**：覆盖 Element Plus 全部 Token 与弹窗/抽屉/浮层组件，支持 **温暖浅纸（亮色）** 与 **暗夜炭灰（暗色）** 一键切换，首帧同步暗色状态无闪烁。
- **动态路由与 RBAC 细粒度权限**：登录后动态拉取菜单树注入路由并兜底 404；支持角色-菜单、角色-API 权限解耦分配，内置超管与当前登录账号防误操作保护，支持在线态检测与 Sa-Token 强制下线 / 服务端登出。
- **沉浸式 Markdown 写作体验**：集成 `md-editor-v3`，支持本地 `.md` 导入（自动解析 YAML Front-Matter 元数据）、导出备份、阿里云 OSS 图库复用与 WebWorker 异步 MD5 秒传、新建/编辑隔离本地防丢失暂存、`Ctrl + S` 快捷保存以及文章回收站。
- **高效中后台交互**：顶部多标签页（`TabsView`）+ 基于路由路径隔离的精准 `<keep-alive>` 缓存、顶部待办聚合小铃铛（待审评论/友链/草稿/隐藏留言）、零依赖顶部暖赭石路由加载进度条。
- **首屏分包与工程优化**：Vite 8 / Rolldown 细粒度分包（`vue-vendor`、`element-core`、`echarts`、`md-editor` 按需加载），常用图标白名单 + 冷门图标懒加载回退。

---

## 技术栈

| 类别 | 技术选型 | 版本 |
| :--- | :--- | :--- |
| 核心框架 | Vue 3 (`<script setup>`) | `^3.5.34` |
| 构建工具 | Vite 8 + Rolldown | `^8.0.12` |
| 状态管理 | Pinia | `^3.0.4` |
| 路由管理 | Vue Router | `^5.1.0` |
| UI 组件库 | Element Plus + `unplugin-vue-components` 按需引入 | `^2.14.2` |
| 数据可视化 | ECharts | `^6.1.0` |
| Markdown 编辑器 | md-editor-v3 | `^6.5.1` |
| 网络请求 | Axios（统一拦截、日期格式化、防并发 401 重定向） | `^1.18.0` |
| 文件哈希 | SparkMD5 + WebWorker 异步计算 | `^3.0.2` |

---

## 功能模块

### 1. 数据看板（`/dashboard`）
- 站点核心指标卡片（文章总数、全站访问、累计评论、活跃用户）
- 近七天文章发布与访问趋势折线图、文章分类占比环形图
- 全国访客地域分布热力地图（支持降级柱状图视图与 Top 排行）及最近文章动态

### 2. 内容与素材管理
- **撰写 / 编辑文章**：支持导入本地 Markdown（解析 Front-Matter）、云端备份、从 OSS 素材库插入封面/正文图片、防丢失自动本地暂存（区分新建与编辑，防误触清空）与 `Ctrl + S` 保存草稿
- **文章管理**：多条件检索、云端正文抽屉预览、快捷发布/置顶、批量删除与导出 `.md`、**文章回收站**（软删、单个/批量恢复、永久删除、清空回收站）
- **分类与标签管理**：分类/标签增删改查及关联校验
- **OSS 素材库**：文件列表管理、MD5 秒传引擎、孤儿素材扫描与清理、通用 `OssImagePicker` 选择器

### 3. 互动管理
- **评论管理**：按状态/文章标题/文章 ID/昵称筛选、长文折叠展开、单个与批量审核（通过/拒绝）、批量级联删除、联动刷新顶部待办计数
- **留言管理**：状态筛选、快捷显示/隐藏、批量审核与批量删除
- **友链管理**：友链新增/编辑、状态审核与待办联动

### 4. 权限与用户管理（RBAC）
- **用户管理**：分页检索、角色筛选、账号启停、在线状态展示与**强制下线**、密码重置、当前账号防误删/防误禁保护
- **角色管理**：角色维护、绑定用户数跳转、独立抽屉分配「菜单树」与「接口权限树」（支持关键词实时过滤与父子联动）
- **菜单管理 & 权限资源管理**：树形表格管理、全量图标选择器、防自引用父级节点禁用、级联删除确认

### 5. 系统配置与运维
- **全局站点配置**：顶部吸顶操作栏、未保存改动检测与离开确认、`Ctrl + S` 保存；支持基础信息、公告开关、SEO 配置、站点图标/首页背景图/留言板背景图（上传 + 素材库选择 + 放大预览）、**维护模式起止时间配置**及前台功能开关
- **操作日志审计**：分页检索、请求/响应 JSON 参数与异常堆栈抽屉查看
- **服务器运行监控**：CPU / JVM 堆内存实时趋势曲线、磁盘占用与系统运行指标

### 6. 登录认证与个人中心
- **系统登录**：支持 **用户名或已绑定邮箱 + 密码** 登录，内置亮/暗双主题切换与安全 `redirect` 回跳
- **个人资料**：头像直传更新、基本资料维护、**6 位数字邮箱验证码绑定/换绑**（60s 防刷倒计时）
- **密码安全**：按 `hasPassword` 自动分支——第三方快捷登录（QQ / GitHub）用户支持免原密码一次性设置自定义用户名与初始密码；已设密码用户走常规修改密码流程

---

## 项目目录结构

```text
blog-admin/
├── public/                     # 静态资源（图标、精简中国地图 GeoJSON 等）
├── src/
│   ├── api/                    # 按模块封装的后端接口（auth / article / oss / system / user 等）
│   ├── components/             # 通用业务组件（如 OssImagePicker.vue）
│   ├── composables/            # 组合式函数（如 useDevice.js 响应式断点）
│   ├── router/                 # 静态路由、动态菜单注入与全局导航守卫
│   ├── store/                  # Pinia 状态管理（app / user / tabs / todo）
│   ├── styles/                 # 样式系统（editorial-theme.css 双主题变量、mobile.css 移动端适配）
│   ├── utils/                  # 工具集（request.js / oss.js / md5.worker.js / icons.js / date.js / progress.js）
│   ├── views/                  # 页面视图
│   │   ├── article/            # 文章列表、回收站与 Markdown 撰写页
│   │   ├── category/           # 分类管理
│   │   ├── comment/            # 评论审核
│   │   ├── dashboard/          # 数据看板
│   │   ├── error/              # 404 出版风错误页
│   │   ├── layout/             # 主布局、侧栏菜单、待办铃铛与多标签页 TabsView
│   │   ├── login/              # 出版风双栏登录页
│   │   ├── menu/               # 菜单管理
│   │   ├── message/            # 留言管理
│   │   ├── monitor/            # 服务器监控
│   │   ├── permission/         # 权限资源管理
│   │   ├── role/               # 角色管理
│   │   ├── system/             # 站点配置、友链、操作日志、OSS 素材库
│   │   ├── tag/                # 标签管理
│   │   └── user/               # 用户管理与个人资料
│   ├── App.vue
│   └── main.js
├── .env.development            # 开发环境变量
├── .env.production             # 生产环境变量
├── vite.config.js              # Vite 8 构建、代理与分包配置
└── package.json
```

---

## 快速开始

### 环境要求
- Node.js `>= 20.x`
- 推荐使用 `pnpm`（或 `npm`）

### 安装与运行

```bash
# 1. 安装依赖
pnpm install

# 2. 启动开发服务器（默认监听 0.0.0.0:5173，支持局域网与手机预览）
pnpm dev

# 3. 生产环境构建（产物输出至 dist/）
pnpm build

# 4. 本地预览生产构建产物
pnpm preview
```

> Windows PowerShell 若受执行策略限制无法直接运行 `pnpm`，可使用 `pnpm.cmd dev` / `pnpm.cmd build`。

---

## 环境配置

| 文件 | 变量名 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `.env.development` | `VITE_API_BASE_URL` | `/api/v1` | 开发环境请求基础前缀 |
| `.env.development` | `VITE_PROXY_TARGET` | `http://localhost:8080` | Vite 开发代理指向的后端服务地址 |
| `.env.production` | `VITE_API_BASE_URL` | `/api/v1` | 生产环境接口前缀（前后端分离域名时可改为完整 URL） |

---

## 生产部署参考（Nginx）

项目使用 Vue Router 的 `WebHistory` 模式，Nginx 部署时需配置 `try_files` 并将 `/api/v1` 代理至后端服务：

```nginx
server {
    listen 80;
    server_name admin.example.com;

    root /var/www/blog-admin/dist;
    index index.html;

    # SPA 历史模式路由回退
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 反向代理后端接口
    location /api/v1/ {
        proxy_pass http://127.0.0.1:8080/api/v1/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 主题配色规范

全站双主题 Token 定义于 `src/styles/editorial-theme.css`：

| 视觉元素 | 温暖浅纸（Light） | 暗夜炭灰（Dark） |
| :--- | :--- | :--- |
| 页面底色 | `#FAF8F5` | `#151412` |
| 卡片表面 | `#FFFFFF` | `#1D1B18` |
| 柔和填充 | `#F3EFE8` | `#24211D` |
| 细线边框 | `#E2DBD0` | `#36322C` |
| 主文字色 | `#1C1917` | `#F4F1EA` |
| 品牌主色 | `#B45309`（暖赭石） | `#D97706`（暖琥珀金） |
