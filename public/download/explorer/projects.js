// Store only completed projects. Drafts and unsupported prompts never enter storage.
const sessionKey = 'violet-mac-preview-v2'
const timers = new Map()
const appState = new Map()
const revision = job => job?.versions?.[job.position]
const runtimeKey = (app,job) => 'studio:'+app.id+':'+(job ? job.key+':'+job.position : 'catalog')
function remember() {
 if(demo)return
 try {
   const ready = projects().map(({app,...job})=>({...job,id:app.id}))
   sessionStorage.setItem(sessionKey,JSON.stringify({jobs:ready,sequence,installed:[...installed],pref,apps:[...appState]}))
 } catch { /* Preview still works in memory with storage disabled. */ }
}
function restoreSession() {
 try {
   const saved=JSON.parse(sessionStorage.getItem(sessionKey))
   if(!saved)return
   for(const entry of saved.jobs) {
     const app=item(entry.id)
     if(app&&Number.isInteger(entry.key))jobs.push({...entry,app})
   }
   sequence=saved.sequence
   for(const id of saved.installed)if(item(id))installed.add(id)
   for(const [key,data] of saved.apps)appState.set(key,data)
   Object.assign(pref,saved.pref,{section:'Look'})
 } catch { /* No usable session */ }
}
function chatMenu(job){
 popup('<h2 id="sheet-title">'+esc(job.chatTitle||job.title)+'</h2>'+
  '<form class="rename"><label>Chat name<input id="name" maxlength="60" value="'+esc(job.chatTitle||job.title)+'"></label>'+
  '<div class="row">'+button('delete:'+job.key,'Delete chat','','danger')+'<button class="primary">Rename</button></div></form>')
 $('#name').select()
 $('.rename').onsubmit=e=>{
   e.preventDefault()
   e.stopPropagation()
   job.chatTitle=$('#name').value.trim()||job.title
   closeSheet();nav();remember()
 }
}
function deleteChat(job){
 if(!job)return
 clearInterval(timers.get(job))
 timers.delete(job)
 for(const k of appState.keys())if(k.startsWith('studio:'+job.app.id+':'+job.key+':'))appState.delete(k)
 jobs.splice(jobs.indexOf(job),1)
 if(project===job){project=null;phone='pluck';shown=wide=false}
 if(active===job)go('new')
 else {closeSheet();if(drawer.matches)sideOpen=false;render()}
 remember()
}
function buildFromPrompt(value,app){
 const editingProject=active?.app===app&&!!active.versions
 const old=editingProject?revision(active).options:editing?studio.defaults(app.id):null
 const options=studio.edit(app.id,value,old)
 if(!options){
   promptHelp('Try '+({focus:'a duration like “40 minutes with a 5 minute break”',notes:'“Use larger text” or “Make the button green”',calculator:'“Round to 2 decimals” or “Use dark mode”'})[app.id]+'.')
   return
 }
 begin(app,editingProject?active.mod:editing===app,value,options)
}
function changeVersion(index){
 if(!active?.versions?.[index]||active.step!==4)return
 active.position=index
 active.text=revision(active).text
 draft=note=''
 closeSheet()
 openPhone(active.app.id,active.mod,false,active)
 render()
 remember()
}
function historyView(){
 const job=active
 popup('<h2 id="sheet-title">Versions</h2><div class="options versions">'+job.versions.map((entry,i)=>
   '<button data-action="revision:'+i+'"><span><small>Version '+(i+1)+'</small>'+esc(entry.text)+'</span>'+
   (job.position===i?svg('check'):svg('next'))+'</button>').reverse().join('')+'</div>')
}
function showChanges(){
 const a=active.app
 const options=revision(active)?.options
 const asks=options?studio.suggestions(a.id,options):[]
 popup('<h2 id="sheet-title">'+esc(active.title)+'</h2><div class="options">'+
   asks.map((text,i)=>button('suggest:'+i,text,'send')).join('')+
   (active.versions?.length>1?button('versions','Versions','history'):'')+
   (!active.versions&&a.mod?(active.mod?button('compare',alt?'Show original':'Show mod','mod'):button('mod:'+a.id,'Mod','mod')):'')+
   button('your','Your apps','apps')+button('manage:'+active.key,'Manage chat','more')+'</div>')
}
function sourcePanel(file){
 if(!active.versions)return '<a href="../demos/'+file+'.html" download>'+file+'.html '+svg('download')+'</a>'
 return '<div class="code-tools"><small>'+active.app.id+'.html</small>'+button('copy-code','Copy','copy')+icon('save-code','Save HTML','download')+'</div><pre tabindex="0"><code></code></pre>'
}
function currentSource(){return studio.source(active.app,revision(active).options)}
async function copySource(target){
 const code=currentSource()
 try {
   await navigator.clipboard.writeText(code)
   target.textContent='Copied'
 } catch {
   const selection=window.getSelection()
   selection.selectAllChildren($('.source code'))
   target.textContent='Selected'
 }
 setTimeout(()=>target.innerHTML=svg('copy')+'Copy',1900)
}
function downloadSource(){
 const url=URL.createObjectURL(new Blob([currentSource()],{type:'text/html'}))
 const link=document.createElement('a')
 link.download=active.app.id+'.html'
 link.href=url
 link.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function versionStrip(){
 if(!active.versions)return ''
 const item=revision(active)
 const past=active.versions.length>1
 return '<div class="version-strip">'+(past?button('versions','Version '+(1+active.position)+' of '+active.versions.length,'history'):'')+
   '<span>'+esc(studio.describe(active.app.id,item.options))+'</span></div>'
}
function stopBuild(job){
 clearInterval(timers.get(job))
 timers.delete(job)
 if(job.versions?.length>1){
   job.versions.pop()
   draft=job.text
   job.position=job.previous
   job.step=4
   job.text=revision(job).text
   openPhone(job.app.id,job.mod,false,job)
   render()
 }else {
   jobs.splice(jobs.indexOf(job),1)
   go('new')
   draft=job.text
   render()
 }
 remember()
}
function begin(a,mod,text=mod?a.request:a.prompt,options=null,guided=false){
 closeSheet()
 const prior=options&&active?.app===a&&active.versions?active:null
 if(prior){
   prior.previous=prior.position
   prior.versions.push({text,options})
   prior.position=prior.versions.length-1
   prior.text=text
   prior.step=0
   jobs.splice(jobs.indexOf(prior),1)
 }else{
   const title=a.title+(mod?' Mod':'')
   let unique=title,n=1
   while(jobs.some(j=>j.title===unique))unique=title+' '+(++n)
   active={key:++sequence,title:unique,app:a,mod,text,step:0,guided}
   if(options){active.versions=[{text,options}];active.position=0}
 }
 jobs.unshift(active)
 route='job';editing=null;note='';draft=''
 const job=active
 render()
 const tick=()=>{
   if(++job.step<4){
     if(active===job){
       $('.plan').innerHTML=plan()
       $('.agent span').textContent=activities[job.step]
       if(job.guided)$('.elapsed').textContent=job.step+'s'
       state(job.title+', step '+(job.step+1)+' of 4')
     }
     return
   }
   clearInterval(timers.get(job))
   timers.delete(job)
   if(prior){
     const old=appState.get('studio:'+a.id+':'+job.key+':'+job.previous)
     const before=job.versions[job.previous].options
     if(old){
       let data=old
       if(a.id==='notes'&&options.seed!==before.seed)data=[{text:options.seed,date:Date.now()},...old]
       if(a.id==='focus'&&(before.minutes!==options.minutes||before.rest!==options.rest)){
         data={...old,mode:3,minutes:options.minutes,rest:options.rest,left:options.minutes*60,onBreak:false,end:0}
       }
       appState.set(runtimeKey(a,job),data)
     }
   }
   installed.add(a.id)
   if(active===job){
     phone=a.id;project=job;alt=mod;shown=!mobile.matches
     render()
   }else{
     nav()
     if(route==='your'||route==='apps')render()
     else if(!phone&&shown)emulator()
   }
   remember()
   state(job.title+' is ready. Open in Preview.')
 }
 if(calm.matches){job.step=3;tick()}else timers.set(job,setInterval(tick,guided?1000:405))
}
