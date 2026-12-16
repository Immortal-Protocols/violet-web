const strokes={
 palette:'M51 9C3 5 -1 62 24 81C39 92 57 93 55 75C49 60 63 53 76 56C101 60 96 11 51 9ZM25 38L28 36M45 25L48 25M66 31L68 32M28 60L31 62',
 chess:'M22 80H79L71 64L85 34L62 47L50 28L36 48L14 35L29 64ZM29 64H71M51 8V25M41 17H60M19 88H82',
 hop:'M53 22C7 12-9 78 43 85C96 94 108 37 61 23 M9 38Q41 24 94 50 M53 22Q39 13 57 10Q78 12 63 24 M25 41L50 55L68 46 M29 47Q24 61 45 56M52 57Q66 69 69 53 M41 69L56 71',
 piano:'M9 19 L90 17 91 82 10 83 9 19 M29 56 L29 81 M50 82 L50 55 M70 18 L70 81 M25 21 L25 55 34 54 34 21 M46 20 L46 55 55 54 55 21',
 mail:'M10 25 Q43 26 90 21 L89 78 Q40 81 11 77 L10 24 M12 27 Q37 46 50 58 Q66 45 89 23 M12 76 Q26 61 39 52 M61 51 L88 76',
 sketch:'M13 76 Q22 59 31 48 L66 11 Q71 6 79 13 L86 21 Q89 24 84 30 L43 73 Q37 79 18 81 L9 88 M29 51 Q35 51 44 65 M58 20 L75 37 M16 75 L22 79 M34 90 Q65 85 90 89',
}
const cache=new Map()
function traces(d,seed){
 let k=seed*1193
 const trace=amount=>d.replace(/-?[\d.]+/g,n=>(+n+((k=k*16807%2147483647)/1073741824-1)*amount).toFixed(1))
 return [trace(1.42),trace(3.25)]
}
function print(d,seed,width){
 const [body,edge]=traces(d,seed)
 return '<path stroke-width="'+width+'" d="'+body+'"/><path opacity=".86" stroke-width="3.4" d="'+edge+'"/>'
}
export function ink(name,size=24,attrs='aria-hidden="true"',path=strokes[name]){
 const width=name==='pause'?14:name==='more'?12:7.7
 if(!cache.has(name)){
  const frames=[1,2,3].map(n=>'<g class="vi-pass">'+print(path,n,width)+'</g>').join('')
  cache.set(name,frames)
 }
 return '<svg class="line vi-ink" width="'+size+'" height="'+size+'" viewBox="0 0 100 100" '+attrs+' fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">'+cache.get(name)+'</svg>'
}
