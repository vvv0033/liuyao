# 来源与许可说明

本项目的代码以 MIT 许可发布。经传文本的版权状态按来源分别说明：

## 六十四卦经传白文

- 经文本身：《周易》为公有领域古籍。
- 基础转录与标点：`Classical-Chinese-Text-Dataset`（wangxb96），
  <https://github.com/wangxb96/Classical-Chinese-Text-Dataset>。
- 爻辞校勘：《御纂周易折中》武英殿刊本（1715）转录，
  <https://zenodo.org/records/23298982>。
- 彖、象、文言对照：open-iching，
  <https://github.com/john-walks-slow/open-iching>。
- 校勘整理参考：dsh-yijing，
  <https://github.com/Kochere/dsh-yijing>（MIT）。

本项目只取经文白文，不取上述项目的白话翻译或图像。

## 十翼附录

系辞、说卦、序卦、杂卦白文据维基文库《易传》转录：

- <https://zh.wikisource.org/wiki/%E6%98%93%E5%82%B3>

维基文库页面按 CC BY-SA 4.0 提供。`sources/appendices.json` 中由维基文库转录而来的附录文本，按 CC BY-SA 4.0 使用；引用或再分发时请保留署名与许可链接。

## 朱熹《周易本义》古注

朱熹《周易本义》为宋代作品，属公有领域。本应用的古注文本转录参考：

- 殆知阁《周易本义》：<https://daizhige.org/%E6%98%93%E8%97%8F/%E6%98%93%E7%BB%8F/%E5%91%A8%E6%98%93%E6%9C%AC%E4%B9%89.html>
- 殆知阁《原本周易本义》（四库本）：<https://daizhige.org/%E6%98%93%E8%97%8F/%E6%98%93%E7%BB%8F/%E5%8E%9F%E6%9C%AC%E5%91%A8%E6%98%93%E6%9C%AC%E4%B9%89.html>

第二十二至三十卦底本缺，据四库本补，原书无句读，文字保留底本异体。转录本身如有整理版权，按来源页说明使用；古注原文本身属公有领域。

## 中华书局版

中华书局等现代整理本的标点、校注、译文、版式仍受版权保护。本项目曾申请数字展示授权，对方明确表示不能授权，因此没有复制或接入这些内容。应用采用王弼本（通行本）经传白文、总目编次和朱熹《周易本义》古注，不声称是中华书局版。

## 字体与图形

- 界面不加载外部字体，使用系统自带的宋体、黑体、楷体回退。
- 铜钱、卦爻、装饰图形均由 CSS / SVG 绘制。
- 图标 `assets/favicon.svg` 为本项目自制。

## 已封存的 AI 辅助今译

AI 辅助今译与简注已从界面撤下，源文件封存在 `archive/annotations-ai.json`，不再被构建读取，也不随部署页面发布。

## 铜钱图形

`assets/coin-front.svg` 与 `assets/coin-back.svg` 参考以下公有领域照片的形制与字样重绘，未在应用中嵌入照片：

- Wikimedia Commons: [Coin. Qing Dynasty. Qianlong Tongbao. Bao Quan. obv.jpg](https://commons.wikimedia.org/wiki/File:Coin._Qing_Dynasty._Qianlong_Tongbao._Bao_Quan._obv.jpg)
- Wikimedia Commons: [Coin. Qing Dynasty. Qianlong Tongbao. Bao Quan. rev.jpg](https://commons.wikimedia.org/wiki/File:Coin._Qing_Dynasty._Qianlong_Tongbao._Bao_Quan._rev.jpg)

照片来源：Murberget Länsmuseet Västernorrland，Public Domain。重绘矢量图随本项目以 MIT 许可发布。
