let classic, ink;
function activate(next) {
  if (I && I !== next) {
    I.contentWindow?.postMessage({show:false},"*");
    I.style.visibility = "hidden";
    I.inert = true;
    delete q.galleryState;
  }
  I = next;
  I.style.visibility = "visible";
  I.inert = false;
  q.toggleAttribute("data-loaded", I.style.opacity === "1");
  Q();
}
function setInk(enabled) {
  if (!I || enabled === (I === ink)) return;
  if (enabled) {
    classic = I;
    if (!ink) {
      ink = classic.cloneNode(false);
      ink.title = ({deadair:"Dead Air Blue",mulholland:"Mulholland Drive Dunes"}[A] || A + " Ink");
      ink.style.opacity = "0";
      ink.src = new URL("arcade/" + inkFiles[A],document.baseURI).href;
      q.append(ink);
    }
    q.dataset.inkGame = "";
    activate(ink);
  } else {
    delete q.dataset.inkGame;
    activate(classic);
  }
}

function inactiveFrame(i){
 if (!I || i.source!==I.contentWindow) {
   if(i.data?.loaded) for(const frame of [ink,classic]) {
     if(frame && frame.contentWindow===i.source) {
       frame.style.opacity="1";
       frame.contentWindow.postMessage({show:false},"*");
     }
   }
   return true;
 }
 return false;
}
