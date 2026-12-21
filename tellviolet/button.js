// The first item is the live homepage demo. Every other item names a released build.
const editions = new Map([
  ["arrakis", ["cinematic", "ink"]],
  ["deadair", ["original", "blue"]],
  ["mulholland", ["crossfire", "dunes"]],
  ["nightshift", ["classic", "ink"]],
  ["synth", ["ink", "original"]],
  ["sketch", ["ink", "original"]],
  ["chess", ["ink", "midnight", "original"]]
]);
const choices = new Map();
const incoming = new URLSearchParams(location.search);
const requestedMod = incoming.get("mod") || incoming.get("skin");
if (editions.get(incoming.get("demo"))?.includes(requestedMod)) {
  choices.set(incoming.get("demo"),requestedMod);
}
function currentMod(app) {
  return choices.get(app) || editions.get(app)?.[0];
}
function makeModButton(scene,share) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "mod-key";
  button.innerHTML = fo + Se("Mod",16);
  share.after(button);
  Mn(button.querySelector(".note"));
  const branches = {arrakis:"arrakis-ink",nightshift:"night-shift-ink",deadair:"hurl-ink/editions/blue",mulholland:"mulholland-drive-dunes"};
  const board = scene.querySelector('.slot[data-app="chess"]');
  const credit = board.querySelector(".makers a");
  function showBoard(id) {
    const title = id==="midnight" ? "Midnight Chess" : "Chess";
    const owner = id==="midnight" ? "wonderdawg" : "leanderlorenzo";
    if (credit.dataset.owner===owner) return;
    credit.dataset.owner=owner;
    credit.href="https://github.com/"+creatorHandles[owner];
    credit.setAttribute("aria-label","@"+owner+" on GitHub");
    credit.innerHTML=Se("@"+owner,17);
    Mn(credit.firstElementChild);
    const caption=board.querySelector("figcaption > .note");
    caption.outerHTML=Se(title,26);
    Mn(board.querySelector("figcaption > .note"));
  }
  let app,name,url;
  function paint() {
    const versions=editions.get(app);
    button.hidden=!versions;
    url.searchParams.delete("mod");
    if (!versions) return;
    const mod=currentMod(app);
    const next=versions[(versions.indexOf(mod)+1)%versions.length];
    const alt=mod!==versions[0];
    if (alt) url.searchParams.set("mod",mod);
    if (app==="chess") showBoard(mod);
    const source=scene.querySelector('.slot[data-app="'+app+'"] a.remix');
    if (source) {
      source.dataset.original ||= source.href;
      const folder=app==="chess" ? (mod==="midnight"?"midnight-chess":"chess") : branches[app];
      source.href=alt && folder ? source.dataset.original.replace(/(\/tree\/main\/).+$/, "$1"+folder) : source.dataset.original;
    }
    button.dataset.mod=mod;
    button.setAttribute("aria-label","Mod for "+name);
    button.title="Switch "+name+" to "+({midnight:"Midnight Chess",ink:"Ink"}[next]||next[0].toUpperCase()+next.slice(1));
    button.setAttribute("aria-description",button.title);
    button.onclick=()=>{
      choices.set(app,next);
      paint();
      share.querySelector("span").textContent="";
      scene.querySelector(".exhibit").dispatchEvent(new CustomEvent("gallery-mod",{
        detail:{modApp:app,mod:next,galleryRobotStop:true}
      }));
    };
  }
  return (id,label,shareURL)=>{app=id; name=label; url=shareURL; paint()};
}
