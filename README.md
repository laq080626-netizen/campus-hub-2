# Campus Hub · 校园生活服务中心

洛阳理工学院开元校区的校园数字门户演示原型。打开就是一个可交互的网站，不需要登录、不需要安装、不需要联网。

![首页预览](docs/preview.jpg)

## 这是什么

一个纯静态站点，天蓝主题的落地页 + 一个能真正点开操作的内容页：

- **首页** — 满屏大标题、校园实景卡、五件事的编号清单、四步说明，以及一个可点击的场景演示
- **校园服务中心** — 宿舍报修、失物招领、图书馆、校园美食、快递查询，五项都能真点进去走完流程
- **生活指南** — 四类图文推荐，可筛选、可收藏
- **事务指南** — 四项高频办事流程，带待办清单和进度
- **智能助手** — 说一句「宿舍灯不亮了」直接跳到对应功能
- **我的空间** — 报修单、收藏、待办，数据存在浏览器本地

## 目录结构

```
.
├── index.html          # 落地页（天蓝主题）
├── home.html           # 内容页（一壳多页，靠 hash 路由切换模块）
├── assets/
│   ├── landing.css     # 落地页样式
│   ├── style.css       # 内容页布局与组件
│   ├── sky.css         # 内容页天蓝主题覆盖（在 style.css 之后加载）
│   ├── tech-text.css   # 「科技字」标题动效样式
│   ├── tech-text.js    # 「科技字」标题动效（原生 JS，无依赖）
│   ├── fade-content.css # 滚动进场样式（首帧兜底隐藏）
│   ├── fade-content.js  # 滚动进场引擎（原生 JS，无依赖）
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

## 标题动效（Tech Text）

「校园服务中心」这个标题接了一个复刻 ReactBits `tech-text` 的字效：字默认实心，鼠标压到哪个字，
哪个字就被挖空成矢量轮廓，外面套一个跟随移动的选框（带四角标记），周围有闪烁的小方块，
指针离开后扫描带会自动把整行扫一遍，点一下字还会弹起回弹。

引擎是 `assets/tech-text.js`，零依赖，靠 canvas 量字 + SVG 逐字描边实现，不换字体、不改排版：

```html
<span class="tt" data-tt>校园服务中心</span>
```

可调参数（都写在标签上，不写就是默认值）：

| 属性 | 默认 | 作用 |
| --- | --- | --- |
| `data-reach` | `16` | 指针离字多远开始挖空，越大影响越宽 |
| `data-stroke` | `.9` | 轮廓线宽 |
| `data-residual` | `.16` | 挖空后字身残留（0 = 全空，越大越实） |
| `data-line` | 实线 | 写 `dash` 换成虚线轮廓，配 `data-dash` / `data-gap` |
| `data-specks` | `8` | 闪烁小方块数量，0 关闭 |
| `data-sweep` | 开 | 写 `off` 关掉自动扫描 |
| `data-kick` | 开 | 写 `off` 关掉点击回弹 |

两个刻意的取舍：

- **默认用实线轮廓，不是虚线。** 42px 的中文字笔画又细又密，每条笔画描边会画出两条边，
  虚线一加就糊成网格；改成实线后是干净的线框，依旧能读出字。想要原版虚线观感，
  给标签加 `data-line="dash"` 即可。
- **字号小于 30px 不启用**（手机上标题 26px），直接保持实心字，避免小字糊掉。

其它标题想加，把 `<span class="tt" data-tt>文字</span>` 套上去就行，组件会在断点变化后自动重算。

## 滚动进场（Fade Content）

首页 `index.html` 接的是 ReactBits `fade-content` 的复刻：内容滚进视口时从「出焦」状态回到清晰——
透明度 0 → 1，同时 `blur(12px) → 0`，缓动 `power2.out`，默认只播一次。首屏不等滚动，加载即播，
并按行依次错开（眉标 → 标题 → 正文 → 按钮）。

引擎 `assets/fade-content.js` 零依赖，自己跑一个 rAF 时间轴，空闲即停；参数全写在标签上：

```html
<section data-fade data-blur="10" data-duration="900" data-stagger="90">…</section>
```

| 属性 | 默认 | 作用 |
| --- | --- | --- |
| `data-fade` | — | 标记，有它就接管 |
| `data-blur` | 不模糊 | 写 `true` = 10px，或直接给像素 |
| `data-duration` | `1000` | 时长；≤10 按秒、>10 按毫秒 |
| `data-delay` | `0` | 延迟，单位同上 |
| `data-stagger` | `0` | 子元素依次错开的时间，单位同上 |
| `data-threshold` | `0.1` | 元素顶部进入视口多少比例时开始 |
| `data-trigger` | `scroll` | 写 `mount` 则加载即播（首屏用） |
| `data-effect` | `fade` | 可选 `focus`（加轻微缩放）、`develop`（灰雾显影） |
| `data-opacity` | `0` | 初始透明度，想让它「半亮着」浮出来就调到 0.2 左右 |

三个刻意的取舍：

- **不是逐行翻译成 GSAP。** 原组件依赖 gsap + ScrollTrigger；这里用原生 rAF + 缓动函数复刻，
  滚动位置与触发点自己算，保持整站「零外链、双击即开」。
- **不会把内容永久藏起来。** 首帧隐藏靠 `<head>` 里一行 `html.fc-js` 兜底，引擎跑起来立刻移除；
  万一脚本没加载，2.6 秒后自动解除；每个元素开始播放时还挂了一个到点直接落终态的保险，
  rAF 被节流也不会留下半透明的残局。
- **尊重 `prefers-reduced-motion`。** 系统开了「减少动态效果」就完全不播，内容直接可见。

## 本地运行

不需要构建，直接双击 `index.html` 就能看。想用本地服务器：

```bash
python -m http.server 8000
# 打开 http://localhost:8000
```

## 部署

见 [DEPLOY.md](DEPLOY.md)。最省事的是 GitHub Pages：Settings → Pages → 选 `main` 分支 + `/ (root)`。

## 设计说明

- 底色 `#eef7ff`（天蓝），卡片 `#ffffff`，正文 `#0b2438`，次级文字 `#47657c`，分隔线 `#d7e8f6`
- 主色 `#0377b5`（天蓝，白字对比度 4.9:1），装饰用亮天蓝 `#0ea5e9`
- 主标题 84px 封顶 / 字重 500 / 字距 -0.03em，正文 16px/1.65
- 按钮统一 999px 全圆角，主按钮天蓝底白字
- 卡片用 1px 淡蓝描边 + 极浅投影分层，不重压阴影

## 技术说明

- 零外部依赖：没有 CDN、没有框架、没有构建步骤，断网也能跑
- 图标是内联 SVG sprite，字体用系统栈（PingFang SC / 微软雅黑 / system-ui）
- 内容页用一套 CSS 变量切换主题，`sky.css` 只覆盖令牌和表面，不动布局
- 首屏高度用 `100svh`，手机地址栏收起时不会跳动
- 滚动进场用 `IntersectionObserver`，视差与转场遵守 `prefers-reduced-motion`
- 图片统一压缩到 1400px 以内，页面资源约 900KB
- 标题动效用 canvas 量字 + SVG 逐字描边（`assets/tech-text.js`），离屏自动停 rAF，尊重 `prefers-reduced-motion`

## 说明

站内所有地点、时间、价格等信息为演示用示例数据，实际以学校官方发布为准。
