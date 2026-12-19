import './violet-os.css'
import { finishes } from './finishes.js'
import { letter } from '../about/lettering.js'

// The crown, shoulders and base share eight pen curves, so the contour
// stays continuous while the little details are drawn in and out.
const shapes = [
  [76,34, 94,34,110,45,111,62, 111,75,110,88,110,99,
    110,105,108,108,102,108, 95,108,83,108,76,108,
    64,108,55,109,48,109, 42,109,40,105,40,100,
    40,88,40,73,40,62, 42,45,57,34,76,34],
  [76,21, 94,20,99,34,101,49, 103,65,126,74,125,101,
    125,106,115,101,111,105, 106,118,94,123,76,123,
    61,124,44,117,40,104, 36,102,28,106,27,102,
    27,76,50,66,52,49, 52,35,57,21,76,21],
  [76,52, 90,47,105,38,117,59, 123,69,123,83,118,94,
    112,108,100,127,89,122, 84,120,81,119,76,119,
    68,119,63,124,57,123, 46,122,31,97,31,76,
    30,60,39,48,51,46, 62,44,69,50,76,52]
]
function outline(from,to=from,t=0) {
  const a=shapes[from], b=shapes[to]
  const pts=a.map((v,i)=>Math.round((v+(b[i]-v)*t)*100)/100)
  return 'M'+pts[0]+' '+pts[1]+'C'+pts.slice(2).join(' ')+'Z'
}
const slash = 'M24 117Q78 80 130 37'

// All five illustrations occupy the same baseline, so the comparison never moves.
const floorLine='<path stroke-width="2.8" d="M23 229Q81 226 148 229M168 229Q238 226 337 229"/>'
const wobble = `
  ${floorLine}
  <path d="M54 225L69 211Q92 216 121 210L108 225Q84 228 54 225ZM103 213L99 219L113 218"/>
  <path class="os-rays" d="M67 198L57 186M87 191L85 176M106 196L115 184"/>
  <path d="M193 164L181 165L186 185L199 185L195 205L186 207L189 226L300 225L299 210L319 209L314 187L307 186L309 163"/>
  <path d="M187 185Q254 179 314 187M187 207Q232 203 318 209"/>
  <path stroke-width="2.3" d="M183 173Q223 176 266 172M243 195L316 199M198 191L223 191M190 218L259 215M283 174L308 176"/>
  <g transform="translate(0 -62)">
  <path d="M193 226L188 211L198 210L194 193L185 191L191 171Q234 175 306 167
    L313 187L306 190L311 206L304 208L307 225Z"/>
  <path stroke-width="2.5" d="M189 211Q235 214 310 206M186 191Q219 198 307 190M217 184L309 177
    M194 220L232 221M196 201L261 200M246 203L284 201M190 178L204 179"/>
  <g class="os-lower">
    <path d="M198 172L188 158L201 157L199 135L207 134L201 119Q251 128 317 115L322 131L317 135L324 151L305 167Q238 174 198 172Z"/>
    <path d="M189 158Q240 157 324 151M199 135Q264 143 321 131M304 134L307 150L305 166"/>
    <path stroke-width="2.2" d="M209 126Q244 132 269 128M236 148L305 142M201 146L226 147M214 164L274 160"/>
    <g class="os-middle">
      <path d="M206 119L211 102L197 99L201 83L189 81L193 62Q249 69 304 67L302 79L315 82L311 102L318 103L316 115Q253 128 206 119Z"/>
      <path d="M190 81Q239 88 314 82M198 99Q242 107 313 102"/>
      <path stroke-width="2.2" d="M193 71Q218 76 242 74M235 95L312 91M204 91L222 93M269 114L315 109"/>
      <g class="os-top">
        <path d="M198 62L189 47L178 44L183 31L175 28L177 16Q234 28 287 24L306 18L302 36L295 38L302 39L297 53L305 54L304 67Q237 70 198 62Z"/>
        <path d="M177 16L199 4Q249 14 294 11L306 18M175 28Q219 40 295 38M179 44Q222 56 297 53M287 23L284 37"/>
        <path stroke-width="2" d="M225 45L271 46M192 38L216 42M259 61L296 60M196 20L207 16L222 18"/>
        <path class="os-tremble" stroke-width="3" d="M165 15Q156 26 159 44M150 26L148 37M316 44L322 57"/>
      </g>
    </g>
  </g>
  </g>`

// A wire-bound pad. The free edge curls over while the bound edge stays put.
const flipbook = `
  <path d="M29 229Q78 227 147 230M166 228L268 230L337 202"/>
  <path d="M37 218L64 197L135 202L107 225Z M38 224L108 229L136 208"/>
  <path stroke-width="2.4" d="M62 209L94 211M76 216L85 217"/>
  <path d="M180 160L177 181L181 182L180 222L279 224L323 194L324 165L321 163L323 132M279 161L280 224"/>
  <path d="M178 181L279 185L322 154M181 201L279 205L324 175"/>
  <path stroke-width="2" d="M235 173L279 175L300 161M181 193L245 196M203 211L280 215L322 185"/>
  <g transform="translate(0 -62)">
  <path d="M180 222L178 173L182 172L179 128L184 126L182 83L179 78L180 66
    L279 75L324 47L322 91L325 92L322 138L325 140L323 194L279 224Z"/>
  <path d="M181 66L224 43Q278 50 324 47M279 76L278 143L281 147L279 224"/>
  <path d="M180 83L280 89L324 63M180 106L278 112L322 85M179 128L279 135L324 107
    M182 151L279 156L322 130M178 173L279 180L325 153M180 198L280 202L323 174"/>
  <path stroke-width="1.9" d="M186 73L239 78M209 96L273 100L311 77M181 119L220 121M205 141L261 145
    M180 160L199 162M233 168L268 168M182 186L268 191M215 212L279 215L305 197
    M287 150L323 140M286 169L313 154M283 126L313 106M290 80L320 62M293 202L322 183"/>
  <g fill="#354041">
    <path class="os-turn" d="M180 66L224 43Q259 23 315 36L277 65Q215 53 180 66Z"/>
    <path class="os-turn" d="M180 66L224 43Q263 12 309 16L274 47Q219 38 180 66Z"/>
  </g>
  <path d="M189 60C185 43 173 56 175 66M203 54C200 36 188 48 189 57M217 46C214 28 204 41 204 47"/>
  <path class="os-flick" d="M284 14L289 1M301 21L313 10M316 31L332 28"/>
  </g>
  <path class="os-rays" d="M67 180L61 170M87 176L89 160M107 183L116 173"/>`

// Same two hands, very different weight.
const lift = `
  <path d="M21 229Q80 227 145 230M170 229Q245 226 337 230"/>
  <g stroke-width="4.2">
    <path d="M86 184Q85 193 73 199L57 222L47 221M86 184L98 200L111 224L120 223"/>
    <g class="os-easy">
      <path d="M86 185L84 156M83 164L58 149L54 114M85 165Q103 183 113 155"/>
      <path d="M84 122C61 122 62 158 83 157C106 158 109 122 84 122Z"/>
      <path stroke-width="3" d="M83 136L83 138M93 134L93 136M81 146Q88 151 95 143"/>
      <path stroke-width="3.2" d="M27 110L43 101L87 107L73 117Z M30 89L21 80M49 86L50 72M69 92L79 83"/>
    </g>
    <path class="os-knees" d="M257 200L227 208L234 224L221 224M257 200L284 209L279 224L293 225"/>
    <g class="os-hoist">
      <path d="M257 200L252 176M253 187L221 167L223 139M253 187L282 168L284 139"/>
      <path d="M253 144C231 142 228 175 250 177C275 179 275 145 253 144Z"/>
      <path stroke-width="3" d="M240 154L247 158L241 160M262 155L256 159L262 160M247 170Q250 165 257 170"/>
      <path class="os-sweat" stroke-width="2.8" d="M211 155L200 150M210 167L198 171M294 152L304 145M297 163L309 164"/>
      <path stroke-width="3.3" d="M186 137L183 121L193 119L188 102L179 101L183 82L193 81L191 64L181 63L184 43
        L196 41L192 24L213 10Q267 19 327 10L320 30L326 32L323 52L313 55L319 75L311 78L321 78L326 96L316 99L320 116L330 119L324 139Z"/>
      <path stroke-width="3.1" d="M192 24Q226 34 304 26L327 10M185 44L302 49L321 33M182 63L313 55M183 82Q234 89 319 75
        M180 101Q261 105 325 96M184 121L321 116M308 138L310 119"/>
      <path stroke-width="2.2" d="M196 33L258 39M272 35L316 33M183 55L232 54M225 74L288 69M190 91L222 95
        M258 91L323 87M193 111L279 108M230 128L305 125"/>
    </g>
  </g>`

// Back and forth with one quick line. The corners overshoot like a pencil.
const pencil = `
  <path stroke-width="2.6" d="M31 232L126 227L68 231M163 231Q218 225 343 228L281 232"/>
  <path d="M43 225L76 207L136 215L100 224L46 222L66 219"/>
  <path class="os-rays" d="M66 192L59 177L65 182M85 188L88 163M103 192L118 176L114 185"/>
  <g stroke-width="2.5">
    <path d="M188 227L185 187L179 183L187 147L192 146L186 109L196 108L202 69L213 72L209 47L206 39
      L216 9Q250 25 302 25L300 58L315 59L310 89L320 91L314 138L319 139L310 177L318 178L310 217L317 224"/>
    <path d="M184 214L305 219M194 187L300 179M189 160L290 163M200 125L305 127M202 91L304 99
      M210 66L299 71M214 44L298 60M217 21L289 35"/>
  </g>
  <path class="os-pencil" stroke-width="2.6" pathLength="1" d="M187 225L316 222L182 207L299 214L191 198L322 200
    Q302 199 177 183L310 189L194 179L320 172L187 169L290 162L180 151L318 156L197 142
    L324 147Q283 142 179 136L304 134L189 119L314 118L193 111L329 111L186 102L310 101L206 88
    L326 95L193 78L310 80L197 67L318 72L206 55L302 54L206 40L308 46L212 31L295 37
    L207 21L304 26L219 10L268 16"/>
  <path class="os-ticks" stroke-width="2.7" d="M186 36L174 26L181 29M194 18L190 6M319 28L329 15"/>`

const accordion = `
  ${floorLine}
  <path d="M39 219L65 204L119 209L102 225L39 219ZM102 225L102 210L124 218L103 225"/>
  <path class="os-rays" d="M58 192L52 181M79 186L82 169M100 191L108 180"/>
  <g class="os-fold">
    <path d="M182 222L290 226L324 209L224 206L182 222ZM182 222L288 206L195 194L296 179L190 165L294 149
      L190 134L297 119L192 104L296 87L189 73L289 58L186 42L288 27"/>
    <path d="M224 206L316 188L229 176L327 160L221 148L323 130L222 116L327 101L221 87L325 70L218 57L318 40L216 26"/>
    <path fill="#354041" d="M186 42L216 26L320 11L288 27Z M190 73L220 56L319 40L289 58Z
      M192 104L222 86L325 70L296 87Z M190 134L222 116L327 101L297 119Z
      M190 165L221 148L323 130L294 149Z M195 194L229 176L327 160L296 179Z M182 222L224 206L316 188L288 206Z"/>
    <path stroke-width="2.4" stroke-dasharray="5 7" d="M208 35L299 21M217 68L298 52M209 97L309 81M219 123L310 111M215 158L309 141M219 186L309 169M214 212L302 197"/>
    <path d="M186 42L202 22L237 7L321 11L290 28Z"/>
  </g>
  <path class="os-snap" d="M169 56L154 39M180 28L176 12M326 35L341 22"/>`

const designs=[
  ['Wobble',wobble],
  ['Flipbook',flipbook],
  ['Heavy lifting',lift],
  ['Pencil',pencil],
  ['Accordion',accordion],
]
const previewURL=new URL(location.href)
const requested=Number(previewURL.searchParams.get('stack'))
const comparing=Number.isInteger(requested)&&requested>0&&requested<=designs.length
let activeStack=comparing?requested-1:0
const stacks=`
  <div class="os-stack" role="img" aria-label="One sheet for Violet OS beside a tall pile of papers for Android. Illustration not to scale.">
    <svg class="os-art" viewBox="0 -62 350 305" stroke-width="3.2" aria-hidden="true">
      <g class="os-drawing" filter="url(#os-rough)">${designs[activeStack][1]}</g>
    </svg>
    <div class="os-labels" aria-hidden="true"><span>Violet OS</span><span>Android</span></div>
  </div>`

const numerals = [
  'M10 1C-2 -1 -3 28 9 28C21 28 20 -1 9 1',
  'M2 8L11 1L10 27M4 28L17 27',
  'M1 8C4 -4 21 0 15 11L1 27L17 26',
  'M2 2L16 1L7 12C21 9 20 31 5 27L1 24',
  'M11 1L0 19L18 18M14 7L13 28',
  'M16 1L3 2L2 13C18 4 22 28 9 27Q3 28 1 25',
  'M15 1C4 -1 -7 27 9 28C21 28 19 8 6 14L2 17',
  'M0 2L18 1Q9 14 5 28M4 15L14 14',
  'M9 13C-10 4 15 -5 16 5Q17 10 8 14C-13 25 11 33 16 23Q18 17 9 13',
  'M16 11C17 -1 4 -3 2 7C0 19 14 19 16 9Q16 22 6 28'
]
const duration=3000
const initialDigits=String(duration).padStart(5,'0')

// One continuous zigzag fills the bar in pencil strokes as the clock runs down.
const hatching = 'M43 149'+Array.from({length:61},(_,i)=>{
  const x=43+i*4.3
  const curve=.000075*(x-157)**2
  return 'L'+(x+3.7).toFixed(1)+' '+(139+curve+Math.sin(i)*.8).toFixed(1)+
    'L'+(x+1.8).toFixed(1)+' '+(148.6+curve+Math.cos(2*i)*.9).toFixed(1)
}).join('')

// Fixed slots keep the whole line still, even as the pen shapes change.
const timer = `
  <svg class="os-time" viewBox="0 0 355 173" aria-hidden="true">
    <g transform="rotate(-3 175 73)">
      <g class="os-readout">
      <path class="os-marks" d="M23 49L8 35M39 31L33 14M14 68L1 65M330 55L342 42M337 73L354 69M332 92L347 99"/>
      <g class="os-numbers">
        ${[40,101,181,219,257].map((x,i) =>
          '<path transform="translate('+x+' '+[24,22,58,59,56][i]+') skewX(-6) scale('+(i<2?3.05:1.80)+')" stroke-width="'+(i<2?1.75:2.1)+'" d="'+numerals[initialDigits[i]]+'"/>'
        ).join('')}
      </g>
      <path stroke-width="7" d="M164 106l.6 .7"/>
      <path stroke-width="3.8" d="M316 83C303 72 289 91 305 94C330 99 305 118 293 105"/>
      </g>
      <g class="os-track" stroke-width="2.9">
        <path d="M43 135Q159 132 309 136Q317 136 316 145Q315 155 308 155Q182 151 44 154C34 154 33 136 43 135Z"/>
        <path class="os-fill" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" stroke-width="3.6" d="${hatching}"/>
      </g>
      <g class="os-finish" opacity="0"></g>
    </g>
  </svg>`
const section = document.createElement("section")
section.id = "violet-os"
section.setAttribute("aria-labelledby","os-heading")
section.innerHTML = `
  <svg class="os-mark" role="img" aria-label="Independent of Android, Linux and iOS" viewBox="0 0 152 150">
    <defs>
      <mask id="os-cut" maskUnits="userSpaceOnUse" x="-10" y="-10" width="175" height="175">
        <path fill="white" stroke="none" d="M-10 -10H165V165H-10Z"/>
        <path class="os-bar" stroke="black" stroke-width="15" d="${slash}"/>
      </mask>
      <mask id="os-bite" maskUnits="userSpaceOnUse" x="0" y="0" width="152" height="150">
        <path fill="white" stroke="none" d="M0 0H152V150H0Z"/>
        <path class="os-core" transform="translate(35 0)" fill="black" stroke="none" d="M130 50C93 58 95 89 126 95L144 88L140 53Z"/>
      </mask>
      <clipPath id="os-feathers"><circle class="os-iris" cx="69" cy="14" r="0"/></clipPath>
    </defs>
    <g filter="url(#os-rough)">
      <g class="os-loop">
        <path stroke-width="6" d="M76 9C112 6 143 36 143 75C144 111 115 141 78 141C38 143 9 115 10 75C10 37 41 8 79 9Z"/>
        <path stroke-width="2" d="M9 91C-2 44 32 3 78 5M139 107Q128 134 93 144"/>
      </g>
      <g mask="url(#os-cut)">
        <g class="os-pose" transform="rotate(-6 76 75)" stroke-width="3.2">
          <g class="os-droid">
            <path class="os-aerial" d="M57 39L48 23M94 39L102 24"/>
            <path class="os-solid" d="M98 99L98 119C98 130 83 130 83 119L83 99ZM67 100L67 120C67 130 53 129 53 120L53 100Z"/>
            <path class="os-arm os-solid" d="M34 72L34 98C34 109 21 108 21 99L21 73C20 62 34 61 34 72Z"/>
            <path class="os-arm os-solid" d="M117 72C117 61 131 63 131 73L131 97C132 109 117 109 117 98Z"/>
          </g>
          <g mask="url(#os-bite)">
            <path class="os-face" d="${outline(0)}"/>
            <path class="os-shade os-board" clip-path="url(#os-feathers)"/>
            <path class="os-droid os-board" d="M33 61L116 60L116 66L34 67Z"/>
            <path class="os-eyes os-board" d="M59 45C65 45 65 54 59 54C54 54 54 45 59 45M92 45C98 44 99 54 92 54C87 54 86 45 92 45"/>
          </g>
          <g class="os-tux" visibility="hidden">
            <path class="os-chest os-solid" d="M56 69Q63 59 75 61C97 58 116 108 92 115C60 126 29 108 56 69Z"/>
            <g class="os-eyes">
              <path class="os-solid" d="M64 35C53 34 54 57 65 55C75 56 75 36 64 35ZM84 34C73 34 72 56 83 55C95 54 96 34 84 34Z"/>
              <path class="os-gaze os-board" d="M66 42C61 42 61 53 66 53C71 53 70 42 66 42M82 41C77 41 76 52 81 52C86 52 87 41 82 41"/>
            </g>
            <path class="os-beak" fill="#354041" d="M57 57Q73 44 90 56Q73 74 57 57Z"/>
            <path d="M40 98L46 82M111 85L117 99"/>
            <g class="os-feet"><path transform="translate(76 105) scale(.89 .94) translate(-76 -110)" fill="#354041" d="M28 109L34 100L42 102Q46 90 54 104L62 117Q64 126 54 125L28 119Q21 116 28 109ZM94 107Q104 90 111 102L121 102L124 111Q132 118 122 120L99 125Q83 128 94 107Z"/></g>
          </g>
          <path class="os-leaf os-solid" visibility="hidden" d="M76 45C74 33 84 21 98 19C99 32 89 45 76 45Z"/>
        </g>
      </g>
      <path class="os-bar" stroke-width="8.2" d="${slash}"/>
      <path class="os-pop" opacity="0" stroke-width="3" d="M8 32L-5 24M20 18L14 6M142 120L156 128M131 133L137 146"/>
      <path class="os-chomp" opacity="0" stroke-width="3" d="M146 66L159 58M151 76L165 77M146 86L156 93"/>
    </g>
  </svg>
  <h2 class="os-title" id="os-heading">
    <span class="ink-label">Violet OS</span>
    <svg viewBox="0 0 413 109" aria-hidden="true">
      <defs>
        <filter id="os-rough" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".37" numOctaves="2" seed="19" result="noise"/>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.75" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </defs>
      <g filter="url(#os-rough)">
        <path d="M6 9Q14 43 25 83Q41 47 65 5M78 37L72 81M80 17L82 14M123 35C94 33 84 80 111 82C140 86 152 33 121 35M166 5Q154 64 159 82M181 61L220 55C224 26 187 30 181 59C176 82 197 92 219 73M244 17Q229 86 245 82L258 78M227 41L262 39"/>
        <path stroke-width="10.6" d="M322 8C287 2 272 79 304 82C341 91 360 8 322 8ZM405 20C365 -5 340 41 380 47C427 55 380 101 351 74"/>
        <path stroke-width="3.8" d="M3 102Q157 92 285 96Q363 97 410 101Q343 98 258 105"/>
      </g>
    </svg>
  </h2>
  <div class="os-pair">
    <article>
      <div class="os-figure">${stacks}</div>
      <h3>98% smaller</h3>
      <p>Violet OS is 18&nbsp;MB. Google’s <a href="https://developer.android.com/topic/generic-system-image/releases#:~:text=BP2A.250605.031.A3" target="_blank" rel="noopener" title="Android 16 ARM64 · BP2A.250605.031.A3">Android 16 ARM64 image</a> is a 916&nbsp;MB download.</p>
    </article>
    <article>
      <div class="os-figure os-clock" role="img" aria-label="An illustrated compile timer">${timer}</div>
      <h3>Compiles in seconds</h3>
      <p>Rebuild the whole OS and test your changes in the Violet emulator.</p>
    </article>
  </div>`
export { section as violetOS }
section.querySelectorAll('.os-labels span, h3').forEach(letter)

const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = v => Math.max(0, Math.min(v,1))
function ease(t, a, b) {
  const u = clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}

// A clock for each drawing. Sleep between gestures and when out of view.
function playDrawing(node, length, draw, still=0, canPlay=()=>!reduce.matches) {
  let frame, wake, start, visible = false
  function play(now) {
    // The first frame timestamp can precede an observer-triggered reset.
    const elapsed = Math.max(0,now-start) % length
    const delay = draw(elapsed)
    if (delay > 0) wake = setTimeout(() => { frame=requestAnimationFrame(play) }, delay)
    else frame = requestAnimationFrame(play)
  }
  function reset() {
    cancelAnimationFrame(frame)
    clearTimeout(wake)
    if (!visible || document.hidden || !canPlay()) {
      draw(canPlay() ? 0 : still)
      return
    }
    start = performance.now()
    play(start)
  }
  new IntersectionObserver(([entry]) => {
    const active = entry.intersectionRatio >= .45
    if (visible !== active) {
      visible = active
      reset()
    }
  }, {threshold:[0,.45]}).observe(node)
  document.addEventListener('visibilitychange', reset)
  reduce.addEventListener('change', reset)
  reset()
  return reset
}

const mark=section.querySelector('.os-mark')
const part=name=>mark.querySelector('.os-'+name)
const pose=part('pose'), face=part('face'), leaf=part('leaf'), bite=part('core')
const droid=mark.querySelectorAll('.os-droid'), tux=part('tux')
const eyes=mark.querySelectorAll('.os-eyes'), arms=mark.querySelectorAll('.os-arm')
const feet=part('feet'), aerial=part('aerial'), bars=mark.querySelectorAll('.os-bar')
const shade=part('shade'), iris=part('iris'), gaze=part('gaze')
const chest=part('chest'), beak=part('beak')
const loop=part('loop'), burst=part('pop'), chomp=part('chomp')
const angle=[-6,5,-3]

function at(node,x,y,sx,sy=sx,turn=0) {
  node.setAttribute('transform', 'translate('+x+' '+y+') rotate('+turn+') scale('+sx+' '+sy+') translate('+(-x)+' '+(-y)+')')
}
function showPart(node,amount) {
  node.setAttribute('visibility',amount>.001?'visible':'hidden')
  node.setAttribute('opacity',Math.min(1,amount*1.6))
}

// A crouch, a short hop, then a landing. Change the contour near the
// apex. Give the antennae, feet and leaf time to settle after the body.
// Leave a chalk-width of clearance inside the rings.
const fit=.925
const dwell=3000
function drawMark(ms) {
  const from=Math.floor(ms/dwell), to=(from+1)%3
  const t=ms%dwell
  const jump=t-1880
  const change=ease(jump,170,535)
  const pull=ease(jump,0,140)-ease(jump,140,255)
  const lift=ease(jump,140,349)-ease(jump,349,557)
  const land=ease(jump,464,565)-ease(jump,565,750)
  const tail=clamp((jump-565)/535)
  const spring=Math.sin(tail*Math.PI*4)*(1-tail)**2
  const blink=ease(t,868,924)-ease(t,946,1028)
  const tilt=angle[from]*(1-change)+angle[to]*change
  const width=fit*(1+.04*pull-.055*lift+.06*land-.024*spring)
  const height=fit*(1-.12*pull+.047*lift-.135*land+.047*spring)
  const y=4*pull-6*lift+5*land-2*spring
  pose.setAttribute('transform','translate(76 '+(75+y)+') rotate('+(tilt-7*pull+8*lift-5*land+3*spring)+') scale('+width+' '+height+') translate(-76 -75)')
  const body=outline(from,to,change)
  face.setAttribute('d',body)

  // The new silhouette borrows the old eyes until its own are open.
  const detail=i=>from===i ? 1-ease(jump,235,411) : to===i ? ease(jump,274,480) : 0
  const robot=detail(0), penguin=detail(1), apple=detail(2)
  const eyeSize=from===0 ? 1-ease(jump,302,400) : to===0 ? ease(jump,284,379) : 0
  showPart(droid[0],robot)
  showPart(droid[1],robot)
  showPart(eyes[0],eyeSize)
  at(eyes[0],76,49,eyeSize,eyeSize*(1-.93*blink))
  if (robot) {
    const lead=from===0 ? 1-ease(jump,154,352) : ease(jump,391,596)
    at(droid[0],76,74,robot,robot)
    at(aerial,76,39,1-.45*spring,Math.max(.01,lead+.35*spring))
    arms.forEach((arm,i)=>at(arm,i?124:28,74,1,1,(i?1:-1)*(-9*pull+10*spring)))
  }
  const plumage=from===1 ? 1-ease(jump,208,406) : to===1 ? ease(jump,270,470) : 0
  iris.setAttribute('r',126*plumage)
  showPart(tux,penguin)
  if (penguin) {
    shade.setAttribute('d',body)
    at(chest,76,89,penguin)
    at(beak,74,57,penguin)
    const look=ease(t,427,590)-ease(t,881,980)
    gaze.setAttribute('transform','translate('+(-2*look)+' 0)')
    const size=Math.min(1,penguin*1.8)
    at(eyes[1],76,45,size,size*(1-.96*blink))
    at(feet,76,112,penguin*(1+.08*spring),penguin*(1-.19*spring),4*spring)
  }
  // Leave the apple whole for a beat before taking the bite.
  const nibble=to===2 ? ease(jump,595,674) : apple
  bite.setAttribute('transform','translate('+(35*(1-nibble))+' 0)')
  showPart(leaf,apple)
  if (apple) at(leaf,76,45,apple,apple,28*spring+28*(1-apple)-10*blink)
  const pop=to===2 ? 0 : ease(jump,533,610)-ease(jump,660,830)
  burst.setAttribute('opacity',pop)
  at(burst,76,75,.82+.28*ease(jump,516,828))
  chomp.setAttribute('opacity',to===2 ? ease(jump,631,676)-ease(jump,734,865) : 0)
  at(chomp,125,76,.4+.75*ease(jump,624,863))
  at(loop,76,75,1+.018*land,1-.024*land,1.9*spring)
  const bend=4*pull-4*lift+7*land-4*spring
  bars.forEach(bar=>bar.setAttribute('d','M24 117Q78 '+(80+bend)+' 130 37'))
  if (from===1 && t<427) return 427-t
  if (from!==1 && t<868) return 868-t
  if (t>=1028 && t<1880) return 1880-t
  return 0
}

// The character stays behind the slash. Only the tips of its hands cross
// the front, at points on the same quadratic used to cut the silhouette.
function bindStruggle(symbol,cut,kind) {
  const find=name=>symbol.querySelector('.os-'+name)
  const body=find('pose'), rail=find('bar'), gap=cut.querySelector('.os-bar')
  const robot=kind===0
  const eyes=symbol.querySelector(robot?'.os-eyes':'.os-tux .os-eyes')
  const arms=symbol.querySelectorAll('.os-arm')
  const antenna=find('aerial'), pupils=find('gaze'), feet=find('feet')
  const grips=(robot?[.19,.815]:[.23]).map(u=>{
    const paw=document.createElementNS(symbol.namespaceURI,'path')
    paw.setAttribute('d',robot?'M-7 1C-8 -9 6 -10 7 -1L7 3C6 9 -6 10 -7 4Z':'M-10 0Q-3 -11 6 -6Q11 -2 6 5Q0 10 -10 0Z')
    paw.setAttribute('stroke',robot?'#354041':'currentColor')
    paw.setAttribute('fill',robot?'currentColor':'#354041')
    paw.setAttribute('stroke-width',robot?'3.6':'3')
    paw.setAttribute('visibility','hidden')
    symbol.append(paw)
    return {paw,u}
  })
  return t=>{
    // Android braces twice. The penguin glances down, leans and paddles.
    const effort=robot?t:t-95
    const beat=(a,b,c)=>ease(effort,a,b)-ease(effort,b,c)
    const reach=ease(effort,180,485)-ease(effort,1080,1340)
    const wind=beat(125,320,520)
    const push=robot?beat(420,685,913)+.78*beat(845,1025,1190)
                    :beat(415,816,1140)
    const release=robot?1125:1060
    const rebound=beat(release,release+133,release+305)-.32*beat(release+298,release+385,release+535)
    const force=push-.34*rebound
    const x=78+13*force,y=80+19*force
    const curve='M24 117Q'+x+' '+y+' 130 37'
    rail.setAttribute('d',curve)
    gap.setAttribute('d',curve)
    grips.forEach(({paw,u},i)=>{
      const size=ease(effort,353+i*52,482+i*52)-ease(effort,release-74+i*32,release+58+i*32)
      paw.setAttribute('visibility',size>0?'visible':'hidden')
      if (!size) return
      const v=1-u
      const px=24*v*v+2*x*v*u+130*u*u
      const py=117*v*v+2*y*v*u+37*u*u
      paw.setAttribute('transform','translate('+px+' '+py+') rotate(-34) scale('+size+')')
    })

    const close=robot?644:790
    const blink=ease(effort,close,close+58)-ease(effort,close+98,close+168)
    const lean=robot?8*wind-6*push+5*rebound: -10*wind+10*push-7*rebound
    const dx=-3*wind+4*push-3*rebound
    const dy=-4*wind+7*push-5*rebound
    const squeeze=.06*push+.04*wind-.045*rebound
    body.setAttribute('transform','translate('+(76+dx)+' '+(75+dy)+') rotate('+(angle[kind]+lean)+') scale('+(fit*(1-.042*push))+' '+(fit*(1-squeeze))+') translate(-76 -75)')
    at(eyes,76,robot?49:45,1,1-.91*blink)
    if (robot) {
      // The antennae trail the head after the bar springs back.
      const flick=beat(1160,1280,1415)-.5*beat(1415,1500,1630)
      at(antenna,76,39,1+.22*push-.16*flick,1-.17*push-.27*flick,8*flick-7*wind)
      at(arms[0],28,74,1,1-.14*reach,-21*reach)
      arms[1].setAttribute('transform','translate('+(-5*reach)+' '+(-17*reach)+') rotate('+(-13*reach)+' 124 73)')
    } else {
      const look=ease(t,80,260)-ease(t,1140,1350)
      pupils.setAttribute('transform','translate('+(-3*look)+' '+(1.6*look)+')')
      const paddle=beat(432,611,785)-beat(701,846,1050)+.6*beat(981,1124,1290)
      at(feet,76,110,1-.08*push,1-.14*push,-lean+12*paddle)
    }
    return t>=1800 ? 2100-t : 0
  }
}


// Each letter has its own mask so its neighbor stays still.
function stackedHeading() {
  const title=section.querySelector('.os-title')
  title.classList.add('os-stacked')
  title.querySelector('.ink-label').textContent='No Android. No Linux. Violet OS.'
  const svg=title.querySelector('svg')
  svg.setAttribute('viewBox','0 0 568 335')
  const violet=svg.querySelector('g')
  violet.setAttribute('transform','translate(77 224)')

  // All three lines use the same 78-unit caps and the same chalk stroke.
  const lines=[
    {
      x:0,y:0,
      strokes:`M170 82Q190 44 213 6Q222 46 231 81M184 57L228 55
        M249 37L244 81C250 48 266 34 278 35Q294 36 284 81
        M345 47C330 19 298 46 303 69C309 98 345 71 355 7Q346 48 344 81
        M374 38L369 82Q381 34 409 36
        M444 35C417 34 405 81 432 82C462 85 472 35 444 35
        M481 37L476 80M484 17L486 13
        M545 45C536 22 502 40 503 65C505 99 544 73 557 6Q548 47 546 82`
    },
    {
      x:60,y:112,
      strokes:`M183 6Q176 40 172 81Q193 78 219 80
        M241 36L235 82M243 17L245 13
        M264 37L259 81C265 49 282 35 296 35Q312 37 300 82
        M327 35C309 99 347 93 366 37Q361 61 360 82
        M389 38Q404 56 429 82M435 34Q413 57 381 82`
    }
  ]
  const gestures=[]
  const defs=mark.querySelector('defs')
  for (const [i,line] of lines.entries()) {
    drawMark(i*dwell)
    const row=document.createElementNS(svg.namespaceURI,'g')
    row.setAttribute('transform','translate('+line.x+' '+line.y+')')
    row.innerHTML='<path filter="url(#os-rough)" d="M6 82Q10 42 15 7Q33 44 55 81Q60 42 69 6 '+line.strokes+'"/>'
    const symbol=mark.querySelector('g[filter]').cloneNode(true)
    symbol.setAttribute('transform','translate(72 16) scale(.485)')
    symbol.querySelectorAll('[visibility="hidden"], .os-pop, .os-chomp').forEach(el=>el.remove())
    const cut=i===0?defs.querySelector('#os-cut'):defs.querySelector('#os-cut').cloneNode(true)
    if (i===1) {
      cut.id='os-cut-linux'
      defs.append(cut)
      symbol.querySelector('.os-pose').parentNode.setAttribute('mask','url(#os-cut-linux)')
    }
    gestures.push(bindStruggle(symbol,cut,i))
    row.append(symbol)
    svg.insertBefore(row,violet)
  }
  svg.prepend(defs)
  mark.remove()
  // Leave a little stillness between attempts. Reset the previous
  // actor even if a dropped frame or an offscreen reset skips the end.
  let active=-1
  playDrawing(title,4200,ms=>{
    const current=ms<2100?0:1
    if (active!==current && active>=0) gestures[active](0)
    active=current
    return gestures[current](ms%2100)
  })
}
if (previewURL.searchParams.get('headline')==='stacked' && previewURL.searchParams.get('stack')!=='all') {
  stackedHeading()
} else {
  const gestures=[0,1].map(i=>bindStruggle(mark.querySelector('g[filter]'),mark.querySelector('#os-cut'),i))
  let active=-1
  playDrawing(mark,3*dwell,ms=>{
    const index=Math.floor(ms/dwell)
    const t=ms%dwell
    const next=index<2 && t<1880 ? index : -1
    if (active!==next) {
      if (active>=0) gestures[active](0)
      if (next>=0) drawMark(index*dwell)
      active=next
    }
    if (active<0) return drawMark(ms)
    gestures[active](t)
    return t>=1800 ? 1880-t : 0
  })
}

// A normal visit shows one finish. Comparison links can also reveal all five.
const clock=section.querySelector('.os-clock')
const digits=clock.querySelectorAll('.os-numbers path')
const fill=clock.querySelector('.os-fill')
const readout=clock.querySelector('.os-readout')
const track=clock.querySelector('.os-track')
const endArt=clock.querySelector('.os-finish')
const endKey=previewURL.searchParams.get('finish')
const finishIndex=key=>finishes.findIndex((item,i)=>key===item.id || key===String(i+1))
const comparingFinishes=endKey==='all'||finishIndex(endKey)>=0
function chosenFinish(key) {
  const index=finishIndex(key)
  return index<0 ? finishIndex('boot') : index
}
let selected=chosenFinish(endKey)
let previous='', celebrating=false, animateFinish
function mountFinish(index) {
  selected=index
  endArt.replaceChildren()
  const finish=finishes[index]
  clock.setAttribute('aria-label','A three-second compile countdown. '+finish.description+'.')
  animateFinish=finish.art(endArt)
}
mountFinish(selected)

// The hatch flattens into a single chalk line before the illustration takes over.
const finishDuration=2650
function drawFinish(t) {
  const depart=ease(t,53,279), arrive=ease(t,2400,finishDuration)
  const flat=ease(t,52,194)-ease(t,2420,finishDuration)
  const swap=ease(t,159,206)-ease(t,2330,2490)
  readout.setAttribute('opacity',1-depart+arrive)
  readout.setAttribute('transform','translate(0 '+(-13*depart+23*ease(t,320,2300)-10*arrive)+')')
  at(track,177,144,1,1-.82*flat)
  track.setAttribute('opacity',1-swap)
  endArt.setAttribute('opacity',swap)
  if (swap>0) animateFinish(Math.max(0,t-178))
}
function drawCountdown(ms) {
  const end=ms-duration
  const elapsed=end>=2325 ? 0 : Math.min(ms,duration)
  const value=String(Math.ceil(duration-elapsed)).padStart(5,'0')
  for (let i=0;i<5;i++) {
    if (previous[i] !== value[i]) digits[i].setAttribute('d',numerals[value[i]])
  }
  previous=value
  fill.setAttribute('stroke-dashoffset',1-elapsed/duration)
  if (end>=0 || celebrating || ms===0) drawFinish(Math.max(0,end))
  celebrating=end>=0
}
const restartClock=playDrawing(clock,duration+finishDuration,drawCountdown)

const sketchArrow='<svg viewBox="0 0 44 28" aria-hidden="true" stroke-width="2.6"><path d="M4 15Q18 13 40 14M26 3Q32 9 40 14L27 25"/></svg>'

const art=section.querySelector('.os-art')
const ink=art.querySelector('.os-drawing')
const pi=Math.PI
const pulse=(ms,a,b,c)=>ease(ms,a,b)-ease(ms,b,c)
const wave=(t,cycles=1,phase=0)=>Math.sin(2*pi*cycles*t+phase)

// Keep each movement attached to a contact point on the drawing.
function bindStack(index, ink) {
  const find=name=>ink.querySelector('.os-'+name)
  const rays=find('rays')
  let animate
  if (index===0) {
    const base=find('lower'), middle=find('middle'), top=find('top'), tremble=find('tremble')
    animate=t=>{
      const swing=wave(t,1)*.8+wave(t,2)*.35
      at(base,251,170,1,1,2.4*swing)
      at(middle,258,119,1,1,3.5*wave(t,1,-.53))
      at(top,247,65,1,1,4.9*wave(t,1,-1.04)+wave(t,4)*1.12)
      tremble.setAttribute('opacity',.24+.76*Math.abs(swing))
    }
  } else if (index===1) {
    const pages=ink.querySelectorAll('.os-turn'), flick=find('flick')
    animate=t=>{
      const turn=pulse(t,0,.27,.63)+.76*pulse(t,.61,.73,.94)
      pages.forEach((page,i)=>{
        const bend=i===0?turn:pulse(t,.09,.36,.68)+.8*pulse(t,.67,.79,1)
        const x=310-i*5-47*bend, y=44-i*9-40*bend
        page.setAttribute('d','M180 66L224 43Q'+(266-16*bend)+' '+(39-i*10-9*bend)+' '+x+' '+y+
          'L'+(x-39)+' '+(y+26)+'Q'+(225+9*bend)+' '+(63-i*8-13*bend)+' 180 66Z')
      })
      flick.setAttribute('opacity',turn)
    }
  } else if (index===2) {
    const easy=find('easy'), knees=find('knees'), hoist=find('hoist'), sweat=find('sweat')
    animate=t=>{
      const strain=pulse(t,.05,.49,.68)+.15*pulse(t,.69,.74,.82)
      const wobble=wave(t,10)*strain
      const y=10*strain+1.3*wobble
      at(easy,86,185,1,1,4*wave(t))
      hoist.setAttribute('transform','translate('+wobble+' '+y+') rotate('+(-2.5*strain+1.1*wobble)+' 257 200)')
      knees.setAttribute('d','M257 '+(200+y)+'L'+(227-6*strain)+' '+(208+y*.25)+'L234 224L221 224M257 '+(200+y)+'L'+(284+7*strain)+' '+(209+y*.25)+'L279 224L293 225')
      sweat.setAttribute('opacity',clamp(strain*1.4))
    }
  } else if (index===3) {
    const pencil=find('pencil'), ticks=find('ticks')
    pencil.setAttribute('stroke-dasharray','1')
    animate=t=>{
      const amount=1-.99*pulse(t,.18,.38,.88)
      pencil.setAttribute('stroke-dashoffset',1-amount)
      ticks.setAttribute('opacity',ease(amount,.92,1))
      at(ticks,252,70,1+.1*wave(t,4))
    }
  } else {
    const folds=find('fold'), snap=find('snap')
    animate=t=>{
      const spring=clamp((t-.43)/.57)
      const squeeze=.5*pulse(t,.06,.43,.56)
      const rebound=.105*Math.sin(spring*5*pi)*(1-spring)**2
      at(folds,251,226,1+.06*squeeze,1-squeeze-rebound)
      snap.setAttribute('opacity',pulse(t,.54,.59,.78))
    }
  }
  return ms=>{
    const t=ms/3450
    animate(t)
    if (rays) {
      const shine=pulse(t,.12,.21,.42)+.5*pulse(t,.42,.48,.62)
      at(rays,87,210,1+.2*shine)
      rays.setAttribute('opacity',.73+.27*shine)
    }
  }
}

function setupStack() {
  let movePaper=bindStack(activeStack,ink)
  const restartPaper=playDrawing(art,3450,ms=>movePaper(ms))

  // Only review links include a switcher. Keep the badge and clock running
  // while changing drawings and make the current choice shareable.
  if (comparing) {
    const nav=document.createElement('div')
    nav.className='os-choices'
    nav.setAttribute('role','group')
    nav.setAttribute('aria-label','Compare paper stacks')
    nav.innerHTML='<button type="button" aria-label="Previous paper stack">'+sketchArrow+'</button><a href="'+reviewURL('all')+'" title="Compare all five" aria-live="polite"></a><button type="button" aria-label="Next paper stack">'+sketchArrow+'</button>'
    const caption=nav.querySelector('a')
    const label=()=>{caption.textContent=(activeStack+1)+' / 5  ·  '+designs[activeStack][0]}
    label()
    nav.querySelectorAll('button').forEach((button,i)=>button.addEventListener('click',()=>{
      activeStack=(activeStack+(i?1:-1)+designs.length)%designs.length
      ink.innerHTML=designs[activeStack][1]
      movePaper=bindStack(activeStack,ink)
      restartPaper()
      label()
      history.replaceState(history.state,'',reviewURL(activeStack+1))
    }))
    section.querySelector('article').append(nav)
  }
}

// All five sketches can also be reviewed on one screen, at ?stack=all.
function reviewURL(choice) {
  const url=new URL(location.href)
  url.searchParams.set('stack',choice)
  url.hash='violet-os'
  return url.href
}

function gallery() {
  section.classList.add('os-review')
  const pair=section.querySelector('.os-pair')
  const sample=section.querySelector('article:last-child')
  sample.querySelector('p').remove()
  const sketches=designs.map(([name,strokes],i)=>{
    const link=document.createElement('a')
    link.href=reviewURL(i+1)
    link.setAttribute('aria-label','Show '+name+' in the Violet OS section')
    const svg=art.cloneNode(true)
    svg.querySelector('.os-drawing').innerHTML=strokes
    const label=document.createElement('h3')
    label.textContent=name.toLowerCase()
    letter(label)
    const number=document.createElement('span')
    number.innerHTML='<svg aria-hidden="true" viewBox="-4 -4 36 40" stroke-width="2.3"><path d="'+numerals[i+1]+'M25 28l1-.4"/></svg>'
    label.prepend(number)
    link.append(svg,label)
    playDrawing(svg,3450,bindStack(i,svg.querySelector('.os-drawing')))
    return link
  })
  pair.replaceChildren(...sketches,sample)
}


// Review-only controls. Each selection also has a direct URL.
function finishURL(key) {
  const url=new URL(location.href)
  url.searchParams.set('finish',key)
  url.hash='violet-os'
  return url.href
}
function compareFinishes() {
  const panel=document.createElement('div')
  panel.className='os-options'
  panel.innerHTML=`<p>Pick a sketch to see it with the timer.</p>
    <div class="os-studies"></div>
    <div class="os-controls">
      <button type="button" class="os-replay">
        <svg viewBox="0 0 30 30" aria-hidden="true"><path d="M5 11C8 -2 29 3 26 18C24 29 8 30 4 18M5 3L4 12L13 10"/></svg>Replay</button>
      <button type="button" class="os-hold">
        <svg viewBox="0 0 30 30" aria-hidden="true"><path d="M10 6L9 24M20 5L21 24"/></svg><span>Hold</span></button>
    </div>`
  section.append(panel)
  const studies=panel.querySelector('.os-studies')
  const heading=section.querySelector('.os-title')
  const lettering=heading.querySelector('svg')
  const label=heading.querySelector('.ink-label')
  const fullTitle=label.textContent
  const fullBox=lettering.getAttribute('viewBox')
  const stacked=heading.classList.contains('os-stacked')
  const links=finishes.map((finish,i)=>{
    const link=document.createElement('a')
    link.href=finishURL(finish.id)
    link.innerHTML=`<svg class="os-study" viewBox="0 0 355 173" aria-hidden="true"><g transform="rotate(-3 175 73)"></g></svg><h3>${finish.name}</h3>`
    letter(link.querySelector('h3'))
    studies.append(link)
    return {link, svg:link.querySelector('.os-study'), play:finish.art(link.querySelector('.os-study g'))}
  })
  const picker=document.createElement('div')
  picker.className='os-choices os-finisher'
  picker.setAttribute('role','group')
  picker.setAttribute('aria-label','Compile animation')
  picker.innerHTML='<button type="button" aria-label="Previous finish">'+sketchArrow+'</button><a title="See all five finishes" aria-live="polite"></a><button type="button" aria-label="Next finish">'+sketchArrow+'</button>'
  clock.closest('article').append(picker)
  const caption=picker.querySelector('a')
  let held=reduce.matches
  const hold=panel.querySelector('.os-hold')
  const replay=panel.querySelector('.os-replay')
  const setHold=()=>{
    hold.querySelector('span').textContent=held?'Play':'Hold'
    hold.querySelector('path').setAttribute('d',held?'M8 4L25 15L8 26Z':'M10 6L9 24M20 5L21 24')
  }
  function sample(ms) {
    // All the drawings pause together on a readable pose, even on a small screen.
    const time=ms<1240?ms:ms<2120?1240:ms-880
    const alpha=ease(ms,0,110)*(1-ease(ms,3010,3200))
    for(const {svg,play} of links) {
      svg.style.opacity=alpha
      play(time)
    }
    if (ms>=1240 && ms<2120) return 2120-ms
  }
  reduce.addEventListener('change',()=>{held=reduce.matches; setHold()})
  const resetGrid=playDrawing(studies,3200,sample,1090,()=>!held)
  setHold()
  hold.onclick=()=>{held=!held;setHold();resetGrid()}
  replay.onclick=()=>{held=false;setHold();resetGrid()}
  function display(key,scroll=false) {
    const all=key==='all'
    section.classList.toggle('os-finishes',all)
    if (stacked) {
      lettering.setAttribute('viewBox',all?'77 224 413 109':fullBox)
      label.textContent=all?'Violet OS':fullTitle
    }
    if (all) {
      links.forEach(({link},i)=>{link.href=finishURL(finishes[i].id)})
      resetGrid()
    } else {
      mountFinish(chosenFinish(key))
      caption.textContent=(selected+1)+' / 5  ·  '+finishes[selected].name
      caption.href=finishURL('all')
      caption.setAttribute('aria-label',finishes[selected].name+' — compare all five finishes')
      restartClock()
    }
    if (scroll) {
      const focus=all?links[selected].link:caption
      focus.focus({preventScroll:true})
      if (all) section.scrollIntoView({block:'start',behavior:'instant'})
      else clock.scrollIntoView({block:'center',behavior:'instant'})
    }
  }
  const switchLink=key=>event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||event.button!==0) return
    event.preventDefault()
    history.pushState(history.state,'',finishURL(key))
    display(key,true)
  }
  links.forEach(({link},i)=>link.addEventListener('click',switchLink(finishes[i].id)))
  caption.addEventListener('click',switchLink('all'))
  picker.querySelectorAll('button').forEach((btn,i)=>btn.addEventListener('click',()=>{
    const key=finishes[(selected+(i?1:-1)+finishes.length)%finishes.length].id
    history.replaceState(history.state,'',finishURL(key))
    display(key)
  }))
  addEventListener('popstate',()=>display(new URL(location.href).searchParams.get('finish')))
  display(endKey)
}
if (previewURL.searchParams.get('stack')==='all') gallery()
else {
  setupStack()
  if (comparingFinishes) compareFinishes()
}
