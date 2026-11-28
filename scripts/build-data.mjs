/**
 * 把校勘后的经传 JSON 包成可直接用 <script> 引入的数据文件。
 *
 * 之所以不用 fetch：这个应用要能直接双击 index.html 打开，
 * file:// 下的 fetch 会被浏览器拦掉。
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = JSON.parse(readFileSync(join(root, 'sources/hexagrams.json'), 'utf8'))
const appendixSource = JSON.parse(readFileSync(join(root, 'sources/appendices.json'), 'utf8'))
const annotationSource = JSON.parse(readFileSync(join(root, 'sources/annotations.json'), 'utf8'))

const clean = {
  meta: {
    ...source.meta,
    edition: '王弼本（通行本）经传白文，参校《御纂周易折中》武英殿刊本',
    scope: '六十四卦卦辞、彖传、大象、六爻爻辞、小象、用九用六、乾坤文言；附十翼中系辞、说卦、序卦、杂卦白文',
    copyright:
      '《周易》经传原文属公有领域。本应用只收白文，不收中华书局等现代整理本的标点、注释、译文。编次与分篇参照通行本。',
    compilerNote:
      '底本：Classical-Chinese-Text-Dataset（wangxb96）yijing_V2.1.json；爻辞参校《御纂周易折中》武英殿刊本（1715）转录；彖、象、文言与 open-iching 互校。十翼附录据维基文库《易传》转录，参校通行本。',
  },
  trigrams: source.trigrams,
  hexagrams: source.hexagrams,
  appendices: appendixSource.appendices,
  appendixMeta: appendixSource.meta,
  annotations: annotationSource.hexagrams,
  annotationMeta: annotationSource.meta,
}

const json = JSON.stringify(clean)
const output = `/* 自动生成，勿手改。运行 node scripts/build-data.mjs 重新生成。 */\n` +
  `(function (root, data) {\n` +
  `  if (typeof module !== 'undefined' && module.exports) module.exports = data\n` +
  `  root.ZHOUYI = data\n` +
  `})(typeof globalThis !== 'undefined' ? globalThis : this, ${json})\n`

writeFileSync(join(root, 'data/zhouyi.js'), output)
console.log(
  `data/zhouyi.js  ${Buffer.byteLength(output)} bytes  ${clean.hexagrams.length} 卦  ` +
    `${clean.appendices.reduce((sum, item) => sum + item.chapters.length, 0)} 章附录  ` +
    `${Object.keys(clean.annotations).length} 卦今译`,
)
