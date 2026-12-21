"use strict"
// This browser preview runs the site's bundled apps. Requests never leave the page.
const $=s=>document.querySelector(s)
const requestedDemo=new URLSearchParams(location.search).get('demo')
const demo=['sketch','synth','apps'].includes(requestedDemo)?requestedDemo:null
if(demo)document.documentElement.classList.add('demo','demo-'+demo)
const paths={
 more:'M5 12h.5m6.5 0h.5m6.5 0h.5',history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2',
 copy:'M8 7h12v14H8zM4 17h-1V3h12v1',
 code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',download:'M12 3v13m-6-6 6 6 6-6M3 16v5h18v-5',
 new:'M12 5H5q-2 0-2 2v12q0 2 2 2h12q2 0 2-2v-7 M10 11 19 2l3 3-9 9-4 1z',
 apps:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 games:'M5 7q-4 2-4 10c0 3 3 4 5 1l2-2h8l2 2c2 3 5 2 5-1q0-8-4-10Q12 5 5 7z M5 11h4m-2-2v4m9-1h.5m1.5-2h.5',
 settings:'M4 5h5m4 0h7M4 12h10m4 0h2M4 19h3m4 0h9 M9 5a2 2 0 1 1 4 0 2 2 0 1 1-4 0M14 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0M7 19a2 2 0 1 1 4 0 2 2 0 1 1-4 0',
 side:'M2 6q0-2 2-2h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2z M9 4v16 M5 8h1m-1 4h1',
 phone:'M6 4q0-2 2-2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2z M10 5h4m-3 14h2',
 home:'M2 11 12 3l10 8M5 9v11h5v-6h4v6h5V9',plus:'M4 12h16M12 4v16',send:'M5 11l7-7 7 7m-7-7v16',
 x:'M5 5l14 14M5 19 19 5',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',down:'M6 9l6 6 6-6',
 mod:'M6 8v8m1-4q11 1 11-5M3 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 19a3 3 0 1 0 6 0 3 3 0 1 0-6 0M15 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 complete:'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0 M8.5 12l2.5 2.5 4.5-5',
 check:'M4 11l6 6L20 6',waiting:'M5 12a7 7 0 1 1 14 0 7 7 0 1 1-14 0',busy:'M7 12a5 5 0 1 1 10 0 5 5 0 1 1-10 0',
 build:'M3 18 14 7l3 3L6 21z M10 5l3-3 9 9-3 3z',
 max:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',music:'M9 18V6L20 3v12M9 18a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M20 15a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0',
 audio:'M4 10v4M8 5v14M12 3v18M16 7v10M20 10v4',repeat:'M5 7a9 9 0 1 1-1 8M5 2v6h6',
 preview:'M2 5h20v14H2z M10 9v6l5-3z'
}
const svg=name=>name?'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>':''
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(action,label,image='',cls='')=>'<button type="button" data-action="'+action+'" class="'+cls+'">'+svg(image)+esc(label)+'</button>'
const icon=(action,label,image)=>'<button type="button" class="icon" aria-label="'+label+'" title="'+label+'" data-action="'+action+'">'+svg(image)+'</button>'
const list=[
 ['focus','Focus','A focus timer with breaks.','Build a 25 minute focus timer with 5 minute breaks.'],
 ['notes','Notes','Write and search your notes.','Make a notes app with a note called Weekend plans.'],
 ['calculator','Calculator','Calculate with the keyboard or touch.','Build a calculator that rounds to 2 decimals.'],
 ['sketch','Sketch','Draw with pens and watercolors.','Build a sketchbook with pens and watercolors.'],
 ['synth','Synth','Play a synthesizer.','Make me a synthesizer with a keyboard.'],
 ['pluck','Pluck','Interactive ukulele lessons','Build an app to practice the ukulele.'],
 ['watercolor','Watercolor','Paint with watercolors.','Make a watercolor app.'],
 ['inkwater','Ink & Water','Watch ink spread in water.','Let me draw with ink and water.'],
 ['typewriter','Typewriter','Write on a typewriter.','Make a typewriter for writing notes.'],
 ['arrakis','Arrakis'],['madmax','MAD MAX'],['dead-air','Dead Air'],['mulholland','Mulholland Drive'],
 ['sunslip','Sunslip'],['roadkill','Roadkill'],['night-shift','Night Shift'],['dead-west','Dead West'],
 ['meld','Meld'],['hypernova','Hypernova'],['sandwake','Sandwake'],['chess','Chess']
]
const mods={
 focus:['studio:focus','Change it to 45 minutes with a 10 minute break.'],
 calculator:['studio:calculator','Make the equals key orange.'],
 notes:['studio:notes','Use larger text.'],
 sketch:['host:sketch','Draw the tools like pencil sketches.'],synth:['host:synth','Give my synth a hand-drawn interface.'],
 arrakis:['arrakis-ink','Draw the desert in ink.'],'dead-air':['deadair-blue','Light the corridors in blue.'],
 mulholland:['mulholland-dunes','Move the chase to the dunes.'],'night-shift':['nightshift-ink','Give the rooms an ink finish.'],
 chess:['midnight-chess','Make a midnight chess set.']
}
const editions={pluck:'host:pluck',inkwater:'host:inkwater',watercolor:'host:watercolor',hypernova:'host:hypernova','dead-air':'deadair',
 'night-shift':'nightshift','dead-west':'host:highmoon',roadkill:'hop',meld:'host:meld'}
const catalog=list.map(([id,title,info,prompt])=>({id,title,game:!info,info:info||'',prompt:prompt||'Build a game like '+title+'.',
 img:studio.supports(id)||id==='pluck'?'art/'+id+'.jpg':info?'art/'+id+'.webp':'../games/'+id+'.webp',base:editions[id]||id,mod:mods[id]?.[0],request:mods[id]?.[1]}))
const item=id=>catalog.find(a=>a.id===id)
const side=$('nav'),body=$('#content'),bar=$('#bar'),pane=$('aside'),win=$('#window'),screenBox=$('#screen'),sheet=$('#sheet')
const mobile=matchMedia('(max-width:560px)'), drawer=matchMedia('(max-width:930px)'),calm=matchMedia('(prefers-reduced-motion:reduce)')
const systemDark=matchMedia('(prefers-color-scheme:dark)')
const state=message=>$('#announce').textContent=message
const macGames={madmax:'madmax',mulholland:'drive-mac',roadkill:'hop'}
const builtIn=new Set(['calculator','notes','meld','chess','hypernova','inkwater','watercolor'])
const maker=a=>builtIn.has(a.id)?'Built in':a.id==='pluck'?'wonderdawg':a.id==='focus'?'Violet':'Leanderlorenzo'
const jobs=[], installed=new Set(['pluck','sketch','synth',...builtIn])
const projects=()=>jobs.filter(j=>j.step===4)
let route='new', active=null, editing=null, draft='', note='', sequence=0
let phone='pluck', shown=!mobile.matches, visible=true, wide=false, sideOpen=!drawer.matches, alt=false
let project=null
const mark=busy=>'<canvas width="224" height="224" class="orb '+(busy?'working':'')+'" aria-hidden="true"></canvas>'
const chip=(action,label)=>button(action,label,'','quiet')
const byKey=key=>jobs.find(j=>j.key===Number(key))

function nav(){
 const overlay=drawer.matches&&sideOpen
 side.hidden=!sideOpen
 $('#shade').hidden=!overlay
 $('main').inert=overlay||wide
 pane.inert=overlay
 const builds=projects()
 const recent=jobs.slice(0,3).map(job=>'<button data-action="job:'+job.key+'" class="project '+(active===job?'on':'')+'"><strong>'+esc(job.title)+'</strong><small>'+(job.step===4?'Installed in Preview':'Building the app')+'</small></button>').join('')
 const history=jobs.map(job=>'<div class="chat-row '+(job===active?'on':'')+'"><button class="chat-link" data-action="job:'+job.key+'"><span>'+esc(job.chatTitle||job.text)+'</span><small>'+esc(job.title)+'</small></button>'+icon('manage:'+job.key,'Manage '+job.title,'more')+'</div>').join('')
 side.innerHTML='<div class="side-top">'+icon('sidebar','Hide sidebar','side')+'</div>'+
   button('new','New chat','new',route==='new'&&!editing?'on':'')+
   '<button data-action="apps" class="'+(['apps','your','mods'].includes(route)?'on':'')+'">'+svg('apps')+'Apps'+(builds.length?'<span>'+builds.length+'</span>':'')+'</button>'+
   button('games','Games','games',route==='games'?'on':'')+
   '<div class="history">'+recent+(jobs.length?'<small>Chats</small>'+history:'')+'</div>'+
   button('violet','Violet','phone')+button('settings','Settings','settings',route==='settings'?'on':'')
 const mode=shown&&!mobile.matches?'Hide Preview':'Show Preview'
 bar.innerHTML='<div class="line">'+(sideOpen?'':icon('sidebar','Show sidebar','side')+(demo?'':icon('new','New chat','new')))+'</div>'+
  '<strong>'+(route==='new'||route==='job'?'Violet Mac app':'')+'</strong>'+icon('phone',mode,'phone')
}

function closeSheet(){if(sheet.open)sheet.close()}
function popup(html){
 sheet.innerHTML='<div class="sheet-close">'+icon('dismiss','Close','x')+'</div>'+html
 if(!sheet.open)sheet.showModal()
 sheet.scrollTop=0
}
function go(dest,id){
 closeSheet()
 active=editing=null
 if(drawer.matches)sideOpen=false
 draft=note=''
 wide=false
 route=dest
 shown=false
 if(dest==='new'){shown=!mobile.matches;phone='pluck';alt=false;project=null}
 if(dest==='job'){
   active=byKey(id)
   if(!active){route='new'}else{
     phone=active.app.id;project=active;alt=active.mod;shown=active.step===4&&!mobile.matches
   }
 }
 render()
}
function composer(){
 const label=demo&&!editing?'':editing?'What would you like to change?':active?'Tell your agent what to change…':'Try “Build a 20 minute timer”'
 return '<form class="composer"><textarea rows="2" maxlength="280" aria-label="Sample prompt" placeholder="'+label+'">'+esc(draft)+'</textarea>'+
 '<div class="tools">'+icon('samples','Choose a sample','plus')+'<button type="button" data-action="about" class="provider">Violet '+svg('down')+'</button>'+
 '<button class="icon send" aria-label="'+(draft.trim()?'Send example':'Choose an example')+'">'+svg(draft.trim()?'send':'audio')+'</button></div></form>'+
 (note?'<p class="alert" role="status">'+esc(note)+'</p>':'')
}
function samples(){
 const choices=catalog.filter(a=>!a.game).map(a=>'<button data-action="fill:'+a.id+'"><img src="'+a.img+'" alt=""><span>'+esc(a.prompt)+'</span>'+svg('next')+'</button>').join('')
 popup('<h2 id="sheet-title">Build an app</h2><p>Choose a starting point. You can edit the request before sending.</p><div class="options examples">'+choices+'</div>')
}
const suggestion=a=>'<button class="suggestion" data-action="use:'+a.id+'">'+esc(a.request)+svg('send')+'</button>'
function start(){
 if(editing)return '<div class="thread conversation"><div class="bubble">Mod '+editing.title+'</div><div class="agent">'+mark(false)+'Violet</div><p>What would you like to change in '+editing.title+'?</p><div class="bottom">'+suggestion(editing)+composer()+'</div></div>'
 return '<section class="start">'+mark(false)+'<h1>What should we build?</h1>'+composer()+
 '<div class="choices">'+button('samples','Build an app','build','quiet')+button('mods','Mod an app','mod','quiet')+'</div>'+
 (side.hidden&&!demo?'<div class="choices secondary">'+button('apps','Apps','apps')+button('games','Games','games')+'</div>':'')+'</section>'
}
function presentPrompt(a,mod){
 closeSheet()
 active=null; note=''; route='new';wide=false
 editing=mod?a:null
 draft=mod?'':a.prompt
 phone=a.id;alt=false;project=null;shown=!mobile.matches
 if(drawer.matches)sideOpen=false
 render()
 if(!mobile.matches&&!mod)focusText()
 state(mod?'Choose a change for '+a.title:'Sample prompt ready. Press Send example.')
}
function focusText(){
 const input=$('textarea')
 if(!input)return
 input.focus({preventScroll:true})
 input.setSelectionRange(draft.length,draft.length)
}
function respond(){
 const value=draft.trim()
 const context=editing||active?.app
 if(!value){
   if(active?.versions){showChanges();return}
   if(context?.mod){useChange(context);return}
   samples();return
 }
 const query=value.toLowerCase()
 if(active?.versions&&/^(undo|previous version|go back)[.!]?$/.test(query)){
   if(active.position>0)changeVersion(active.position-1)
   else promptHelp('This is the first version.')
   return
 }
 if(active?.versions&&/^(redo|next version)[.!]?$/.test(query)){
   if(active.position<active.versions.length-1)changeVersion(active.position+1)
   else promptHelp('This is the latest version.')
   return
 }
 if(/^(show |browse |open )?(apps|games|settings|your apps|my apps)[.!]?$/.test(query)){
   go(/your|my/.test(query)?'your':query.includes('apps')?'apps':query.includes('games')?'games':'settings')
   return
 }
 const exact=catalog.find(a=>a.prompt===value||a.request===value)
 if(exact&&!studio.supports(exact.id)){begin(exact,exact.request===value);return}
 const local=studio.identify(query)
 const found=catalog.find(a=>query.includes(a.title.toLowerCase()))||
    item([[/ukulele|guitar/,'pluck'],[/synth|piano|music|keyboard/,'synth'],[/watercolou?r/,'watercolor'],[/sketch|draw|paint/,'sketch'],[/writ/,'typewriter'],[/chess/,'chess']].find(([r])=>r.test(query))?.[1])
 const contextApp=!found&&context&&studio.supports(context.id)?context:null
 const target=exact||(local?item(local):contextApp)
 if(target&&!/^(open|play|launch|show)\b/.test(query)){
   buildFromPrompt(value,target)
   return
 }
 const a=local?item(local):found||context
 if(!a){
   promptHelp('This preview runs sample projects. Choose one to try, or download Violet for Mac for your own request.')
   return
 }
 if(/^(open|play|launch|show)\b/.test(query)){
   if(active?.app===a)openPhone(a.id,active.mod,true,active)
   else if(macGames[a.id]&&!installed.has(a.id))playMac(a)
   else openPhone(a.id,false,true)
   return
 }
 const wantsMod=!!editing||(!found&&!!active)||/\bmod\b|change|hand.dra|midnight|in ink/.test(query)
 if(wantsMod&&!a.mod){promptHelp('Select Mod an app to see the available examples.');return}
 if(a.game&&!wantsMod){details(a);return}
 const text=wantsMod?a.request:a.prompt
 popup('<h2 id="sheet-title">'+a.title+'</h2><p>Try this sample in Preview.</p><div class="options">'+button((wantsMod?'use:':'fill:')+a.id,text,'send')+'</div>')
}
function promptHelp(message){
 note=message
 render()
 $('.alert')?.scrollIntoView({block:'nearest'})
}
function useChange(a){
 if(editing!==a)presentPrompt(a,true)
 closeSheet()
 draft=a.request;note=''
 render();if(!mobile.matches)focusText()
}
function plan(){
 const n=active.step
 return '<div class="row"><strong>Plan</strong><small>'+(n===4?'4 of 4 complete':'Step '+(n+1)+' of 4')+'</small></div>'+
 ['Review the request','Write the app','Build and check the app','Install the app'].map((s,i)=>'<div class="line '+(i<n?'done':i===n?'current':'')+'">'+svg(i<n?'check':i===n?'busy':'waiting')+s+'</div>').join('')
}
const activities=['Reviewing the request','Writing the app','Building the app','Installing the app','Installed in Preview']
function thread(){
 const a=active.app, busy=active.step<4
 const edition=active.mod?a.mod:a.base
 const source=edition.startsWith('host:')?'violet-apps':edition
 const demoJob=active.guided
 const badge=busy?mark(true):svg('complete')
 const showSource=!busy||demoJob
 const sourceBlock=showSource?'<details class="source"><summary>'+svg('code')+'Code'+svg('down')+'</summary>'+sourcePanel(source)+'</details>':''
 const elapsed=demoJob?'<small class="elapsed">'+active.step+'s</small>':''
 const details='<details class="receipt"><summary>Details</summary><div class="row"><span>Preview</span><span>'+esc(active.title)+'</span></div><div class="row"><span>Original</span><span>'+a.title+'</span></div><div class="row"><span>By</span><span>'+maker(a)+'</span></div></details>'
 const action=busy
   ? (demoJob?button('view','Show Preview','preview','primary'):'')+button('stop','Stop','','quiet')
   : button('view','Open in Preview','preview','primary')+
     (demoJob||active.versions?button('changes','More','more'):active.mod?button('compare',alt&&phone===a.id?'Show original':'Show mod','mod'):a.mod?button('mod:'+a.id,'Mod','mod'):'')+
     (demoJob||active.versions?'':button('your','Your apps','apps'))
 const follow=!busy&&active.versions?'<div class="follow">'+studio.suggestions(a.id,revision(active).options).map((q,i)=>button('suggest:'+i,q)).join('')+'</div>':''
 return '<div class="thread"><div class="bubble">'+esc(active.text)+'</div><div class="agent">'+badge+'<span>'+activities[active.step]+'</span></div>'+
 '<div class="row"><h2>'+esc(active.title)+'</h2>'+elapsed+'</div><div class="plan">'+plan()+'</div>'+
 (busy?'':versionStrip())+sourceBlock+(busy||demoJob?'':details)+
 '<div class="actions">'+action+'</div>'+(!busy||demoJob?'<div class="bottom">'+follow+composer()+'</div>':'')+'</div>'
}

function actions(a){
 const direct=macGames[a.id]&&!installed.has(a.id)
 const action=direct?'Play on Mac':!installed.has(a.id)?'Get':a.game?'Play':'Open'
 return '<div class="actions">'+button((direct?'play:':'open:')+a.id,action,'','quiet')+(a.mod?chip('mod:'+a.id,'Mod'):'')+'</div>'
}
function card(a,job=null){
 const projectAction=job?'job:'+job.key:'detail:'+a.id
 const pick=route==='mods',action=pick?'mod:'+a.id:projectAction
 const title=job?job.title:a.title
 const poster=job?.mod&&!studio.supports(a.id)?'art/'+a.id+'-mod.webp':a.img
 return '<article class="card"><button class="poster" data-action="'+action+'" aria-label="'+esc(title)+'">'+
 '<img alt="" src="'+poster+'"><strong>'+esc(title)+'</strong><small>'+(job?'Made by you':maker(a))+'</small></button>'+
 (pick?chip(action,'Mod'):job?'<div class="actions">'+chip('reopen:'+job.key,'Open')+chip(projectAction,'Chat')+'</div>':actions(a))+'</article>'
}
function browse(){
 const games=route==='games', pick=route==='mods', own=route==='your'
 const entries=catalog.filter(a=>pick?a.mod:a.game===games)
 // AppDirectory.listing puts shared projects before built-in apps.
 if(!pick&&!games)entries.sort((a,b)=>Number(builtIn.has(a.id))-Number(builtIn.has(b.id)))
 const feat=item(games?'arrakis':'pluck')
 const mine=projects()
 // VioletAppArtwork.swift, Pluck drawn in the app's 128-point coordinate space.
 const mark=games?'<img alt="" src="'+feat.img+'">':'<svg class="pluck" viewBox="0 0 128 128" aria-hidden="true"><path d="M43 36v58m14-58v58m14-58v58m14-58v58" stroke-width="4.5"/><path d="M40 34h48" stroke-width="7"/><circle cx="57" cy="56" r="8"/><circle cx="85" cy="76" r="8"/></svg>'
 const featured='<section class="featured"><div class="feature-copy"><small>Featured</small><button class="feature-title" data-action="detail:'+feat.id+'">'+
  mark+'<h2>'+feat.title+'</h2></button><p>'+feat.info+'</p>'+actions(feat)+'</div>'+
 '<button class="art" data-action="detail:'+feat.id+'" aria-label="View '+feat.title+'"><img src="'+feat.img+'" alt="">'+(games?'<img src="art/arrakis-2.jpg" alt="">':'')+'</button></section>'
 const your=(own||route==='apps'&&mine.length)?'<div class="row"><h3>Your apps</h3>'+(mine.length>4&&!own?button('your','Show all','next'):'')+'</div>'+
 (mine.length?'<div class="grid">'+mine.slice(0,own?mine.length:4).map(job=>card(job.app,job)).join('')+'</div>':
 '<div class="empty"><p>Apps you build or mod in this preview appear here.</p>'+chip('new','New chat')+'</div>'):''
 return '<section class="section"><div class="row"><h1>'+(pick?'Mod an app':games?'Games':'Apps')+'</h1>'+
 (games||pick?'':'<div class="filter">'+button('apps','All apps','',own?'':'on')+button('your','Your apps','',own?'on':'')+'</div>')+'</div>'+
 (pick?button('new','New chat','back','back'):own?'':featured)+your+
 (own?'':(pick?'':games?'<h3>All games</h3>':'<h3>From everyone</h3>')+'<div class="grid">'+entries.filter(a=>pick||a!==feat).map(a=>card(a)).join('')+'</div>')+'</section>'
}
function details(a){
 popup('<div class="album"><div><h2 id="sheet-title">'+a.title+'</h2><small>'+maker(a)+'</small></div>'+actions(a)+'</div>'+
 '<img class="detail-art" src="'+(a.game?'../games/'+a.id+'-1.jpg':a.img)+'" alt="'+a.title+' screenshot">'+(a.info?'<p>'+a.info+'</p>':''))
}
function playMac(a){
 closeSheet()
 project=null;shown=false;wide=false
 nav();emulator()
 $('#player-title').textContent=a.title
 const frame=document.createElement('iframe')
 frame.title=a.title+' · Mac edition'
 frame.setAttribute('sandbox','allow-scripts')
 frame.src='../demos/'+macGames[a.id]+'.html'
 $('#player-body').replaceChildren(frame)
 $('#player').showModal()
 frame.focus()
}
$('#player').addEventListener('close',()=>$('#player-body').replaceChildren())
const pref={ground:'aluminium',appearance:'Dark',key:'Black',section:'Look'}
function applyLook(){
 const dark=pref.appearance==='Dark'||pref.appearance==='As the Mac is'&&systemDark.matches
 const html=document.documentElement,colors=grounds[pref.ground],offset=dark?1:0
 html.classList.toggle('light',!dark)
 const vars=['--bg','--tile','--side-color','--ink']
 for(let i=0;i<vars.length;i++){
   if(colors)html.style.setProperty(vars[i],colors[i*2+offset])
   else html.style.removeProperty(vars[i])
 }
 html.style.setProperty('--key',colors?(dark?colors[7]:colors[8]):(dark?'#fff':'#000'))
 html.style.setProperty('--tone',({Red:'#b8291f',Orange:'#ec5b24'})[pref.key]||'var(--key)')
 ring.refresh()
}
const radio=(kind,names)=>'<div class="segments">'+names.map(name=>'<button data-action="'+kind+':'+name+'" aria-pressed="'+(pref[kind]===name)+'">'+name+'</button>').join('')+'</div>'
function prefs(){
 const name=pref.ground[0].toUpperCase()+pref.ground.slice(1)
 const swatches=['aluminium',...Object.keys(grounds)].map(id=>'<button aria-label="'+id+'" title="'+id+'" aria-pressed="'+(pref.ground===id)+'" data-action="ground:'+id+'" style="--paint:'+(grounds[id]?.[0]||'#f7f7f7')+'"></button>').join('')
 return '<section class="settings"><div class="settings-menu"><h3>Settings</h3>'+
 ['Look','Models','Updates'].map(key=>button('setting:'+key,key,'',key===pref.section?'on':'')).join('')+
 '</div><div class="settings-body"><h1>'+pref.section+'</h1>'+
 (pref.section==='Look'?'<div class="look"><div class="stage"><div class="bubble">Will it rain today?</div><div class="agent">'+mark(false)+'Violet</div><p>Light rain around four.</p>'+
 '<div class="mock-input">Tell Violet <i>'+svg('audio')+'</i></div></div>'+
 '<div class="choices-look"><div class="row"><h3>Ground color</h3><small>'+name+'</small></div><div class="swatches">'+swatches+'</div>'+
 '<h3>Appearance</h3>'+radio('appearance',['As the Mac is','Light','Dark'])+'<h3>Talk key</h3>'+radio('key',['Black','Red','Orange'])+'</div></div>':
 pref.section==='Models'?'<div class="prefs"><h3>Violet</h3><p>This preview uses local examples. Download Violet for Mac to connect a model and build from any prompt.</p></div>':
 '<div class="prefs"><h3>Violet Agent</h3><p>Version 1.4.12 (31)</p><a href="https://tellviolet.com/download/mac" target="_blank" rel="noopener">Download for Mac</a></div>')+
 '<button class="reset" data-action="reset">Reset browser preview</button></div></section>'
}
function render(){
 nav()
 body.innerHTML=route==='new'?start():route==='settings'?prefs():route==='job'?thread():browse()
 body.scrollTop=0
 if(active?.versions&&active.step===4){
   $('.source code').textContent=currentSource()
   const overflow=body.scrollHeight-body.clientHeight
   if(overflow>96)body.scrollTop=Math.max(0,overflow-135)
 }
 emulator()
 ring.refresh()
}
// Keep the two Sketch canvases mounted. Detaching a frame discards its
// drawing and undo stack. Other apps, especially games, must stop on exit.
const currentFrame=()=>screenBox.querySelector('iframe:not([hidden])')
function releaseScreen(){
 screenBox.querySelector('.launcher,.unavailable')?.remove()
 const frame=currentFrame()
 if(frame?.dataset.sketch){
   frame.hidden=true
   frame.contentWindow.postMessage({cueVisible:false},'*')
 }else frame?.remove()
 running=''
}
const appFiles=new Set(['pluck','inkwater','watercolor','hypernova'])
let running=''
const resize=()=>screenBox.style.setProperty('--ratio',screenBox.getBoundingClientRect().width/360)
new ResizeObserver(resize).observe(screenBox)
function emulator(){
 pane.hidden=!shown
 win.classList.toggle('max',shown&&wide)
 if(!shown||!visible){
  // Keep a drawing intact if the visitor scrolls down to the gallery.
  if(!visible&&shown&&['host:watercolor','host:inkwater'].includes(running)){
    currentFrame()?.contentWindow.postMessage({cueVisible:false},'*')
    return
  }
  if(running)releaseScreen()
  return
 }
 const a=item(phone)
 // A follow-up is still showing the previous app while its plan runs.
 const loaded=project?.step<4?{...project,position:project.previous}:project
 const version=a&&studio.supports(a.id)?runtimeKey(a,loaded):a&&alt&&a.mod?a.mod:a?.base
 const title=project?.title||(a?a.title+(alt?' Mod':''):'Home')
 const subtitle=demo&&(route==='new'||active?.guided&&active.step<4)?'On this Mac':title
 $('#emulator-bar').innerHTML='<div>Violet Emulator<small>'+esc(subtitle)+'</small></div>'+
 (mobile.matches?icon('close','Back to Violet','x'):icon('size',wide?'Restore split view':'Enlarge emulator',wide?'side':'max'))
 $('#emulator-tools').innerHTML=button('home','Home','home')+(a&&studio.supports(a.id)&&project?button('back-chat','Chat','new'):a?.mod?button('toggle',alt?'Original':'Mod','mod'):a?button('reload','Restart','repeat'):button('apps','Apps','apps'))
 if(!a&&running==='home')releaseScreen()
 if(running===(version||'home')){
   const frame=currentFrame()
   if(frame){frame.title=title;frame.contentWindow.postMessage({cueVisible:true},'*')}
   return
 }
 releaseScreen()
 running=version||'home'
 resize()
 if(!a){
  screenBox.insertAdjacentHTML('beforeend',homeScreen())
  return
 }
 const drawing=version==='sketch'||version==='host:sketch'
 const saved=drawing&&screenBox.querySelector('iframe[data-sketch="'+version+'"]')
 if(saved){
   saved.hidden=false
   saved.title=title
   saved.contentWindow.postMessage({cueVisible:true},'*')
   return
 }
 const frame=document.createElement('iframe')
 if(drawing)frame.dataset.sketch=version
 frame.title=title
 frame.setAttribute('sandbox','allow-scripts')
 if(studio.supports(a.id)){
  frame.srcdoc=studio.source(a,revision(loaded)?.options,appState.get(version))
 }else if(version.startsWith('host:')){
  frame.onload=()=>frame.contentWindow?.postMessage({sample:version.slice(5),neighbors:[],cueVisible:true},'*')
  frame.src='../demos/violet-apps.html'
 }else{
   const illustrate=version==='sketch'&&project?.guided
   frame.src='../demos/'+version+'.html'+(illustrate?'?walkthrough':'')
 }
 screenBox.append(frame)
}
window.addEventListener('message',async event=>{
 if(event.source===parent&&event.origin===location.origin&&typeof event.data?.visible==='boolean'){
  visible=event.data.visible&&!document.hidden
  if(!visible && $('#player').open)$('#player').close()
  emulator()
  ring.refresh()
  return
 }
 const {type,id,kind}=event.data||{}
 if(type==='studio-save'&&running.startsWith('studio:')&&event.source===currentFrame()?.contentWindow){
   appState.set(running,event.data.data)
   remember()
   return
 }
 if(event.source!==currentFrame()?.contentWindow||!event.ports[0])return
 let file
 if(type==='west-file'&&running==='host:highmoon'&&['game','audio'].includes(kind))
   file=kind==='game'?'dead-west.json':'dead-west.mp3'
 else if(type==='native-gallery-file'&&appFiles.has(id)&&running==='host:'+id)
   file=id+'-pen.wasm'
 else return
 const port=event.ports[0]
 try{
   const response=await fetch('../demos/native/'+file)
   if(!response.ok||response.headers.get('content-type')?.includes('text/html'))throw Error()
   const buf=await response.arrayBuffer()
   port.postMessage(buf,[buf])
 }catch{
   port.postMessage(null)
   if(event.source!==currentFrame()?.contentWindow)return
   state('Unable to load this example.')
   currentFrame().remove()
   screenBox.insertAdjacentHTML('beforeend','<div class="unavailable">This app couldn’t load.'+button('reload','Try again','repeat','quiet')+'</div>')
 }
})
function openPhone(id,mod=false,full=false,job=null){
 phone=id;alt=!!mod;shown=true;wide=full&&!mobile.matches;project=job
 if(id&&!installed.has(id)){installed.add(id);remember()}
 nav();emulator()
}
function hidePhone(){
 wide=shown=false
 nav();emulator();ring.refresh()
}
function toggleNav(){
 sideOpen=!sideOpen
 nav()
 if(route==='new')render()
 if(sideOpen)side.querySelector('button').focus({preventScroll:true})
 else bar.querySelector('button').focus({preventScroll:true})
}
function act(action,target){
 const [key,id]=action.split(':')
 switch(key){
  case 'stop':stopBuild(active);break
  case 'manage':chatMenu(byKey(id));break
  case 'delete':popup('<h2 id="sheet-title">Delete this chat?</h2><p>This also removes its preview and earlier versions from this tab.</p><div class="options">'+chip('dismiss','Cancel')+button('confirm-delete:'+id,'Delete chat','','danger')+'</div>');break
  case 'confirm-delete':deleteChat(byKey(id));break
  case 'versions':historyView();break
  case 'revision':changeVersion(Number(id));break
  case 'changes':showChanges();break
  case 'suggest':{
   closeSheet()
   draft=studio.suggestions(active.app.id,revision(active).options)[Number(id)]
   note=''
   render();focusText()
   break
  }
  case 'copy-code':copySource(target);break
  case 'save-code':downloadSource();break
  case 'back-chat':{
    const key=project.key
    go('job',key)
    focusText()
    break
  }
  case 'sidebar':toggleNav();break
  case 'phone':if(shown)hidePhone();else openPhone(phone,alt,false,project);break
  case 'violet':sideOpen=!drawer.matches&&sideOpen;openPhone(phone,alt,true,project);break
  case 'size':wide=!wide;nav();emulator();ring.refresh();break
  case 'close':hidePhone();break
  case 'home':openPhone('',false,wide);break
  case 'detail':details(item(id));break
  case 'dismiss':closeSheet();break
  case 'open':{
   closeSheet()
   const y=body.scrollTop
   openPhone(id,false,wide)
   if(['apps','games'].includes(route)){
     render()
     body.scrollTop=y
   }
   break
  }
  case 'play':playMac(item(id));break
  case 'stop-game':$('#player').close();break
  case 'reopen':{
   const job=byKey(id)
   if(job)openPhone(job.app.id,job.mod,true,job)
   break
  }
  case 'view':
   if(active.step<4)openPhone(phone,alt,true,project)
   else openPhone(active.app.id,active.mod,true,active)
   break
  case 'toggle':{
   const copy=projects().find(j=>j.mod&&j.app.id===phone)
   if(!alt&&!copy){presentPrompt(item(phone),true);break}
   openPhone(phone,!alt,wide,alt?null:copy)
   if(route==='job'&&active.mod)render()
   break
  }
  case 'compare':{
   closeSheet()
   const next=phone!==active.app.id||!alt
   openPhone(active.app.id,next,false,next?active:null);render()
   break
  }
  case 'reload':releaseScreen();emulator();break
  case 'mod':presentPrompt(item(id),true);break
  case 'samples':samples();break
  case 'use':useChange(item(id));break
  case 'fill':presentPrompt(item(id),false);break
  case 'about':popup('<h2 id="sheet-title">Violet</h2><p>Focus, Notes and Calculator accept follow-up changes. Other apps use preset examples. Builds stay in this tab.</p><div class="options">'+button('samples','Build an app','build')+button('mods','Mod an app','mod')+button('settings','Settings','settings')+'</div>');break
  case 'setting':pref.section=id;render();break
  case 'appearance':case 'ground':case 'key':{
    pref[key]=id;remember()
    const y=body.scrollTop
    render();applyLook()
    body.scrollTop=y
    body.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true})
    break
  }
  case 'reset':popup('<h2 id="sheet-title">Reset browser preview?</h2><p>This clears the sample chats, copies and appearance choices in this tab.</p><div class="options">'+chip('clear','Reset')+chip('dismiss','Cancel')+'</div>');break
  case 'clear':
   for(const timer of timers.values())clearInterval(timer)
   timers.clear()
   appState.clear()
   sequence=0
   screenBox.replaceChildren()
   jobs.length=0
   installed.clear();['pluck','sketch','synth',...builtIn].forEach(id=>installed.add(id))
   running=''
   Object.assign(pref,{ground:'aluminium',appearance:'Dark',key:'Black',section:'Look'})
   go('new');applyLook();remember();break
  default:go(key,id)
 }
}
document.addEventListener('click',event=>{
 const target=event.target.closest('[data-action]')
 if(target)act(target.dataset.action,target)
 else if(event.target===$('#shade'))toggleNav()
 else if(event.target===sheet){
   const rect=sheet.getBoundingClientRect()
   if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeSheet()
 }
})
document.addEventListener('submit',event=>{event.preventDefault();respond()})
document.addEventListener('input',event=>{
 if(event.target.matches('.composer textarea')){
   draft=event.target.value
   $('.send').innerHTML=svg(draft.trim()?'send':'audio')
   $('.send').setAttribute('aria-label',draft.trim()?'Send example':'Choose an example')
   ring.nudge()
 }
})
document.addEventListener('keydown',event=>{
 if(sheet.open||$('#player').open)return
 if(event.key==='Enter'&&event.target.matches('.composer textarea')&&!event.shiftKey&&!event.isComposing){event.preventDefault();respond()}
 if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();go('new');focusText();return}
 if(event.metaKey&&event.ctrlKey&&event.key==='s'){event.preventDefault();toggleNav();return}
 if(event.key!=='Escape')return
 if(drawer.matches&&sideOpen)toggleNav()
 else if(wide){wide=false;nav();emulator();ring.refresh()}
 else if(mobile.matches&&shown)hidePhone()
 else if(note)promptHelp('')
 else if(editing||route==='mods')go('new')
 else parent.postMessage('exit',location.origin)
})
drawer.addEventListener('change',()=>{
 sideOpen=!drawer.matches&&(!demo||route==='apps')
 if(demo)nav()
 else render()
})
mobile.addEventListener('change',()=>{
 if(mobile.matches){shown=wide;wide=false}
 else if(route==='new'||route==='job')shown=true
 render()
})
systemDark.addEventListener('change',applyLook)
calm.addEventListener('change',ring.refresh)
if(!demo)restoreSession()
applyLook()
if(demo)startDemo(demo)
else render()
