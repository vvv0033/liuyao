const test = require('node:test')
const assert = require('node:assert/strict')
const data = require('../data/zhouyi.js')
const {
  COIN,
  LINE_KIND,
  RULES,
  castLine,
  castSix,
  castYarrowLine,
  castYarrowSix,
  lineName,
  createEngine,
} = require('../assets/engine.js')

const engine = createEngine(data)

test('经传数据：64 卦齐全，卦象与上下卦一致', () => {
  assert.equal(data.hexagrams.length, 64)
  assert.equal(new Set(data.hexagrams.map((h) => h.bits.join(''))).size, 64)
  data.hexagrams.forEach((h, i) => {
    assert.equal(h.number, i + 1)
    assert.equal(h.bits.length, 6)
    assert.deepEqual(h.lower.bits, h.bits.slice(0, 3))
    assert.deepEqual(h.upper.bits, h.bits.slice(3))
    assert.equal(h.lines.length, 6)
    h.lines.forEach((line, j) => {
      assert.equal(line.pos, j + 1)
      assert.equal(line.yin, h.bits[j] === 0)
      assert.ok(line.text.length > 0)
      assert.ok(line.xiang.length > 0)
    })
  })
})

test('十翼附录：五篇、三十五章，文本完整', () => {
  assert.equal(data.appendices.length, 5)
  assert.deepEqual(
    data.appendices.map((a) => a.id),
    ['xici-shang', 'xici-xia', 'shuogua', 'xugua', 'zagua'],
  )
  assert.equal(data.appendices.reduce((sum, a) => sum + a.chapters.length, 0), 35)
  data.appendices.forEach((appendix) => {
    assert.ok(appendix.title)
    assert.ok(appendix.chapters.length > 0)
    appendix.chapters.forEach((chapter) => {
      assert.ok(chapter.title)
      assert.ok(chapter.text.length > 0)
      assert.ok(!chapter.text.includes('校诂版'))
    })
  })
  const xici = data.appendices.find((a) => a.id === 'xici-shang')
  assert.ok(xici.chapters[0].text.startsWith('天尊地卑'))
  const xiciXia = data.appendices.find((a) => a.id === 'xici-xia')
  assert.ok(xiciXia.chapters[1].text.includes('盖取诸夬'))
  assert.ok(!xiciXia.chapters[1].text.includes('周易/夬'))
  assert.ok(xiciXia.chapters[3].text.includes('屦校灭趾'))
  const xugua = data.appendices.find((a) => a.id === 'xugua')
  assert.ok(xugua.chapters[1].text.includes('礼义有所错'))
})

test('今译简注：六十四卦齐全，每卦六爻都有今译', () => {
  assert.equal(Object.keys(data.annotations).length, 64)
  for (let n = 1; n <= 64; n += 1) {
    const ann = data.annotations[n]
    assert.ok(ann, `缺少第 ${n} 卦今译`)
    assert.ok(ann.gua && ann.note && ann.xiang)
    assert.equal(ann.lines.length, 6)
    ann.lines.forEach((line) => assert.ok(line && line.length > 0))
  }
  assert.ok(data.annotations[1].special)
  assert.ok(data.annotations[2].special)
  assert.equal(data.annotations[1].lines[0], '龙潜伏在水下，暂时不宜施展作为。')
})

test('经传数据：卦名、卦辞、彖、象与六爻没有缺项', () => {
  data.hexagrams.forEach((h) => {
    assert.ok(h.name)
    assert.ok(h.fullName)
    assert.ok(h.symbol)
    assert.ok(h.guaCi)
    assert.ok(h.tuan)
    assert.ok(h.daXiang)
  })
  assert.equal(data.hexagrams.find((h) => h.number === 1).special.name, '用九')
  assert.equal(data.hexagrams.find((h) => h.number === 2).special.name, '用六')
  assert.ok(data.hexagrams.find((h) => h.number === 1).wenyan)
  assert.ok(data.hexagrams.find((h) => h.number === 2).wenyan)
})

test('三枚铜钱：8 种正反组合与 6/7/8/9 的对应', () => {
  const cases = [
    [[0, 0, 0], 6, ['字', '字', '字']],
    [[0, 0, 1], 7, ['字', '字', '背']],
    [[0, 1, 0], 7, ['字', '背', '字']],
    [[1, 0, 0], 7, ['背', '字', '字']],
    [[0, 1, 1], 8, ['字', '背', '背']],
    [[1, 0, 1], 8, ['背', '字', '背']],
    [[1, 1, 0], 8, ['背', '背', '字']],
    [[1, 1, 1], 9, ['背', '背', '背']],
  ]
  for (const [bits, value, faces] of cases) {
    const line = castLine((() => {
      let i = 0
      return () => bits[i++]
    })())
    assert.equal(line.value, value)
    assert.deepEqual(line.coins, faces)
    assert.equal(line.kind, LINE_KIND[value].name)
    assert.equal(line.yin, LINE_KIND[value].yin)
    assert.equal(line.moving, LINE_KIND[value].moving)
  }
  assert.equal(COIN.FRONT.value, 2)
  assert.equal(COIN.BACK.value, 3)
})

test('六爻顺序：自下而上，动爻由老阳老阴产生', () => {
  const seq = [0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1]
  let i = 0
  const lines = castSix(() => seq[i++])
  assert.equal(lines.length, 6)
  assert.deepEqual(lines.map((l) => l.pos), [1, 2, 3, 4, 5, 6])
  assert.deepEqual(lines.map((l) => l.value), [6, 9, 8, 8, 9, 9])
  assert.deepEqual(lines.map((l) => l.moving), [true, true, false, false, true, true])
})

test('成卦：乾、坤、屯、未济与变卦翻转', () => {
  const allYang = Array.from({ length: 6 }, (_, i) => ({
    pos: i + 1,
    yin: false,
    moving: false,
  }))
  assert.equal(engine.derive(allYang).ben.name, '乾')
  assert.equal(engine.derive(allYang).bian.name, '乾')

  const allYin = Array.from({ length: 6 }, (_, i) => ({
    pos: i + 1,
    yin: true,
    moving: false,
  }))
  assert.equal(engine.derive(allYin).ben.name, '坤')

  const zhun = [1, 0, 0, 0, 1, 0].map((bit, i) => ({
    pos: i + 1,
    yin: bit === 0,
    moving: false,
  }))
  assert.equal(engine.derive(zhun).ben.name, '屯')

  const movingFirst = [9, 7, 7, 7, 7, 7].map((value, i) => ({
    pos: i + 1,
    yin: value % 2 === 0,
    moving: value === 6 || value === 9,
  }))
  const derived = engine.derive(movingFirst)
  assert.equal(derived.ben.name, '乾')
  assert.equal(derived.bian.name, '姤')
  assert.deepEqual(derived.moving, [1])
  assert.equal(derived.lines[0].name, '初九')
})

test('蓍草：三变结构合法，最终得到 6/7/8/9', () => {
  let seed = 123456789
  const rnd = (max) => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return Math.floor((seed / 0x100000000) * max)
  }
  for (let i = 0; i < 2000; i += 1) {
    const line = castYarrowLine(rnd)
    assert.equal(line.yarrow.changes.length, 3)
    line.yarrow.changes.forEach((change, index) => {
      assert.ok(change.left >= 1 && change.right >= 1)
      assert.equal(change.left + change.right, change.total)
      assert.equal(change.remaining, change.total - change.removed)
      if (index === 0) assert.ok([5, 9].includes(change.removed))
      else assert.ok([4, 8].includes(change.removed))
    })
    assert.equal(line.yarrow.changes[2].remaining, line.yarrow.remaining)
    assert.ok([6, 7, 8, 9].includes(line.value))
    assert.equal(line.yarrow.remaining, line.value * 4)
    assert.equal(line.coins.length, 0)
  }
})

test('蓍草：六爻成卦，取辞规则与铜钱共用', () => {
  let seed = 987654321
  const rnd = (max) => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return Math.floor((seed / 0x100000000) * max)
  }
  const lines = castYarrowSix(rnd)
  assert.equal(lines.length, 6)
  assert.deepEqual(lines.map((line) => line.pos), [1, 2, 3, 4, 5, 6])
  const derived = engine.derive(lines)
  const ruling = engine.selectTexts(derived.ben, derived.bian, derived.moving)
  assert.ok(ruling.name)
  assert.ok(ruling.selections.length > 0)
})

test('蓍草：传统四象概率为 1/16、5/16、7/16、3/16', () => {
  let seed = 246813579
  const rnd = (max) => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return Math.floor((seed / 0x100000000) * max)
  }
  const counts = { 6: 0, 7: 0, 8: 0, 9: 0 }
  const N = 120000
  for (let i = 0; i < N; i += 1) counts[castYarrowLine(rnd).value] += 1
  const expected = { 6: 1 / 16, 7: 5 / 16, 8: 7 / 16, 9: 3 / 16 }
  for (const value of [6, 7, 8, 9]) {
    assert.ok(
      Math.abs(counts[value] / N - expected[value]) < 0.012,
      `${value}: ${counts[value] / N}`,
    )
  }
})

test('爻名：六十四卦的六爻名与经传数据逐条一致', () => {
  data.hexagrams.forEach((h) => {
    const bits = h.bits
    h.lines.forEach((line, i) => {
      assert.equal(lineName(bits, i), line.name, `${h.name} 第 ${i + 1} 爻`)
    })
  })
})

test('取辞：0 到 6 个动爻的朱子变占规则', () => {
  const ben = data.hexagrams.find((h) => h.number === 1)
  const bian = data.hexagrams.find((h) => h.number === 2)
  const moves0 = []
  const moves1 = [1]
  const moves2 = [2, 5]
  const moves3 = [1, 2, 3]
  const moves4 = [1, 2, 3, 4]
  const moves5 = [1, 2, 3, 4, 5]
  const moves6 = [1, 2, 3, 4, 5, 6]

  assert.equal(engine.selectTexts(ben, bian, moves0).rule, 0)
  assert.equal(engine.selectTexts(ben, bian, moves0).selections[0].kind, '卦辞')

  const one = engine.selectTexts(ben, bian, moves1)
  assert.equal(one.rule, 1)
  assert.equal(one.selections[0].label, '本卦乾初九')

  const two = engine.selectTexts(ben, bian, moves2)
  assert.equal(two.rule, 2)
  assert.equal(two.selections[0].pos, 5)
  assert.equal(two.selections[0].role, '主')
  assert.equal(two.selections[1].pos, 2)
  assert.equal(two.selections[1].role, '次')

  const three = engine.selectTexts(ben, bian, moves3)
  assert.equal(three.rule, 3)
  assert.equal(three.selections[0].source, 'ben')
  assert.equal(three.selections[1].source, 'bian')

  const four = engine.selectTexts(ben, bian, moves4)
  assert.equal(four.rule, 4)
  assert.equal(four.selections[0].source, 'bian')
  assert.equal(four.selections[0].pos, 5)
  assert.equal(four.selections[1].pos, 6)

  const five = engine.selectTexts(ben, bian, moves5)
  assert.equal(five.rule, 5)
  assert.equal(five.selections[0].source, 'bian')
  assert.equal(five.selections[0].pos, 6)

  const sixQian = engine.selectTexts(ben, bian, moves6)
  assert.equal(sixQian.rule, 6)
  assert.equal(sixQian.selections[0].kind, '用辞')
  assert.equal(sixQian.selections[0].text, '见群龙无首，吉。')

  const nonSpecial = data.hexagrams.find((h) => h.number === 3)
  const sixOther = engine.selectTexts(nonSpecial, ben, moves6)
  assert.equal(sixOther.selections[0].kind, '卦辞')
  assert.equal(sixOther.selections[0].source, 'bian')
  assert.equal(sixOther.selections[0].guaName, '乾')
})

test('完整占卦：固定随机序列可复现', () => {
  const bits = [1, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1]
  let i = 0
  const reading = engine.castReading(() => bits[i++])
  assert.equal(reading.ben.name, '乾')
  assert.equal(reading.bian.name, '大过')
  assert.deepEqual(reading.moving, [1, 6])
  assert.equal(reading.ruling.rule, 2)
  assert.equal(reading.ruling.selections[0].label, '本卦乾上九')
  assert.equal(reading.ruling.selections[1].label, '本卦乾初九')
})

test('取辞：四个动爻时看变卦的两个静爻', () => {
  const lines = [6, 6, 6, 6, 7, 7].map((value, i) => ({
    pos: i + 1,
    yin: value % 2 === 0,
    moving: value === 6 || value === 9,
  }))
  const derived = engine.derive(lines)
  const ruling = engine.selectTexts(derived.ben, derived.bian, derived.moving)
  assert.equal(ruling.rule, 4)
  assert.deepEqual(ruling.selections.map((s) => s.pos), [5, 6])
  assert.equal(ruling.selections[0].source, 'bian')
  assert.equal(ruling.selections[0].label, '变卦乾九五')
})
