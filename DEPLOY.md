# 把六爻发布成一个链接

这个应用是纯静态的：没有后端、没有数据库，也不需要构建步骤。发布时只要把 `dist/` 里的文件放到任意静态托管上，就会得到一个手机和电脑都能打开的链接。

先生成发布目录：

```bash
npm run dist
```

生成的 `dist/` 只包含运行文件，不包含 `docs/`、`sources/`、测试和预览图：

```text
dist/
  index.html
  assets/
  data/
  liuyao.html        # 单文件版，适合直接发文件
  404.html
  _headers
  robots.txt
  LICENSE
  NOTICE.md
  THIRD_PARTY_NOTICES.md
```

## 方案 A：Netlify Drop（最快，约 1 分钟）

1. 打开 <https://app.netlify.com/drop>。
2. 把整个 `dist/` 文件夹拖进去。
3. 按提示登录或认领站点（未登录时链接可能带临时密码；认领后就是公开链接）。
4. 得到一个 `https://随机名.netlify.app` 链接，直接发给朋友。
5. 想改名字，在 Site settings 里改 site name。

仓库里已经有 `netlify.toml`，如果之后用 Git 连接 Netlify，构建命令是 `node scripts/build-dist.mjs`，发布目录是 `dist`。

## 方案 B：Cloudflare Pages

1. 打开 <https://pages.cloudflare.com/>，登录。
2. 选择 Create a project → Direct Upload（直接上传）。
3. 上传 `dist/` 文件夹。
4. 得到一个 `https://项目名.pages.dev` 链接。
5. 以后更新时重复上传，或连接 Git 仓库：
   - Build command: `node scripts/build-dist.mjs`
   - Build output directory: `dist`

Cloudflare 的 `pages.dev` 通常比 Netlify 在国内更稳一些，但仍建议实际测试朋友那边的网络。

## 方案 C：GitHub Pages

1. 把整个项目推到 GitHub，默认分支用 `main`。
2. 仓库 Settings → Pages → Build and deployment → Source 选 **GitHub Actions**。
3. 仓库里的 `.github/workflows/deploy-pages.yml` 会自动构建 `dist/` 并发布。
4. 链接通常是 `https://你的用户名.github.io/仓库名/`。

如果是用户主页仓库 `用户名.github.io`，链接就是 `https://用户名.github.io/`。

注意：GitHub Pages 在中国大陆访问可能不稳定，适合海外朋友或能接受偶尔打不开的场景。

## 方案 D：国内静态托管

如果朋友主要在国内、想要稳定访问，可以用：

- 腾讯云 COS / EdgeOne Pages
- 阿里云 OSS
- 又拍云等静态托管

大致步骤：上传 `dist/` → 开启静态网站托管 → 把默认首页设为 `index.html` → 绑定自定义域名。自定义域名通常涉及实名认证和备案，按平台要求办理。对象存储的默认测试域名可能有限制，正式分享建议绑定域名。

## 单文件分享

不想部署时，直接把 `dist/liuyao.html` 发给朋友也可以：

- 电脑：下载后双击，用 Chrome / Edge 打开。
- 手机：在文件管理器里选择“用浏览器打开”；微信直接打开 HTML 附件通常不可靠，建议发文件或放到网盘。
- 这个单文件已经把 CSS、JS、经传数据和铜钱 SVG 全部内联，不依赖旁边的文件。

## 更新版本

改完源码后重新执行：

```bash
npm test
npm run dist
```

然后把新的 `dist/` 重新上传。托管平台如果支持 Git 自动部署，推代码即可。

## 分享时注意

- 只上传 `dist/`，不要上传 `docs/`、`sources/`、`scripts/`。
- 如果要再分发源码或数据，保留 `LICENSE`、`NOTICE.md`、`THIRD_PARTY_NOTICES.md`。
- 当前没有 PWA；如果要做“添加到主屏幕”和离线打开，需要再加 `manifest.webmanifest` 和 service worker。
- 没有后端，也没有统计；起卦在浏览器本地完成，不会把占卜内容发到服务器。
