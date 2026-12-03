# Campus Hub 部署指南

这是一个纯静态站点：`index.html` + `home.html` + `assets/`，无后端、无 CDN 外链、无构建步骤。
下面三条路线按「省事程度」排序，选一条就行。

---

## 路线 A：GitHub Pages（零成本，不用服务器）

适合：先有个能打开的网址，给老师同学看。

本目录已经是**可以直接当仓库根目录**的状态（git 已初始化、首次提交已完成）。

### 方式一：网页上传（不用装 git）

1. 打开 https://github.com/new ，仓库名填 `campus-hub`，选 **Public**，不要勾选任何初始化文件，Create。
2. 页面上点 **uploading an existing file**，把本目录里的所有文件（`index.html`、`home.html`、`assets/`、`docs/`、`README.md` 等）拖进去，Commit changes。
3. 仓库 → **Settings → Pages** → Source 选 `Deploy from a branch` → Branch 选 `main` + `/ (root)` → Save。
4. 等 1–2 分钟，访问 `https://<用户名>.github.io/campus-hub/`。

> 用 `CampusHub_GitHub上传包.zip` 更方便：解压后全选里面的文件再拖，不要拖整个文件夹。

### 方式二：命令行推送

```bash
cd campus-hub
git remote add origin https://github.com/<用户名>/campus-hub.git
git push -u origin main
```

推送后在 Settings → Pages 里按上面第 3 步开启即可。首次 push 会要求登录，用 GitHub 的 Personal Access Token 当密码（Settings → Developer settings → Tokens）。

注意：
- 站点是部署在 `/<仓库名>/` 子路径下的，本项目的资源引用全是相对路径，这一点已经实测通过；后续加新文件也请保持相对路径，不要写 `/assets/...`。
- `.nojekyll` 别删，否则 GitHub 会走 Jekyll 处理，下划线开头的文件会被忽略。
- 国内访问 `github.io` 速度不稳定，甚至打不开。要稳定就得绑自己的域名走 CDN，或者看路线 B/C。

---

## 路线 B：自己的 VPS（推荐，可控、国内速度快）

### B-1 最轻量：static-web-server（约 4MB 单文件，零依赖）

项目：https://github.com/static-web-server/static-web-server （Apache-2.0，约 2.4k★）

本目录已经带好 `docker-compose.yml`，服务器上装好 Docker 后：

```bash
git clone <你的仓库地址> campus-hub && cd campus-hub
docker compose up -d
# 访问 http://服务器IP:8080
```

不想用 Docker 的话，直接下载单文件二进制（v2 是 LTS 线）：

```bash
curl -fsSL https://github.com/static-web-server/static-web-server/releases/latest/download/static-web-server-v2-x86_64-unknown-linux-musl.tar.gz \
  | tar -xz
SERVER_ROOT=./ SERVER_PORT=8080 ./static-web-server
```

### B-2 要 HTTPS + 域名：Caddy（一行配置自动签证书）

项目：https://github.com/caddyserver/caddy

本目录带 `Caddyfile`，服务器上：

```bash
DOMAIN=hub.你的域名.com caddy run --config Caddyfile
```

前置条件：域名 A 记录已指向服务器 IP，且 80/443 端口放行。Caddy 会自己去 Let's Encrypt 申请证书，到期自动续。

### B-3 想有可视化面板：CapRover / Coolify / Dokploy

| 项目 | 地址 | 星标 | 最低内存 | 说明 |
|---|---|---|---|---|
| CapRover | https://github.com/caprover/caprover | 约 15k | 256MB | 最省资源，小机器首选，自带 Web 面板和 SSL |
| Coolify | https://github.com/coollabsio/coolify | 约 67k | 2GB | 功能最全，像自建版 Vercel，支持 Git 推送自动部署 |
| Dokploy | https://github.com/Dokploy/dokploy | 约 38k | 2GB | 界面更现代，Docker Compose 友好 |
| Dokku | https://github.com/dokku/dokku | 约 32k | 1GB | 纯命令行，`git push` 部署，十年老项目最稳 |

CapRover 安装（Ubuntu 22.04/24.04）：

```bash
docker run -p 80:80 -p 443:443 -p 3000:3000 \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v /captain:/captain caprover/caprover
# 然后浏览器打开 http://服务器IP:3000 设置密码和管理域名
```

Coolify 安装：

```bash
curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash
# 浏览器打开 http://服务器IP:8000
```

装完后都是「新建 Static Site → 填仓库地址 → 设置发布目录为 `/`」即可。

---

## 路线 C：Cloudflare Pages（免费、全球 CDN、可绑自己域名）

不用服务器，也不限流量：

1. 代码推到 GitHub，登录 Cloudflare Dashboard → Workers & Pages → Create → Pages → 连接仓库。
2. 构建命令**留空**，输出目录填 `/`。
3. 部署完得到 `xxx.pages.dev`，可以再绑自己的域名（域名在 Cloudflare 托管时自动配好 HTTPS）。

国内访问比 `github.io` 稳一些，但也不是保证可达。

---

## 上线前检查

- [ ] 直接访问 `https://域名/` 是首页，点「进入空间」能到 `home.html`
- [ ] 手机打开不横向滚动、面板变两列
- [ ] 控制台无 404（重点看 `assets/` 下图片和字体）
- [ ] 服务端返回 `Content-Type: text/html; charset=utf-8`，中文不乱码
- [ ] 域名走 HTTPS 后，页面里没有 `http://` 混合内容告警

## 需要一个后端时

现在所有数据（报修单、收藏、待办）都存在浏览器 localStorage。如果要多人共享或后台查看，
再考虑接 Supabase（开源，可自建）或 Cloudflare D1，那是另一步，不是部署这一步的事。
