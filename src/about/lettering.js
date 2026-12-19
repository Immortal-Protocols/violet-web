// Use the same pen alphabet as the other Violet headings.
const print={
 A:'M0 17L11 -8L21 17M5 9L17 9',
 O:'M12 -8C-1 -10 -3 16 9 17C23 20 26 -8 12 -8Z',
 x:'M1 2L14 17M15 2L3 17',
 '1':'M1 -1L10 -8L9 17M3 17L16 17',
 '8':'M9 4C-5 -3 10 -13 15 -6C22 2 0 5 1 13C2 21 18 18 17 12Q17 8 9 4',
 '9':'M16 1C15 -11 4 -12 2 -3C0 9 14 9 16 -1Q16 12 6 17',
 '%':'M21 -9L1 18M6 -8C-1 -10 -2 2 4 2C10 3 12 -8 6 -8M18 8C12 7 10 18 17 18C23 18 24 8 18 8',
 '.':'M2 16L3 17',
 '@':'M19 4C18 -4 8 -1 8 8C8 16 16 14 19 1Q15 19 25 10C34 -7 16 -16 5 -6C-5 4 0 25 21 19',
 w:'M1 1Q2 11 6 17L12 4Q14 15 18 17Q21 14 23 0',
 J:'M7 -8L22 -9 M17 -8L16 10C16 20 1 21 1 10',
 M:'M1 17L3 -9L13 9L24 -8L25 17',
 R:'M3 17L2 -8C24 -13 25 4 3 4L20 18',
 D:'M2 -8L3 17 M1 -8C27 -11 28 18 3 17',
 f:'M5 23L6 0Q7 -11 15 -7M0 5L13 4',
 T:'M0 -8L22 -9M11 -8Q9 6 10 17',
 B:'M2 -7L2 17M2 -7C21 -15 23 0 4 3C25 -2 25 19 3 17',
 P:'M2 -8L2 17 M2 -7C24 -16 27 5 3 5',
 y:'M2 2C2 21 10 21 15 3 Q18 34 2 25',
 I:'M0 -8L14 -9M7 -8L6 17M-1 17L13 17',
 S:'M18 -6C2 -15 -5 2 10 4C28 7 13 24 1 14',
 Z:'M1 -8L20 -9L0 17L20 16',
 C:'M20 -5C4 -18 -12 26 22 14',
 c:'M14 4C3 -6 -6 22 14 16',
 g:'M14 5C8 -7 -4 13 3 16Q11 20 14 2Q18 36 2 24',

 '?':'M1 -3C5 -12 22 -11 17 -3Q16 0 10 3Q7 5 8 9M7 16L7.6 17',
 '!':'M5 -8L4 9M4 16L5 17',
 F:'M3 17Q2 6 3 -8L21 -9M2 4L16 3',
 W:'M0 -8L5 17Q9 10 12 -2L16 17Q20 3 22 -9',
 V:'M1 -8Q3 3 9 18Q13 6 21 -10',
 N:'M2 17L3 -8L19 18L20 -8',
 a:'M14 4Q8 -2 3 6C-3 16 9 23 13 7L14 2L15 17',
 b:'M2 -9L1 17 M2 8C17 -11 23 19 3 17',
 d:'M14 3C1 -4 -5 20 6 17Q14 16 15 -9L14 17',
 e:'M2 9L15 7C15 -3 2 -1 2 9C1 16 7 21 16 14',
 h:'M2 -10L2 17Q4 1 11 2Q16 1 15 17',
 i:'M4 2L3 17M4 -5L5 -6',
 k:'M2 -8L2 18M14 1L3 10L15 17',
 l:'M3 -10Q1 12 4 17',
 m:'M1 2L2 17Q3 1 9 2Q13 2 12 17Q13 1 19 1Q24 1 23 17',
 n:'M1 1L2 17Q3 2 10 2Q16 1 15 17',
 o:'M8 1C-2 1 -2 18 8 17C19 17 18 0 7 1',
 p:'M2 2L2 27 M2 6C14 -6 23 14 8 16L2 15',
 r:'M2 2L2 17Q3 1 13 1',
 s:'M13 3C5 -3 -2 5 5 8C23 13 9 21 1 15',
 t:'M5 -6Q4 16 7 17L12 16M0 3L12 3',
 u:'M1 1Q-2 26 10 15Q15 11 14 2L15 17',
 v:'M0 1L7 17L15 0',
 L:'M3 -8L2 16L18 15',
 Y:'M1 -8Q6 -1 11 4L22 -9M11 4L10 17',
 z:'M1 2L15 1L1 17L16 16',
}
// Keep the same letter height across names, including the descender in Spaun.
const widths = {'.':6,'%':26,'@':32,I:18,m:27,w:26,M:29,l:9,i:9,t:16,f:16,' ':11,'!':9}
export function letter(node) {
  const phrase = node.textContent
  if ([...phrase].some(c => c !== ' ' && !Object.hasOwn(print, c))) return
  const heading = node.id === 'about-title'
  let x = 4
  const strokes = [...phrase].map((c,i)=>{
    const start = x
    x += widths[c] ?? (/[A-Z]/.test(c) ? 25 : 20)
    if (c === ' ') return ''
    const angle = 2.3*Math.sin(3.75*i)
    const baseline = 29+Math.sin(5.5*i)*.6
    return '<path transform="translate('+start+' '+baseline+') skewX(-7) rotate('+angle+')" d="'+print[c]+'"/>'
  }).join('')
  const flourish = heading ? '<path class="flourish" pathLength="1" d="M'+(x-133)+' 55 Q'+(x-74)+' 49 '+(x-15)+' 54 Q'+(x-48)+' 52 '+(x-101)+' 58"/>' : ''
  const label = document.createElement('span')
  label.className = 'ink-label'
  label.textContent = phrase
  node.innerHTML = '<svg aria-hidden="true" viewBox="0 14 '+(x+3)+' 42" style="width:'+((x+3)/30)+'em">'+strokes+flourish+'</svg>'
  node.prepend(label)
}
