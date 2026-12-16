/* Ink Circuit. Original illustrated tournament, rendered on the same playfield. */
window.WWVariant = true;
(function () {
    const ink='#181818', cream='#f9f9f9', shadow='#bcbcbc', faded='#888888';
    const roster=['ryu','honda','blanka','guile','ken','chunli','zangief','dhalsim','nib'];
    const all=[...roster.slice(0,8),'balrog','vega','sagat','bison','nib'];
    const names=['RIVET','KETTLE','THISTLE','RELAY','FLARE','ORBIT','BALLAST','SPINDLE','BRICK','SHEAR','KEYSTONE','VELLUM','NIB'];
    const districts=['RIVET STATION','KETTLE CREEK','THISTLE GULCH','WINDY CROSSING','THE LAST SALOON','MOON RIDGE','DRY FERRY','SPOOL MILL','BRICK CORRAL','SHEAR CANYON','KEYSTONE MINE','THE COUNTY PRESS','THE COUNTY PRESS'];
    const stories=[
        ['RIVET FIXED THE STATION CLOCK.','THE TRAIN WAS STILL LATE.'],
        ['KETTLE PUT THE COFFEE ON.','IT HAD BEEN A LONG TUESDAY.'],
        ['THISTLE PLANTED A GARDEN.','IT WAS MOSTLY THISTLES.'],
        ['RELAY GOT THE MAIL THROUGH.','ONE LETTER WAS FOR THE HORSE.'],
        ['FLARE BOUGHT THE SALOON.','THE PIANO KNEW ONE SONG.'],
        ['ORBIT COUNTED THE STARS.','ONE OF THEM WINKED BACK.'],
        ['THE FERRY OPENED AT DAWN.','BALLAST WAITED FOR WATER.'],
        ['SPINDLE REPAIRED THE MILL.','THE SQUEAK WAS TRADITIONAL.'],
        ['BRICK MENDED THE FENCE.','THE COW HAD OTHER PLANS.'],
        ['SHEAR CUT A LENGTH OF ROPE.','SOMEHOW IT GOT LONGER.'],
        ['KEYSTONE CLOSED THE MINE.','THE CANARY TOOK A HOLIDAY.'],
        ['VELLUM PRINTED THE NEWS.','THE HORSE READ IT FIRST.'],
        ['NIB DREW A DOOR IN THE DUST.','SOMEBODY KNOCKED.']
    ];
    const aliases={hadoken:'cast',sonicboom:'cast',tiger:'cast',lowtiger:'cast',yogafire:'cast',yogaflame:'cast',shoryuken:'upper',rushupper:'upper',tigerupper:'upper',tatsu:'spin',flashkick:'spin',spinningbird:'spin',scissor:'spin',lightninglegs:'flurry',hundredhands:'handstorm',headbutt:'dash',rollingattack:'ball',clawroll:'ball',crusher:'dash',walldive:'dash',rush:'dash',lariat:'whirl',piledriver:'throw',electricity:'shock'};
    const cache=new Map();
    const native=typeof nativeInkBitmap==='function';
    const images=window.InkCatalog;
    // A campaign visits every arena. Retain only the current pair of large
    // fighter or stage images on the phone and reuse their raster surfaces.
    const activeSheets={fighters:[],stage:[]};
    function picture(key) {
        const info=images[key];if(!info)return;
        if(cache.has(key))return cache.get(key);
        if(native){
            const group=activeSheets[key.split('_',1)[0]];
            let reusable=-1;
            if(group){
                if(group.length===2){
                    const oldKey=group.shift();
                    reusable=cache.get(oldKey).id;
                    cache.delete(oldKey);
                }
                group.push(key);
            }
            const surface={width:info[0],height:info[1],id:nativeInkBitmap(info[2],reusable)};
            cache.set(key,surface);return surface;
        }
        const img=new Image();img.decoding='async';
        img.src='data:image/png;base64,'+window.InkPNGs[key];
        cache.set(key,img);return img;
    }
    function usable(img){return img&&(native||img.complete&&img.naturalWidth>0);}
    function rect(g,color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h);}
    function paint(g,key,x,y,w,h,flip=false) {
        const img=picture(key);if(!usable(img))return;
        w=w??images[key][0];h=h??images[key][1];
        if(flip){g.save();g.translate(x+w,y);g.scale(-1,1);g.drawImage(img,0,0,w,h);g.restore();}
        else g.drawImage(img,x,y,w,h);
    }
    function crop(g,key,x,y,w,h,sx,sy,sw,sh){
        const image=picture(key);if(usable(image))g.drawImage(image,sx,sy,sw,sh,x,y,w,h);
    }
    function text(g,s,x,y,style='small',align='left',scale=1){
        s=String(s).toUpperCase();
        const glyphs=window.InkGlyphs[style], img=picture('font_'+style);if(!usable(img))return;
        const [h,chars]=glyphs;
        let width=0;for(const c of s)width+=(chars[c]||chars[' '])[1];
        let dx=Math.round(x-(align==='center'?width*scale*.5:align==='right'?width*scale:0));
        for(const c of s){
            const [src,w]=chars[c]||chars[' '];const dw=Math.round(w*scale);
            if(c!==' ')g.drawImage(img,src,0,w,h,dx,y,dw,Math.round(h*scale));
            dx+=dw;
        }
    }
    function dash(g,x,y,color=ink){
        rect(g,color,x-4,y,9,1);rect(g,color,x,y-4,1,9);
    }
    function face(g,id,x,y,w,h=w,flip=false){paint(g,'face_'+id,x,y,w,h,flip);}
    const district=id=>districts[all.indexOf(id)]||'RIVET STATION';
    const label=id=>names[all.indexOf(id)]||'RIVET';
    function stage(g,id,tick){
        const key=id==='nib'?'bison':id==='bonuscar'?'ryu':id==='bonusbarrels'?'honda':id==='bonusdrums'?'bison':id;
        paint(g,'stage_'+(all.includes(key)?key:'ryu'),0,0);
    }
    function fighter(g,x,y,dir,id,pose='idle',phase=0,tick=0,variant=''){
        const meta=window.InkFrames[id]||window.InkFrames.ryu;
        let action=pose;
        if(pose.endsWith('punch')||pose.endsWith('kick')){
            const key=variant||((pose.endsWith('kick'))?'mk':'mp');
            action=(pose[0]==='c'?'c_':pose[0]==='j'?'j_':'')+key;
        }else if(pose==='special'||pose==='throw')action=aliases[variant]||'throw';
        const seq=meta[0][action]||meta[0].idle;
        let i=Math.max(0,Math.min(seq.length-1,Math.floor(phase*seq.length)));
        // Live hand-drawn line boil across the whole cast without altering gameplay timing.
        if(['idle','crouch','block','win'].includes(action))i=(tick>>3)%seq.length;
        else if(action==='hit')i=(tick>>2)%seq.length;
        else if(action==='jump')i=(tick>>3)%seq.length;
        if(phase>=.42&&phase<=.611&&seq.length>=5){
            i=2;
            if(['handstorm','flurry','spin','whirl','ball','shock'].includes(action))i=2+((tick>>2)&1);
        }
        const [sx,sy,w,h,ax,ay]=meta[1][seq[i]],img=picture('fighters_'+(window.InkFrames[id]?id:'ryu'));
        if(!usable(img))return;
        x=Math.round(x);y=Math.round(y);
        if(dir<0){g.save();g.translate(x,y);g.scale(-1,1);g.drawImage(img,sx,sy,w,h,-ax,-ay,w,h);g.restore();}
        else g.drawImage(img,sx,sy,w,h,x-ax,y-ay,w,h);
    }
    function attract(game){
        const g=game.g;rect(g,cream,0,0,384,224);paint(g,'cover',0,0);
        fighter(g,99,189,1,'ryu','idle',(game.tick%36)/36,game.tick);
        fighter(g,289,189,-1,'nib','idle',(game.tick%36)/36,game.tick);
    }
    function border(g,x,y,w,h,c,weight=2){
        rect(g,c,x,y,w,weight);rect(g,c,x,y+h-weight,w,weight);
        rect(g,c,x,y,weight,h);rect(g,c,x+w-weight,y,weight,h);
    }
    function select(game){
        const g=game.g,i=game.selectP2?game.p2Selected:game.selected,id=roster[i]||'ryu';
        rect(g,cream,0,0,384,224);
        crop(g,'stage_'+(id==='nib'?'bison':id),0,0,384,94,0,53,384,94);
        rect(g,cream,74,9,236,40);
        border(g,74,9,236,40,ink,1);border(g,77,12,230,34,ink,1);
        text(g,'PICK YOUR FIGHTER',192,16,'western','center');
        rect(g,ink,0,89,384,9);
        face(g,game.selectP2?game.hero:id,8,102,95,97);
        border(g,8,102,95,97,ink,1);
        for(let n=0;n<9;n++){
            const x=114+n%3*52,y=105+Math.floor(n/3)*31;
            rect(g,cream,x,y,50,29);
            crop(g,'face_'+roster[n],x+6,y+1,38,27,5,20,102,85);
            border(g,x,y,50,29,faded,1);
        }
        const x=114+i%3*52,y=105+Math.floor(i/3)*31;
        border(g,x-1,y-1,52,31,ink,2);rect(g,ink,x+1,y+1,7,4);
        if(game.selectP2){face(g,id,278,103,99,98,true);border(g,278,103,99,98,ink,1);}
        else fighter(g,326,198,1,id,'idle',(game.tick%36)/36,game.tick);
        rect(g,ink,8,202,367,1);
        text(g,label(id),10,202,'western');
        text(g,game.selectP2?'PLAYER TWO':'PLAYER ONE',192,207,'dark','center');
        text(g,district(id),374,207,'dark','right');
    }
    function versus(game){
        const g=game.g,a=game.f[0].id,b=game.f[1].id;stage(g,b,0);
        rect(g,cream,103,8,178,25);border(g,103,8,178,25,ink,1);
        text(g,game.versusMode?'TWO PLAYER BOUT':'BOUT '+String(game.stage+1).padStart(2,'0'),192,9,'western','center');
        for(const [id,x,reverse] of [[a,30,false],[b,245,true]]){
            rect(g,shadow,x+2,43,108,136);rect(g,cream,x,40,108,136);
            face(g,id,x+3,43,102,102,reverse);border(g,x,40,108,136,ink,1);
            rect(g,ink,x+5,147,98,1);text(g,label(id),x+54,148,'western','center',.86);
        }
        rect(g,cream,166,89,52,30);text(g,'VS',192,89,'title','center',.91);
        rect(g,cream,84,195,216,23);border(g,84,195,216,23,ink,1);
        text(g,district(b),192,198,'print','center');
    }
    function hud(game,g){
        for(let i=0;i<2;i++){
            const f=game.f[i],x=i?210:8,w=Math.min(166,Math.ceil(Math.max(0,f.hp)*166/144));
            const trailing=Math.min(166,Math.ceil(Math.max(f.hp,f.trail)*166/144));
            text(g,label(f.id),i?375:8,1,'western',i?'right':'left',.81);
            rect(g,ink,x,19,166,6);rect(g,cream,x+1,20,164,4);
            rect(g,shadow,i?x:x+166-trailing,20,trailing,4);rect(g,ink,i?x:x+166-w,20,w,4);
            for(let n=0;n<game.wins[i];n++)rect(g,ink,i?x+n*5:x+161-n*5,27,3,2);
        }
        rect(g,cream,177,3,30,24);border(g,177,3,30,24,ink,1);
        text(g,String(Math.max(0,Math.ceil(game.clock/40))).padStart(2,'0'),192,5,'western','center',.87);
        text(g,'1P '+String(game.score).padStart(6,'0'),169,5,'dark','right',.82);
        text(g,game.versusMode?'2P':'CPU',216,5,'dark','left',.82);
        if(game.phase==='fight'){game.f.forEach((f,i)=>{if(f.comboTime)text(g,f.combo+' HIT COMBO',i?374:10,31,'dark',i?'right':'left',.85);});}
    }
    function callout(game,s,y){
        const g=game.g;
        const ww=['RYU','HONDA','BLANKA','GUILE','KEN','CHUN LI','ZANGIEF','DHALSIM','BALROG','VEGA','SAGAT','BISON','NIB'];
        if(s.endsWith(' WINS')&&game.winner>=0)s=label(game.f[game.winner].id)+' WINS';
        let style=s.length>14?'print':'title',scale=style==='title'?.91:1;
        if(y<20){style='dark';scale=1;}
        const ch=window.InkGlyphs[style][1];let width=8;for(const c of s)width+=(ch[c]||ch[' '])[1]*scale;
        width=Math.min(376,Math.ceil(width));const h=style==='title'?30:style==='print'?20:13;
        const x=Math.floor((384-width)/2);rect(g,shadow,x+2,y+2,width,h);rect(g,cream,x,y,width,h);border(g,x,y,width,h,ink,1);
        text(g,s,192,y,style,'center',scale);return true;
    }
    function effects(game){
        for(const p of game.shots){
            const k=p.m.id==='hadoken'?'bolt':p.m.id==='sonicboom'?'star':'splash';
            paint(game.g,k+((game.tick>>2)%3),Math.round(p.x)-27,Math.round(p.y)-18,55,37,p.dir<0);
        }
        for(const a of game.fx)paint(game.g,(a.blocked?'guard':'spark')+Math.min(2,a.t>>1),Math.round(a.x)-27,Math.round(a.y)-18);
    }
    function bonusProp(g,what,x,y,health,t){
        const f=health>.65?0:health>.25?1:2;
        if(what==='CAR')paint(g,'rocket'+f,Math.round(x)-63,Math.round(y)-62);
        else paint(g,(what==='BARRELS'?'barrel':'drum')+f,Math.round(x)-27,Math.round(y)-50);
    }
    function postFight(game,phase){
        const g=game.g;const winner=game.f[game.winner>=0?game.winner:0].id;
        rect(g,cream,0,0,384,224);
        crop(g,'stage_'+(winner==='nib'?'bison':winner),0,0,384,101,0,20,384,101);
        rect(g,ink,0,0,384,25);text(g,'BOUT RESULT',192,2,'mid','center');
        for(let i=0;i<2;i++){
            const x=i?241:30;face(g,game.f[i].id,x,43,112,112,!!i);
            border(g,x,43,112,112,i===game.winner?ink:faded,3);
        }
        text(g,label(winner)+' WINS',192,155,'title','center',.80);
        if(phase==='continue'){rect(g,ink,87,181,210,16);text(g,'CONTINUE? '+Math.max(0,9-Math.floor(game.age/60)),192,181,'mid','center',.78);}
        else text(g,'SCORE '+String(game.score).padStart(6,'0'),192,197,'dark','center');
    }
    function ending(game){
        const g=game.g,id=game.hero,idx=all.indexOf(id);stage(g,id,game.tick);
        rect(g,ink,0,0,384,27);text(g,'CIRCUIT COMPLETE',192,2,'mid','center');
        rect(g,shadow,17,50,105,105);face(g,id,12,44,105,105);border(g,12,44,105,105,ink,2);
        rect(g,cream,116,55,260,83);text(g,label(id),126,59,'title','left',.82);
        const lines=stories[idx]||stories[0];text(g,lines[0],126,96,'dark');text(g,lines[1],126,112,'dark');
        rect(g,ink,108,191,168,19);text(g,'FINAL SCORE '+game.score,192,191,'mid','center',.85);
    }
    function gameOver(game){
        const g=game.g;rect(g,ink,0,0,384,224);face(g,game.hero,38,56,112,112);
        rect(g,ink,147,76,220,53);text(g,'GAME OVER',256,82,'big','center',.88);
        text(g,'SCORE '+String(game.score).padStart(6,'0'),254,142,'small','center');
    }
    if(!native){
        // Queue compact poster, type and first selectable fighter before input.
        for(const key of ['cover','font_small','font_mid','font_big','font_title','font_dark','fighters_ryu','stage_ryu',...roster.map(id=>'face_'+id)])picture(key);
    }
    window.WWArt={stage,fighter,portrait:(g,x,y,id,s)=>face(g,id,x,y,24*s,26*s),bonusProp};
    window.WWScreen={attract,select,versus,hud,callout,effects,ending,postFight,gameOver};
})();
