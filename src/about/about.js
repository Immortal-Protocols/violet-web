import './about.css'
import template from './team.html?raw'
import { letter } from './lettering.js'

const section = document.querySelector('#about')
section.innerHTML = template
const github = '<svg class="gh-mark" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>'

// Same out-and-back pen stroke as the chalkboard equation.
const underline = '<svg class="team-under" viewBox="0 0 180 12" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 9Q57 2 175 4Q150 4 30 8"/></svg>'
for (const name of section.querySelectorAll('.team-pen')) letter(name)
for (const handle of section.querySelectorAll('.team-handle')) {
  handle.insertAdjacentHTML('afterbegin', github)
  handle.insertAdjacentHTML('beforeend', underline)
}

// Each drawing includes the lid and pupil. Hold the closed pose across
// two different pen strokes, then ease back through a wider open eye.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const timing = [0, 38, 76, 134, 184, 232, 286]
for (const link of section.querySelectorAll('.teammate')) {
  const open = link.querySelector('.eyes')
  const source = open.getAttribute('href').split('#')[0]
  const frames = timing.slice(1).map((_, i) => {
    const frame = open.cloneNode(false)
    frame.setAttribute('href', source + '#blink-' + (i + 1))
    frame.setAttribute('opacity', '0')
    open.parentNode.append(frame)
    return frame
  })
  function blink() {
    if (reducedMotion.matches || open.getAnimations().length) return
    const duration = timing.at(-1)
    open.animate([{ opacity: 0 }, { opacity: 0 }], duration)
    frames.forEach((frame, i) => {
      frame.animate([{ opacity: 1 }, { opacity: 1 }], {
        delay: timing[i], duration: timing[i + 1] - timing[i]
      })
    })
  }
  link.addEventListener('pointerenter', blink)
  link.addEventListener('focus', () => {
    if (link.matches(':focus-visible')) blink()
  })
}
