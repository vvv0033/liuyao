/**
 * 六爻引擎：三枚铜钱 → 六爻 → 本卦 / 变卦 → 朱子变占取辞。
 *
 * 同时兼容浏览器（window.YijingEngine）与 Node（require）：
 * 方便页面直接双击打开，也方便用 node --test 跑规则。
 */
;(function (root, factory) {
  const api = factory()
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  if (root) root.YijingEngine = api
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict'

  const POSITION = ['初', '二', '三', '四', '五', '上']

  const COIN = {
    FRONT: { face: '字', value: 2, bit: 0 },
    BACK: { face: '背', value: 3, bit: 1 },
  }

  const LINE_KIND = {
    6: { name: '老阴', yin: true, moving: true, mark: '×', numeral: '六' },
    7: { name: '少阳', yin: false, moving: false, mark: '', numeral: '九' },
    8: { name: '少阴', yin: true, moving: false, mark: '', numeral: '六' },
    9: { name: '老阳', yin: false, moving: true, mark: '○', numeral: '九' },
  }

  const RULES = {
    0: {
      id: 0,
      name: '六爻不变',
      short: '占本卦卦辞',
      detail: '六爻皆静，以本卦卦辞断之。',
      basis: '凡卦六爻皆不变，则占本卦彖辞，而以内卦为贞，外卦为悔。',
    },
    1: {
      id: 1,
      name: '一爻变',
      short: '占本卦变爻爻辞',
      detail: '看本卦唯一的动爻，以该爻爻辞为主。',
      basis: '一爻变，则以本卦变爻辞占。',
    },
    2: {
      id: 2,
      name: '二爻变',
      short: '占本卦两变爻，以上爻为主',
      detail: '两动爻皆看，位置在上的一爻为主、在下的一爻为辅。',
      basis: '二爻变，则以本卦二变爻辞占，仍以上爻为主。',
    },
    3: {
      id: 3,
      name: '三爻变',
      short: '占本卦与变卦卦辞，以本卦为主',
      detail: '本卦为贞、变卦为悔；此处以本卦为主，变卦参看。',
      basis: '三爻变，则占本卦及之卦之彖辞，而以本卦为贞，之卦为悔。',
      note: '朱子又云“前十卦主贞，后十卦主悔”；本应用简化为以本卦为主。',
    },
    4: {
      id: 4,
      name: '四爻变',
      short: '占变卦两不变爻，以下爻为主',
      detail: '四个动爻不取，改看变卦里两个未动的爻，以下爻为主。',
      basis: '四爻变，则以之卦二不变爻占，仍以下爻为主。',
    },
    5: {
      id: 5,
      name: '五爻变',
      short: '占变卦唯一不变爻',
      detail: '五爻皆动，取变卦中那个没有动的爻。',
      basis: '五爻变，则以之卦不变爻占。',
    },
    6: {
      id: 6,
      name: '六爻尽变',
      short: '乾用九、坤用六，余卦占变卦卦辞',
      detail: '六爻全动：乾卦看用九，坤卦看用六，其余卦取变卦卦辞。',
      basis: '六爻变，则乾坤占二用，余卦占之卦彖辞。',
    },
  }

  function rawBit() {
    const c = typeof globalThis !== 'undefined' ? globalThis.crypto : null
    if (c && typeof c.getRandomValues === 'function') {
      const buf = new Uint8Array(1)
      c.getRandomValues(buf)
      return buf[0] & 1
    }
    return Math.random() < 0.5 ? 0 : 1
  }

  /** Uniform integer in [0, maxExclusive). Uses rejection sampling; no modulo bias. */
  function rawInt(maxExclusive) {
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
      throw new Error('rawInt 需要正整数上界')
    }
    if (maxExclusive === 1) return 0
    const c = typeof globalThis !== 'undefined' ? globalThis.crypto : null
    if (c && typeof c.getRandomValues === 'function') {
      const buf = new Uint32Array(1)
      const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive
      do {
        c.getRandomValues(buf)
      } while (buf[0] >= limit)
      return buf[0] % maxExclusive
    }
    return Math.floor(Math.random() * maxExclusive)
  }

  function remainderByFour(n) {
    if (n <= 0) return 0
    return n % 4 || 4
  }

  /**
   * 大衍筮法的一变。
   *
   * 传世四象概率为：老阳 3/16、少阴 7/16、少阳 5/16、老阴 1/16。
   * 数字模拟采用这个传统概率模型：第一变挂扐取 5 或 9（3:1），
   * 第二、三变取 4 或 8（1:1）；再从符合该挂扐数的分法中随机取一种，
   * 所以界面上仍能显示每一次真实的左/右策数与余策。
   */
  function chooseRemoval(changeIndex, rngInt) {
    if (changeIndex === 0) return rngInt(4) === 0 ? 9 : 5
    return rngInt(2) === 0 ? 4 : 8
  }

  function splitForRemoval(total, removed, rngInt) {
    const candidates = []
    for (let left = 1; left < total; left += 1) {
      const right = total - left
      const leftRemainder = remainderByFour(left)
      const rightRemainder = remainderByFour(right - 1)
      if (1 + leftRemainder + rightRemainder === removed) candidates.push(left)
    }
    if (!candidates.length) throw new Error(`没有符合 ${removed} 策挂扐的分法`)
    const left = candidates[rngInt(candidates.length)]
    const right = total - left
    return {
      total,
      left,
      right,
      hang: 1,
      leftRemainder: remainderByFour(left),
      rightRemainder: remainderByFour(right - 1),
      removed,
      remaining: total - removed,
    }
  }

  function yarrowChange(total, changeIndex, rngInt) {
    if (total < 4) throw new Error('蓍草余策不足')
    const randomInt = typeof rngInt === 'function' ? rngInt : rawInt
    const removed = chooseRemoval(changeIndex, randomInt)
    return splitForRemoval(total, removed, randomInt)
  }

  /** 三变成一爻。剩余的策数除以四，得 6/7/8/9。 */
  function castYarrowLine(rngInt) {
    const randomInt = typeof rngInt === 'function' ? rngInt : rawInt
    let total = 49
    const changes = []
    for (let i = 0; i < 3; i += 1) {
      const change = yarrowChange(total, i, randomInt)
      changes.push({ change: i + 1, ...change })
      total = change.remaining
    }
    const value = total / 4
    const kind = LINE_KIND[value]
    if (!kind) throw new Error(`蓍草得数异常：${total}`)
    return {
      coins: [],
      value,
      kind: kind.name,
      yin: kind.yin,
      moving: kind.moving,
      mark: kind.mark,
      yarrow: {
        changes,
        remaining: total,
      },
    }
  }


  function castYarrowSix(rngInt) {
    const randomInt = typeof rngInt === 'function' ? rngInt : rawInt
    const lines = []
    for (let i = 0; i < 6; i += 1) {
      lines.push({ pos: i + 1, ...castYarrowLine(randomInt) })
    }
    return lines
  }

  function castLine(rng) {
    const randomBit = typeof rng === 'function' ? rng : rawBit
    const bits = [randomBit(), randomBit(), randomBit()]
    const coins = bits.map((bit) => (bit ? COIN.BACK : COIN.FRONT))
    const value = coins.reduce((sum, coin) => sum + coin.value, 0)
    const kind = LINE_KIND[value]
    return {
      coins: coins.map((coin) => coin.face),
      value,
      kind: kind.name,
      yin: kind.yin,
      moving: kind.moving,
      mark: kind.mark,
    }
  }

  function castSix(rng) {
    const randomBit = typeof rng === 'function' ? rng : rawBit
    const lines = []
    for (let i = 0; i < 6; i += 1) {
      lines.push({ pos: i + 1, ...castLine(randomBit) })
    }
    return lines
  }

  function lineName(bits, index) {
    const isYang = bits[index] === 1
    const numeral = isYang ? '九' : '六'
    if (index === 0) return '初' + numeral
    if (index === 5) return '上' + numeral
    return numeral + POSITION[index]
  }

  function createEngine(data) {
    if (!data || !Array.isArray(data.hexagrams) || data.hexagrams.length !== 64) {
      throw new Error('createEngine 需要 64 卦数据')
    }

    const byBits = new Map()
    const byNumber = new Map()
    for (const hex of data.hexagrams) {
      if (!Array.isArray(hex.bits) || hex.bits.length !== 6) {
        throw new Error(`第 ${hex.number} 卦的 bits 不是六位`)
      }
      const key = hex.bits.join('')
      if (byBits.has(key)) throw new Error(`重复卦象：${key}`)
      byBits.set(key, hex)
      byNumber.set(hex.number, hex)
    }
    if (byBits.size !== 64) throw new Error(`卦象不完整：只有 ${byBits.size} 个`)

    const hexagramOf = (bits) => {
      const key = bits.join('')
      const found = byBits.get(key)
      if (!found) throw new Error(`找不到卦象：${key}`)
      return found
    }

    function derive(lines) {
      if (!Array.isArray(lines) || lines.length !== 6) {
        throw new Error('derive 需要六爻')
      }
      const benBits = lines.map((line) => (line.yin ? 0 : 1))
      const moving = lines
        .map((line, i) => (line.moving ? i + 1 : 0))
        .filter(Boolean)
      const bianBits = benBits.map((bit, i) => (lines[i].moving ? 1 - bit : bit))
      const ben = hexagramOf(benBits)
      const bian = hexagramOf(bianBits)
      return {
        ben,
        bian,
        moving,
        changed: moving.length > 0,
        benBits,
        bianBits,
        lines: lines.map((line, i) => ({
          ...line,
          pos: i + 1,
          name: lineName(benBits, i),
          benYin: line.yin,
          bianYin: bianBits[i] === 0,
        })),
      }
    }

    function yao(hex, pos, primary, source) {
      const line = hex.lines[pos - 1]
      const side = source === 'ben' ? '本卦' : '变卦'
      return {
        source,
        guaNumber: hex.number,
        guaName: hex.name,
        pos,
        kind: '爻辞',
        label: `${side}${hex.name}${line.name}`,
        text: line.text,
        xiang: line.xiang,
        primary,
        role: primary ? '主' : '次',
      }
    }

    function gua(hex, primary, source) {
      const side = source === 'ben' ? '本卦' : '变卦'
      return {
        source,
        guaNumber: hex.number,
        guaName: hex.name,
        pos: null,
        kind: '卦辞',
        label: `${side}卦辞（${hex.name}）`,
        text: hex.guaCi,
        tuan: hex.tuan,
        xiang: hex.daXiang,
        primary,
        role: primary ? '主' : '次',
      }
    }

    function selectTexts(ben, bian, moving) {
      const count = moving.length
      const rule = RULES[count]
      const still = [1, 2, 3, 4, 5, 6].filter((pos) => !moving.includes(pos))
      let selections

      if (count === 0) {
        selections = [gua(ben, true, 'ben')]
      } else if (count === 1) {
        selections = [yao(ben, moving[0], true, 'ben')]
      } else if (count === 2) {
        const sorted = [...moving].sort((a, b) => a - b)
        selections = [
          yao(ben, sorted[1], true, 'ben'),
          yao(ben, sorted[0], false, 'ben'),
        ]
      } else if (count === 3) {
        selections = [gua(ben, true, 'ben'), gua(bian, false, 'bian')]
      } else if (count === 4) {
        selections = [
          yao(bian, still[0], true, 'bian'),
          yao(bian, still[1], false, 'bian'),
        ]
      } else if (count === 5) {
        selections = [yao(bian, still[0], true, 'bian')]
      } else if (ben.special) {
        selections = [
          {
            source: 'ben',
            guaNumber: ben.number,
            guaName: ben.name,
            pos: null,
            kind: '用辞',
            label: `${ben.name}${ben.special.name}`,
            text: ben.special.text,
            xiang: ben.special.xiang,
            primary: true,
            role: '主',
          },
        ]
      } else {
        selections = [gua(bian, true, 'bian')]
      }

      return {
        rule: rule.id,
        name: rule.name,
        short: rule.short,
        detail: rule.detail,
        basis: rule.basis,
        note: rule.note || null,
        selections,
      }
    }

    function readingFromLines(lines) {
      const derived = derive(lines)
      return {
        ...derived,
        ruling: selectTexts(derived.ben, derived.bian, derived.moving),
      }
    }

    function castReading(rng) {
      return readingFromLines(castSix(rng))
    }

    function castYarrowReading(rngInt) {
      return readingFromLines(castYarrowSix(rngInt))
    }

    return {
      data,
      hexagrams: data.hexagrams,
      byNumber,
      hexagramOf,
      derive,
      selectTexts,
      readingFromLines,
      castReading,
      castYarrowReading,
    }
  }

  return {
    COIN,
    LINE_KIND,
    RULES,
    castLine,
    castSix,
    castYarrowLine,
    castYarrowSix,
    yarrowChange,
    rawInt,
    lineName,
    createEngine,
  }
})
