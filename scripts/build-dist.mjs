import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')

rmSync(dist, { recursive: true, force: true })
mkdirSync(dist, { recursive: true })

// 只发布运行需要的文件，不带 docs、sources、测试脚本。
cpSync(join(root, 'index.html'), join(dist, 'index.html'))
cpSync(join(root, 'assets'), join(dist, 'assets'), { recursive: true })
cpSync(join(root, 'data'), join(dist, 'data'), { recursive: true })
for (const file of ['LICENSE', 'NOTICE.md', 'THIRD_PARTY_NOTICES.md']) {
  cpSync(join(root, file), join(dist, file))
}

writeFileSync(
  join(dist, 'robots.txt'),
  `User-agent: *\nAllow: /\n`,
)
writeFileSync(join(dist, '.nojekyll'), '')

writeFileSync(
  join(dist, '404.html'),
  `<!doctype html><html lang="zh-Hans"><meta charset="utf-8"><title>六爻</title><meta http-equiv="refresh" content="0; url=./"><body style="background:#12100d;color:#ebe1cf;font-family:serif;padding:40px">正在返回六爻…… <a style="color:#c8a66a" href="./">返回首页</a></body></html>\n`,
)

writeFileSync(
  join(dist, '_headers'),
  `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n/assets/*\n  Cache-Control: public, max-age=3600\n/data/*\n  Cache-Control: public, max-age=600\n`,
)

// 生成一个可单独发送、也可直接上传的单文件版本。
const html = readFileSync(join(root, 'index.html'), 'utf8')
const css = readFileSync(join(root, 'assets/styles.css'), 'utf8')
const data = readFileSync(join(root, 'data/zhouyi.js'), 'utf8')
const engine = readFileSync(join(root, 'assets/engine.js'), 'utf8')
const app = readFileSync(join(root, 'assets/app.js'), 'utf8')
const b64 = (file) => readFileSync(join(root, file)).toString('base64')
const coinFront = b64('assets/coin-front.svg')
const coinBack = b64('assets/coin-back.svg')
const favicon = b64('assets/favicon.svg')
const inlineScript = (js) => js.replace(/<\/script/gi, '<\\/script')

let single = html
  .replace(
    /<link rel="stylesheet" href="assets\/styles\.css">/,
    `<style>\n${css}\n</style>`,
  )
  .replace(
    /<link rel="icon" type="image\/svg\+xml" href="assets\/favicon\.svg">/,
    `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${favicon}">`,
  )
  .replaceAll('src="assets/coin-front.svg"', `src="data:image/svg+xml;base64,${coinFront}"`)
  .replaceAll('src="assets/coin-back.svg"', `src="data:image/svg+xml;base64,${coinBack}"`)
  .replace(
    /<script src="([^"]+)"><\/script>/g,
    (_, src) => {
      const js = src === 'data/zhouyi.js' ? data : src === 'assets/engine.js' ? engine : app
      return `<script>\n${inlineScript(js)}\n</script>`
    },
  )

writeFileSync(join(dist, 'liuyao.html'), single)

console.log(`dist/  静态部署目录`)
console.log(`dist/liuyao.html  单文件版本 ${(Buffer.byteLength(single) / 1024).toFixed(0)} KB`)
