# 六爻

一个极简的六爻占卦单页应用。三枚铜钱，六次成卦；得本卦、变卦，按朱子《易学启蒙 · 考变占》取辞，并可跳到旁边的《周易》经传原文与朱熹《周易本义》古注。

**在线使用：<https://vvv0033.github.io/liuyao/>**

![起卦界面](docs/preview-cast.png)
![铜钱细部](docs/preview-coins.png)
![蓍草法](docs/preview-yarrow.png)
![手机蓍草](docs/preview-yarrow-mobile.png)
![占得结果与取辞指引](docs/preview-reading.png)
![帮助](docs/preview-help.png)
![AI 提示词](docs/preview-ask.png)
![朱熹本义古注](docs/preview-benyi.png)
![移动端古注](docs/preview-benyi-mobile.png)

## 现在能做什么

- 右上角「帮助」有简短的起卦、看结果教程。
- 首页底部可以在「铜钱」和「蓍草」之间切换，两种方式都得到同一套六爻结果与取辞。
- 铜钱：三枚乾隆通宝 3D 抛起翻转，带可见钱缘；六次成卦。
- 蓍草：四十九策，分二、挂一、揲四、归奇，三变一爻，六爻十八变。每次自动完成三变，并显示左/右策数、挂一、去策、余策。
- 铜钱是矢量重绘的乾隆通宝：字面「乾隆通寶」，背面满文「寶泉」，不再用「字 / 背」两个大字代替钱面。
- 显示本卦与变卦的卦象、卦辞、彖传、大象。
- 按动爻数量取辞：一爻到六爻变、六爻皆静，共七种情况。
- 变爻爻辞附小象；二爻变标主次，四爻变取变卦静爻。
- 原文阅读页附公版古注：朱熹《周易本义》，可折叠展开；不再展示 AI 辅助今译。
- 结果页顶部有「这次先看哪里」：用编号列出本次要读的本卦/变卦、卦辞/爻辞、主读/参读，并标出哪张卡是本次取辞。
- 六爻皆静时只显示本卦，不再并列一个完全相同的变卦。
- 结果页有「生成 AI 提示词」：输入自己的问题，自动整理一份包含本卦、变卦、取辞和原文的提示词；复制后自行粘贴到常用 AI 模型。应用不内置任何 AI 链接，不上传内容，也不自动发送。
- 提示词要求 AI 先直白给出最可能的结果，再说明依据，最后才科普看卦小知识；不确定时要直说。
- 提供中华书局《周易》官方图书页链接，方便自行购买或查阅；应用不内置其译注。
- 每个卦名、卦辞、彖、象、爻辞都能跳到右侧原文对应段落，自动滚动并高亮。
- 右侧「周易原文」包含：
  - 六十四卦经传白文：卦辞、彖、大象、六爻爻辞、小象、用九用六、乾坤文言。
  - 十翼附录：系辞上传、系辞下传、说卦传、序卦传、杂卦传。
  - 上经 / 下经 / 十翼的详细目录，可按卦名、经文、篇名检索。
- 支持桌面双栏与手机抽屉；可直接双击 `index.html` 离线打开。

## 运行

直接打开 `index.html` 即可。应用不依赖构建工具，也没有运行时依赖。

如果想用本地服务器：

```bash
npm run serve
# 或
python -m http.server 8000
```

然后打开 <http://127.0.0.1:8000/>。

## 分享与上线

运行文件只有 `index.html`、`assets/`、`data/`，约 1.5 MB（其中古注数据约 300 KB），适合直接做静态托管。先生成发布目录：

```bash
npm run dist
```

`dist/` 只包含运行文件；`dist/liuyao.html` 是内联所有资源的单文件版本，适合直接发给朋友。

想要“打开链接就能用”，最快的是把 `dist/` 拖进 [Netlify Drop](https://app.netlify.com/drop)，登录并认领站点后得到一个公开的 `*.netlify.app` 链接。也可以使用 Cloudflare Pages、GitHub Pages，或国内腾讯云 / 阿里云静态托管。完整的步骤、构建配置和注意事项见 [DEPLOY.md](DEPLOY.md)。

- Netlify：仓库已带 `netlify.toml`
- GitHub Pages：仓库已带 `.github/workflows/deploy-pages.yml`
- Cloudflare Pages：Build command `node scripts/build-dist.mjs`，输出目录 `dist`

## 筮法约定

三枚铜钱，背为阳记三，字为阴记二：

| 三枚结果 | 数 | 爻 | 动静 |
| --- | --- | --- | --- |
| 三背 | 九 | 老阳 | 动 |
| 三字 | 六 | 老阴 | 动 |
| 二背一字 | 八 | 少阴 | 静 |
| 一背二字 | 七 | 少阳 | 静 |

老阳、老阴翻转，得到变卦。

### 蓍草法

「大衍之数五十，其用四十有九。」应用里的蓍草法按传统程序模拟：

1. 四十九策信手分为左右两堆，从右堆取一策「挂一」。
2. 左右各以四为单位数，余数（1–4）与挂一之策合在一起「归奇」。
3. 去掉挂扐之策，余策再分、再挂、再揲，共三变。
4. 三变后余策除以四，得 6/7/8/9，成一爻；六爻共十八变。

第一变挂扐为五或九，第二、三变为四或八。传统四象概率为：

| 爻数 | 蓍草概率 | 铜钱概率 |
| --- | --- | --- |
| 老阴 6 | 1/16 | 2/16 |
| 少阳 7 | 5/16 | 6/16 |
| 少阴 8 | 7/16 | 6/16 |
| 老阳 9 | 3/16 | 2/16 |

数字模拟采用传统四象概率，并为每一变生成符合挂扐数的合法左右分策；界面上的左/右策数、去策和余策都来自实际生成的那一变，不是直接拿 6/7/8/9 套结果。

参考：

- 《周易·系辞上》「大衍之数」一节。
- 朱熹《原本周易本义·筮仪》，[识典古籍](https://www.shidianguji.com/zh/book/SK0030/chapter/1l7xe8ivavx9k)。
- 徐醒民《读易简说·大衍之术》，[明伦月刊](http://www.minlun.org.tw/3pt/3pt-1-5/t/014.htm)。

## 取辞规则

取辞依朱熹《易学启蒙 · 考变占》：

| 动爻数 | 取辞 |
| --- | --- |
| 0 | 本卦卦辞 |
| 1 | 本卦动爻爻辞 |
| 2 | 本卦两动爻爻辞，以上爻为主 |
| 3 | 本卦与变卦卦辞，以本卦为主 |
| 4 | 变卦两静爻爻辞，以下爻为主 |
| 5 | 变卦唯一静爻爻辞 |
| 6 | 乾用九、坤用六，其余取变卦卦辞 |

三爻变时朱子还有“前十卦主贞，后十卦主悔”的分法；应用里简化为以本卦为主，并在结果旁注明。

## 目录结构

```text
index.html                 页面
assets/styles.css          视觉与响应式
assets/app.js              交互、渲染、目录与检索
assets/engine.js           掷钱、成卦、变占取辞（浏览器 / Node 共用）
assets/coin-front.svg      重绘的乾隆通宝字面
assets/coin-back.svg       重绘的乾隆通宝背面
data/zhouyi.js             打包后的经传数据，供 file:// 直接加载
sources/hexagrams.json     校勘后的六十四卦经传源数据
sources/appendices.json    十翼附录源数据
sources/benyi.md           朱熹《周易本义》通行整理本转录（55 卦）
sources/benyi-original.md  原本周易本义·四库本转录（补 22–30 卦）
sources/benyi-full.json    打包用的古注数据
archive/annotations-ai.json 已封存的 AI 辅助今译
scripts/build-data.mjs     生成 data/zhouyi.js
scripts/parse-benyi-full.py 解析朱熹《本义》古注
scripts/build-coins.py     重绘铜钱 SVG（可选，需要 fontTools、uharfbuzz）
scripts/requirements-coins.txt  重绘铜钱所需的 Python 包
scripts/build-dist.mjs     生成可部署的 dist/ 和单文件版
dist/                      可直接上传的静态发布目录
DEPLOY.md                  分享与上线步骤
netlify.toml               Netlify 构建配置
.github/workflows/deploy-pages.yml  GitHub Pages 自动部署
tests/engine.test.cjs      数据完整性与起卦、取辞测试
```

重新生成数据：

```bash
npm run data
```

重绘铜钱（可选，需要 Windows 自带的楷体与 Mongolian Baiti；其他系统可通过 `LIUYAO_CN_FONT`、`LIUYAO_MN_FONT` 指定字体路径）：

```bash
python -m pip install -r scripts/requirements-coins.txt
python scripts/build-coins.py
```

生成发布目录：

```bash
npm run dist
```

## 测试

```bash
npm test
```

测试覆盖：64 卦数据完整性、卦象与上下卦、六爻爻名、三枚铜钱的八种组合、蓍草三变结构、蓍草四象概率、本卦/变卦推导、七种变占取辞、十翼附录文本完整性，以及 64 卦古注是否齐全。

## 底本、版权与「中华书局版」

《周易》经传原文属于公有领域。本应用展示的是经传白文，以及朱熹《周易本义》的公版古注；不再展示 AI 辅助今译。

- 六十四卦底本：`Classical-Chinese-Text-Dataset`（wangxb96）的《周易》转录；爻辞参校《御纂周易折中》武英殿刊本（1715）；彖、象、文言与 open-iching 互校。数据整理参考 [dsh-yijing](https://github.com/Kochere/dsh-yijing) 的校勘结果。
- 十翼附录：据 [维基文库《易传》](https://zh.wikisource.org/wiki/%E6%98%93%E5%82%B3) 转录，参校通行本。维基文库转录页按 CC BY-SA 4.0 提供；`sources/appendices.json` 中的附录文本按同一许可使用。
- 古注：朱熹《周易本义》，宋代作品，属公有领域。文本转录参考 [殆知阁](https://daizhige.org/%E6%98%93%E8%97%8F/%E6%98%93%E7%BB%8F/%E5%91%A8%E6%98%93%E6%9C%AC%E4%B9%89.html) 的整理本；第二十二至三十卦底本缺，据 [原本周易本义](https://daizhige.org/%E6%98%93%E8%97%8F/%E6%98%93%E7%BB%8F/%E5%8E%9F%E6%9C%AC%E5%91%A8%E6%98%93%E6%9C%AC%E4%B9%89.html) 四库本补，文字较简、原书无句读，供对照，不作定本。
- 铜钱：参考 [Wikimedia Commons 的公有领域乾隆通宝照片](https://commons.wikimedia.org/wiki/File:Coin._Qing_Dynasty._Qianlong_Tongbao._Bao_Quan._obv.jpg)重绘为 SVG，没有嵌入照片；矢量图随代码以 MIT 发布。
- 代码：MIT。第三方署名与许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

中华书局现代整理本中的标点、校注、译文、版式仍有版权，不能直接内置。我们曾向中华书局申请数字展示授权，对方明确表示不能授权，因此本项目没有接入其译注。界面和 README 都明确说明：古注是朱熹《周易本义》，不是中华书局译注。

如果你要查中华书局版，官方图书页在：[中华书局《周易》](http://www.zhbc.com.cn/zhsj/fg/book/bookinfo.html?bookid=40288596777a4227017abdc86c0a235b)（需自行购买或查阅）。

## 关于古注

- 入口：打开右侧「周易原文」，进入任一卦，在经文上方展开「朱熹《周易本义》」。
- 体例：经注合编，保留朱熹原文与注文；不是逐句现代白话翻译。
- 覆盖：六十四卦；第二十二至三十卦据四库本补，原书无句读，面板中会标注。
- 性质：古注是宋代文本，不是现代学术定本；遇到异文，以经文校勘说明为准。
- AI 辅助今译已从界面撤下，源文件封存在 `archive/annotations-ai.json`，不再被构建读取。
- 结果页的「生成 AI 提示词」只在本机整理提示词，通过剪贴板交给用户自行选择的 AI 模型；应用没有后端，也不上传问题。

如果你有中华书局译注的授权电子文本，可以另做一个本地分支接入；公开版本继续使用公版古注。

## 已知边界

- 这是一个单机前端，不保存历史占卦记录。
- 没有会员、分享图、铜钱皮肤等扩展功能。
- 十翼附录是阅读参考，不参与起卦取辞。
- 古注为朱熹《周易本义》，其中第二十二至三十卦据四库本补，原书无句读；这不是现代白话译本。
- AI 解读由第三方模型生成，可能有误；请以原文、古注和自己的判断为准，不要把它当作专业建议。
