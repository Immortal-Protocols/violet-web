// Faceplate glyphs from src/fp/src/icons/vector.js, as shipped on the phone page.
const deviceIcons = {
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2.5"/>',
  music: '<circle cx="7" cy="17.5" r="2.5"/><circle cx="17" cy="15.5" r="2.5"/><path d="M9.5 17.5V6.5L19.5 4.5V15.5"/><path d="M9.5 10L19.5 8"/>',
  calculator: '<path d="M6 4.5v5M3.5 7h5M15.5 7h5M4 15l4 4M8 15l-4 4M15.5 15.5h5M15.5 18.5h5"/>',
  notes: '<path d="M5.5 2.5h9l4 4v15h-13z"/><path d="M14.5 2.5v4h4M8.5 11.5h7M8.5 15h7M8.5 18.5h4"/>',
  arcade: '<circle cx="12" cy="6" r="3.5"/><path d="M12 9.5v6M4 15.5h16a1.5 1.5 0 0 1 1.5 1.5v2a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-2a1.5 1.5 0 0 1 1.5-1.5z"/>',
  chess: '<circle cx="12" cy="5.5" r="3"/><path d="M9.5 9.5h5M10.5 9.5l-1.5 8M13.5 9.5l1.5 8M7 17.5h10l1 4H6z"/>',
  meld: '<circle cx="9" cy="14" r="7"/><circle cx="16.5" cy="8.5" r="4.5"/>',
  hypernova: '<circle class="f" cx="12" cy="12" r="1.8"/><path d="M15.50 12.00L22.50 12.00M12.00 15.50L12.00 22.50M8.50 12.00L1.50 12.00M12.00 8.50L12.00 1.50M14.47 14.47L16.60 16.60M9.53 14.47L7.40 16.60M9.53 9.53L7.40 7.40M14.47 9.53L16.60 7.40"/>',
  pixels: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect class="f" x="13" y="13" width="8" height="8" rx="1.5"/>',
  recorder: '<rect x="8.5" y="2.5" width="7" height="12" rx="3.5"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v4M8.5 21.5h7"/>',
  plant: '<path d="M7 16.5h10l-1.5 5h-7z"/><path d="M12 16.5V7"/><path d="M12 12c0-2.5 2-4.5 5-4.5 0 2.8-2 4.5-5 4.5zM12 9.5c0-2.5-2-4-4.5-4 0 2.5 2 4 4.5 4z"/>',
  stack: '<rect x="8" y="3.5" width="8" height="5" rx="1"/><rect x="5" y="10" width="14" height="5" rx="1"/><rect x="2.5" y="16.5" width="19" height="4.5" rx="1"/>'
}

function homeScreen(){
  const names={focus:'clock', pluck:'music', synth:'recorder', typewriter:'notes',
    sketch:'pixels', watercolor:'plant', inkwater:'stack'}
  const tile=(app,job)=>{
    const label=job?job.title:app.title
    const action=job?'reopen:'+job.key:'open:'+app.id
    const glyph=deviceIcons[names[app.id]||app.id]||deviceIcons.arcade
    return '<button data-action="'+action+'"><span>'+esc(label)+'</span>'+
      '<svg aria-hidden="true" class="ic" viewBox="0 0 24 24">'+glyph+'</svg></button>'
  }
  const time=new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}).replace(/ [AP]M/,'')
  const ready=projects()
  const built=new Set(ready.filter(j=>!j.mod).map(j=>j.app.id))
  const stock=catalog.filter(a=>installed.has(a.id)&&!built.has(a.id))
  return '<div class="launcher"><div class="status">'+time+'<svg aria-hidden="true" viewBox="0 0 52 15" width="52" height="15">'+
    '<path d="M0 5Q8 -2 16 5L14 7Q8 2 2 7ZM3 8Q8 4 13 8L11 10Q8 8 5 10ZM6 11Q8 9 10 11L8 13Z"/>'+
    '<rect x="22" y="2" width="26" height="11" rx="4" fill="none" stroke="currentColor"/><rect x="23" y="3" width="21" height="9" rx="3"/><path d="M50 5h2v5h-2z"/></svg></div>'+
    '<div class="tiles">'+ready.map(job=>tile(job.app,job)).join('')+stock.map(a=>tile(a)).join('')+'</div></div>'
}
