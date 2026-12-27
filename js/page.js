/* Everything that moves below the first screen. Without this file, and for people
   who asked for less motion, the page shows the same things at rest. */

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = (selector, root = document) => root.querySelector(selector)
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]

/** Tells [then] whether the element is in view, each time this changes.
    A busy phone reports several moments at once: the last one counts. */
const watch = (element, options, then) =>
  new IntersectionObserver((all, o) => then(all.at(-1).isIntersecting, o), options).observe(element)

/** Calls [then] once, when [part] of the element is in view. */
const arrives = (element, part, then) => watch(element, { threshold: part }, (seen, o) => {
  if (!seen) return
  o.disconnect()
  then()
})

/* ---------- Films ----------
   Loaded when they come near, playing while they are seen, with a pause button.
   Lines with data-from follow the film, and a click on one goes there. */

const PAUSE = '<path d="M7 5v14M17 5v14"/>', PLAY = '<path d="M8 5l11 7-11 7z"/>'

for (const film of $$('.film')) {
  const video = $('video', film)
  if (!video) continue
  video.muted = true
  video.playsInline = true
  video.style.background = `url(${video.poster}) center/cover` // no black moment before the first picture
  let held = calm, seen = false, wait

  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'pp'
  const draw = () => {
    button.setAttribute('aria-label', held ? 'Play the film' : 'Pause the film')
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${held ? PLAY : PAUSE}</svg>`
  }
  const load = () => { if (!video.src) video.src = video.dataset.src }
  const go = () => {
    clearTimeout(wait)
    if (seen && !held) { load(); video.play().catch(() => {}) } else video.pause()
  }
  const hold = on => { held = on; draw(); go() }

  draw()
  film.append(button)
  button.onclick = () => hold(!held)
  video.addEventListener('ended', () => { wait = setTimeout(() => { video.currentTime = 0; go() }, 1600) })
  if (!calm) watch(film, { rootMargin: '90% 0px' }, near => { if (near) load() })
  watch(film, { threshold: .3 }, now => { seen = now; go() })

  const list = $(`[data-follow="${film.id}"]`)
  if (!list) continue
  const lines = [...list.children]
  video.addEventListener('timeupdate', () => {
    const now = lines.findLastIndex(x => video.currentTime >= +x.dataset.from)
    lines.forEach((x, i) => x.classList.toggle('now', i === now))
    list.classList.toggle('on', now >= 0)
  })
  for (const line of lines) {
    $('button', line).onclick = () => { load(); video.currentTime = +line.dataset.from + .05; hold(false) }
  }
}

/* ---------- Scrolling pulls the light over the desk ---------- */
{
  const way = $('.pass'), stage = $('.stage', way)
  if (calm) stage.style.setProperty('--y', '50%')
  else {
    const go = () => {
      const r = way.getBoundingClientRect(), part = -r.top / (r.height - innerHeight)
      const y = Math.min(1, Math.max(0, (part - .06) / .84)) * 104 - 2
      stage.style.setProperty('--y', y + '%')
      // the lamp turns on when the desk is in place, and off before it reaches the words
      stage.style.setProperty('--on', Math.min(1, Math.max(0, Math.min(part / .06, (86 - y) / 6))))
    }
    addEventListener('scroll', go, { passive: true })
    addEventListener('resize', go)
    go()
  }
}

/* ---------- Four looks on one sheet ---------- */
{
  const strips = $$('.sheet img'), buttons = $$('.looks button')
  let open = null
  const set = () => {
    let at = 0
    for (const strip of strips) {
      const width = open == null ? 25 : strip.dataset.look === open ? 100 : 0
      strip.style.setProperty('--l', at + '%')
      at += width
      strip.style.setProperty('--r', 100 - at + '%')
    }
    for (const b of buttons) b.setAttribute('aria-pressed', b.dataset.look === open)
  }
  for (const b of buttons) b.onclick = () => { open = open === b.dataset.look ? null : b.dataset.look; set() }
}

/* ---------- The pen: rings around four differences, and a signature ----------
   A stroke is [lines, seconds, easing]. Its lines are drawn at the same time. */
const pen = (paper, strokes) => {
  for (const s of strokes.flatMap(([lines]) => lines)) { s.style.strokeDashoffset = 1.0005; s.style.opacity = 0 }
  arrives(paper, .45, () => {
    let delay = 0
    for (const [lines, seconds, easing = 'ease-in-out'] of strokes) {
      const duration = seconds * 1000
      for (const s of lines) {
        s.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 1, delay, fill: 'forwards' })
        s.animate([{ strokeDashoffset: 1.0005 }, { strokeDashoffset: 0 }], { duration, delay, easing, fill: 'forwards' })
      }
      delay += duration + 130
    }
  })
}
if (!calm) {
  const numbers = $$('.spot li use')
  pen($('.theirs'), $$('.ink g').flatMap((g, i) => [[[$('path', g)], .5], [[$('use', g), numbers[i]], .22]]))
  const [sam, ortega, bar] = $$('.name path')
  pen($('.name'), [[[sam], .9], [[ortega], 1.5, 'cubic-bezier(.35,.1,.6,1)'], [[bar], .19]])
}

/* ---------- Five languages ----------
   The light goes over the phone, and the words are in another language. */
{
  const part = $('.tongues'), screen = $('.screen', part), light = $('.light', part)
  const buttons = $$('button', part)
  let now = 'en', touched = false

  const speak = code => {
    if (code === now) return
    now = code
    for (const b of buttons) b.setAttribute('aria-pressed', b.lang === code)
    const next = $(`img[lang="${code}"]`, screen)
    next.loading = 'eager'
    screen.insertBefore(next, light) // the last picture lies on top
    if (calm) return
    const time = { duration: 640, easing: 'cubic-bezier(.45,.05,.4,1)' }
    next.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], time)
    light.animate([{ top: '0%', opacity: 1 }, { top: '100%', opacity: 1 }], time)
  }
  for (const b of buttons) b.onclick = () => { touched = true; speak(b.lang) }

  // Once through the list, for those who do not know that it can be touched.
  if (!calm) arrives(screen, .5, async () => {
    for (const code of ['tr', 'de', 'es', 'fr', 'en']) {
      await new Promise(done => setTimeout(done, 1500))
      if (touched) return
      speak(code)
    }
  })
}

/* ---------- The crest opens in the middle of a word ---------- */
if (!calm) {
  const star = $('.star')
  star.classList.add('shut')
  arrives(star, 1, () => star.classList.remove('shut'))
}
