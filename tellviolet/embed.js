// Gallery input and visibility adapter. The app owns all drawing and controls.
(()=>{
  const send=data=>parent.postMessage(data,"*");
  let edge;
  addEventListener("pointerdown",event=>{
    if(!event.isPrimary)return;
    edge=Math.min(event.clientX,innerWidth-event.clientX)<innerWidth*.08?event:null;
    if(document.body.dataset.app==="sketch" && event.target.matches("canvas"))
      send({type:"violet:contact",phase:"down",x:event.clientX,y:event.clientY,sketch:true,duration:190});
  },true);
  for(const action of ["pointermove","pointerup","pointercancel"])addEventListener(action,event=>{
    if(!event.isPrimary)return;
    if(document.body.dataset.app==="sketch" && event.buttons!==0 && action==="pointermove" && event.target.matches("canvas"))
      send({type:"violet:contact",phase:"drag",x:event.clientX,y:event.clientY,duration:145});
    if(action==="pointermove")return;
    if(document.body.dataset.app==="sketch")
      send({type:"violet:contact",phase:"up",x:event.clientX,y:event.clientY,duration:145});
    if(edge && action==="pointerup" && event.timeStamp-edge.timeStamp<500) {
      const dx=event.clientX-edge.clientX;
      if(Math.abs(dx)>innerWidth*.39 && Math.abs(dx)>Math.abs(event.clientY-edge.clientY)*1.62)
        send({type:"gallery-swipe",by:dx<0?1:-1});
    }
    edge=null;
  },true);
  addEventListener("wheel",e=>{
    if(!e.ctrlKey&&!e.metaKey&&Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.35)
      send({type:"gallery-wheel",dx:e.deltaX,dy:e.deltaY,mode:e.deltaMode,at:performance.timeOrigin+e.timeStamp});
  },{passive:true});
  if(document.body.dataset.app==="synth") {
    // Use Synth's built-in skip action on first load. Replay remains on its title.
    document.fonts.ready.then(()=>document.querySelector(".drawing:not([hidden])")?.click());
    const home=document.querySelector(".homeLine");
    if(home) home.style.display="none"; // The gallery phone provides its own home indicator.
    // Suspend the standalone instrument if its frame moves out of view.
    const contexts=new Set();
    const Audio=window.AudioContext || window.webkitAudioContext;
    if(Audio) {
      const NativeContext=class extends Audio {
        constructor(...args){super(...args);contexts.add(this)}
      };
      window.AudioContext=NativeContext;
      if(window.webkitAudioContext)window.webkitAudioContext=NativeContext;
    }
    addEventListener("message",event=>{
      if(event.source!==parent || event.data?.cueVisible!==false)return;
      for(const context of contexts) if(context.state==="running")context.suspend().catch(()=>{});
    });
    addEventListener("pointerdown",()=>{
      for(const context of contexts) if(context.state==="suspended")context.resume().catch(()=>{});
    },true);
  }
})();
