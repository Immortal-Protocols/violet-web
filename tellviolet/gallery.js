// The two arcade editions have independent engines. Suspend the inactive one.
const inkFiles = {"arrakis": "arrakis-ink.html", "nightshift": "nightshift-ink.html", "deadair": "deadair-blue.html", "mulholland": "mulholland-dunes.html"};
// Display the independent builds inside the same phone. Each board owns its clock.
const appFiles = {"sketch": {"original": "sketch.html"}, "synth": {"original": "synth.html"}, "chess": {"original": "chess.html", "midnight": "midnight-chess.html"}};
const modFrames = new Map();
let visibleMod;
function notifyMod(frame,visible) {
  frame?.contentWindow?.postMessage({cueVisible:visible && !document.hidden && !globalThis.__heroAway},"*");
}
function syncMod() {notifyMod(visibleMod,true)}
window.addEventListener("violet-visibility",syncMod);
document.addEventListener("visibilitychange",syncMod);
function closeMod() {
  if (!visibleMod) return false;
  notifyMod(visibleMod,false);
  visibleMod.inert=true;
  visibleMod.style.visibility="hidden";
  visibleMod=undefined;
  nI.querySelector(".os-band").style.removeProperty("color");
  return true;
}
window.addEventListener("message",event=>{
  if(!visibleMod || event.source!==visibleMod.contentWindow) return;
  const msg=event.data;
  if(msg?.type==="gallery-swipe" && Math.abs(msg.by)===1)
    parent.postMessage({type:"gallery-swipe",app:UV,by:msg.by},"*");
  if(msg?.type==="gallery-wheel" || msg?.type==="violet:contact") parent.postMessage(msg,"*");
});
function showGalleryMod(app,mod) {
  const entry=nV.get(app);
  if(!entry || app!==UV) return;
  if(Object.hasOwn(inkFiles,app)) {
    entry.api.setInk(mod===({deadair:"blue",mulholland:"dunes"}[app]||"ink"));
    return;
  }
  const file=appFiles[app]?.[mod];
  if(visibleMod && visibleMod.dataset.file===file) return;
  const wasMod=closeMod();
  if(!file) {
    if(wasMod) {
      entry.host.hidden=false;
      entry.api.onOpen?.();
    }
    return;
  }
  if(!wasMod) {
    window.dispatchEvent(new Event("arcade-takeover"));
    entry.api.onClose?.();
    entry.host.hidden=true;
  }
  let frame=modFrames.get(file);
  if(!frame) {
    frame=document.createElement("iframe");
    frame.dataset.file=file;
    frame.title=mod==="midnight"?"Midnight Chess":app[0].toUpperCase()+app.slice(1);
    frame.setAttribute("sandbox","allow-scripts");
    frame.style.cssText="position:absolute;inset:0;width:100%;height:100%;border:none;z-index:10;background:white;touch-action:none";
    frame.src=new URL("arcade/"+file,document.baseURI).href;
    frame.onload=()=>notifyMod(frame,frame===visibleMod);
    modFrames.set(file,frame);
    nI.append(frame);
  }
  visibleMod=frame;
  if(mod==="midnight")nI.querySelector(".os-band").style.color="#fff";
  frame.style.visibility="visible";
  frame.inert=false;
  syncMod();
}
