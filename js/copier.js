/* The first screen is a photocopier.

   The title and the bird lie on the glass. While the light moves, each thin strip is
   copied from where they are at that very moment. So what moves is smeared, and what
   holds still is not. After a clean copy the canvas goes away, and the page itself
   shows the same picture, sharp on every screen. */

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2

const BLACK = '#070707'
const STILL = { x: 0, y: 0, a: 0 }

const box = document.querySelector('.glass')
const canvas = box.querySelector('canvas')
const g = canvas.getContext('2d')
const title = box.querySelector('h1')
const picture = box.querySelector('.still')
const status = box.querySelector('.copier p')
const again = box.querySelector('.copier button')

let W, H                       // the canvas, in its own pixels
let D                          // its pixels in one CSS pixel
let across                     // the light goes from left to right, or from top to bottom
let type, bird                 // the original: letters and bird, each { image, x, y }
let darkType, darkBird         // the same in the dark
let copy                       // what has been copied so far
let lit                        // the light ahead, and what it shows
let tall                       // the height of the bird, so that a small one makes small steps
let seen = true
let job = null

/* ---------- The original ---------- */

const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) })

const shade = ({ image, x, y }, colour, alpha) => {
  const c = sheet(image.width, image.height), t = c.getContext('2d')
  t.drawImage(image, 0, 0)
  t.globalCompositeOperation = 'source-atop'
  t.globalAlpha = alpha
  t.fillStyle = colour
  t.fillRect(0, 0, c.width, c.height)
  return { image: c, x, y }
}

/** Letters and bird lie where the browser put them. */
const lay = () => {
  const frame = box.getBoundingClientRect()
  D = Math.min(devicePixelRatio || 1, frame.width > 900 ? 1.6 : 2)
  W = canvas.width = Math.round(frame.width * D)
  H = canvas.height = Math.round(frame.height * D)
  across = getComputedStyle(box).getPropertyValue('--across').trim() === '1'
  copy = sheet(W, H)
  lit = across ? sheet(195 * D, H) : sheet(W, 195 * D)

  type = { image: sheet(W, H), x: 0, y: 0 }
  const t = type.image.getContext('2d')
  t.font = `${parseFloat(getComputedStyle(title).fontSize) * D}px "Gothic Wide"`
  t.fillStyle = '#000'
  for (const line of title.querySelectorAll('span')) {
    const at = line.getBoundingClientRect(), foot = line.querySelector('i').getBoundingClientRect()
    t.fillText(line.textContent, (at.left - frame.left) * D, (foot.bottom - frame.top) * D)
  }

  const at = picture.getBoundingClientRect(), left = (at.left - frame.left) * D, top = (at.top - frame.top) * D
  tall = at.height
  bird = { image: sheet(at.width * D + 1, tall * D + 1), x: Math.floor(left), y: Math.floor(top) }
  const b = bird.image.getContext('2d'), x = left - bird.x
  if (new DOMMatrix(getComputedStyle(picture).transform).a < 0) b.setTransform(-1, 0, 0, 1, 2 * x + at.width * D, 0) // it looks to the left
  b.drawImage(picture, x, top - bird.y, at.width * D, tall * D)

  // In the dark they are only just there.
  darkType = shade(type, '#8f8f8f', 1)
  darkBird = shade(bird, '#2a2a2a', .8)
}

/** The bird turns around its foot. [from]: where on the glass this canvas begins. */
const put = (x, { image, x: left, y: top }, move, from = 0) => {
  x.setTransform(1, 0, 0, 1, across ? -from : 0, across ? 0 : -from)
  if (move) {
    const u = left + image.width / 2, v = top + image.height
    x.translate(u + move.x * D, v + move.y * D)
    x.rotate(move.a)
    x.translate(-u, -v)
  }
  x.drawImage(image, left, top)
}

/* ---------- One strip at a time ---------- */

const length = () => across ? W : H

const within = (x, from, to, draw) => {
  x.save()
  x.setTransform(1, 0, 0, 1, 0, 0)
  x.beginPath()
  if (across) x.rect(from, 0, to - from, H)
  else x.rect(0, from, W, to - from)
  x.clip()
  draw()
  x.restore()
}

const print = (from, to, birdMove, typeMove) => {
  const x = copy.getContext('2d')
  within(x, from, to, () => {
    x.fillStyle = '#fff'
    x.fillRect(0, 0, W, H)
    put(x, type, typeMove)
    put(x, bird, birdMove)
  })
}

const fill = (colour, from = 0, size = length()) => {
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = colour
  if (across) g.fillRect(from, 0, size, H)
  else g.fillRect(0, from, W, size)
}

/** The light falls ahead, onto what lies on the glass. */
const ahead = (at, birdMove, typeMove) => {
  const x = lit.getContext('2d'), { width: w, height: h } = lit
  x.setTransform(1, 0, 0, 1, 0, 0)
  x.globalCompositeOperation = 'source-over'
  x.fillStyle = '#fff3bd'
  x.fillRect(0, 0, w, h)
  put(x, type, typeMove, at)
  put(x, bird, birdMove, at)
  x.setTransform(1, 0, 0, 1, 0, 0)
  x.globalCompositeOperation = 'destination-in'
  const fade = across ? x.createLinearGradient(0, 0, w, 0) : x.createLinearGradient(0, 0, 0, h)
  for (let i = 0; i <= 8; i++) fade.addColorStop(i / 8, `rgba(0,0,0,${.55 * (1 - i / 8) ** 2})`)
  x.fillStyle = fade
  x.fillRect(0, 0, w, h)
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.drawImage(lit, across ? at : 0, across ? 0 : at)
}

/** Draws the glass. [at]: where the light is. [day]: the copy lies there already. */
const show = (at, day, birdMove, typeMove, night = 0) => {
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.globalCompositeOperation = 'source-over'
  g.globalAlpha = 1

  if (day) g.drawImage(copy, 0, 0)
  else {
    fill(BLACK)
    put(g, darkType, typeMove)
    put(g, darkBird, birdMove)
    if (at > 0) ahead(Math.round(at), birdMove, typeMove)
    within(g, 0, at, () => g.drawImage(copy, 0, 0))
  }

  if (at > 0 && at < length()) {
    const w = 150 * D, a = at - w * .5, b = at + w
    const glow = across ? g.createLinearGradient(a, 0, b, 0) : g.createLinearGradient(0, a, 0, b)
    glow.addColorStop(0, 'rgba(255,210,31,0)')
    glow.addColorStop(.333, day ? 'rgba(255,210,31,1)' : 'rgba(255,220,80,.85)')
    if (day) glow.addColorStop(.36, 'rgba(255,210,31,.5)')
    glow.addColorStop(1, 'rgba(255,210,31,0)')
    g.globalCompositeOperation = day ? 'multiply' : 'lighter'
    fill(glow)
    g.globalCompositeOperation = 'source-over'
    fill(day ? '#ffd21f' : '#fffdf0', at - 2.5 * D, 5 * D)
  }

  if (night) {
    g.globalAlpha = night
    fill(BLACK)
    put(g, darkType)
    put(g, darkBird)
    g.globalAlpha = 1
  }
}

/* ---------- Time ---------- */

/** Calls [draw] for [seconds]. It waits while nobody looks. False: something else has started. */
const run = (seconds, draw) => new Promise(done => {
  const me = job = {}
  let last = 0, spent = 0
  const tick = now => {
    if (job !== me) return done(false)
    if (!seen) { last = 0; return requestAnimationFrame(tick) }
    if (last) spent += Math.min(50, now - last) / 1000
    last = now
    const part = clamp(spent / seconds)
    draw(part, spent)
    if (part < 1) requestAnimationFrame(tick)
    else done(true)
  }
  requestAnimationFrame(tick)
})

/** One way of the light. The moves are asked for each strip, so a move becomes a smear. */
const pass = (seconds, back, birdMove, typeMove) => {
  let last = back ? length() : 0, before = 0
  return run(seconds, (part, time) => {
    const at = length() * (back ? 1 - ease(part) : part)
    const from = Math.min(last, at), to = Math.max(last, at)
    const n = Math.max(1, Math.ceil((to - from) / (1.5 * D)))
    for (let i = 0; i < n; i++) {
      const moment = before + (time - before) * (i + 1) / n
      print(Math.floor(from + (to - from) * i / n), Math.ceil(from + (to - from) * (i + 1) / n), birdMove(moment, i / n), typeMove(moment, i / n))
    }
    last = at
    before = time
    show(at, back, birdMove(time, 1), typeMove(time, 1))
  })
}

const tell = text => {
  status.textContent = text
  status.classList.toggle('on', !!text)
}

/** The page itself shows the clean copy. */
const rest = () => {
  job = null
  box.classList.remove('live')
  box.classList.add('done')
}

/* ---------- The first copy, and the second ---------- */

const WAY = 2.7 // seconds that the light needs for its first way

// The bird sways and nods. Its steps follow the light, so the same smear comes out on every screen:
// p is 0 when the light, [s] seconds on its way, reaches the bird, and 1 when it leaves it.
const fidget = (s, much = 1) => {
  const p = 2 * Math.PI * (s / WAY * length() - (across ? bird.x : bird.y)) / (across ? bird.image.width : bird.image.height)
  return across ? {
    x: much * tall * Math.sin(1.31 * p + 1.1) * .167,
    y: much * tall * Math.sin(1.83 * p + 3) * .047,
    a: much * Math.sin(1.5 * p + 3.7) * .07,
  } : {
    x: much * tall * Math.sin(2.2 * p + .2) * .085,
    y: much * tall * Math.sin(1.8 * p + 3.8) * .115,
    a: much * Math.sin(1.5 * p + 1) * .05,
  }
}
const wobble = s => ({ x: Math.sin(s * 6.1) * 7, y: Math.sin(s * 9.7) * 7, a: 0 })

const open = async () => {
  if (!await run(.7, (part, s) => show(0, false, fidget(s - .7, ease(part)), STILL))) return
  if (!await pass(WAY, false, s => fidget(s), wobble)) return
  tell('It moved.')
  if (!await run(1.15, () => {})) return
  if (!await pass(1.9, true, () => null, () => null)) return
  tell('It held still.')
  rest()
}

/* ---------- Copy again: now the visitor moves the original ---------- */

const hand = { x: 0, y: 0, last: null, way: 0 }
const moved = e => {
  if (hand.last) {
    const dx = e.clientX - hand.last[0], dy = e.clientY - hand.last[1]
    hand.x += dx * .7
    hand.y += dy * .7
    hand.way += Math.hypot(dx, dy)
  }
  hand.last = [e.clientX, e.clientY]
}

const byHand = async () => {
  if (!box.classList.contains('live')) {
    lay()
    print(0, length())
    show(-1, true)
    box.classList.remove('done')
    box.classList.add('live')
  }
  tell('Move while it copies.')
  Object.assign(hand, { x: 0, y: 0, last: null, way: 0 })
  const soft = { x: 0, y: 0 }
  const follow = () => {
    soft.x += (hand.x - soft.x) * .16
    soft.y += (hand.y - soft.y) * .16
    const x = clamp(soft.x, -260, 260)
    return { x, y: clamp(soft.y, -200, 200), a: x / 2600 }
  }
  let from = STILL, to = STILL
  const between = (f, much = 1) => ({ x: (from.x + (to.x - from.x) * f) * much, y: (from.y + (to.y - from.y) * f) * much, a: 0 })

  addEventListener('pointermove', moved)
  let whole = await run(.5, part => { to = follow(); show(-1, true, to, to, part) })
  hand.way = 0
  if (whole) {
    whole = await pass(3, false, (_, f) => {
      if (f === 0) { from = to; to = follow() }
      return { ...between(f), a: from.a + (to.a - from.a) * f }
    }, (_, f) => between(f, .6))
  }
  removeEventListener('pointermove', moved)
  if (whole) {
    show(-1, true)
    tell(hand.way > 40 ? 'You moved. Arty.' : 'You held still. Boring.')
  }
}

/* ---------- Start ---------- */

// Safari can run this file before the style sheet is here. Then nothing has its size or its place yet.
const css = document.querySelector('link[rel=stylesheet]')
if (!css.sheet) await new Promise(done => { css.onload = done })

// The small text decides where the title lies, so its letters must be here as well.
const letters = ['80px "Gothic Wide"', '16px Gothic', '700 16px Gothic'].map(f => document.fonts.load(f))
await Promise.allSettled([...letters, picture.decode()])
if (calm) rest()
else {
  box.classList.add('live')
  lay()
  show(0, false)
  open()
}

again.onclick = byHand
new IntersectionObserver(all => { seen = all.at(-1).isIntersecting }).observe(box)

let width = innerWidth
addEventListener('resize', () => {
  // On a phone the height changes with every scroll. That is no reason to stop.
  if (Math.abs(innerWidth - width) < 2 && !across) return
  width = innerWidth
  tell('')
  rest()
})
