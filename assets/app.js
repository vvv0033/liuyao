;(function () {
  'use strict'

  const data = window.ZHOUYI
  const engineAPI = window.YijingEngine

  if (!data || !engineAPI) {
    document.body.textContent = '数据或引擎没有加载成功。'
    return
  }

  const engine = engineAPI.createEngine(data)
  const $ = (selector, root) => (root || document).querySelector(selector)
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector))
  const CN_NUM = ['零', '一', '二', '三', '四', '五', '六']
  const VALUE_NUM = { 6: '六', 7: '七', 8: '八', 9: '九' }
  const POSITION = ['初', '二', '三', '四', '五', '上']

  const MODE = {
    coin: {
      eyebrow: '三枚铜钱 · 六掷成卦',
      intro: '一爻一爻来。背为阳，字为阴；老阳老阴，是动爻。',
      hint: '字面「乾隆通寶」，背面滿文「寶泉」；背为阳，字为阴。',
      action: ['掷', '钱'],
      idle: '铜钱在案，静候一掷',
      casting: '铜钱翻转中…',
      name: '铜钱',
    },
    yarrow: {
      eyebrow: '四十九策 · 十八变成卦',
      intro: '一爻一爻来。分二、挂一、揲四、归奇；三变成爻。',
      hint: '大衍之数五十，其用四十有九；三变成一爻，六爻成卦。',
      action: ['揲', '蓍'],
      idle: '四十九策在案，静候一揲',
      casting: '分二挂一，揲四归奇…',
      name: '蓍草',
    },
  }

  const app = $('#app')
  const main = $('#main')
  const castView = $('#castView')
  const readingView = $('#readingView')
  const castBtn = $('#castBtn')
  const castCount = $('#castCount')
  const stepNum = $('#stepNum')
  const castResult = $('#castResult')
  const coinTray = $('#coinTray')
  const yarrowTray = $('#yarrowTray')
  const yarrowScene = $('#yarrowScene')
  const yarrowCaption = $('#yarrowCaption')
  const modeEyebrow = $('#modeEyebrow')
  const introCopy = $('#introCopy')
  const castHint = $('#castHint')
  const castActionA = $('#castActionA')
  const castActionB = $('#castActionB')
  const methodSwitch = $('#methodSwitch')
  const methodChoices = $$('.method-choice')
  const hexPreview = $('#hexPreview')
  const readingName = $('#readingName')
  const readingRule = $('#readingRule')
  const hexPair = $('#hexPair')
  const ruling = $('#ruling')
  const restartBtn = $('#restartBtn')
  const copyBtn = $('#copyBtn')
  const readingGuide = $('#readingGuide')
  const helpBtn = $('#helpBtn')
  const helpDialog = $('#helpDialog')
  const closeHelp = $('#closeHelp')
  const askDialog = $('#askDialog')
  const closeAsk = $('#closeAsk')
  const askQuestion = $('#askQuestion')
  const askPrompt = $('#askPrompt')
  const askDeepseek = $('#askDeepseek')
  const askDoubao = $('#askDoubao')
  const askCopy = $('#askCopy')
  const openLibraryBtn = $('#openLibrary')
  const openLibraryResult = $('#openLibraryResult')
  const closeLibraryBtn = $('#closeLibrary')
  const library = $('#library')
  const libraryBody = $('#libraryBody')
  const libraryQuery = $('#libraryQuery')
  const toc = $('#toc')
  const reader = $('#reader')
  const searchResults = $('#searchResults')
  const scrim = $('#scrim')
  const methodBtn = $('#methodBtn')
  const methodDialog = $('#methodDialog')
  const closeMethod = $('#closeMethod')
  const toastEl = $('#toast')

  const state = {
    lines: [],
    phase: 'idle',
    reading: null,
    currentGua: null,
    currentAppendix: null,
    query: '',
    method: 'coin',
  }

  let previewRows = {}
  let toastTimer = 0
  let lastNarrow = isNarrow()

  function el(tag, className, text) {
    const node = document.createElement(tag)
    if (className) node.className = className
    if (text !== undefined && text !== null) node.textContent = text
    return node
  }

  function pad2(n) {
    return String(n).padStart(2, '0')
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  function isNarrow() {
    return window.matchMedia('(max-width: 1100px)').matches
  }

  function isTypingTarget(target) {
    if (!target || !target.tagName) return false
    const tag = target.tagName.toLowerCase()
    return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable
  }

  function yaoName(yin, pos) {
    const numeral = yin ? '六' : '九'
    if (pos === 1) return '初' + numeral
    if (pos === 6) return '上' + numeral
    return numeral + POSITION[pos - 1]
  }

  function describeLine(line) {
    if (line.yarrow) {
      return (
        `三变 · ${line.yarrow.remaining} 策 · ` +
        line.kind +
        VALUE_NUM[line.value] +
        ' · ' +
        (line.moving ? '动爻' : '静爻')
      )
    }
    return (
      line.coins.join(' · ') +
      ' · ' +
      line.kind +
      VALUE_NUM[line.value] +
      ' · ' +
      (line.moving ? '动爻' : '静爻')
    )
  }

  /* ------------------------------------------------------------- preview */

  function buildPreview() {
    hexPreview.replaceChildren()
    previewRows = {}
    for (let pos = 6; pos >= 1; pos -= 1) {
      const row = el('div', 'preview-line')
      row.dataset.pos = String(pos)
      const name = el('span', 'preview-name', POSITION[pos - 1])
      const stroke = el('span', 'preview-stroke')
      stroke.append(el('i'), el('i'))
      const mark = el('span', 'preview-mark')
      row.append(name, stroke, mark)
      hexPreview.append(row)
      previewRows[pos] = { row, name, mark }
    }
    paintPreview()
  }

  function paintPreview() {
    for (let pos = 1; pos <= 6; pos += 1) {
      const ref = previewRows[pos]
      if (!ref) continue
      const line = state.lines.find((item) => item.pos === pos)
      ref.row.classList.remove('is-yin', 'is-yang', 'is-moving')

      if (line) {
        ref.row.classList.add(line.yin ? 'is-yin' : 'is-yang')
        if (line.moving) ref.row.classList.add('is-moving')
        ref.row.classList.remove('is-empty')
        ref.row.classList.add('is-filled')
        ref.name.textContent = yaoName(line.yin, pos)
        ref.mark.textContent = line.moving ? line.mark : ''
      } else {
        ref.row.classList.remove('is-filled', 'is-moving')
        ref.row.classList.add('is-empty')
        ref.name.textContent = POSITION[pos - 1]
        ref.mark.textContent = ''
      }
    }
    hexPreview.setAttribute('aria-label', state.lines.length ? `已成 ${state.lines.length} 爻` : '尚未成爻')
  }

  function setReadout(pos, message, tone) {
    stepNum.textContent = CN_NUM[pos] || String(pos)
    castResult.textContent = message
    castResult.classList.remove('is-moving', 'is-done')
    if (tone) castResult.classList.add(tone)
  }

  function updateButton() {
    castCount.textContent = `${state.lines.length} / 6`
    const busy = state.phase === 'casting'
    castBtn.disabled = busy || state.phase === 'done'
    castBtn.classList.toggle('is-casting', busy)
    castBtn.classList.toggle('is-done', state.phase === 'done')
    const next = Math.min(state.lines.length + 1, 6)
    const verb = state.method === 'yarrow' ? '揲' : '掷'
    castBtn.setAttribute('aria-label', state.phase === 'done' ? '六爻已成' : `${verb}第${CN_NUM[next]}爻`)
    methodChoices.forEach((choice) => {
      choice.disabled = busy
    })
  }

  function initialCoins() {
    $$('.coin').forEach((coin) => {
      let inner = $('.coin-inner', coin)
      if (inner && !inner.parentElement.classList.contains('coin-spin')) {
        const spin = document.createElement('div')
        spin.className = 'coin-spin'
        inner.parentNode.insertBefore(spin, inner)
        spin.append(inner)
      }
      inner = $('.coin-inner', coin)
      if (inner) inner.style.transform = 'rotateY(0deg)'
      const spin = $('.coin-spin', coin)
      if (spin) {
        spin.style.transform = 'none'
        if (!$('.coin-edge', spin)) {
          const edge = document.createElement('i')
          edge.className = 'coin-edge'
          edge.setAttribute('aria-hidden', 'true')
          spin.insertBefore(edge, inner)
        }
        const edge = $('.coin-edge', spin)
        if (edge) edge.style.transform = 'rotateY(90deg)'
      }
    })
    coinTray.classList.add('is-idle')
    coinTray.classList.remove('is-casting')
  }

  function updateMethodUI() {
    const mode = MODE[state.method]
    if (modeEyebrow) modeEyebrow.textContent = mode.eyebrow
    if (introCopy) introCopy.textContent = mode.intro
    if (castHint) castHint.textContent = mode.hint
    if (castActionA) castActionA.textContent = mode.action[0]
    if (castActionB) castActionB.textContent = mode.action[1]
    coinTray.hidden = state.method !== 'coin'
    if (yarrowTray) yarrowTray.hidden = state.method !== 'yarrow'
    methodChoices.forEach((choice) => {
      const active = choice.dataset.method === state.method
      choice.classList.toggle('is-active', active)
      choice.setAttribute('aria-pressed', String(active))
    })
    castView.dataset.method = state.method
    updateButton()
  }

  function setMethod(method) {
    if (!MODE[method] || method === state.method || state.phase === 'casting') return
    const hadLines = state.lines.length > 0
    state.method = method
    updateMethodUI()
    resetCast()
    if (hadLines) {
      showToast(method === 'yarrow' ? '已切换为蓍草法，重新起卦' : '已切换为铜钱法，重新起卦')
    }
  }

  function makeYarrowStalk(index, count, extraClass) {
    const stalk = el('i', 'yarrow-stalk' + (extraClass ? ' ' + extraClass : ''))
    const angle = (index - (count - 1) / 2) * 0.32
    const height = 73 + ((index * 7 + count) % 13)
    stalk.style.setProperty('--stalk-angle', `${angle.toFixed(2)}deg`)
    stalk.style.setProperty('--stalk-height', `${height}px`)
    stalk.setAttribute('aria-hidden', 'true')
    return stalk
  }

  function makeYarrowGroup(count, extraClass) {
    const group = el('div', 'yarrow-group' + (extraClass ? ' ' + extraClass : ''))
    for (let i = 0; i < count; i += 1) group.append(makeYarrowStalk(i, count))
    return group
  }

  function renderYarrowIdle() {
    if (!yarrowScene) return
    yarrowScene.replaceChildren(makeYarrowGroup(49))
    yarrowCaption.textContent = '四十九策'
  }

  function renderYarrowSplit(change) {
    if (!yarrowScene) return
    yarrowScene.replaceChildren()
    const leftGroup = makeYarrowGroup(change.left, 'is-left')
    const rightGroup = makeYarrowGroup(Math.max(0, change.right - 1), 'is-right')
    const hang = makeYarrowStalk(0, 1, 'is-hang')
    hang.style.setProperty('--stalk-angle', '0deg')
    hang.style.setProperty('--stalk-height', '85px')
    yarrowScene.append(leftGroup, hang, rightGroup)
    yarrowCaption.textContent = `${CN_NUM[change.change]}变 · 左 ${change.left} · 右 ${change.right} · 挂一`
    return { leftGroup, rightGroup, hang }
  }

  function markYarrowRemainders(parts, change) {
    if (!parts) return
    const leftStalks = Array.from(parts.leftGroup.children)
    const rightStalks = Array.from(parts.rightGroup.children)
    if (change.leftRemainder > 0) {
      leftStalks.slice(-change.leftRemainder).forEach((stalk) => stalk.classList.add('is-remainder'))
    }
    if (change.rightRemainder > 0) {
      rightStalks.slice(-change.rightRemainder).forEach((stalk) => stalk.classList.add('is-remainder'))
    }
    parts.hang.classList.add('is-remainder')
  }

  function renderYarrowRemaining(count) {
    if (!yarrowScene) return
    yarrowScene.replaceChildren(makeYarrowGroup(count))
    yarrowCaption.textContent = `三变 · ${count} 策`
  }

  async function animateYarrowLine(line, pos) {
    for (const change of line.yarrow.changes) {
      const parts = renderYarrowSplit(change)
      setReadout(pos, `${CN_NUM[change.change]}变 · 分二挂一，揲四归奇…`)
      await wait(reducedMotion() ? 80 : 360)
      markYarrowRemainders(parts, change)
      yarrowCaption.textContent = `${CN_NUM[change.change]}变 · 左 ${change.left} · 右 ${change.right} · 去 ${change.removed} · 余 ${change.remaining}`
      setReadout(pos, `${CN_NUM[change.change]}变 · 去 ${change.removed} 策，余 ${change.remaining} 策`)
      await wait(reducedMotion() ? 100 : 240)
    }
    renderYarrowRemaining(line.yarrow.remaining)
  }

  async function handleYarrowCast() {
    if (state.phase !== 'idle') return
    const pos = state.lines.length + 1
    const line = engineAPI.castYarrowLine()
    state.phase = 'casting'
    updateButton()
    setReadout(pos, MODE.yarrow.casting)
    await animateYarrowLine(line, pos)

    state.lines.push({ ...line, pos })
    paintPreview()
    setReadout(pos, describeLine(line), line.moving ? 'is-moving' : '')
    state.phase = 'idle'
    if (state.lines.length === 6) {
      state.phase = 'done'
      updateButton()
      castResult.textContent = '六爻已成，正在成卦…'
      castResult.classList.remove('is-moving')
      castResult.classList.add('is-done')
      await wait(reducedMotion() ? 190 : 620)
      finishReading()
    } else {
      updateButton()
    }
  }

  /* -------------------------------------------------------------- casting */

  async function animateCoins(faces) {
    const coins = $$('.coin', coinTray)
    coinTray.classList.remove('is-idle')
    coinTray.classList.add('is-casting')

    if (reducedMotion() || typeof Element.prototype.animate !== 'function') {
      coins.forEach((coin, index) => {
        const inner = $('.coin-inner', coin)
        if (inner) inner.style.transform = faces[index] === '背' ? 'rotateY(180deg)' : 'rotateY(0deg)'
        const edge = $('.coin-edge', coin)
        if (edge) edge.style.transform = 'rotateY(90deg)'
      })
      if (typeof Element.prototype.animate === 'function') {
        await Promise.all(
          coins.map((coin, index) => {
            const spin = $('.coin-spin', coin)
            if (!spin) return Promise.resolve()
            return spin
              .animate(
                [
                  { transform: 'translateY(0) scale(1)' },
                  { transform: 'translateY(-12px) scale(1.035)', offset: 0.48 },
                  { transform: 'translateY(0) scale(1)' },
                ],
                { duration: 240, delay: index * 30, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
              )
              .finished.catch(() => {})
          }),
        )
      } else {
        await wait(170)
      }
      coinTray.classList.remove('is-casting')
      return
    }

    await Promise.all(
      coins.map((coin, index) => {
        const inner = $('.coin-inner', coin)
        const spin = $('.coin-spin', coin)
        const edge = $('.coin-edge', spin)
        if (!inner || !spin) return Promise.resolve()

        inner.getAnimations().forEach((animation) => animation.cancel())
        spin.getAnimations().forEach((animation) => animation.cancel())
        if (edge) {
          edge.getAnimations().forEach((animation) => animation.cancel())
          edge.style.transform = 'rotateY(90deg)'
        }
        inner.style.transform = 'rotateY(0deg)'
        spin.style.transform = 'none'
        void spin.offsetWidth

        const end = 720 + index * 360 + (faces[index] === '背' ? 180 : 0)
        const lift = 58 + index * 12
        const duration = 900 + index * 70

        const flip = inner.animate(
          [
            { transform: 'rotateY(0deg)' },
            { transform: `rotateY(${end * 0.32}deg)`, offset: 0.3 },
            { transform: `rotateY(${end * 0.68}deg)`, offset: 0.62 },
            { transform: `rotateY(${end}deg)` },
          ],
          {
            duration,
            delay: index * 80,
            easing: 'cubic-bezier(0.25, 0.72, 0.3, 1)',
            fill: 'both',
          },
        )

        const edgeFlip = edge
          ? edge.animate(
              [
                { transform: 'rotateY(90deg)' },
                { transform: `rotateY(${end * 0.32 + 90}deg)`, offset: 0.3 },
                { transform: `rotateY(${end * 0.68 + 90}deg)`, offset: 0.62 },
                { transform: `rotateY(${end + 90}deg)` },
              ],
              {
                duration,
                delay: index * 80,
                easing: 'cubic-bezier(0.25, 0.72, 0.3, 1)',
                fill: 'both',
              },
            )
          : null

        const toss = spin.animate(
          [
            { transform: 'translateY(0) rotate3d(0.3, 1, 0, 0deg) rotateZ(0deg) scale(1)' },
            {
              transform: `translateY(-${lift}px) rotate3d(0.3, 1, 0, 16deg) rotateZ(-7deg) scale(1.06)`,
              offset: 0.3,
            },
            {
              transform: `translateY(-${lift * 0.7}px) rotate3d(0.3, 1, 0, 18deg) rotateZ(5deg) scale(0.97)`,
              offset: 0.58,
            },
            {
              transform: 'translateY(0) rotate3d(0.3, 1, 0, 4deg) rotateZ(0deg) scale(1)',
              offset: 0.84,
            },
            {
              transform: 'translateY(-9px) rotate3d(0.3, 1, 0, 0deg) rotateZ(0deg) scale(1.02)',
              offset: 0.92,
            },
            { transform: 'translateY(0) rotate3d(0.3, 1, 0, 0deg) rotateZ(0deg) scale(1)' },
          ],
          {
            duration,
            delay: index * 80,
            easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
            fill: 'both',
          },
        )

        return Promise.all([flip.finished, toss.finished, edgeFlip ? edgeFlip.finished : Promise.resolve()])
          .then(() => {
            inner.style.transform = `rotateY(${end}deg)`
            if (edge) edge.style.transform = `rotateY(${end + 90}deg)`
            spin.style.transform = 'translateY(0) rotateZ(0deg) scale(1)'
            flip.cancel()
            toss.cancel()
            if (edgeFlip) edgeFlip.cancel()
          })
          .catch(() => {
            inner.style.transform = `rotateY(${end}deg)`
            if (edge) edge.style.transform = `rotateY(${end + 90}deg)`
            spin.style.transform = 'translateY(0) rotateZ(0deg) scale(1)'
          })
      }),
    )

    coinTray.classList.remove('is-casting')
  }

  async function handleCast() {
    if (state.method === 'yarrow') return handleYarrowCast()
    if (state.phase !== 'idle') return

    const pos = state.lines.length + 1
    const line = engineAPI.castLine()
    state.phase = 'casting'
    updateButton()
    setReadout(pos, '铜钱翻转中…')
    await animateCoins(line.coins)

    state.lines.push({ ...line, pos })
    paintPreview()
    setReadout(pos, describeLine(line), line.moving ? 'is-moving' : '')
    state.phase = 'idle'

    if (state.lines.length === 6) {
      state.phase = 'done'
      updateButton()
      castResult.textContent = '六爻已成，正在成卦…'
      castResult.classList.remove('is-moving')
      castResult.classList.add('is-done')
      await wait(reducedMotion() ? 190 : 620)
      finishReading()
    } else {
      updateButton()
    }
  }

  /* --------------------------------------------------------------- reading */

  function finishReading() {
    const reading = engine.readingFromLines(state.lines)
    state.reading = reading
    state.phase = 'done'
    renderReading(reading)
    castView.hidden = true
    readingView.hidden = false
    document.title = `${reading.ben.fullName}${reading.changed ? ' 之 ' + reading.bian.fullName : ''} · 六爻`
    main.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })
    readingName.focus({ preventScroll: true })
  }

  function renderReading(reading) {
    readingName.replaceChildren()
    readingName.append(document.createTextNode(reading.ben.fullName))
    if (reading.changed) {
      readingName.append(el('span', 'zhi', '之'))
      readingName.append(document.createTextNode(reading.bian.fullName))
    } else {
      readingName.append(el('span', 'zhi', '·'))
      readingName.append(el('span', 'quiet', '六爻皆静'))
    }

    const movingNames = reading.lines.filter((line) => line.moving).map((line) => line.name)
    readingRule.textContent =
      `${MODE[state.method].name} · ` +
      reading.ruling.name +
      ' · ' +
      reading.ruling.short +
      (movingNames.length ? ' · 动爻 ' + movingNames.join('、') : '')

    renderGuide(reading)
    renderHexPair(reading)
    renderRuling(reading)
    copyBtn.disabled = false
    copyBtn.textContent = '复制结果'
  }

  function drawCardLines(hex, marks) {
    const wrap = el('div', 'card-lines')
    wrap.setAttribute('aria-hidden', 'true')
    for (let pos = 6; pos >= 1; pos -= 1) {
      const line = hex.lines[pos - 1]
      const row = el('div', 'card-line')
      row.classList.add(line.yin ? 'is-yin' : 'is-yang')
      if (marks[pos]) row.classList.add('is-moving')
      const name = el('span', 'line-name', line.name)
      const stroke = el('span', 'line-stroke')
      stroke.append(el('i'), el('i'))
      const mark = el('span', 'line-mark', marks[pos] || '')
      row.append(name, stroke, mark)
      wrap.append(row)
    }
    return wrap
  }

  function addTextRow(parent, label, text, guaNumber, target, picked) {
    const row = el('div', 'text-row' + (picked ? ' is-picked' : ''))
    const dt = el('dt', null, label)
    const dd = el('dd')
    dd.append(document.createTextNode(text))
    const jump = el('button', 'inline-jump', '原文')
    jump.type = 'button'
    jump.dataset.gua = String(guaNumber)
    jump.dataset.target = target
    jump.setAttribute('aria-label', `在原文中查看${label}`)
    dd.append(' ', jump)
    row.append(dt, dd)
    parent.append(row)
  }

  function makeHexCard(hex, role, reading) {
    const picks = reading.ruling.selections.filter(
      (selection) => selection.guaNumber === hex.number && selection.source === role,
    )
    const card = el('article', 'hex-card' + (role === 'bian' ? ' is-bian' : ''))
    card.dataset.glyph = hex.symbol

    const head = el('div', 'hex-card-head')
    head.append(el('span', 'hex-tag', role === 'ben' ? '本卦' : '变卦'))
    if (picks.length) head.append(el('span', 'hex-pick-tag', '本次取辞'))
    head.append(el('span', 'hex-number', `第 ${pad2(hex.number)} 卦`))
    card.append(head)

    const mainRow = el('div', 'hex-main')
    mainRow.append(el('div', 'hex-glyph', hex.symbol))
    const headingBox = el('div')
    const h3 = el('h3')
    h3.append(document.createTextNode(hex.name))
    h3.append(el('small', null, hex.fullName))
    headingBox.append(h3)
    headingBox.append(
      el(
        'p',
        'hex-trigrams',
        `上卦 ${hex.upper.name}（${hex.upper.nature}） · 下卦 ${hex.lower.name}（${hex.lower.nature}）`,
      ),
    )
    mainRow.append(headingBox)
    card.append(mainRow)

    const marks = {}
    if (role === 'ben') {
      reading.lines.forEach((line) => {
        if (line.moving) marks[line.pos] = line.mark
      })
    }
    card.append(drawCardLines(hex, marks))

    const textBox = el('dl', 'hex-text')
    const guaPicked = picks.some((selection) => selectionTarget(selection) === 'gua')
    addTextRow(textBox, '卦辞', hex.guaCi, hex.number, 'gua', guaPicked)
    addTextRow(textBox, '彖曰', hex.tuan, hex.number, 'tuan')
    addTextRow(textBox, '象曰', hex.daXiang, hex.number, 'xiang')
    card.append(textBox)

    if (picks.length) {
      const pickText = picks
        .map((selection) => {
          const label = selectionLabel(selection)
          const kind = label === selection.kind ? '' : ' ' + selection.kind
          return `${label}${kind}${selection.primary ? '（主读）' : '（参读）'}`
        })
        .join('、')
      card.append(el('p', 'hex-picks', '本次看：' + pickText))
    }

    const foot = el('div', 'card-foot')
    let note
    if (!picks.length) note = '本次不取辞，供对照'
    else if (!reading.changed) note = '六爻皆静'
    else if (role === 'bian') note = '由本卦动爻变来'
    else note = `${reading.moving.length} 爻动`
    foot.append(el('span', 'static-note', note))
    const open = el('button', 'card-open arrow-out', '查看此卦原文')
    open.type = 'button'
    open.dataset.gua = String(hex.number)
    open.dataset.target = 'gua'
    open.setAttribute('aria-label', `查看${hex.fullName}原文`)
    foot.append(open)
    card.append(foot)

    return card
  }

  function guideLead(reading) {
    const n = reading.moving.length
    if (n === 0) return '六爻皆静：只看本卦卦辞，变卦不用看。'
    if (n === 1) return '一个动爻：只看本卦这一个动爻，变卦只作对照。'
    if (n === 2) return '两个动爻：本卦两个动爻都看，以上爻为主；变卦不取辞。'
    if (n === 3) return '三个动爻：本卦和变卦的卦辞都看，以本卦为主。'
    if (n === 4) return '四个动爻：看变卦里两个没动的爻，以下爻为主。'
    if (n === 5) return '五个动爻：看变卦唯一没动的爻。'
    return '六爻全动：乾看用九、坤看用六，其余看变卦卦辞。'
  }

  function renderGuide(reading) {
    if (!readingGuide) return
    readingGuide.replaceChildren()
    const head = el('div', 'guide-head')
    head.append(el('p', 'eyebrow', '这次先看哪里'))
    head.append(el('h3', null, reading.ruling.name + ' · ' + reading.ruling.short))
    head.append(el('p', 'guide-lead', guideLead(reading)))
    readingGuide.append(head)

    const list = el('ol', 'guide-list')
    reading.ruling.selections.forEach((selection, index) => {
      const item = el('li', 'guide-item')
      item.append(el('span', 'guide-order', String(index + 1)))
      item.append(el('span', 'guide-source', selection.source === 'bian' ? '变卦' : '本卦'))
      const label = selectionLabel(selection)
      item.append(el('strong', 'guide-label', label))
      if (label !== selection.kind) item.append(el('span', 'guide-kind', selection.kind))
      item.append(el('span', 'guide-role' + (selection.primary ? '' : ' is-secondary'), selection.primary ? '主读' : '参读'))
      const jump = el('button', 'inline-jump', '原文')
      jump.type = 'button'
      jump.dataset.gua = String(selection.guaNumber)
      jump.dataset.target = selectionTarget(selection)
      jump.setAttribute('aria-label', `在原文中查看${selection.label}`)
      item.append(jump)
      list.append(item)
    })
    readingGuide.append(list)

    const actions = el('div', 'guide-actions')
    const see = el('button', 'ghost-btn arrow-down', '看取辞')
    see.type = 'button'
    see.dataset.readingAction = 'rules'
    const ask = el('button', 'ghost-btn', '问 AI 帮读')
    ask.type = 'button'
    ask.dataset.readingAction = 'ask'
    actions.append(see, ask)
    readingGuide.append(actions)
    readingGuide.append(
      el('p', 'guide-note', '不用把本卦、变卦的每一句都读完：先读上面列出的卦辞/爻辞，其余是供对照的。'),
    )
  }

  function renderHexPair(reading) {
    const cards = [makeHexCard(reading.ben, 'ben', reading)]
    if (reading.changed) cards.push(makeHexCard(reading.bian, 'bian', reading))
    hexPair.classList.toggle('is-single', !reading.changed)
    hexPair.replaceChildren(...cards)
  }

  function selectionTarget(selection) {
    if (selection.kind === '用辞') return 'special'
    if (selection.pos) return `line-${selection.pos}`
    return 'gua'
  }

  function selectionLabel(selection) {
    const hex = engine.byNumber.get(selection.guaNumber)
    if (hex) {
      if (selection.pos) {
        const line = hex.lines[selection.pos - 1]
        if (line) return line.name
      }
      if (selection.kind === '用辞' && hex.special) return hex.special.name
      if (selection.kind === '卦辞') return '卦辞'
    }
    return selection.label.replace(/^(本卦|变卦)/, '')
  }

  function renderRuling(reading) {
    ruling.replaceChildren()

    const head = el('div', 'ruling-head')
    const copy = el('div')
    copy.append(el('p', 'eyebrow', '变 占'))
    const title = el('h3', null, reading.ruling.name)
    title.id = 'rulingTitle'
    copy.append(title)
    copy.append(el('p', 'rule-detail', reading.ruling.detail))
    head.append(copy)

    const count = el('div', 'rule-count')
    count.append(el('b', null, String(reading.moving.length)))
    count.append(document.createTextNode(reading.moving.length ? '动爻' : '静卦'))
    head.append(count)
    ruling.append(head)

    const list = el('div', 'ruling-list')
    reading.ruling.selections.forEach((selection, index) => {
      const card = el('article', 'ruling-card' + (selection.primary ? ' is-primary' : ''))
      const cardHead = el('div', 'ruling-card-head')
      cardHead.append(el('span', 'ruling-order', String(index + 1)))
      const source = selection.source === 'bian' ? '变卦' : '本卦'
      cardHead.append(el('span', 'source-tag', source))
      const displayLabel = selectionLabel(selection)
      cardHead.append(el('span', 'ruling-label', displayLabel))
      if (displayLabel !== selection.kind) cardHead.append(el('span', 'ruling-kind', selection.kind))
      cardHead.append(
        el('span', 'role-tag' + (selection.primary ? '' : ' is-secondary'), selection.primary ? '主读' : '参读'),
      )
      card.append(cardHead)

      const quote = el('blockquote', null, selection.text)
      card.append(quote)

      if (selection.xiang) {
        const label = selection.kind === '爻辞' ? '小象曰' : '象曰'
        card.append(el('p', 'ruling-xiang', label + '：' + selection.xiang))
      }

      const action = el('div', 'ruling-action')
      const jump = el('button', 'jump-btn arrow-out', '在原文中查看')
      jump.type = 'button'
      jump.dataset.gua = String(selection.guaNumber)
      jump.dataset.target = selectionTarget(selection)
      jump.setAttribute('aria-label', `在原文中查看${selection.label}`)
      action.append(jump)
      card.append(action)
      list.append(card)
    })
    ruling.append(list)

    const basis = el('p', 'rule-basis')
    basis.append(document.createTextNode('朱子《易学启蒙 · 考变占》：'))
    basis.append(el('span', null, reading.ruling.basis))
    if (reading.ruling.note) {
      basis.append(document.createElement('br'))
      basis.append(el('span', null, reading.ruling.note))
    }
    ruling.append(basis)
  }

  function resetCast() {
    if (state.phase === 'casting') return
    state.lines = []
    state.phase = 'idle'
    state.reading = null
    state.currentGua = null
    state.currentAppendix = null
    document.title = '六爻 · 周易占卦'
    readingView.hidden = true
    castView.hidden = false
    readingName.replaceChildren()
    readingRule.textContent = ''
    hexPair.replaceChildren()
    ruling.replaceChildren()
    copyBtn.disabled = false
    copyBtn.textContent = '复制结果'
    if (state.method === 'yarrow') {
      renderYarrowIdle()
      setReadout(1, MODE.yarrow.idle)
    } else {
      initialCoins()
      setReadout(1, MODE.coin.idle)
    }
    paintPreview()
    updateMethodUI()
    updateButton()
    main.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })
    window.setTimeout(() => castBtn.focus({ preventScroll: true }), 320)
  }

  /* --------------------------------------------------------------- library */

  function isLibraryVisible() {
    return isNarrow()
      ? app.classList.contains('library-open')
      : !app.classList.contains('library-closed')
  }

  function updateLibraryButton() {
    openLibraryBtn.setAttribute('aria-expanded', String(isLibraryVisible()))
  }

  function openLibrary() {
    if (isNarrow()) {
      app.classList.add('library-open')
      main.inert = true
      window.setTimeout(() => {
        if (app.classList.contains('library-open') && !library.contains(document.activeElement)) {
          closeLibraryBtn.focus({ preventScroll: true })
        }
      }, 60)
    } else {
      app.classList.remove('library-closed')
      main.inert = false
    }
    updateLibraryButton()
  }

  function closeLibrary() {
    if (isNarrow()) app.classList.remove('library-open')
    else app.classList.add('library-closed')
    main.inert = false
    updateLibraryButton()
    window.setTimeout(() => openLibraryBtn.focus({ preventScroll: true }), 50)
  }

  function toggleLibrary() {
    if (isLibraryVisible()) closeLibrary()
    else openLibrary()
  }

  function makeTocItem(hex) {
    const item = el('button', 'toc-item')
    item.type = 'button'
    item.dataset.gua = String(hex.number)
    item.classList.toggle('is-current', state.currentGua === hex.number)
    item.append(el('span', 'toc-num', pad2(hex.number)))
    item.append(el('span', 'toc-name', hex.name))
    item.append(el('span', 'toc-full', hex.fullName))
    item.append(el('span', 'toc-symbol', hex.symbol))
    return item
  }

  function makeAppendixTocItem(appendix) {
    const item = el('button', 'toc-item')
    item.type = 'button'
    item.dataset.appendix = appendix.id
    item.classList.toggle('is-current', state.currentAppendix === appendix.id)
    item.append(el('span', 'toc-num', '翼'))
    item.append(el('span', 'toc-name', appendix.short))
    item.append(el('span', 'toc-full', `${appendix.chapters.length} 章`))
    item.append(el('span', 'toc-symbol', '传'))
    return item
  }

  function renderToc() {
    toc.replaceChildren()

    const groups = [
      { label: '上 经', note: '三十卦', from: 1, to: 30 },
      { label: '下 经', note: '三十四卦', from: 31, to: 64 },
    ]

    groups.forEach((group) => {
      const wrap = el('section', 'toc-group')
      const head = el('div', 'toc-group-head')
      head.append(el('h3', null, group.label))
      head.append(el('span', null, group.note))
      wrap.append(head)
      const list = el('ol', 'toc-list')
      for (let n = group.from; n <= group.to; n += 1) {
        const hex = engine.byNumber.get(n)
        const li = document.createElement('li')
        li.append(makeTocItem(hex))
        list.append(li)
      }
      wrap.append(list)
      toc.append(wrap)
    })

    const appendixWrap = el('section', 'toc-group')
    const appendixHead = el('div', 'toc-group-head')
    appendixHead.append(el('h3', null, '十 翼'))
    appendixHead.append(el('span', null, `${data.appendices.length} 篇`))
    appendixWrap.append(appendixHead)
    const appendixList = el('ol', 'toc-list')
    data.appendices.forEach((appendix) => {
      const li = document.createElement('li')
      li.append(makeAppendixTocItem(appendix))
      appendixList.append(li)
    })
    appendixWrap.append(appendixList)
    toc.append(appendixWrap)

    const note = el('div', 'source-note')
    note.append(el('p', null, '六十四卦经传白文，编次依王弼通行本；十翼附录据维基文库转录。'))
    note.append(el('p', null, '古注为朱熹《周易本义》，宋代公版。AI 辅助今译已封存，不在界面展示。'))
    note.append(el('p', null, '中华书局等现代整理本的标点、注释、译文，不在本应用收录范围。'))
    const details = document.createElement('details')
    const summary = document.createElement('summary')
    summary.textContent = '底本与校勘'
    details.append(summary)
    const sourceLine = el('p')
    sourceLine.append('底本：Classical-Chinese-Text-Dataset（wangxb96）《周易》转录；爻辞参校《御纂周易折中》武英殿刊本（1715）；彖、象、文言与 open-iching 互校。十翼附录据维基文库')
    const wikisource = el('a', null, '《易传》')
    wikisource.href = 'https://zh.wikisource.org/wiki/%E6%98%93%E5%82%B3'
    wikisource.target = '_blank'
    wikisource.rel = 'noopener noreferrer'
    sourceLine.append(wikisource)
    sourceLine.append('转录，参校通行本。古注据朱熹《周易本义》，转录参考殆知阁；第二十二至三十卦据《原本周易本义》四库本补。')
    details.append(sourceLine)
    const licenseLine = el('p', null, '经文与朱熹《周易本义》均属公有领域；本应用不取任何现代整理本的白话、注释或版式。维基文库转录页按 CC BY-SA 4.0 提供。')
    details.append(licenseLine)
    note.append(details)
    toc.append(note)
  }

  function benyiPanel(item) {
    const details = document.createElement('details')
    details.className = 'benyi-panel'
    const summary = document.createElement('summary')
    summary.append(document.createTextNode('朱熹《周易本义》'))
    summary.append(el('span', 'benyi-source', item.source.includes('四库本') ? '四库本补' : '经注合编'))
    details.append(summary)
    const body = el('div', 'benyi-text')
    if (item.source.includes('四库本')) {
      body.append(
        el(
          'p',
          'benyi-note',
          '此卦底本缺，据《原本周易本义》四库本补；原书无句读，文字从底本，供对照，不作定本。',
        ),
      )
    }
    item.text
      .split(/\n{2,}/)
      .filter(Boolean)
      .forEach((text) => body.append(el('p', null, text)))
    details.append(body)
    return details
  }

  function readerSection(hex, key, label, meta) {
    const section = el('section', 'reader-section')
    section.id = `gua-${hex.number}-${key}`
    const h3 = el('h3')
    h3.append(document.createTextNode(label))
    h3.append(el('span', null, meta || ''))
    section.append(h3)
    return section
  }

  function renderReader(number) {
    const hex = engine.byNumber.get(number)
    if (!hex) return
    const benyi = data.benyi && data.benyi[number]
    reader.replaceChildren()

    const top = el('div', 'reader-top')
    const back = el('button', 'reader-nav arrow-left', '目录')
    back.type = 'button'
    back.dataset.action = 'toc'
    top.append(back)
    top.append(el('span', 'reader-crumb', `第 ${pad2(number)} 卦 · ${hex.name}`))
    const pager = el('div', 'reader-pager')
    const prev = el('button', 'reader-nav', '上一卦')
    prev.type = 'button'
    prev.dataset.action = 'prev'
    prev.disabled = number === 1
    const next = el('button', 'reader-nav', '下一卦')
    next.type = 'button'
    next.dataset.action = 'next'
    next.disabled = number === 64
    pager.append(prev, next)
    top.append(pager)
    reader.append(top)

    const title = el('div', 'reader-title')
    title.append(
      el('p', 'reader-kicker', `第 ${pad2(number)} 卦 · ${number <= 30 ? '上经' : '下经'}`),
    )
    const titleRow = el('div', 'reader-title-row')
    titleRow.append(el('span', 'reader-glyph', hex.symbol))
    const h2 = el('h2')
    h2.append(document.createTextNode(hex.name))
    h2.append(el('small', null, hex.fullName))
    titleRow.append(h2)
    title.append(titleRow)
    title.append(
      el(
        'p',
        'reader-meta',
        `上卦 ${hex.upper.name}（${hex.upper.nature}） · 下卦 ${hex.lower.name}（${hex.lower.nature}）`,
      ),
    )
    if (benyi) {
      title.append(
        el(
          'p',
          'annotation-credit',
          '古注：朱熹《周易本义》，宋代公版；不以现代译注替代。',
        ),
      )
    }
    reader.append(title)

    const subnav = el('nav', 'reader-subtoc')
    subnav.setAttribute('aria-label', '本章细目')
    const subItems = [
      ['gua', '卦辞'],
      ['tuan', '彖传'],
      ['xiang', '大象'],
      ['lines', '六爻'],
    ]
    if (hex.special) subItems.push(['special', hex.special.name])
    if (hex.wenyan) subItems.push(['wenyan', '文言'])
    subItems.forEach(([key, label]) => {
      const link = document.createElement('a')
      link.href = `#gua-${number}-${key === 'lines' ? 'lines' : key}`
      link.dataset.target = key === 'lines' ? 'lines' : key
      link.textContent = label
      subnav.append(link)
    })
    reader.append(subnav)
    if (benyi) reader.append(benyiPanel(benyi))

    const guaSection = readerSection(hex, 'gua', '卦辞', '经文')
    guaSection.append(el('p', 'classic', hex.guaCi))
    reader.append(guaSection)

    const tuanSection = readerSection(hex, 'tuan', '彖传', '传')
    tuanSection.append(el('p', 'classic', hex.tuan))
    reader.append(tuanSection)

    const xiangSection = readerSection(hex, 'xiang', '大象', '传')
    xiangSection.append(el('p', 'classic', hex.daXiang))
    reader.append(xiangSection)

    const linesSection = readerSection(hex, 'lines', '六爻', '自下而上')
    linesSection.id = `gua-${number}-lines`
    hex.lines.forEach((line, index) => {
      const pos = index + 1
      const lineBox = el('div', 'reader-line')
      lineBox.id = `gua-${number}-line-${pos}`
      const lineHead = el('div', 'reader-line-head')
      lineHead.append(el('h4', null, line.name))
      if (state.reading) {
        const inBen = state.reading.ben.number === number
        const inBian = state.reading.bian.number === number
        if ((inBen || inBian) && state.reading.moving.includes(pos)) {
          lineHead.append(el('span', 'line-badge', '此次动爻'))
        }
      }
      lineBox.append(lineHead)
      lineBox.append(el('p', 'classic', line.text))
      lineBox.append(el('p', 'xiang', '象曰：' + line.xiang))
      linesSection.append(lineBox)
    })
    reader.append(linesSection)

    if (hex.special) {
      const special = readerSection(hex, 'special', hex.special.name, '用辞')
      special.append(el('p', 'classic', hex.special.text))
      special.append(el('p', 'xiang', '象曰：' + hex.special.xiang))
      reader.append(special)
    }

    if (hex.wenyan) {
      const wenyan = readerSection(hex, 'wenyan', '文言', '传')
      const blocks = hex.wenyan.split(/\n+/).filter(Boolean)
      blocks.forEach((block) => {
        wenyan.append(el('p', 'classic', block))
      })
      reader.append(wenyan)
    }

    const end = el('div', 'reader-end')
    const prevEnd = el('button', 'arrow-left', '上一卦')
    prevEnd.type = 'button'
    prevEnd.dataset.action = 'prev'
    prevEnd.disabled = number === 1
    const tocEnd = el('button', null, '回到目录')
    tocEnd.type = 'button'
    tocEnd.dataset.action = 'toc'
    const nextEnd = el('button', 'arrow-right', '下一卦')
    nextEnd.type = 'button'
    nextEnd.dataset.action = 'next'
    nextEnd.disabled = number === 64
    end.append(prevEnd, tocEnd, nextEnd)
    reader.append(end)

    reader.hidden = false
    toc.hidden = true
    searchResults.hidden = true
  }

  function renderAppendix(id) {
    const appendix = data.appendices.find((item) => item.id === id)
    if (!appendix) return
    const index = data.appendices.findIndex((item) => item.id === id)
    reader.replaceChildren()

    const top = el('div', 'reader-top')
    const back = el('button', 'reader-nav arrow-left', '目录')
    back.type = 'button'
    back.dataset.action = 'toc'
    top.append(back)
    top.append(el('span', 'reader-crumb', `十翼 · ${appendix.short}`))
    const pager = el('div', 'reader-pager')
    const prev = el('button', 'reader-nav', '上一篇')
    prev.type = 'button'
    prev.dataset.action = 'prev-app'
    prev.disabled = index === 0
    const next = el('button', 'reader-nav', '下一篇')
    next.type = 'button'
    next.dataset.action = 'next-app'
    next.disabled = index === data.appendices.length - 1
    pager.append(prev, next)
    top.append(pager)
    reader.append(top)

    const title = el('div', 'reader-title')
    title.append(el('p', 'reader-kicker', `十翼 · ${appendix.kind}`))
    const titleRow = el('div', 'reader-title-row')
    titleRow.append(el('span', 'reader-glyph', '翼'))
    const h2 = el('h2')
    h2.append(document.createTextNode(appendix.title))
    h2.append(el('small', null, appendix.short))
    titleRow.append(h2)
    title.append(titleRow)
    title.append(el('p', 'reader-meta', `${appendix.chapters.length} 章 · 白文`))
    reader.append(title)

    const subnav = el('nav', 'reader-subtoc')
    subnav.setAttribute('aria-label', '本篇细目')
    appendix.chapters.forEach((chapter, chapterIndex) => {
      const link = document.createElement('a')
      link.href = `#app-${id}-ch-${chapterIndex + 1}`
      link.dataset.target = `ch-${chapterIndex + 1}`
      link.textContent = chapter.title
      subnav.append(link)
    })
    reader.append(subnav)

    appendix.chapters.forEach((chapter, chapterIndex) => {
      const section = el('section', 'reader-section')
      section.id = `app-${id}-ch-${chapterIndex + 1}`
      const h3 = el('h3')
      h3.append(document.createTextNode(chapter.title))
      h3.append(el('span', null, '章'))
      section.append(h3)
      chapter.text
        .split(/\n+/)
        .filter(Boolean)
        .forEach((paragraph) => section.append(el('p', 'classic', paragraph)))
      reader.append(section)
    })

    const end = el('div', 'reader-end')
    const prevEnd = el('button', 'arrow-left', '上一篇')
    prevEnd.type = 'button'
    prevEnd.dataset.action = 'prev-app'
    prevEnd.disabled = index === 0
    const tocEnd = el('button', null, '回到目录')
    tocEnd.type = 'button'
    tocEnd.dataset.action = 'toc'
    const nextEnd = el('button', 'arrow-right', '下一篇')
    nextEnd.type = 'button'
    nextEnd.dataset.action = 'next-app'
    nextEnd.disabled = index === data.appendices.length - 1
    end.append(prevEnd, tocEnd, nextEnd)
    reader.append(end)

    reader.hidden = false
    toc.hidden = true
    searchResults.hidden = true
  }

  function openAppendix(id, target) {
    state.currentGua = null
    state.currentAppendix = id
    state.query = ''
    libraryQuery.value = ''
    renderAppendix(id)
    openLibrary()
    scrollToReaderTarget(target)
    reader.focus({ preventScroll: true })
  }

  function scrollToReaderTarget(target) {
    if (!target) {
      libraryBody.scrollTop = 0
      return
    }
    if (state.currentAppendix) {
      const node = document.getElementById(`app-${state.currentAppendix}-${target}`)
      if (node) flashNode(node)
      return
    }
    if (target === 'lines') {
      const node = document.getElementById(`gua-${state.currentGua}-lines`)
      if (node) flashNode(node)
      return
    }
    const node = document.getElementById(`gua-${state.currentGua}-${target}`)
    if (node) flashNode(node)
  }

  function flashNode(node) {
    window.setTimeout(() => {
      node.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' })
      node.classList.remove('flash-target')
      void node.offsetWidth
      node.classList.add('flash-target')
      window.setTimeout(() => node.classList.remove('flash-target'), 1600)
    }, 30)
  }

  function openGua(number, target) {
    state.currentGua = number
    state.currentAppendix = null
    state.query = ''
    libraryQuery.value = ''
    renderReader(number)
    openLibrary()
    scrollToReaderTarget(target)
    reader.focus({ preventScroll: true })
  }

  function backToToc() {
    state.currentGua = null
    state.currentAppendix = null
    state.query = ''
    libraryQuery.value = ''
    reader.hidden = true
    searchResults.hidden = true
    toc.hidden = false
    libraryBody.scrollTop = 0
    libraryQuery.focus({ preventScroll: true })
  }

  function refreshDocumentView() {
    if (state.query) {
      toc.hidden = true
      reader.hidden = true
      searchResults.hidden = false
      renderSearch(state.query)
      return
    }
    searchResults.hidden = true
    if (state.currentGua || state.currentAppendix) {
      toc.hidden = true
      reader.hidden = false
    } else {
      toc.hidden = false
      reader.hidden = true
    }
  }

  /* ---------------------------------------------------------------- search */

  function snippet(text, query) {
    const clean = text.replace(/\s+/g, '')
    const lower = clean.toLowerCase()
    const q = query.toLowerCase()
    const at = lower.indexOf(q)
    if (at < 0) return clean.slice(0, 58) + (clean.length > 58 ? '…' : '')
    const start = Math.max(0, at - 22)
    const end = Math.min(clean.length, at + query.length + 38)
    return (start > 0 ? '…' : '') + clean.slice(start, end) + (end < clean.length ? '…' : '')
  }

  function appendHighlighted(parent, text, query) {
    const at = text.toLowerCase().indexOf(query.toLowerCase())
    if (at < 0) {
      parent.append(document.createTextNode(text))
      return
    }
    parent.append(document.createTextNode(text.slice(0, at)))
    parent.append(el('mark', null, text.slice(at, at + query.length)))
    parent.append(document.createTextNode(text.slice(at + query.length)))
  }

  function buildSearchResults(query) {
    const q = query.trim()
    if (!q) return []
    const results = []
    const seen = new Set()

    const add = (hex, label, text, target, score) => {
      const key = `${hex.number}:${target}`
      if (seen.has(key)) return
      seen.add(key)
      results.push({ hex, label, text, target, score, order: hex.number })
    }

    const addAppendix = (appendix, label, text, target, score, appendixIndex) => {
      const key = `appendix:${appendix.id}:${target}`
      if (seen.has(key)) return
      seen.add(key)
      results.push({ appendix, label, text, target, score, order: 100 + appendixIndex })
    }

    data.hexagrams.forEach((hex) => {
      if (hex.name.includes(q) || hex.fullName.includes(q)) {
        add(hex, '卦名', hex.fullName + ' · ' + hex.guaCi, 'gua', 0)
      }
      if (hex.guaCi.includes(q)) add(hex, '卦辞', hex.guaCi, 'gua', 1)
      if (hex.tuan.includes(q)) add(hex, '彖传', hex.tuan, 'tuan', 2)
      if (hex.daXiang.includes(q)) add(hex, '大象', hex.daXiang, 'xiang', 3)
      hex.lines.forEach((line, index) => {
        const pos = index + 1
        if (line.text.includes(q)) add(hex, line.name + '爻辞', line.text, `line-${pos}`, 4)
        if (line.xiang.includes(q)) add(hex, line.name + '小象', line.xiang, `line-${pos}`, 5)
      })
      if (hex.special) {
        if (hex.special.text.includes(q)) {
          add(hex, hex.special.name, hex.special.text, 'special', 6)
        }
        if (hex.special.xiang.includes(q)) {
          add(hex, hex.special.name + '象', hex.special.xiang, 'special', 7)
        }
      }
      if (hex.wenyan && hex.wenyan.includes(q)) {
        add(hex, '文言', hex.wenyan, 'wenyan', 8)
      }
    })

    data.appendices.forEach((appendix, appendixIndex) => {
      if (appendix.title.includes(q) || appendix.short.includes(q)) {
        addAppendix(appendix, '篇名', appendix.title, 'ch-1', 9, appendixIndex)
      }
      appendix.chapters.forEach((chapter, chapterIndex) => {
        if (chapter.text.includes(q)) {
          addAppendix(
            appendix,
            chapter.title,
            chapter.text,
            `ch-${chapterIndex + 1}`,
            10 + appendixIndex,
            appendixIndex,
          )
        }
      })
    })

    return results.sort((a, b) => a.score - b.score || a.order - b.order).slice(0, 30)
  }

  function renderSearch(query) {
    searchResults.replaceChildren()
    const q = query.trim()
    const results = buildSearchResults(q)
    const summary = el(
      'p',
      'search-summary',
      results.length ? `找到 ${results.length} 条${results.length === 30 ? '（仅示前三十）' : ''}` : '',
    )
    if (!results.length) {
      searchResults.append(el('p', 'search-summary', '检索结果'))
      searchResults.append(el('p', 'search-empty', `没有找到「${q}」。试试卦名，或「潜龙」「天尊地卑」这样的经文。`))
      return
    }
    searchResults.append(summary)
    results.forEach((result) => {
      const item = el('button', 'search-item')
      item.type = 'button'
      if (result.appendix) item.dataset.appendix = result.appendix.id
      else item.dataset.gua = String(result.hex.number)
      item.dataset.target = result.target
      const strong = el('strong')
      const prefix = result.appendix ? result.appendix.title : result.hex.fullName
      strong.append(document.createTextNode(prefix + ' · ' + result.label))
      const sub = el('span')
      appendHighlighted(sub, snippet(result.text, q), q)
      item.append(strong, sub)
      searchResults.append(item)
    })
  }

  /* -------------------------------------------------------------- clipboard */

  function buildCopyText(reading) {
    const parts = []
    parts.push(
      `六爻 · ${MODE[state.method].name} · ${reading.ben.fullName}` +
        (reading.changed ? ` 之 ${reading.bian.fullName}` : '（六爻皆静）'),
    )
    parts.push(`${reading.ruling.name} · ${reading.ruling.short}`)
    const moving = reading.lines.filter((line) => line.moving).map((line) => line.name)
    if (moving.length) parts.push(`动爻：${moving.join('、')}`)
    parts.push('')
    reading.ruling.selections.forEach((selection) => {
      const source = selection.source === 'bian' ? '变卦' : '本卦'
      const label = selectionLabel(selection)
      parts.push(`【${source} ${label}】`)
      parts.push(selection.text)
      if (selection.xiang) {
        parts.push(`${selection.kind === '爻辞' ? '小象' : '象'}曰：${selection.xiang}`)
      }
      parts.push('')
    })
    parts.push('取辞依朱熹《易学启蒙 · 考变占》。')
    return parts.join('\n')
  }

  function fallbackCopy(text) {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.append(area)
    area.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch (error) {
      ok = false
    }
    area.remove()
    return ok
  }

  async function copyText(text) {
    if (!text) return false
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text)
        return true
      }
    } catch (error) {
      // Use the local fallback below.
    }
    return fallbackCopy(text)
  }

  async function copyReading() {
    if (!state.reading) return
    const text = buildCopyText(state.reading)
    const ok = await copyText(text)
    if (ok) {
      copyBtn.textContent = '已复制'
      showToast('卦象与取辞已复制')
      window.setTimeout(() => {
        copyBtn.textContent = '复制结果'
      }, 1800)
    } else {
      showToast('复制没有成功，请手动选择文字')
    }
  }

  function buildAskPrompt() {
    const reading = state.reading
    if (!reading) return ''
    const question = askQuestion && askQuestion.value.trim()
    const parts = []
    parts.push('我想请你用简体中文，结合《周易》原文，帮我把这一卦讲明白。')
    parts.push('')
    parts.push(`占得：本卦「${reading.ben.fullName}」` + (reading.changed ? `，变卦「${reading.bian.fullName}」` : '，六爻皆静'))
    const moving = reading.lines.filter((line) => line.moving).map((line) => line.name)
    parts.push(moving.length ? `动爻：${moving.join('、')}` : '动爻：无')
    parts.push(`取辞规则：${reading.ruling.name}——${reading.ruling.short}。${reading.ruling.detail}`)
    parts.push('')
    parts.push('这次按朱子《考变占》只看以下内容：')
    reading.ruling.selections.forEach((selection, index) => {
      const source = selection.source === 'bian' ? '变卦' : '本卦'
      const label = selectionLabel(selection)
      const role = selection.primary ? '主读' : '参读'
      const kind = label === selection.kind ? '' : ' ' + selection.kind
      parts.push(`${index + 1}. ${source} ${label}${kind}（${role}）`)
      parts.push(selection.text)
      if (selection.xiang) {
        parts.push(`${selection.kind === '爻辞' ? '小象' : '象'}曰：${selection.xiang}`)
      }
      parts.push('')
    })
    parts.push('本应用另有朱熹《周易本义》古注，但这里只提供原文和取辞，避免给你过多材料。')
    parts.push('')
    parts.push(`我的具体问题：${question || '请先告诉我这一卦在说什么，以及我该怎样理解。'}`)
    parts.push('')
    parts.push('请按三点回答：')
    parts.push('1. 用现代白话解释本卦和变卦的大意；')
    parts.push('2. 说明为什么按朱子法取这些卦辞/爻辞，不要改换成别的爻；')
    parts.push('3. 结合我的问题，给一个不绝对化的参考，并指出哪些只是你的推测。')
    parts.push('如果原文没有依据，请直接说不知道，不要编造卦爻辞、古注或现代译注。')
    return parts.join('\n')
  }

  function openDialog(dialog) {
    if (!dialog) return
    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '')
  }

  function openAskDialog() {
    if (!state.reading || !askDialog) return
    if (askPrompt) askPrompt.value = buildAskPrompt()
    openDialog(askDialog)
  }

  async function openAskProvider(provider) {
    if (!askPrompt) return
    const text = askPrompt.value.trim()
    const url = provider === 'doubao' ? 'https://www.doubao.com/chat/' : 'https://chat.deepseek.com/'
    window.open(url, '_blank', 'noopener,noreferrer')
    const ok = await copyText(text)
    showToast(ok ? '提示词已复制，粘贴到对话框里发送' : '已打开网页；复制失败，请手动选择上方内容')
  }

  function showToast(message) {
    window.clearTimeout(toastTimer)
    toastEl.textContent = message
    toastEl.classList.add('is-visible')
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2200)
  }

  /* ---------------------------------------------------------------- events */

  castBtn.addEventListener('click', handleCast)
  restartBtn.addEventListener('click', resetCast)
  methodSwitch.addEventListener('click', (event) => {
    const choice = event.target.closest('.method-choice')
    if (choice) setMethod(choice.dataset.method)
  })
  copyBtn.addEventListener('click', copyReading)
  helpBtn.addEventListener('click', () => openDialog(helpDialog))
  closeHelp.addEventListener('click', () => helpDialog.close())
  helpDialog.addEventListener('click', (event) => {
    if (event.target === helpDialog) helpDialog.close()
  })
  closeAsk.addEventListener('click', () => askDialog.close())
  askDialog.addEventListener('click', (event) => {
    if (event.target === askDialog) askDialog.close()
  })
  askQuestion.addEventListener('input', () => {
    if (askDialog.open) askPrompt.value = buildAskPrompt()
  })
  askDeepseek.addEventListener('click', () => openAskProvider('deepseek'))
  askDoubao.addEventListener('click', () => openAskProvider('doubao'))
  askCopy.addEventListener('click', async () => {
    const ok = await copyText(askPrompt.value)
    showToast(ok ? '已复制' : '复制失败，请手动选择上方内容')
  })
  methodBtn.addEventListener('click', () => {
    if (typeof methodDialog.showModal === 'function') methodDialog.showModal()
    else methodDialog.setAttribute('open', '')
  })
  closeMethod.addEventListener('click', () => methodDialog.close())
  methodDialog.addEventListener('click', (event) => {
    if (event.target === methodDialog) methodDialog.close()
  })
  openLibraryBtn.addEventListener('click', toggleLibrary)
  closeLibraryBtn.addEventListener('click', closeLibrary)
  openLibraryResult.addEventListener('click', () => {
    if (state.reading) openGua(state.reading.ben.number, 'gua')
    else openLibrary()
  })
  scrim.addEventListener('click', closeLibrary)

  toc.addEventListener('click', (event) => {
    const item = event.target.closest('.toc-item')
    if (!item) return
    if (item.dataset.appendix) openAppendix(item.dataset.appendix, null)
    else openGua(Number(item.dataset.gua), null)
  })

  reader.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]')
    if (action) {
      const kind = action.dataset.action
      if (kind === 'toc') return backToToc()
      if (kind === 'prev' && state.currentGua > 1) return openGua(state.currentGua - 1, null)
      if (kind === 'next' && state.currentGua < 64) return openGua(state.currentGua + 1, null)
      if (kind === 'prev-app' || kind === 'next-app') {
        const at = data.appendices.findIndex((item) => item.id === state.currentAppendix)
        const step = kind === 'prev-app' ? -1 : 1
        const target = data.appendices[at + step]
        if (target) openAppendix(target.id, null)
      }
      return
    }
    const link = event.target.closest('a[data-target]')
    if (link) {
      event.preventDefault()
      scrollToReaderTarget(link.dataset.target)
    }
  })

  searchResults.addEventListener('click', (event) => {
    const item = event.target.closest('[data-gua], [data-appendix]')
    if (!item) return
    if (item.dataset.appendix) openAppendix(item.dataset.appendix, item.dataset.target)
    else openGua(Number(item.dataset.gua), item.dataset.target)
  })

  readingView.addEventListener('click', (event) => {
    const action = event.target.closest('[data-reading-action]')
    if (action) {
      if (action.dataset.readingAction === 'rules') {
        const target = document.getElementById('ruling')
        if (target) target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
      } else if (action.dataset.readingAction === 'ask') {
        openAskDialog()
      }
      return
    }
    const item = event.target.closest('[data-gua]')
    if (!item) return
    openGua(Number(item.dataset.gua), item.dataset.target || 'gua')
  })

  libraryQuery.addEventListener('input', () => {
    state.query = libraryQuery.value.trim()
    refreshDocumentView()
  })

  libraryQuery.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      const first = searchResults.querySelector('.search-item')
      if (first) first.click()
    }
  })

  document.addEventListener('keydown', (event) => {
    if (methodDialog.open) return
    if (event.key === '/' && !isTypingTarget(event.target)) {
      event.preventDefault()
      openLibrary()
      window.setTimeout(() => {
        libraryQuery.focus()
        libraryQuery.select()
      }, 40)
    }
    if (event.key === 'Escape' && isNarrow() && app.classList.contains('library-open')) {
      closeLibrary()
    }
  })

  window.addEventListener('resize', () => {
    const narrow = isNarrow()
    if (narrow !== lastNarrow) {
      app.classList.remove('library-open')
      if (narrow) app.classList.remove('library-closed')
      main.inert = false
      lastNarrow = narrow
    }
    updateLibraryButton()
  })

  /* ------------------------------------------------------------------ init */

  scrim.hidden = false
  initialCoins()
  renderYarrowIdle()
  buildPreview()
  renderToc()
  updateMethodUI()
  setReadout(1, MODE.coin.idle)
  updateButton()
  updateLibraryButton()
  refreshDocumentView()
})()
