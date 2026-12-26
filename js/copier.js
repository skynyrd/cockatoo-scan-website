/* The first screen is a photocopier.

   The original lies on the glass as two layers, the letters and the bird. While
   the light moves, each thin strip is copied from where the original is at that
   very moment. So a bird that moves is smeared, and one that holds still is not. */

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
let type, bird                 // the original: letters and bird
let darkType, darkBird         // the same in the dark
let copy                       // what has been copied so far
let pivot                      // the point around which the bird turns
let big                        // how large the bird is, so that a small one makes small steps
let seen = true
let job = null

const layer = (margin = 0) => {
  const c = document.createElement('canvas')
  c.width = W + 2 * margin
  c.height = H + 2 * margin
  return c
}

/* ---------- The original ---------- */

const shade = (source, colour, alpha) => {
  const c = layer((source.width - W) / 2), x = c.getContext('2d')
  x.drawImage(source, 0, 0)
  x.globalCompositeOperation = 'source-atop'
  x.globalAlpha = alpha
  x.fillStyle = colour
  x.fillRect(0, 0, c.width, c.height)
  return c
}

const lay = () => {
  const frame = box.getBoundingClientRect()
  D = Math.min(devicePixelRatio || 1, frame.width > 900 ? 1.6 : 2)
  W = canvas.width = Math.round(frame.width * D)
  H = canvas.height = Math.round(frame.height * D)
  across = getComputedStyle(box).getPropertyValue('--across').trim() === '1'
  copy = layer()

  // The letters stand where the browser put the (invisible) title.
  type = layer()
  let x = type.getContext('2d')
  x.font = `${parseFloat(getComputedStyle(title).fontSize) * D}px "Gothic Wide"`
  x.fillStyle = '#000'
  for (const line of title.querySelectorAll('span')) {
    const at = line.getBoundingClientRect(), foot = line.querySelector('i').getBoundingClientRect()
    x.fillText(line.textContent, (at.left - frame.left) * D, (foot.bottom - frame.top) * D)
  }

  // The bird looks towards the letters, with its beak beside the text. On a phone it sits below the text.
  const margin = Math.round(300 * D)
  const lead = box.querySelector('.lead').getBoundingClientRect()
  const text = (lead.bottom - frame.top) * D
  const h = across ? H * 1.27 : (H - text) / .66
  const w = h * picture.naturalWidth / picture.naturalHeight
  const left = across ? Math.max(W - w * .9, (lead.right + 12) * D - w * .09) : Math.max(W - w * .92, -w * .06)
  const top = across ? Math.max(H * .045, 54 * D) : text + 7 * D
  big = h / D / 1143
  bird = layer(margin)
  x = bird.getContext('2d')
  x.imageSmoothingQuality = 'high'
  x.translate(margin + left + w, margin + top)
  x.scale(-1, 1)
  x.drawImage(picture, 0, 0, w, h)
  pivot = { x: left + w * .55, y: top + h * .95 }

  // In the dark, letters and bird are only just there.
  darkType = shade(type, '#8f8f8f', 1)
  darkBird = shade(bird, '#000', .74)
}

const put = (x, image, move) => {
  x.setTransform(1, 0, 0, 1, 0, 0)
  if (move) {
    x.translate(pivot.x + move.x * D, pivot.y + move.y * D)
    x.rotate(move.a)
    x.translate(-pivot.x, -pivot.y)
  }
  const edge = (W - image.width) / 2
  x.drawImage(image, edge, edge)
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
    if (at > 0) {
      // The light falls ahead, onto what lies on the glass.
      const step = Math.round(13 * D)
      for (let i = 0; i < 15; i++) {
        const from = Math.round(at) + i * step
        g.globalAlpha = .55 * (1 - i / 15) ** 2
        within(g, from, from + step, () => {
          g.fillStyle = '#fff3bd'
          g.fillRect(0, 0, W, H)
          put(g, type, typeMove)
          put(g, bird, birdMove)
        })
      }
      g.globalAlpha = 1
    }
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

const finish = () => {
  print(0, length())
  show(-1, true)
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
    const at = back ? length() * (1 - ease(part)) : length() * (ease(part) * .55 + part * .45)
    const from = Math.min(last, at), to = Math.max(last, at)
    const n = Math.max(1, Math.ceil((to - from) / ((across ? 3 : 2) * D)))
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

/* ---------- The first copy, and the second ---------- */

// A nod, a step towards the light and back. On a phone the light comes from above,
// so it takes other steps to spoil the picture as thoroughly.
const fidget = (s, much = 1) => across ? {
  x: much * big * (Math.sin(s * 9.5 - .5) * 120 + Math.sin(s * 3.1) * 60),
  y: much * big * Math.sin(s * 11.6) * 50,
  a: much * Math.sin(s * 10.3 + .4) * .12,
} : {
  x: much * big * (Math.sin(s * 13 - .5) * 80 + Math.sin(s * 4) * 60),
  y: much * big * Math.sin(s * 9.6) * 60,
  a: much * Math.sin(s * 5.3 + .4) * .17,
}
const wobble = s => ({ x: Math.sin(s * 6.1) * 7, y: Math.sin(s * 9.7) * 7, a: 0 })

const open = async () => {
  if (!await run(.7, (part, s) => show(0, false, fidget(s * .5, ease(part)), STILL))) return
  if (!await pass(2.7, false, s => fidget(s + .35), wobble)) return
  tell('It moved.')
  if (!await run(1.15, () => {})) return
  if (!await pass(1.9, true, () => null, () => null)) return
  tell('It held still.')
  finish()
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
    tell(hand.way > 40 ? 'You moved.' : 'You held still.')
  }
}

/* ---------- Start ---------- */

await Promise.all([document.fonts.load('80px "Gothic Wide"', 'Hold still.'), picture.decode()]).catch(() => {})
box.classList.add('live')
lay()
if (calm) finish()
else open()

again.onclick = byHand
new IntersectionObserver(([e]) => { seen = e.isIntersecting }).observe(box)

let width = innerWidth, wait
addEventListener('resize', () => {
  // On a phone the height changes with every scroll. That is no reason to start again.
  if (Math.abs(innerWidth - width) < 2 && !across) return
  width = innerWidth
  clearTimeout(wait)
  wait = setTimeout(() => { job = null; lay(); finish() }, 160)
})
