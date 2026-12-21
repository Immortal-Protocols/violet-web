const video = document.querySelector('video')
const screenButton = document.querySelector('.screen-play')
const watch = document.querySelector('.watch')
const expand = document.querySelector('.expand')
const timeline = document.querySelector('.controls input')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let auto = !reduced.matches
video.loop = auto
function navMotion(){
  for(const svg of document.querySelectorAll('header svg')){
    if (reduced.matches) svg.pauseAnimations?.()
    else svg.unpauseAnimations?.()
  }
}
navMotion()
reduced.addEventListener('change',navMotion)

function syncControls(){
  const playing = !video.paused && !video.ended
  watch.classList.toggle('playing', playing)
  watch.classList.toggle('finished', video.ended)
  const label = playing ? 'Pause the demo' : video.ended ? 'Replay the demo' : 'Play the demo'
  for (const button of [watch, screenButton]) button.setAttribute('aria-label',label)
}
function syncPosition(){
  if(!Number.isFinite(video.duration)) return
  timeline.max = video.duration
  timeline.value = video.currentTime
  timeline.setAttribute('aria-valuetext', Math.round(video.currentTime)+' seconds')
  timeline.style.setProperty('--progress', video.currentTime/video.duration*100+'%')
}
function play(){
  video.play().catch(syncControls)
}
function toggle(){
  auto=false
  if(video.paused) play()
  else video.pause()
}
for(const type of ['play','pause','ended']) video.addEventListener(type,syncControls)
for(const type of ['timeupdate','loadedmetadata','seeked']) video.addEventListener(type,syncPosition)
for(const button of [watch,screenButton]) button.addEventListener('click',toggle)
timeline.addEventListener('input',()=>{
  auto=false
  if(Number.isFinite(video.duration))video.currentTime=Number(timeline.value)
  syncPosition()
})
function fullscreenControls(){
  const full = !!document.fullscreenElement || !!video.webkitDisplayingFullscreen
  video.controls=full
  screenButton.hidden=full
}
document.addEventListener('fullscreenchange',fullscreenControls)
video.addEventListener('webkitendfullscreen',fullscreenControls)
// Embedded browsers can deny native fullscreen. Enlarge the same player in place.
const figure=video.closest('figure')
const rest=document.querySelectorAll('header, .intro, .mode-bar, .pager, .dots, .games, .mod, .details, .support, footer')
function setExpanded(active){
  figure.classList.toggle('wide',active)
  expand.setAttribute('aria-label',active?'Close expanded demo':'View demo full screen')
  for(const el of rest) el.inert=active
  if(active){
    figure.setAttribute('role','dialog')
    figure.setAttribute('aria-modal','true')
  }else{
    figure.removeAttribute('role')
    figure.removeAttribute('aria-modal')
  }
  expand.focus({preventScroll:true})
}
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && figure.classList.contains('wide'))setExpanded(false)
})
expand.addEventListener('click',async()=>{
  if(figure.classList.contains('wide'))return setExpanded(false)
  try{
    if(video.requestFullscreen && document.fullscreenEnabled) await video.requestFullscreen()
    else if(video.webkitEnterFullscreen && video.webkitSupportsFullscreen) video.webkitEnterFullscreen()
    else setExpanded(true)
  }catch{setExpanded(true)}
})
video.controls=false
screenButton.hidden=document.querySelector('.controls').hidden=false
syncPosition()
syncControls()
if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting && !figure.classList.contains('wide') && !document.fullscreenElement && !video.webkitDisplayingFullscreen){ video.pause(); return }
    if(!video.closest('[hidden]') && entry.intersectionRatio>=.3 && auto && !video.ended && !reduced.matches)play()
  },{threshold:[0,0.3]}).observe(video)
}
reduced.addEventListener('change',()=>{video.loop=!reduced.matches;if(reduced.matches && auto)video.pause()})
if(matchMedia('(max-width:600px)').matches)video.poster='west-dusk-small.jpg'
function reveal(){
  const panel=document.getElementById(location.hash.slice(1))
  if(panel instanceof HTMLDetailsElement) {
    panel.open=true
    panel.scrollIntoView({block:'start'})
  }
}
window.addEventListener('hashchange',reveal)
for (const link of document.querySelectorAll('.requirements a')) {
  link.addEventListener('click',()=>{document.querySelector(link.hash).open=true})
}
reveal()

const statusLine=document.querySelector('[role=status]')
for(const b of document.querySelectorAll('[data-copy]')){
  b.hidden=false
  let timeout
  b.addEventListener('click',async()=>{
    const node=document.getElementById(b.dataset.copy)
    const label='Copy '+b.dataset.copy
    try{
      await navigator.clipboard.writeText(node.textContent)
      b.setAttribute('aria-label','Copied')
      statusLine.textContent='Copied '+b.dataset.copy
    }catch{
      const range=document.createRange()
      range.selectNodeContents(node)
      const selection=getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      b.setAttribute('aria-label','Selected')
      statusLine.textContent='Text selected. Use Copy to save it.'
    }
    b.classList.add('done')
    clearTimeout(timeout)
    timeout=setTimeout(()=>{b.classList.remove('done');b.setAttribute('aria-label',label);statusLine.textContent=''},2300)
  })
}

// Keep the release text and verification links together if a new build ships.
async function refreshRelease(){
  const response=await fetch('https://tellviolet.com/download/mac/latest.json',{credentials:'omit'})
  if(!response.ok)return
  const m=await response.json()
  if(m.product!=='Violet Agent'||m.arch!=='arm64'||!/^\d+(\.\d+)+$/.test(m.version)||
     !/^[0-9a-f]{64}$/.test(m.sha256)||!/^\d+$/.test(m.build)||!/^\d+(\.\d+)*$/.test(m.min_macos)||
     !/^[0-9a-f]{40}$/.test(m.source_commit)||!(m.size_bytes>0)||
     m.filename!=='Violet-Agent-'+m.version+'-macos-arm64.dmg'||
     m.download_url!=='https://downloads.tellviolet.com/mac/'+m.filename||
     m.sha256_url!==m.download_url+'.sha256') return
  const fields={
    minimum:'macOS '+m.min_macos.replace(/\.0$/,'')+'+',tag:'v'+m.version,
    version:m.version+' (build '+m.build+')',requirements:'macOS '+m.min_macos+'+ · Apple Silicon (arm64)',
    size:(m.size_bytes/1048576).toFixed(1)+' MB',published:new Date(m.published_at).toISOString().slice(0,10),
    commit:m.source_commit.slice(0,12),filename:m.filename,
    checksum:m.sha256
  }
  for(const [id,value] of Object.entries(fields)) document.getElementById(id).textContent=value
  document.querySelector('#file code').textContent=m.filename
  document.getElementById('file').href=m.download_url
  document.querySelector('.stamp').setAttribute('aria-label','Download Violet Agent '+m.version+' for Mac')
}
refreshRelease().catch(()=>{}) // The server-rendered release stays available offline.
