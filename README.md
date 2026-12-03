# Campus Hub · 校园生活服务中心

洛阳理工学院开元校区的校园数字门户演示原型。打开就是一个可交互的网站，不需要登录、不需要安装、不需要联网。

![首页预览](docs/preview.jpg)

## 这是什么

一个纯静态站点，用「空间门户」的方式组织校园里最常用的几个入口：

- **首页** — 七个玻璃面板悬浮在校门照片上，CSS 3D 透视 + 鼠标视差，点任意面板进入对应模块
- **校园服务中心** — 宿舍报修、失物招领、图书馆、校园美食、快递查询，五项都能真点进去走完流程
- **生活指南** — 四类图文推荐，可筛选、可收藏
- **事务指南** — 四项高频办事流程，带待办清单和进度
- **智能助手** — 说一句「宿舍灯不亮了」直接跳到对应功能
- **我的空间** — 报修单、收藏、待办，数据存在浏览器本地

## 目录结构

```
.
├── index.html          # 空间门户首页
├── home.html           # 内容页（一壳多页，靠 hash 路由切换模块）
├── assets/
│   ├── style.css       # 全部样式，含设计令牌
│   ├── app.js          # 数据与交互
│   ├── gate-cover.jpg  # 首屏背景
│   ├── logo-lit.png    # 校徽
│   └── rec-*.jpg       # 生活指南配图
├── docs/preview.jpg    # 本文件顶部的预览图
├── Dockerfile          # 可选：自建服务器时用
├── docker-compose.yml  # 可选：docker compose up -d
├── Caddyfile           # 可选：Caddy 托管 + 自动 HTTPS
└── DEPLOY.md           # 部署说明
```

## 本地运行

不需要构建，直接双击 `index.html` 就能看。想用本地服务器：

```bash
python -m http.server 8000
# 打开 http://localhost:8000
```

## 部署

见 [DEPLOY.md](DEPLOY.md)。最省事的是 GitHub Pages：Settings → Pages → 选 `main` 分支 + `/ (root)`。

## 技术说明

- 零外部依赖：没有 CDN、没有框架、没有构建步骤，断网也能跑
- 图标是内联 SVG sprite，字体用系统栈
- 3D 面板用 CSS `perspective` + `translateZ`，视差用 `mousemove` + `requestAnimationFrame`，并遵守 `prefers-reduced-motion`
- 手机端自动降级为两列卡片，关闭透视
- 图片统一压缩到 1400px 以内，整站页面资源约 900KB

## 说明

站内所有地点、时间、价格等信息为演示用示例数据，实际以学校官方发布为准。
