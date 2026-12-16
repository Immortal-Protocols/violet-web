(() => {
  'use strict';

  const W=384,H=224,GROUND=189;
  const CLASSICS=['ryu','honda','blanka','guile','ken','chunli','zangief','dhalsim'];
  const INK_SELECT_ORDER=['ryu','honda','blanka','guile','ken','chunli','zangief','dhalsim','nib','bored','robber','neo','bolt','kuro','roller','bubba','janitor','bride','ash','rocky','knight','news','caveman','swatter','ronin','axeman','monkey','ninja','paladin','priest','shaolin','kaze','batter','buster','aegis','lancer','noir','sniper','kingpin','whip','breacher','demoman','recon','elektra','samus','yogamom'];
  const ink=true;
  const INK_BUF=9;
  const MAX_HP=ink?220:144;
  const ROSTER=ink?INK_SELECT_ORDER:CLASSICS;
  const approach=(v,t,d)=>v<t?Math.min(t,v+d):v>t?Math.max(t,v-d):t;
  const INK_VEL_PER_KB=0.058;
  const INK_KB_DECAY=0.098;
  const TUMBLE_KB=96;
  const MAX_DI_RAD=18*Math.PI/180;
  const JUMP_SQUAT_FRAMES=3;
  const LEDGE_CATCH_LOCK=52;
  const LEDGE_TIMEOUT_DROP=360;
  const LEDGE_MAX_GRABS=6;
  const PRIEST_AIRWALK_MAX=180;   // Exact 3.0 seconds at 60 FPS walking through air!
  const PRIEST_AIRWALK_RESET=180; // Exact 3.0 seconds at 60 FPS to reset!
  const STYLE_MAP={nib:'ryu',bored:'balrog',robber:'balrog',neo:'dhalsim',bolt:'balrog',kuro:'ryu',roller:'ken',bubba:'honda',janitor:'dhalsim',bride:'vega',ash:'honda',rocky:'balrog',knight:'honda',news:'ken',caveman:'zangief',swatter:'chunli',ronin:'ryu',axeman:'zangief',monkey:'blanka',ninja:'vega',paladin:'honda',priest:'dhalsim',shaolin:'ryu',kaze:'vega',batter:'ryu',buster:'ryu',aegis:'honda',lancer:'honda',noir:'balrog',sniper:'guile',kingpin:'zangief',whip:'dhalsim',breacher:'honda',demoman:'honda',recon:'vega',elektra:'vega',samus:'ryu',yogamom:'chunli',inkgoblin:'ken',bouncer:'zangief',shadowink:'vega',boss_king:'honda',boss_mecha:'sagat',boss_reaper:'bison'};
  const styleOf=id=>STYLE_MAP[id]||id;
  function selectionMove(index,key){
    const cols=ink?8:4,len=ROSTER.length,rows=Math.ceil(len/cols);
    const col=index%cols,row=Math.floor(index/cols);
    if(!ink){
      if(key==='left'||key==='right')return row*cols+(col+(key==='left'?cols-1:1))%cols;
      return ((row+(key==='up'?rows-1:1))%rows)*cols+col;
    }
    const rowStart=row*cols,rowLen=Math.min(cols,len-rowStart);
    if(key==='left'||key==='right')return rowStart+(col+(key==='left'?rowLen-1:1))%rowLen;
    const nextRow=(row+(key==='up'?rows-1:1))%rows;
    return Math.min(len-1,nextRow*cols+col);
  }
  const BOSSES=['balrog','vega','sagat','bison'];
  const LABEL={nib:'NIB',bored:'BORED GUY',robber:'THE BURGLAR',neo:'NEO-01',bolt:'THE BOLT-MAN',kuro:'KURO',roller:'HIGH ROLLER',bubba:'BUBBA',janitor:'APOLLO',bride:'THE BRIDE',ash:'CHAINSAW ASH',rocky:'THE UNDERDOG',knight:'BUCKET KNIGHT',news:'NEWSPAPER MAN',caveman:'CAVEMAN',swatter:'SWATTER GRAN',ronin:'KENSEI',axeman:'TINY AXE',monkey:'BONGO',ninja:'KAGE',paladin:'SIR VALIANT',priest:'FATHER INK',shaolin:'MASTER BO',kaze:'KAZE',batter:'SLUGGER CASEY',buster:'CLOUDBLADE',aegis:'SIR AEGIS',lancer:'SIR LANCE',noir:'MARV NOIR',sniper:'DEADEYE',kingpin:'THE KINGPIN',whip:'VEX CHAIN',breacher:'SGT. BREACH',demoman:'SAPPER BOOM',recon:'GHOST OPS',elektra:'ELEKTRA',samus:'SAMUS INK',yogamom:'YOGA MOM',inkgoblin:'SCRIBBLE IMP',bouncer:'IRON BOUNCER',shadowink:'INK PHANTOM',boss_king:'KING BLOT',boss_mecha:'TITAN MK-IV',boss_reaper:'LORD ERASER',ryu:'RYU',ken:'KEN',honda:'E. HONDA',chunli:'CHUN-LI',blanka:'BLANKA',guile:'GUILE',zangief:'ZANGIEF',dhalsim:'DHALSIM',balrog:'BALROG',vega:'VEGA',sagat:'SAGAT',bison:'M. BISON'};
  const HOME={nib:'INK CIRCUIT',bored:'DMV WAITING ROOM',robber:'BANK VAULT',neo:'SMART LOFT',bolt:'WEST TEXAS MOTEL',kuro:'CEDAR DOJO',roller:'NEON PIT FLOOR',bubba:'BACKYARD DITCH',janitor:'APOLLO MODULE 9',bride:'SNOW GARDEN',ash:'CABIN WOODS',rocky:'GYM STEPS',knight:'MOAT CASTLE',news:'CORNER NEWSSTAND',caveman:'FLINT VALLEY',swatter:'SUNROOM PORCH',ronin:'BAMBOO COURTYARD',axeman:'TIMBER CLEARING',monkey:'CANOPY VINEYARD',ninja:'MOONLIT ROOFTOP',paladin:'CITADEL BRIDGE',priest:'CLOISTER SPIRE',shaolin:'CLOUD TEMPLE',kaze:'BAMBOO COURTYARD',batter:'SANDLOT DIAMOND',buster:'REACTOR BRIDGE',aegis:'BASTION GATE',lancer:'TOURNAMENT LISTS',noir:'BASIN CITY ALLEY',sniper:'CLOCKTOWER PERCH',kingpin:'PENTHOUSE VAULT',whip:'BELFRY CHAINS',breacher:'BREACH HOUSE',demoman:'MUNITIONS DEPOT',recon:'BLACKSITE ROOF',elektra:'CRIMSON ROOFTOP',samus:'CRATERIA DECK',yogamom:'SUNLIT STUDIO',inkgoblin:'SCRIBBLE ALLEY',bouncer:'VIP DOOR',shadowink:'SHADOW MARGIN',boss_king:'CROWN OF INK',boss_mecha:'SCRAP FOUNDRY',boss_reaper:'FINAL ERASURE',ryu:'JAPAN',ken:'U.S.A.',honda:'JAPAN',chunli:'CHINA',blanka:'BRAZIL',guile:'U.S.A.',zangief:'U.S.S.R.',dhalsim:'INDIA',balrog:'U.S.A.',vega:'SPAIN',sagat:'THAILAND',bison:'THAILAND'};
  const ENDINGS={nib:['THE INK IS STILL WET.','NIB TURNS TO A FRESH PAGE.'],bored:['HE WON THE TOURNAMENT.','STILL HAS WORK ON MONDAY.'],robber:['THE VAULT DOOR SWUNG WIDE OPEN.','THE BURGLAR TIPTOED INTO THE NIGHT.'],neo:['NEO-01 CALIBRATED ITS SERVO HANDS AND DOCKED AT 98%.','EVERY CHORE AND OPPONENT HANDLED.'],bolt:['THE QUARTER LANDED HEADS UP.','HE PUT IT BACK IN HIS POCKET.'],kuro:['KURO LANDED ONE LAST FLYING KICK AND BOWED.','NOT A SINGLE WEAPON TOUCHED.'],roller:['SEVEN-SEVEN-SEVEN LIT THE WHOLE FLOOR.','BRASS KNUCKLES SHINED, CARDS STILL SPINNING.'],bubba:['BUBBA LEANED ON HIS SHOVEL BY THE PICKUP.','FRESH DITCH DUG BEFORE SUNDOWN.'],janitor:['APOLLO REFILLED BOTH O2 TANKS AT ZERO-G.','THE JETPACK HUMMED BACK INTO ORBIT.'],bride:['ONE LAST NAME CROSSED OFF THE LIST.','THE HANZO BLADE RETURNED TO ITS SHEATH.'],ash:['ASH REVVED THE CHAINSAW ONE LAST TIME.','GROOVY.'],rocky:['HE RAN ALL THE WAY TO THE TOP OF THE STEPS.','YO, HE DID IT.'],knight:['A HOLLOW CLANG ECHOED INSIDE THE BUCKET.','HE COULD NOT SEE WHO WON, ONLY THAT HE STOOD.'],news:['EXTRA! EXTRA! READ ALL ABOUT THE KNOCKOUT!','HE DELIVERED THE FINAL EDITION ON TIME.'],caveman:['UNGH. ROCK HIT HARD. GROUND SHAKE GOOD.','CAVEMAN INVENTED THE VICTORY DANCE.'],swatter:['THWACK! NOT A SINGLE FLY LEFT IN THE KITCHEN.','SWATTER GRAN SET THE TEAPOT BACK ON.'],ronin:['ONE STEP, TWO CUTS, ONE PERFECT TSUKI.','KENSEI SHEATHED HIS LONG ODACHI IN SILENCE.'],axeman:['TIMBERRRR!! THE GIANT AXE TIPPED HIM RIGHT OVER.','HE STOOD BACK UP AND SALUTED ANYWAY.'],monkey:['OOH-OOH-AAH-AAH!! BONGO PEELED THE GOLDEN BANANA.','THE WHOLE CANOPY CHEERED FROM THE VINES.'],ninja:['TWO SHADOWS CROSSED. NEITHER MADE A SOUND.','KAGE VANISHED IN A PUFF OF WET INK.'],paladin:['HEAVY STEEL. NOBLE FOOTWORK. UNBROKEN VOW.','SIR VALIANT PLANTED HIS GREATSWORD IN VICTORY.'],priest:['FATHER INK WALKED SERENELY OFF THE CLIFF INTO THE SUNSET.','BLESSED BE THE RING-OUT.'],shaolin:['THE BO-STAFF TOUCHED STONE AND THE DUST SETTLED.','MASTER BO BOWED IN PERFECT STILLNESS.'],kaze:['TWO KUNAIS FLASHED ONCE IN THE BAMBOO WIND.','KAZE WAS ALREADY GONE.'],batter:['CRACK!! WALK-OFF GRAND SLAM!','CASEY FLIPPED HIS BAT AND ROUNDED THE BASES.'],buster:['LIMIT BROKEN. BUSTER BLADE RESTED ON HIS SHOULDER.','CLOUDBLADE WALKED AWAY INTO THE MIST.'],aegis:['THE HEATER SHIELD HELD EVERY BLOW.','SIR AEGIS SALUTED WITH UNBROKEN STEEL.'],lancer:['UNHORSED AT FULL GALLOP!','SIR LANCE RAISED THE TOURNAMENT PENNANT.'],noir:['THE RAIN NEVER STOPS IN BASIN CITY.','ONLY THE CRIMSON TIE KEPT ITS COLOR.'],sniper:['ONE LOCK. ONE BREATH. TARGET DOWN.','DEADEYE VANISHED FROM THE CLOCKTOWER.'],kingpin:['NOT A CREASE ON THE WHITE SUIT.','THE ENTIRE UNDERWORLD BOWS TO THE KINGPIN.'],whip:['THE IRON CHAIN COILED IN TOTAL SILENCE.','VEX CHAIN CONTROLLED EVERY INCH OF SPACE.'],breacher:['BREACH COMPLETE. ROOM SECURED.','SGT. BREACH RACKED THE PUMP ONE LAST TIME.'],demoman:['CLICK. BOOM. PROBLEM SOLVED.','SAPPER BOOM WALKED AWAY FROM THE EXPLOSION.'],recon:['TARGET MARKED. DRONE RETURNING TO BASE.','GHOST OPS FADED BACK INTO GREEN NIGHT VISION.'],elektra:['CRIMSON RIBBONS SETTLED IN THE ROOFTOP BREEZE.','ELEKTRA SPUN BOTH SAI CLEAN.'],samus:['MISSION COMPLETE. CHARGE SHOT STORED.','SAMUS INK BOARDED HER GUNSHIP.'],yogamom:['INHALE DEEPLY... AND SALUTE THE SUN!','GREAT BALANCE AND POSTURE TODAY!'],ryu:['AT DAWN THE CHAMPION IS GONE.','HIS NEXT FIGHT IS SOMEWHERE AHEAD.'],ken:['THE CROWD ROARS FOR KEN.','HE HAS ONE MORE DATE TO KEEP.'],chunli:['THE LAST BATTLE IS OVER.','CHUN-LI CAN CHOOSE HER OWN FUTURE.'],guile:['GUILE LOWERS HIS FISTS.','THIS TIME HE GOES HOME.'],honda:['A SUMO WRESTLER STANDS TALLEST.','HONDA TAKES HIS VICTORY TO JAPAN.'],blanka:['A FAMILIAR VOICE CALLS HIS NAME.','JIMMY HAS FOUND HIS FAMILY.'],zangief:['THE RED CYCLONE RETURNS IN TRIUMPH.','TONIGHT HIS COUNTRY DANCES.'],dhalsim:['THE TOURNAMENT FALLS SILENT.','DHALSIM RETURNS TO HIS FAMILY.']};
  const ATTR={// walkFwd, jumpLift, reach, power, walkBack, jumpX
    ryu:[2.0,8.8,1.0,1.0,1.50,2.85],ken:[2.0,8.8,1.0,1.0,1.50,2.85],
    chunli:[2.50,9.4,.98,.91,1.95,3.15],guile:[2.05,8.7,1.04,1.02,1.65,2.75],
    honda:[1.45,8.2,1.01,1.12,1.15,2.35],blanka:[1.90,9.1,1.02,1.01,1.45,3.05],
    zangief:[1.18,8.0,1.10,1.19,0.90,2.20],dhalsim:[1.10,6.8,1.10,.91,0.88,1.85],
    balrog:[2.00,8.6,1.12,1.10,1.60,2.75],vega:[2.95,9.6,1.16,.94,2.35,3.35],
    sagat:[1.85,8.9,1.22,1.09,1.45,2.75],bison:[2.20,9.0,1.08,1.11,1.70,3.00],
    bored:[2.08,8.9,1.02,1.00,1.65,2.85],robber:[2.18,9.0,1.06,1.04,1.70,2.92],
    neo:[2.12,8.9,1.04,0.98,1.66,2.86],bolt:[1.92,8.6,1.08,1.08,1.48,2.68],
    kuro:[2.34,9.2,1.02,1.02,1.80,3.08],roller:[2.20,9.0,1.02,1.00,1.70,2.95],
    bubba:[1.72,8.4,1.08,1.14,1.34,2.50],janitor:[1.96,8.8,1.08,0.96,1.54,2.80],
    bride:[2.40,9.3,1.08,1.02,1.86,3.14],ash:[1.96,8.7,1.08,1.10,1.52,2.72],
    rocky:[2.14,8.8,1.02,1.08,1.66,2.86],knight:[1.90,8.6,1.16,1.14,1.48,2.66],
    news:[2.38,9.2,1.04,0.98,1.84,3.12],caveman:[1.62,8.4,1.06,1.20,1.26,2.42],
    swatter:[2.32,9.2,1.06,0.96,1.80,3.04],ronin:[2.16,9.0,1.16,1.06,1.70,2.94],
    axeman:[1.58,8.3,1.18,1.22,1.24,2.38],monkey:[2.52,9.5,1.04,0.98,1.94,3.26],
    ninja:[2.58,9.5,1.06,1.02,2.00,3.30],paladin:[1.84,8.6,1.22,1.18,1.44,2.62],
    priest:[2.12,9.0,1.08,1.02,1.66,2.92],shaolin:[2.34,9.3,1.18,1.04,1.84,3.12],
    kaze:[2.62,9.6,1.08,1.02,2.04,3.34],
    inkgoblin:[2.65,9.5,0.92,0.84,2.05,3.25],bouncer:[1.55,8.0,1.12,1.20,1.20,2.30],
    shadowink:[2.55,9.4,1.10,1.04,1.98,3.20],boss_king:[1.85,8.5,1.18,1.22,1.42,2.60],
    boss_mecha:[1.65,8.2,1.20,1.26,1.30,2.45],boss_reaper:[2.30,9.2,1.24,1.20,1.80,3.06]
  };
  // Ink Circuit per-character movement & distinct fighting-style feel overrides (classic SF2 mode keeps ATTR untouched!).
  const INK_ATTR={
    honda:[1.88,8.6,1.04,1.08,1.45,2.65],
    blanka:[2.36,9.4,1.08,1.02,1.82,3.18],
    ken:[2.22,9.1,1.02,0.98,1.70,2.98],
    guile:[2.20,8.9,1.04,1.00,1.75,2.85],
    dhalsim:[1.48,7.3,1.10,0.94,1.16,2.15],
    nib:[2.30,9.1,1.04,1.00,1.75,3.00],
    bored:[1.96,8.8,1.02,1.00,1.56,2.76],
    robber:[2.16,9.0,1.06,1.05,1.68,2.92],
    neo:[2.12,8.9,1.04,1.00,1.66,2.88],
    bolt:[1.92,8.6,1.10,1.08,1.48,2.70],
    kuro:[2.34,9.2,1.02,1.02,1.82,3.10],
    roller:[2.20,9.0,1.04,1.00,1.72,2.96],
    bubba:[1.74,8.4,1.08,1.14,1.36,2.52],
    janitor:[1.98,8.8,1.10,0.96,1.56,2.82],
    bride:[2.40,9.3,1.08,1.02,1.86,3.16],
    ash:[1.98,8.7,1.08,1.10,1.54,2.74],
    rocky:[2.16,8.8,1.02,1.08,1.68,2.88],
    knight:[1.92,8.6,1.16,1.15,1.50,2.68],
    news:[2.38,9.2,1.05,0.98,1.84,3.14],
    caveman:[1.64,8.4,1.06,1.20,1.28,2.44],
    swatter:[2.34,9.2,1.06,0.97,1.82,3.06],
    ronin:[2.18,9.0,1.16,1.07,1.72,2.96],
    axeman:[1.60,8.3,1.18,1.22,1.26,2.40],
    monkey:[2.54,9.5,1.04,0.99,1.96,3.28],
    ninja:[2.60,9.5,1.06,1.03,2.02,3.32],
    paladin:[1.86,8.6,1.22,1.18,1.46,2.64],
    priest:[2.14,9.1,1.08,1.02,1.68,2.94],
    shaolin:[2.36,9.4,1.18,1.05,1.86,3.14],
    kaze:[2.64,9.6,1.08,1.03,2.06,3.36],
    batter:[2.28,9.1,1.12,1.10,1.76,3.06],
    buster:[2.30,9.1,1.24,1.14,1.80,3.10],
    aegis:[1.98,8.7,1.14,1.12,1.54,2.76],
    lancer:[2.16,9.0,1.26,1.12,1.68,2.98],
    noir:[2.10,8.9,1.08,1.15,1.62,2.88],
    sniper:[2.28,9.1,1.14,1.06,1.78,3.04],
    kingpin:[1.56,8.2,1.20,1.26,1.22,2.38],
    whip:[2.24,9.1,1.28,1.06,1.74,3.02],
    breacher:[1.96,8.7,1.14,1.14,1.52,2.76],
    demoman:[2.06,8.9,1.14,1.14,1.60,2.86],
    recon:[2.56,9.5,1.08,1.04,1.98,3.28],
    elektra:[2.68,9.7,1.08,1.05,2.10,3.40],
    samus:[2.16,9.1,1.16,1.10,1.68,2.94],
    yogamom:[2.38,9.3,1.08,1.05,1.86,3.16],
    inkgoblin:[2.68,9.5,0.94,0.85,2.08,3.28],
    bouncer:[1.58,8.1,1.12,1.20,1.22,2.34],
    shadowink:[2.58,9.4,1.10,1.05,2.00,3.22],
    boss_king:[1.88,8.6,1.18,1.22,1.45,2.64],
    boss_mecha:[1.68,8.3,1.20,1.26,1.32,2.48],
    boss_reaper:[2.34,9.3,1.24,1.20,1.82,3.08]
  };
  const INK_STYLE={
    ryu:{tag:'brawler',pStart:0,pRec:1,pRange:3,pDmg:1,pHs:0,pSlide:0.3,kStart:0,kRec:1,kRange:2,kHs:0,kSlide:0.4,chainCarry:2.2,minCancel:6},
    honda:{tag:'soldier',pStart:1,pRec:2,pRange:8,pDmg:1,pHs:0,pSlide:0.3,kStart:1,kRec:2,kRange:2,kHs:0,kSlide:0.4,chainCarry:2.1,minCancel:6},
    blanka:{tag:'alien',pStart:0,pRec:1,pRange:6,pDmg:1,pHs:0,pSlide:0.5,kStart:0,kRec:1,kRange:8,kDmg:1,kHs:0,kSlide:0.5,chainCarry:2.3,minCancel:6},
    guile:{tag:'guitar',pStart:1,pRec:2,pRange:9,pHs:0,kStart:0,kRec:1,kRange:-2,kHs:0,chainCarry:2.2,minCancel:6},
    ken:{tag:'skeleton',pStart:0,pRec:1,pRange:5,pDmg:0,pHs:0,pSlide:0.35,kStart:0,kRec:1,kRange:5,kDmg:0,kHs:0,kSlide:0.4,chainCarry:2.2,minCancel:6},
    chunli:{tag:'bag',pStart:1,pRec:2,pRange:6,pDmg:1,pHs:0,pSlide:0.3,kStart:0,kRec:1,kRange:-5,kDmg:-1,kHs:0,chainCarry:2.3,minCancel:6},
    zangief:{tag:'lurcher',pStart:2,pRec:3,pRange:4,pDmg:1,pHs:1,pSlide:1.0,kStart:2,kRec:3,kRange:0,kDmg:0,kHs:1,kSlide:0.5,chainCarry:2.5,minCancel:7},
    dhalsim:{tag:'robofist',pStart:1,pRec:2,pRange:5,pDmg:1,pHs:0,pSlide:0.6,kStart:1,kRec:2,kRange:-4,kHs:1,chainCarry:2.1,minCancel:6},
    nib:{tag:'iaido',pStart:3,pRec:3,pRange:8,pDmg:1,pHs:0,pSlide:0.35,kStart:2,kRec:3,kRange:3,kHs:0,kSlide:0.35,chainCarry:2.2,minCancel:6},
    bored:{tag:'bored',pStart:1,pRec:0,pRange:4,pDmg:0,pHs:0,pSlide:0.3,kStart:0,kRec:0,kRange:5,kDmg:0,kHs:0,kSlide:0.35,chainCarry:2.2,minCancel:6},
    robber:{tag:'burglar',pStart:1,pRec:2,pRange:9,pDmg:2,pHs:1,pSlide:0.5,kStart:0,kRec:1,kRange:3,kHs:0,kSlide:0.5,chainCarry:2.3,minCancel:6},
    neo:{tag:'homebot',pStart:0,pRec:1,pRange:5,pDmg:1,pHs:0,pSlide:0.45,kStart:0,kRec:1,kRange:3,kHs:0,kSlide:0.4,chainCarry:2.2,minCancel:6},
    bolt:{tag:'boltman',pStart:1,pRec:2,pRange:9,pDmg:2,pHs:1,pSlide:0.4,kStart:1,kRec:2,kRange:3,kHs:0,kSlide:0.4,chainCarry:2.2,minCancel:6},
    kuro:{tag:'karate',pStart:0,pRec:1,pRange:4,pDmg:1,pHs:0,pSlide:0.5,kStart:0,kRec:1,kRange:7,kDmg:1,kHs:0,kSlide:0.55,chainCarry:2.3,minCancel:6},
    roller:{tag:'gambler',pStart:0,pRec:1,pRange:5,pDmg:1,pHs:0,pSlide:0.45,kStart:0,kRec:1,kRange:4,kHs:0,kSlide:0.4,chainCarry:2.2,minCancel:6},
    bubba:{tag:'shovel',pStart:2,pRec:2,pRange:9,pDmg:2,pHs:1,pSlide:0.45,kStart:1,kRec:2,kRange:2,kDmg:1,kHs:1,kSlide:0.4,chainCarry:2.2,minCancel:6},
    janitor:{tag:'spacemop',pStart:1,pRec:1,pRange:9,pDmg:0,pHs:0,pSlide:0.35,kStart:0,kRec:1,kRange:4,kHs:0,kSlide:0.4,chainCarry:2.2,minCancel:6},
    bride:{tag:'katana',pStart:0,pRec:1,pRange:9,pDmg:1,pHs:0,pSlide:0.5,kStart:0,kRec:1,kRange:5,kHs:0,kSlide:0.5,chainCarry:2.3,minCancel:6},
    ash:{tag:'chainsaw',pStart:1,pRec:2,pRange:8,pDmg:2,pHs:1,pSlide:0.45,kStart:1,kRec:2,kRange:3,kHs:0,kSlide:0.45,chainCarry:2.3,minCancel:6},
    rocky:{tag:'underdog',pStart:0,pRec:1,pRange:4,pDmg:2,pHs:1,pSlide:0.55,kStart:0,kRec:1,kRange:2,kDmg:1,kHs:0,kSlide:0.5,chainCarry:2.3,minCancel:6},
    knight:{tag:'morgenstern',pStart:2,pRec:2,pRange:20,pDmg:3,pHs:1,pSlide:0.45,kStart:1,kRec:1,kRange:6,kDmg:1,kHs:0,kSlide:0.45,chainCarry:2.3,minCancel:6},
    news:{tag:'newspaper',pStart:0,pRec:1,pRange:7,pDmg:1,pHs:0,pSlide:0.5,kStart:0,kRec:1,kRange:5,kDmg:0,kHs:0,kSlide:0.5,chainCarry:2.3,minCancel:6},
    caveman:{tag:'caveman',pStart:2,pRec:3,pRange:6,pDmg:3,pHs:1,pSlide:0.65,kStart:2,kRec:2,kRange:3,kDmg:1,kHs:1,kSlide:0.5,chainCarry:2.5,minCancel:7},
    swatter:{tag:'fliegenklatsche',pStart:0,pRec:0,pRange:13,pDmg:0,pHs:0,pSlide:0.5,kStart:0,kRec:1,kRange:3,kDmg:0,kHs:0,kSlide:0.45,chainCarry:2.3,minCancel:5},
    ronin:{tag:'samurai',pStart:1,pRec:1,pRange:18,pDmg:2,pHs:0,pSlide:0.85,kStart:0,kRec:1,kRange:4,kDmg:0,kHs:0,kSlide:0.65,chainCarry:2.5,minCancel:6},
    axeman:{tag:'greataxe',pStart:3,pRec:3,pRange:22,pDmg:4,pHs:1,pSlide:0.75,kStart:2,kRec:2,kRange:4,kDmg:1,kHs:1,kSlide:0.5,chainCarry:2.5,minCancel:7},
    monkey:{tag:'monkey',pStart:0,pRec:0,pRange:6,pDmg:0,pHs:0,pSlide:0.7,kStart:0,kRec:0,kRange:8,kDmg:0,kHs:0,kSlide:0.75,chainCarry:2.4,minCancel:5},
    ninja:{tag:'twinblade',pStart:0,pRec:0,pRange:10,pDmg:1,pHs:0,pSlide:0.8,kStart:0,kRec:0,kRange:6,kDmg:0,kHs:0,kSlide:0.75,chainCarry:2.5,minCancel:5},
    paladin:{tag:'greatsword',pStart:2,pRec:2,pRange:28,pDmg:3,pHs:1,pSlide:1.05,kStart:1,kRec:1,kRange:6,kDmg:1,kHs:0,kSlide:0.75,chainCarry:2.8,minCancel:6},
    priest:{tag:'holycross',pStart:1,pRec:1,pRange:14,pDmg:1,pHs:0,pSlide:0.65,kStart:0,kRec:1,kRange:6,kDmg:0,kHs:0,kSlide:0.60,chainCarry:2.4,minCancel:6},
    shaolin:{tag:'bostaff',pStart:0,pRec:0,pRange:24,pDmg:1,pHs:0,pSlide:0.85,kStart:0,kRec:0,kRange:14,kDmg:1,kHs:0,kSlide:0.90,chainCarry:2.6,minCancel:5},
    kaze:{tag:'twinkunai',pStart:0,pRec:0,pRange:14,pDmg:1,pHs:0,pSlide:0.95,kStart:0,kRec:0,kRange:8,kDmg:0,kHs:0,kSlide:0.85,chainCarry:2.6,minCancel:5},
    batter:{tag:'slugger',pStart:0,pRec:1,pRange:14,pDmg:2,pHs:0,pSlide:0.65,kStart:0,kRec:1,kRange:6,kDmg:0,kHs:0,kSlide:0.65,chainCarry:2.4,minCancel:6},
    buster:{tag:'bustersword',pStart:1,pRec:1,pRange:28,pDmg:3,pHs:1,pSlide:0.95,kStart:0,kRec:1,kRange:8,kDmg:1,kHs:0,kSlide:0.70,chainCarry:2.6,minCancel:6},
    aegis:{tag:'shieldknight',pStart:1,pRec:1,pRange:16,pDmg:2,pHs:1,pSlide:0.70,kStart:1,kRec:1,kRange:10,kDmg:1,kHs:0,kSlide:0.80,chainCarry:2.5,minCancel:6},
    lancer:{tag:'joustlance',pStart:1,pRec:1,pRange:30,pDmg:2,pHs:0,pSlide:0.95,kStart:0,kRec:1,kRange:8,kDmg:1,kHs:0,kSlide:0.75,chainCarry:2.6,minCancel:6},
    noir:{tag:'sincity',pStart:1,pRec:1,pRange:10,pDmg:3,pHs:1,pSlide:0.70,kStart:1,kRec:1,kRange:6,kDmg:1,kHs:0,kSlide:0.65,chainCarry:2.5,minCancel:6},
    sniper:{tag:'lasersniper',pStart:1,pRec:1,pRange:18,pDmg:2,pHs:0,pSlide:0.55,kStart:0,kRec:1,kRange:8,kDmg:0,kHs:0,kSlide:0.70,chainCarry:2.3,minCancel:6},
    kingpin:{tag:'kingpin',pStart:2,pRec:2,pRange:18,pDmg:4,pHs:1,pSlide:0.85,kStart:2,kRec:2,kRange:10,kDmg:2,kHs:1,kSlide:0.80,chainCarry:2.7,minCancel:7},
    whip:{tag:'chainwhip',pStart:1,pRec:1,pRange:32,pDmg:1,pHs:0,pSlide:0.65,kStart:0,kRec:1,kRange:12,kDmg:0,kHs:0,kSlide:0.65,chainCarry:2.4,minCancel:6},
    breacher:{tag:'breacher',pStart:1,pRec:2,pRange:18,pDmg:3,pHs:1,pSlide:0.70,kStart:1,kRec:1,kRange:8,kDmg:1,kHs:0,kSlide:0.75,chainCarry:2.5,minCancel:6},
    demoman:{tag:'demoman',pStart:1,pRec:2,pRange:16,pDmg:3,pHs:1,pSlide:0.60,kStart:1,kRec:1,kRange:6,kDmg:1,kHs:0,kSlide:0.60,chainCarry:2.4,minCancel:6},
    recon:{tag:'reconops',pStart:0,pRec:0,pRange:12,pDmg:1,pHs:0,pSlide:0.85,kStart:0,kRec:0,kRange:8,kDmg:0,kHs:0,kSlide:0.85,chainCarry:2.5,minCancel:5},
    elektra:{tag:'twinsai',pStart:0,pRec:0,pRange:14,pDmg:1,pHs:0,pSlide:0.95,kStart:0,kRec:0,kRange:10,kDmg:1,kHs:0,kSlide:0.90,chainCarry:2.6,minCancel:5},
    samus:{tag:'bountyhunter',pStart:1,pRec:1,pRange:20,pDmg:2,pHs:0,pSlide:0.65,kStart:0,kRec:1,kRange:8,kDmg:1,kHs:0,kSlide:0.65,chainCarry:2.4,minCancel:6},
    yogamom:{tag:'wiifityoga',pStart:0,pRec:0,pRange:10,pDmg:1,pHs:0,pSlide:0.70,kStart:0,kRec:0,kRange:10,kDmg:1,kHs:0,kSlide:0.75,chainCarry:2.4,minCancel:5},
    balrog:{tag:'boxer',pStart:1,pRec:1,pRange:2,pDmg:0,pHs:0,pSlide:0.45,chainCarry:2.2,minCancel:6},
    vega:{tag:'fencer',pStart:0,pRec:1,pRange:6,pDmg:-1,kStart:0,kRec:1,chainCarry:2.1,minCancel:6},
    sagat:{tag:'muaythai',pStart:1,pRec:2,pHs:0,kStart:1,kRec:2,kRange:3,kDmg:0,kHs:1,chainCarry:2.2,minCancel:6},
    bison:{tag:'imperious',pStart:1,pRec:1,pHs:0,kSlide:0.35,chainCarry:2.2,minCancel:6},
    inkgoblin:{tag:'scribbleimp',pStart:-1,pRec:0,pRange:2,pDmg:-2,pHs:0,pSlide:0.6,kStart:-1,kRec:0,kRange:2,kDmg:-2,kHs:0,kSlide:0.6,chainCarry:2.2,minCancel:5},
    bouncer:{tag:'bouncer',pStart:2,pRec:2,pRange:10,pDmg:3,pHs:1,pSlide:0.6,kStart:1,kRec:2,kRange:4,kDmg:1,kHs:1,kSlide:0.5,chainCarry:2.4,minCancel:7},
    shadowink:{tag:'shadowink',pStart:0,pRec:0,pRange:10,pDmg:1,pHs:0,pSlide:0.65,kStart:0,kRec:0,kRange:6,kDmg:0,kHs:0,kSlide:0.55,chainCarry:2.4,minCancel:5},
    boss_king:{tag:'inkmonarch',pStart:2,pRec:2,pRange:16,pDmg:3,pHs:1,pSlide:0.6,kStart:1,kRec:2,kRange:6,kDmg:1,kHs:1,kSlide:0.5,chainCarry:2.5,minCancel:7},
    boss_mecha:{tag:'mechaboss',pStart:2,pRec:2,pRange:14,pDmg:4,pHs:1,pSlide:0.5,kStart:2,kRec:2,kRange:6,kDmg:2,kHs:1,kSlide:0.5,chainCarry:2.4,minCancel:7},
    boss_reaper:{tag:'lorderaser',pStart:1,pRec:1,pRange:22,pDmg:3,pHs:1,pSlide:0.8,kStart:0,kRec:1,kRange:8,kDmg:1,kHs:0,kSlide:0.6,chainCarry:2.5,minCancel:6}
  };
  const attrOf=f=>(ink&&INK_ATTR[f.id])||ATTR[f.style];
  const styleSpecOf=f=>(ink&&INK_STYLE[f.id])||null;
  // ZERO SECONDARY PLATFORMS: 3 true double-size Smash-scale void-edge primary islands with huge generous blast zones!
  const STAGE_PLATFORMS={};
  const platformsFor=()=>[];
  const mkStage=(index,id,name,x1,x2,widthTag,y,thickness,topB=-270,botB=540)=>({
    id,index,name,widthTag,width:x2-x1,x1,x2,y,thickness,platforms:[],
    blastZone:{left:x1-300,right:x2+300,top:topB,bottom:botB}
  });
  const FALLBACK_INK_STAGES={
    kyoto:   mkStage(0, 'kyoto',   'MEADOW LEDGE',     -88, 472,'STANDARD',189,46,-270,540),
    mesa:    mkStage(1, 'mesa',    'OLD TOWN ROOF',   -123, 507,'WIDE',    188,48,-275,550),
    rooftop: mkStage(2, 'rooftop', 'ORCHARD BRIDGE',   -58, 442,'COMPACT', 189,48,-265,530)
  };
  const LEGACY_STAGE_MAP={
    ryu:'kyoto',chunli:'kyoto',nib:'kyoto',honda:'kyoto',guile:'kyoto',kuro:'kyoto',bubba:'kyoto',bride:'kyoto',ash:'kyoto',caveman:'kyoto',
    blanka:'mesa',zangief:'mesa',ken:'mesa',vega:'mesa',sagat:'mesa',bolt:'mesa',rocky:'mesa',knight:'mesa',
    dhalsim:'rooftop',bored:'rooftop',robber:'rooftop',neo:'rooftop',roller:'rooftop',janitor:'rooftop',news:'rooftop',balrog:'rooftop',bison:'rooftop'
  };
  const GALLERY_STAGE_IDS=['kyoto','mesa','rooftop'];
  const ALL_STAGE_IDS=GALLERY_STAGE_IDS.slice();
  const VALID_MOODS=['clear','high_noon','twilight','storm'];
  function activeStageIds(){
    const list=window.WWInkStages?.listStages?.();
    if(Array.isArray(list)&&list.length>0&&list.length<=3)return list.map(s=>s.id);
    return GALLERY_STAGE_IDS;
  }
  function fallbackMainStage(stageId){
    if(typeof stageId==='number'){
      const ids=activeStageIds();
      const id=ids[((Math.floor(stageId)%ids.length)+ids.length)%ids.length];
      return FALLBACK_INK_STAGES[id]||FALLBACK_INK_STAGES.kyoto;
    }
    const mapped=FALLBACK_INK_STAGES[stageId]?stageId:(LEGACY_STAGE_MAP[stageId]||'kyoto');
    return FALLBACK_INK_STAGES[mapped]||FALLBACK_INK_STAGES.kyoto;
  }
  function getMainStage(stageId){
    if(!ink)return null;
    const ext=window.WWInkStages?.getStageDef?.(stageId);
    if(ext&&Number.isFinite(ext.x1)&&Number.isFinite(ext.x2)&&(!GALLERY_STAGE_IDS.includes(stageId)||ext.id===stageId)){
      const bz=ext.blastZone||{left:ext.x1-300,right:ext.x2+300,top:-260,bottom:485};
      return {...ext,thickness:ext.thickness||48,platforms:[],blastZone:{...bz}};
    }
    const fb=fallbackMainStage(stageId);
    return {...fb,platforms:[],blastZone:{...fb.blastZone}};
  }
  const mkPhys=s=>({walkBackSpeed:Math.round(s.walkSpeed*0.78*100)/100,shortHopMul:0.72,maxAirJumps:1,jumpSquat:3,airLagDelta:0,armorPct:0,tipperBonus:0,reachSweetspotBonus:0,...s});
  const FALLBACK_INK_PHYSICS={
    ryu:    mkPhys({weight:100,walkSpeed:2.30,runSpeed:4.15,groundAccel:0.44,traction:0.48,jumpVel:7.45,doubleJumpVel:7.1,gravity:0.36,fallSpeed:4.9,fastFallSpeed:7.8,airAccel:0.27,airMaxSpeed:3.10,kbResist:1.00}),
    guile:  mkPhys({weight:94, walkSpeed:2.40,runSpeed:4.30,groundAccel:0.46,traction:0.46,jumpVel:7.55,doubleJumpVel:7.2,gravity:0.35,fallSpeed:4.8,fastFallSpeed:7.7,airAccel:0.28,airMaxSpeed:3.20,kbResist:0.97}),
    ken:    mkPhys({weight:76, walkSpeed:2.60,runSpeed:4.85,groundAccel:0.54,traction:0.50,jumpVel:7.75,doubleJumpVel:7.4,gravity:0.35,fallSpeed:4.6,fastFallSpeed:7.7,airAccel:0.31,airMaxSpeed:3.55,kbResist:0.88,airLagDelta:-2}),
    blanka: mkPhys({weight:86, walkSpeed:2.68,runSpeed:4.95,groundAccel:0.56,traction:0.44,jumpVel:7.90,doubleJumpVel:7.5,gravity:0.39,fallSpeed:5.3,fastFallSpeed:8.4,airAccel:0.30,airMaxSpeed:3.55,kbResist:0.93}),
    zangief:mkPhys({weight:132,walkSpeed:1.78,runSpeed:3.25,groundAccel:0.32,traction:0.42,jumpVel:7.10,doubleJumpVel:6.7,gravity:0.41,fallSpeed:5.5,fastFallSpeed:8.3,airAccel:0.21,airMaxSpeed:2.55,kbResist:1.18,armorPct:10}),
    honda:  mkPhys({weight:118,walkSpeed:2.04,runSpeed:3.72,groundAccel:0.38,traction:0.48,jumpVel:7.35,doubleJumpVel:6.9,gravity:0.38,fallSpeed:5.2,fastFallSpeed:8.1,airAccel:0.24,airMaxSpeed:2.85,kbResist:1.11}),
    dhalsim:mkPhys({weight:92, walkSpeed:1.92,runSpeed:3.56,groundAccel:0.36,traction:0.36,jumpVel:6.80,doubleJumpVel:6.8,gravity:0.29,fallSpeed:4.1,fastFallSpeed:6.6,airAccel:0.27,airMaxSpeed:2.95,kbResist:0.95,reachSweetspotBonus:0.18}),
    chunli: mkPhys({weight:88, walkSpeed:2.44,runSpeed:4.40,groundAccel:0.48,traction:0.48,jumpVel:7.55,doubleJumpVel:7.3,gravity:0.34,fallSpeed:4.5,fastFallSpeed:7.3,airAccel:0.28,airMaxSpeed:3.25,kbResist:0.94}),
    nib:    mkPhys({weight:90, walkSpeed:2.52,runSpeed:4.62,groundAccel:0.50,traction:0.52,jumpVel:7.65,doubleJumpVel:7.3,gravity:0.37,fallSpeed:5.0,fastFallSpeed:7.9,airAccel:0.29,airMaxSpeed:3.35,kbResist:0.96,tipperBonus:0.20}),
    robber: mkPhys({weight:96, walkSpeed:2.50,runSpeed:4.70,groundAccel:0.52,traction:0.42,jumpVel:7.65,doubleJumpVel:7.2,gravity:0.36,fallSpeed:4.9,fastFallSpeed:7.8,airAccel:0.29,airMaxSpeed:3.38,kbResist:0.98}),
    bored:  mkPhys({weight:78, walkSpeed:2.22,runSpeed:4.02,groundAccel:0.44,traction:0.50,jumpVel:7.40,doubleJumpVel:7.2,gravity:0.35,fallSpeed:4.7,fastFallSpeed:7.5,airAccel:0.29,airMaxSpeed:3.15,kbResist:0.89}),
    neo:    mkPhys({weight:96, walkSpeed:2.38,runSpeed:4.35,groundAccel:0.48,traction:0.56,jumpVel:7.50,doubleJumpVel:7.2,gravity:0.34,fallSpeed:4.6,fastFallSpeed:7.5,airAccel:0.28,airMaxSpeed:3.22,kbResist:0.98}),
    bolt:   mkPhys({weight:108,walkSpeed:2.12,runSpeed:3.92,groundAccel:0.40,traction:0.48,jumpVel:7.35,doubleJumpVel:7.0,gravity:0.38,fallSpeed:5.1,fastFallSpeed:8.0,airAccel:0.25,airMaxSpeed:2.95,kbResist:1.05}),
    kuro:   mkPhys({weight:88, walkSpeed:2.62,runSpeed:4.88,groundAccel:0.54,traction:0.54,jumpVel:7.75,doubleJumpVel:7.4,gravity:0.36,fallSpeed:4.9,fastFallSpeed:7.9,airAccel:0.31,airMaxSpeed:3.48,kbResist:0.95}),
    roller: mkPhys({weight:80, walkSpeed:2.46,runSpeed:4.55,groundAccel:0.50,traction:0.44,jumpVel:7.55,doubleJumpVel:7.3,gravity:0.34,fallSpeed:4.6,fastFallSpeed:7.5,airAccel:0.30,airMaxSpeed:3.30,kbResist:0.90}),
    bubba:  mkPhys({weight:124,walkSpeed:1.92,runSpeed:3.55,groundAccel:0.35,traction:0.46,jumpVel:7.20,doubleJumpVel:6.8,gravity:0.40,fallSpeed:5.4,fastFallSpeed:8.2,airAccel:0.23,airMaxSpeed:2.72,kbResist:1.14,armorPct:6}),
    janitor:mkPhys({weight:90, walkSpeed:2.24,runSpeed:4.10,groundAccel:0.42,traction:0.38,jumpVel:7.60,doubleJumpVel:7.4,gravity:0.28,fallSpeed:4.0,fastFallSpeed:6.8,airAccel:0.29,airMaxSpeed:3.18,kbResist:0.94}),
    bride:  mkPhys({weight:84, walkSpeed:2.70,runSpeed:5.02,groundAccel:0.56,traction:0.52,jumpVel:7.80,doubleJumpVel:7.4,gravity:0.36,fallSpeed:4.9,fastFallSpeed:8.0,airAccel:0.32,airMaxSpeed:3.56,kbResist:0.92,tipperBonus:0.16}),
    ash:    mkPhys({weight:112,walkSpeed:2.16,runSpeed:3.98,groundAccel:0.42,traction:0.48,jumpVel:7.40,doubleJumpVel:7.0,gravity:0.38,fallSpeed:5.2,fastFallSpeed:8.0,airAccel:0.25,airMaxSpeed:2.98,kbResist:1.08,armorPct:6}),
    rocky:  mkPhys({weight:106,walkSpeed:2.34,runSpeed:4.28,groundAccel:0.48,traction:0.52,jumpVel:7.45,doubleJumpVel:7.1,gravity:0.37,fallSpeed:5.0,fastFallSpeed:7.9,airAccel:0.27,airMaxSpeed:3.12,kbResist:1.07,armorPct:6}),
    knight: mkPhys({weight:124,walkSpeed:1.98,runSpeed:3.72,groundAccel:0.38,traction:0.48,jumpVel:7.25,doubleJumpVel:6.85,gravity:0.39,fallSpeed:5.3,fastFallSpeed:8.2,airAccel:0.24,airMaxSpeed:2.82,kbResist:1.14,armorPct:8}),
    news:   mkPhys({weight:80, walkSpeed:2.68,runSpeed:4.96,groundAccel:0.56,traction:0.48,jumpVel:7.80,doubleJumpVel:7.45,gravity:0.34,fallSpeed:4.5,fastFallSpeed:7.5,airAccel:0.32,airMaxSpeed:3.55,kbResist:0.90,airLagDelta:-1}),
    caveman:mkPhys({weight:136,walkSpeed:1.82,runSpeed:3.35,groundAccel:0.34,traction:0.44,jumpVel:7.25,doubleJumpVel:6.85,gravity:0.42,fallSpeed:5.6,fastFallSpeed:8.5,airAccel:0.22,airMaxSpeed:2.62,kbResist:1.20,armorPct:10}),
    swatter:mkPhys({weight:82, walkSpeed:2.52,runSpeed:4.65,groundAccel:0.52,traction:0.50,jumpVel:7.65,doubleJumpVel:7.35,gravity:0.34,fallSpeed:4.5,fastFallSpeed:7.4,airAccel:0.30,airMaxSpeed:3.38,kbResist:0.91}),
    ronin:  mkPhys({weight:96, walkSpeed:2.34,runSpeed:4.38,groundAccel:0.48,traction:0.56,jumpVel:7.60,doubleJumpVel:7.25,gravity:0.37,fallSpeed:5.0,fastFallSpeed:7.9,airAccel:0.28,airMaxSpeed:3.24,kbResist:0.99,tipperBonus:0.22}),
    axeman: mkPhys({weight:128,walkSpeed:1.76,runSpeed:3.28,groundAccel:0.34,traction:0.42,jumpVel:7.15,doubleJumpVel:6.80,gravity:0.41,fallSpeed:5.5,fastFallSpeed:8.4,airAccel:0.22,airMaxSpeed:2.60,kbResist:1.18,armorPct:10}),
    monkey: mkPhys({weight:84, walkSpeed:2.65,runSpeed:5.05,groundAccel:0.56,traction:0.54,jumpVel:7.95,doubleJumpVel:7.65,gravity:0.35,fallSpeed:4.8,fastFallSpeed:7.8,airAccel:0.32,airMaxSpeed:3.55,kbResist:0.92}),
    ninja:  mkPhys({weight:86, walkSpeed:2.70,runSpeed:5.15,groundAccel:0.58,traction:0.56,jumpVel:7.90,doubleJumpVel:7.55,gravity:0.36,fallSpeed:4.9,fastFallSpeed:8.1,airAccel:0.33,airMaxSpeed:3.60,kbResist:0.93,tipperBonus:0.16}),
    paladin:mkPhys({weight:122,walkSpeed:1.96,runSpeed:3.62,groundAccel:0.38,traction:0.48,jumpVel:7.25,doubleJumpVel:6.90,gravity:0.40,fallSpeed:5.4,fastFallSpeed:8.3,airAccel:0.23,airMaxSpeed:2.76,kbResist:1.14,armorPct:12,tipperBonus:0.24}),
    priest: mkPhys({weight:94, walkSpeed:2.18,runSpeed:3.92,groundAccel:0.42,traction:0.44,jumpVel:7.65,doubleJumpVel:7.45,gravity:0.32,fallSpeed:4.4,fastFallSpeed:7.4,airAccel:0.30,airMaxSpeed:3.30,kbResist:0.96,maxAirJumps:2}),
    shaolin:mkPhys({weight:98, walkSpeed:2.38,runSpeed:4.46,groundAccel:0.48,traction:0.46,jumpVel:7.80,doubleJumpVel:7.45,gravity:0.36,fallSpeed:4.9,fastFallSpeed:8.0,airAccel:0.31,airMaxSpeed:3.45,kbResist:1.00,tipperBonus:0.20}),
    kaze:   mkPhys({weight:86, walkSpeed:2.66,runSpeed:5.05,groundAccel:0.56,traction:0.50,jumpVel:8.00,doubleJumpVel:7.65,gravity:0.36,fallSpeed:4.9,fastFallSpeed:8.2,airAccel:0.35,airMaxSpeed:3.70,kbResist:0.92,tipperBonus:0.18}),
    batter: mkPhys({weight:98, walkSpeed:2.42,runSpeed:4.60,groundAccel:0.50,traction:0.52,jumpVel:7.65,doubleJumpVel:7.35,gravity:0.36,fallSpeed:4.9,fastFallSpeed:8.0,airAccel:0.30,airMaxSpeed:3.35,kbResist:0.99,tipperBonus:0.28}),
    buster: mkPhys({weight:102,walkSpeed:2.44,runSpeed:4.72,groundAccel:0.50,traction:0.54,jumpVel:7.75,doubleJumpVel:7.40,gravity:0.38,fallSpeed:5.2,fastFallSpeed:8.2,airAccel:0.30,airMaxSpeed:3.40,kbResist:1.02,tipperBonus:0.22}),
    aegis:  mkPhys({weight:118,walkSpeed:2.08,runSpeed:3.85,groundAccel:0.40,traction:0.50,jumpVel:7.35,doubleJumpVel:7.00,gravity:0.39,fallSpeed:5.2,fastFallSpeed:8.1,airAccel:0.25,airMaxSpeed:2.90,kbResist:1.12,armorPct:10}),
    lancer: mkPhys({weight:112,walkSpeed:2.26,runSpeed:4.48,groundAccel:0.44,traction:0.48,jumpVel:7.55,doubleJumpVel:7.15,gravity:0.38,fallSpeed:5.1,fastFallSpeed:8.1,airAccel:0.27,airMaxSpeed:3.12,kbResist:1.08,armorPct:8,tipperBonus:0.26}),
    noir:   mkPhys({weight:116,walkSpeed:2.18,runSpeed:4.18,groundAccel:0.44,traction:0.52,jumpVel:7.45,doubleJumpVel:7.05,gravity:0.39,fallSpeed:5.3,fastFallSpeed:8.2,airAccel:0.26,airMaxSpeed:3.00,kbResist:1.10,armorPct:8}),
    sniper: mkPhys({weight:88, walkSpeed:2.40,runSpeed:4.52,groundAccel:0.48,traction:0.54,jumpVel:7.60,doubleJumpVel:7.30,gravity:0.35,fallSpeed:4.7,fastFallSpeed:7.7,airAccel:0.30,airMaxSpeed:3.32,kbResist:0.94,reachSweetspotBonus:0.22}),
    kingpin:mkPhys({weight:146,walkSpeed:1.74,runSpeed:3.38,groundAccel:0.34,traction:0.48,jumpVel:7.05,doubleJumpVel:6.70,gravity:0.43,fallSpeed:5.7,fastFallSpeed:8.6,airAccel:0.21,airMaxSpeed:2.55,kbResist:1.24,armorPct:16}),
    whip:   mkPhys({weight:94, walkSpeed:2.34,runSpeed:4.38,groundAccel:0.46,traction:0.50,jumpVel:7.60,doubleJumpVel:7.25,gravity:0.36,fallSpeed:4.8,fastFallSpeed:7.9,airAccel:0.29,airMaxSpeed:3.24,kbResist:0.97,tipperBonus:0.28,reachSweetspotBonus:0.20}),
    breacher:mkPhys({weight:120,walkSpeed:2.06,runSpeed:3.88,groundAccel:0.40,traction:0.50,jumpVel:7.35,doubleJumpVel:6.95,gravity:0.39,fallSpeed:5.3,fastFallSpeed:8.2,airAccel:0.25,airMaxSpeed:2.88,kbResist:1.12,armorPct:10}),
    demoman:mkPhys({weight:108,walkSpeed:2.18,runSpeed:4.08,groundAccel:0.42,traction:0.50,jumpVel:7.45,doubleJumpVel:7.10,gravity:0.38,fallSpeed:5.1,fastFallSpeed:8.0,airAccel:0.27,airMaxSpeed:3.04,kbResist:1.06}),
    recon:  mkPhys({weight:88, walkSpeed:2.66,runSpeed:5.02,groundAccel:0.54,traction:0.54,jumpVel:7.90,doubleJumpVel:7.55,gravity:0.36,fallSpeed:4.9,fastFallSpeed:8.1,airAccel:0.33,airMaxSpeed:3.60,kbResist:0.93}),
    elektra:mkPhys({weight:82, walkSpeed:2.74,runSpeed:5.20,groundAccel:0.58,traction:0.54,jumpVel:8.05,doubleJumpVel:7.70,gravity:0.35,fallSpeed:4.8,fastFallSpeed:8.1,airAccel:0.35,airMaxSpeed:3.74,kbResist:0.90,tipperBonus:0.18}),
    samus:  mkPhys({weight:108,walkSpeed:2.24,runSpeed:4.24,groundAccel:0.44,traction:0.48,jumpVel:7.65,doubleJumpVel:7.35,gravity:0.31,fallSpeed:4.3,fastFallSpeed:7.4,airAccel:0.29,airMaxSpeed:3.20,kbResist:1.06}),
    yogamom:mkPhys({weight:94, walkSpeed:2.48,runSpeed:4.62,groundAccel:0.50,traction:0.52,jumpVel:7.75,doubleJumpVel:7.45,gravity:0.34,fallSpeed:4.6,fastFallSpeed:7.6,airAccel:0.31,airMaxSpeed:3.42,kbResist:0.96}),
    balrog: mkPhys({weight:122,walkSpeed:2.18,runSpeed:4.05,groundAccel:0.42,traction:0.48,jumpVel:7.35,doubleJumpVel:6.9,gravity:0.39,fallSpeed:5.3,fastFallSpeed:8.2,airAccel:0.24,airMaxSpeed:2.95,kbResist:1.12,armorPct:8}),
    vega:   mkPhys({weight:82, walkSpeed:2.70,runSpeed:5.00,groundAccel:0.56,traction:0.44,jumpVel:7.85,doubleJumpVel:7.5,gravity:0.35,fallSpeed:4.8,fastFallSpeed:7.8,airAccel:0.32,airMaxSpeed:3.60,kbResist:0.91}),
    sagat:  mkPhys({weight:126,walkSpeed:2.08,runSpeed:3.80,groundAccel:0.38,traction:0.48,jumpVel:7.45,doubleJumpVel:7.0,gravity:0.38,fallSpeed:5.2,fastFallSpeed:8.1,airAccel:0.24,airMaxSpeed:2.90,kbResist:1.15,armorPct:6}),
    bison:  mkPhys({weight:108,walkSpeed:2.42,runSpeed:4.46,groundAccel:0.48,traction:0.50,jumpVel:7.60,doubleJumpVel:7.3,gravity:0.36,fallSpeed:4.9,fastFallSpeed:7.7,airAccel:0.28,airMaxSpeed:3.28,kbResist:1.06}),
    inkgoblin:mkPhys({weight:62,walkSpeed:2.86,runSpeed:5.25,groundAccel:0.62,traction:0.52,jumpVel:7.95,doubleJumpVel:7.6,gravity:0.35,fallSpeed:4.6,fastFallSpeed:7.6,airAccel:0.34,airMaxSpeed:3.72,kbResist:0.78,airLagDelta:-2}),
    bouncer:mkPhys({weight:142,walkSpeed:1.76,runSpeed:3.28,groundAccel:0.32,traction:0.48,jumpVel:7.05,doubleJumpVel:6.65,gravity:0.42,fallSpeed:5.6,fastFallSpeed:8.5,airAccel:0.21,airMaxSpeed:2.52,kbResist:1.24,armorPct:12}),
    shadowink:mkPhys({weight:82,walkSpeed:2.74,runSpeed:5.08,groundAccel:0.58,traction:0.52,jumpVel:7.85,doubleJumpVel:7.5,gravity:0.35,fallSpeed:4.8,fastFallSpeed:7.9,airAccel:0.33,airMaxSpeed:3.62,kbResist:0.90,tipperBonus:0.16}),
    boss_king:mkPhys({weight:136,walkSpeed:1.98,runSpeed:3.68,groundAccel:0.36,traction:0.50,jumpVel:7.35,doubleJumpVel:6.95,gravity:0.39,fallSpeed:5.3,fastFallSpeed:8.2,airAccel:0.24,airMaxSpeed:2.86,kbResist:1.22,armorPct:12}),
    boss_mecha:mkPhys({weight:150,walkSpeed:1.80,runSpeed:3.38,groundAccel:0.34,traction:0.54,jumpVel:7.15,doubleJumpVel:6.80,gravity:0.42,fallSpeed:5.6,fastFallSpeed:8.6,airAccel:0.22,airMaxSpeed:2.68,kbResist:1.28,armorPct:14}),
    boss_reaper:mkPhys({weight:118,walkSpeed:2.48,runSpeed:4.62,groundAccel:0.50,traction:0.52,jumpVel:7.75,doubleJumpVel:7.45,gravity:0.34,fallSpeed:4.7,fastFallSpeed:7.8,airAccel:0.30,airMaxSpeed:3.42,kbResist:1.16,armorPct:10,tipperBonus:0.22})
  };
  function physicsOf(f,game){
    const base=window.WWInkConfig?.getPhysics?.(f.id)||FALLBACK_INK_PHYSICS[f.id]||FALLBACK_INK_PHYSICS.ryu;
    const mod=game?.activeModifier?.effect||null;
    const stamp=(game&&game.f&&f===game.f[0])?game.stampBonus:null;
    const auraMul=(ink&&((f.id==='buster'&&f.limitTimer>0)||(f.id==='yogamom'&&f.deepBreathTimer>0)))?1.12:1;
    if(!mod&&!stamp&&auraMul===1)return base;
    return {
      ...base,
      walkSpeed:base.walkSpeed*(stamp?.walkSpeedMul||1)*auraMul,
      walkBackSpeed:(base.walkBackSpeed||base.walkSpeed*0.78)*(stamp?.walkSpeedMul||1)*auraMul,
      runSpeed:base.runSpeed*(stamp?.runSpeedMul||1)*auraMul,
      airMaxSpeed:base.airMaxSpeed*auraMul,
      traction:base.traction*(mod?.tractionMul||1),
      jumpVel:base.jumpVel*(stamp?.jumpVelMul||1),
      doubleJumpVel:base.doubleJumpVel*(stamp?.djVelMul||1),
      gravity:base.gravity*(mod?.gravityMul||1),
      fallSpeed:base.fallSpeed*(mod?.fallSpeedMul||1),
      fastFallSpeed:base.fastFallSpeed*(mod?.fastFallMul||1)
    };
  }
  const mkRec=(id,s)=>({id,moveAnim:'uprec_'+id,invulStart:0,invulEnd:0,helpless:true,glide:false,glideFallMul:1,tetherRange:0,maxTethers:0,hopHelpless:true,omniLedgeSnap:true,ledgeSnapFrame:12,armorPct:0,armorStart:0,armorEnd:0,hitstop:6,hitboxRange:44,...s});
  const FALLBACK_RECOVERY={
    ryu:    mkRec('ryu',    {name:'BATON-COPTER',        startup:6, active:11,recovery:20,vyBoost:10.2,vxBoost:3.1,damage:11,angle:82, bkb:48,kbg:76,invulStart:4,invulEnd:7,ledgeSnapFrame:12}),
    honda:  mkRec('honda',  {name:'FRAG RECOIL BLAST',   startup:9, active:8, recovery:22,vyBoost:10.2,vxBoost:3.8,damage:14,angle:260,bkb:52,kbg:88,hitstop:8}),
    blanka: mkRec('blanka', {name:'PREDATOR TAIL-VAULT', startup:8, active:10,recovery:20,vyBoost:10.2,vxBoost:4.8,damage:12,angle:50, bkb:46,kbg:78}),
    guile:  mkRec('guile',  {name:'FIESTA CORKSCREW',    startup:6, active:11,recovery:19,vyBoost:10.0,vxBoost:3.7,damage:11,angle:75, bkb:46,kbg:74,invulStart:4,invulEnd:6}),
    ken:    mkRec('ken',    {name:'RIB-COPTER SPIN',     startup:7, active:13,recovery:18,vyBoost:10.1,vxBoost:4.3,damage:9, angle:70, bkb:40,kbg:68,ledgeSnapFrame:10}),
    chunli: mkRec('chunli', {name:'BAKERY UMBRELLA',     startup:8, active:9, recovery:16,vyBoost:8.8, vxBoost:4.0,damage:8, angle:85, bkb:38,kbg:60,hitstop:5,helpless:false,glide:true,glideFallMul:0.68,ledgeSnapFrame:8}),
    zangief:mkRec('zangief',{name:'SLUMP LARIAT HEAVE',  startup:10,active:12,recovery:24,vyBoost:9.6, vxBoost:2.9,damage:15,angle:45, bkb:56,kbg:86,hitstop:7,ledgeSnapFrame:13,armorPct:10,armorStart:6,armorEnd:14}),
    dhalsim:mkRec('dhalsim',{name:'WHEELCHAIR THRUSTER', startup:10,active:13,recovery:21,vyBoost:8.9, vxBoost:4.8,damage:12,angle:210,bkb:44,kbg:72}),
    nib:    mkRec('nib',    {name:'RISING CRANE SLASH',  startup:7, active:10,recovery:22,vyBoost:10.3,vxBoost:3.4,damage:13,angle:80, bkb:50,kbg:84,invulStart:4,invulEnd:7,tipperSweetspot:true}),
    bored:  mkRec('bored',  {name:'GOING UP!',           startup:5, active:9, recovery:13,vyBoost:9.8, vxBoost:4.1,damage:7, angle:85, bkb:38,kbg:56,hitstop:5,invulStart:5,invulEnd:11,helpless:false,glide:true,glideFallMul:0.70,ledgeSnapFrame:8}),
    robber: mkRec('robber', {name:'GRAPPLING TETHER',    startup:7, active:8, recovery:18,vyBoost:8.8, vxBoost:4.1,damage:0, angle:70, bkb:0, kbg:0, hitstop:0,helpless:false,hopHelpless:true,tetherRange:118,maxTethers:2,ledgeSnapFrame:7}),
    neo:    mkRec('neo',    {name:'DOCKING THRUSTER',    startup:6, active:10,recovery:15,vyBoost:9.4, vxBoost:4.2,damage:8, angle:82, bkb:40,kbg:62,hitstop:5,invulStart:4,invulEnd:9,helpless:false,glide:true,glideFallMul:0.66,ledgeSnapFrame:8}),
    bolt:   mkRec('bolt',   {name:'TANK PRESSURE JET',   startup:8, active:10,recovery:21,vyBoost:10.0,vxBoost:3.6,damage:12,angle:265,bkb:48,kbg:82,hitstop:7}),
    kuro:   mkRec('kuro',   {name:'RISING DRAGON UPPER', startup:6, active:11,recovery:20,vyBoost:10.4,vxBoost:3.4,damage:12,angle:82, bkb:50,kbg:82,invulStart:4,invulEnd:8,ledgeSnapFrame:11}),
    roller: mkRec('roller', {name:'ROULETTE SPIN LIFT',  startup:7, active:12,recovery:19,vyBoost:10.0,vxBoost:4.1,damage:10,angle:74, bkb:44,kbg:72,invulStart:4,invulEnd:7,ledgeSnapFrame:10}),
    bubba:  mkRec('bubba',  {name:'SHOVEL POLE-VAULT',   startup:8, active:10,recovery:21,vyBoost:10.3,vxBoost:3.9,damage:13,angle:78, bkb:50,kbg:84,hitstop:7,armorPct:6,armorStart:4,armorEnd:10}),
    janitor:mkRec('janitor',{name:'O2 JETPACK THRUST',   startup:5, active:10,recovery:14,vyBoost:9.2, vxBoost:4.5,damage:8, angle:76, bkb:38,kbg:60,hitstop:5,invulStart:4,invulEnd:8,helpless:false,glide:true,glideFallMul:0.58,ledgeSnapFrame:8}),
    bride:  mkRec('bride',  {name:'CRIMSON CRANE ASCENT',startup:6, active:11,recovery:20,vyBoost:10.4,vxBoost:3.8,damage:12,angle:78, bkb:48,kbg:82,invulStart:4,invulEnd:8,ledgeSnapFrame:10,tipperSweetspot:true}),
    ash:    mkRec('ash',    {name:'CHAINSAW GRAPPLE RIP',startup:8, active:11,recovery:22,vyBoost:9.9, vxBoost:3.6,damage:13,angle:76, bkb:50,kbg:82,hitstop:7,armorPct:6,armorStart:5,armorEnd:12}),
    rocky:  mkRec('rocky',  {name:'STEPS SHORYU UPPER',  startup:7, active:11,recovery:21,vyBoost:10.1,vxBoost:3.3,damage:13,angle:82, bkb:52,kbg:84,hitstop:7,invulStart:4,invulEnd:7,armorPct:6,armorStart:5,armorEnd:11}),
    knight: mkRec('knight', {name:'FLAIL HELI-LIFT',     startup:8, active:12,recovery:22,vyBoost:9.9, vxBoost:3.6,damage:13,angle:76, bkb:50,kbg:82,hitstop:7,armorPct:8,armorStart:5,armorEnd:12}),
    news:   mkRec('news',   {name:'GLIDER BROADSHEET',   startup:6, active:10,recovery:15,vyBoost:9.4, vxBoost:4.5,damage:8, angle:80, bkb:38,kbg:62,hitstop:5,invulStart:4,invulEnd:8,helpless:false,glide:true,glideFallMul:0.64,ledgeSnapFrame:8}),
    caveman:mkRec('caveman',{name:'PREHISTORIC LEAP',    startup:9, active:11,recovery:23,vyBoost:10.2,vxBoost:3.5,damage:14,angle:78, bkb:54,kbg:86,hitstop:8,armorPct:10,armorStart:5,armorEnd:12}),
    swatter:mkRec('swatter',{name:'SWATTER COPTER',      startup:6, active:10,recovery:16,vyBoost:9.6, vxBoost:4.4,damage:9, angle:80, bkb:40,kbg:66,hitstop:5,invulStart:4,invulEnd:8,helpless:false,glide:true,glideFallMul:0.62,ledgeSnapFrame:9}),
    ronin:  mkRec('ronin',  {name:'SKY CRESCENT DRAW',   startup:7, active:11,recovery:21,vyBoost:10.4,vxBoost:3.7,damage:13,angle:78, bkb:50,kbg:84,hitstop:7,invulStart:4,invulEnd:8,ledgeSnapFrame:10}),
    axeman: mkRec('axeman', {name:'GREAT-AXE HELI-SPIN', startup:9, active:12,recovery:22,vyBoost:9.8, vxBoost:3.7,damage:14,angle:74, bkb:52,kbg:84,hitstop:8,armorPct:8,armorStart:5,armorEnd:12,ledgeSnapFrame:12}),
    monkey: mkRec('monkey', {name:'VINE-WHIP SPRING',    startup:6, active:11,recovery:17,vyBoost:10.6,vxBoost:4.6,damage:11,angle:78, bkb:44,kbg:76,hitstop:6,invulStart:3,invulEnd:8,helpless:false,ledgeSnapFrame:8}),
    ninja:  mkRec('ninja',  {name:'SMOKE-POOF WARP CUT', startup:5, active:10,recovery:17,vyBoost:10.7,vxBoost:4.8,damage:12,angle:74, bkb:46,kbg:78,hitstop:6,invulStart:2,invulEnd:9,ledgeSnapFrame:8}),
    paladin:mkRec('paladin',{name:'VALIANT ASCENSION',   startup:8, active:12,recovery:21,vyBoost:10.0,vxBoost:3.9,damage:14,angle:78, bkb:52,kbg:84,hitstop:8,invulStart:4,invulEnd:9,armorPct:10,armorStart:4,armorEnd:11,ledgeSnapFrame:11}),
    priest: mkRec('priest', {name:'ASCENSION MIRACLE',   startup:6, active:12,recovery:18,vyBoost:10.6,vxBoost:4.3,damage:11,angle:82, bkb:44,kbg:76,hitstop:6,invulStart:3,invulEnd:9,helpless:false,glide:true,glideFallMul:0.56,ledgeSnapFrame:9}),
    shaolin:mkRec('shaolin',{name:'BO-STAFF HELICOPTER', startup:6, active:13,recovery:19,vyBoost:10.7,vxBoost:4.4,damage:12,angle:80, bkb:48,kbg:82,hitstop:6,invulStart:3,invulEnd:8,ledgeSnapFrame:9}),
    kaze:   mkRec('kaze',   {name:'WHIRLWIND STEP',      startup:5, active:12,recovery:18,vyBoost:10.9,vxBoost:4.8,damage:12,angle:78, bkb:46,kbg:82,hitstop:6,invulStart:2,invulEnd:8,ledgeSnapFrame:8}),
    batter: mkRec('batter', {name:'POP-FLY BAT VAULT',   startup:6, active:11,recovery:19,vyBoost:10.3,vxBoost:4.1,damage:13,angle:78, bkb:48,kbg:84,hitstop:7,invulStart:3,invulEnd:7,ledgeSnapFrame:10}),
    buster: mkRec('buster', {name:'CLIMHAZZARD',         startup:7, active:12,recovery:21,vyBoost:10.4,vxBoost:3.7,damage:14,angle:78, bkb:52,kbg:88,hitstop:7,invulStart:3,invulEnd:8,armorPct:6,ledgeSnapFrame:11}),
    aegis:  mkRec('aegis',  {name:'AEGIS SKY-BASH',      startup:7, active:11,recovery:21,vyBoost:9.9, vxBoost:3.6,damage:13,angle:76, bkb:50,kbg:84,hitstop:7,invulStart:4,invulEnd:9,armorPct:10,armorStart:4,armorEnd:12,ledgeSnapFrame:11}),
    lancer: mkRec('lancer', {name:'DRAGOON SKY-LANCE',   startup:7, active:12,recovery:20,vyBoost:10.6,vxBoost:4.3,damage:13,angle:74, bkb:50,kbg:86,hitstop:7,invulStart:3,invulEnd:8,armorPct:6,ledgeSnapFrame:10}),
    noir:   mkRec('noir',   {name:'ALLEYWAY UPPER',      startup:7, active:11,recovery:21,vyBoost:9.8, vxBoost:3.7,damage:14,angle:78, bkb:52,kbg:86,hitstop:7,invulStart:3,invulEnd:7,armorPct:8,ledgeSnapFrame:11}),
    sniper: mkRec('sniper', {name:'RECOIL GRAPPLE-LINE', startup:6, active:10,recovery:18,vyBoost:10.1,vxBoost:4.3,damage:11,angle:74, bkb:44,kbg:76,hitstop:6,invulStart:3,invulEnd:7,helpless:false,glide:true,glideFallMul:0.68,tetherRange:105,maxTethers:1,ledgeSnapFrame:9}),
    kingpin:mkRec('kingpin',{name:'SEISMIC CANE LEAP',   startup:9, active:12,recovery:24,vyBoost:9.5, vxBoost:3.1,damage:16,angle:76, bkb:58,kbg:90,hitstop:8,armorPct:14,armorStart:4,armorEnd:14,ledgeSnapFrame:13}),
    whip:   mkRec('whip',   {name:'CHAIN-HOOK TETHER',   startup:6, active:11,recovery:18,vyBoost:10.2,vxBoost:4.2,damage:12,angle:78, bkb:46,kbg:80,hitstop:6,invulStart:3,invulEnd:7,helpless:false,tetherRange:128,maxTethers:2,ledgeSnapFrame:8}),
    breacher:mkRec('breacher',{name:'BREACH THRUST RAM', startup:7, active:11,recovery:21,vyBoost:9.9, vxBoost:3.8,damage:14,angle:76, bkb:50,kbg:84,hitstop:7,invulStart:3,invulEnd:7,armorPct:10,armorStart:4,armorEnd:12,ledgeSnapFrame:11}),
    demoman:mkRec('demoman',{name:'ROCKET-JUMP BLAST',   startup:7, active:11,recovery:20,vyBoost:10.8,vxBoost:4.5,damage:14,angle:82, bkb:52,kbg:84,hitstop:7,invulStart:3,invulEnd:8,ledgeSnapFrame:10}),
    recon:  mkRec('recon',  {name:'COVERT ZIP-ASCENT',   startup:5, active:11,recovery:18,vyBoost:10.7,vxBoost:4.7,damage:11,angle:78, bkb:44,kbg:78,hitstop:6,invulStart:3,invulEnd:8,helpless:false,glide:true,glideFallMul:0.65,tetherRange:108,maxTethers:1,ledgeSnapFrame:8}),
    elektra:mkRec('elektra',{name:'CRIMSON SAI SPIRAL',  startup:5, active:12,recovery:18,vyBoost:11.0,vxBoost:4.9,damage:12,angle:80, bkb:46,kbg:82,hitstop:6,invulStart:2,invulEnd:8,ledgeSnapFrame:8}),
    samus:  mkRec('samus',  {name:'SCREW ATTACK',        startup:4, active:13,recovery:20,vyBoost:10.7,vxBoost:4.0,damage:14,angle:84, bkb:52,kbg:88,hitstop:7,invulStart:2,invulEnd:7,tetherRange:124,maxTethers:2,ledgeSnapFrame:9}),
    yogamom:mkRec('yogamom',{name:'SUPER HOOP',          startup:6, active:13,recovery:18,vyBoost:10.8,vxBoost:4.4,damage:10,angle:84, bkb:44,kbg:74,hitstop:5,invulStart:3,invulEnd:7,helpless:false,glide:true,glideFallMul:0.66,ledgeSnapFrame:9}),
    balrog: mkRec('balrog', {name:'TURNBUCKLE UPPER',    startup:8, active:11,recovery:22,vyBoost:9.7, vxBoost:3.3,damage:13,angle:78, bkb:52,kbg:76,ledgeSnapFrame:13,armorPct:8,armorStart:6,armorEnd:12}),
    vega:   mkRec('vega',   {name:'CANYON BLADE VAULT',  startup:7, active:10,recovery:20,vyBoost:10.1,vxBoost:4.5,damage:11,angle:65, bkb:44,kbg:68,invulStart:4,invulEnd:8,ledgeSnapFrame:11}),
    sagat:  mkRec('sagat',  {name:'STEAM TIGER RISER',   startup:8, active:12,recovery:24,vyBoost:10.2,vxBoost:3.2,damage:14,angle:82, bkb:56,kbg:82,invulStart:5,invulEnd:9,ledgeSnapFrame:13,armorPct:6,armorStart:5,armorEnd:11}),
    bison:  mkRec('bison',  {name:'INK-PRESS TORPEDO',   startup:8, active:12,recovery:21,vyBoost:9.6, vxBoost:4.6,damage:12,angle:55, bkb:50,kbg:74,invulStart:5,invulEnd:10}),
    inkgoblin:mkRec('inkgoblin',{name:'SCRIBBLE SPRING', startup:6, active:10,recovery:17,vyBoost:10.2,vxBoost:4.2,damage:8, angle:76, bkb:38,kbg:66,invulStart:4,invulEnd:7,ledgeSnapFrame:10}),
    bouncer:mkRec('bouncer',{name:'VIP SHOULDER HEAVE',  startup:9, active:12,recovery:24,vyBoost:9.6, vxBoost:3.1,damage:14,angle:78, bkb:54,kbg:84,invulStart:5,invulEnd:9,armorPct:10,armorStart:5,armorEnd:12}),
    shadowink:mkRec('shadowink',{name:'SHADOW BLINK',    startup:6, active:10,recovery:18,vyBoost:10.4,vxBoost:4.4,damage:11,angle:72, bkb:44,kbg:74,invulStart:3,invulEnd:9,ledgeSnapFrame:10}),
    boss_king:mkRec('boss_king',{name:'ROYAL SCEPTER RISE',startup:8,active:12,recovery:22,vyBoost:10.1,vxBoost:3.6,damage:14,angle:80, bkb:54,kbg:84,invulStart:4,invulEnd:9,armorPct:10,armorStart:5,armorEnd:12}),
    boss_mecha:mkRec('boss_mecha',{name:'TITAN THRUSTER JET',startup:8,active:13,recovery:22,vyBoost:10.2,vxBoost:4.2,damage:14,angle:72,bkb:52,kbg:84,invulStart:4,invulEnd:10,armorPct:12,armorStart:5,armorEnd:13}),
    boss_reaper:mkRec('boss_reaper',{name:'VOID ERASER TELEPORT',startup:6,active:11,recovery:18,vyBoost:10.5,vxBoost:4.8,damage:13,angle:74,bkb:50,kbg:82,invulStart:3,invulEnd:10,helpless:false,glide:true,glideFallMul:0.66,armorPct:6,armorStart:4,armorEnd:10})
  };
  const recoveryOf=f=>window.WWInkConfig?.getRecoveryProfile?.(f.id)||FALLBACK_RECOVERY[f.id]||FALLBACK_RECOVERY.ryu;
  const FALLBACK_MULTI2={
    chunli: {slot:'p:fwd', moveAnim:'granny_bag_swing',      multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:21,recovery:26,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:68,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:132},
    guile:  {slot:'p:fwd', moveAnim:'mariachi_guitar_swing', multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:21,recovery:26,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:65,hit1Bkb:20,hit1Kbg:20,hit2Angle:38,hit2Bkb:30,hit2Kbg:128},
    nib:    {slot:'p:fwd', moveAnim:'hashi_iaido_thrust',    multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:20,recovery:25,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:70,hit1Bkb:20,hit1Kbg:20,hit2Angle:35,hit2Bkb:30,hit2Kbg:130},
    robber: {slot:'p:fwd', moveAnim:'robber_sack_whip',      multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:21,recovery:27,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:22,hit1Kbg:22,hit2Angle:36,hit2Bkb:34,hit2Kbg:134},
    blanka: {slot:'p:fwd', moveAnim:'alien_claw_pounce',     multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:20,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:62,hit1Bkb:20,hit1Kbg:20,hit2Angle:38,hit2Bkb:28,hit2Kbg:126},
    ken:    {slot:'p:fwd', moveAnim:'skel_femur_smash',      multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:20,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:28,hit2Kbg:128},
    ryu:    {slot:'p:fwd', moveAnim:'cop_haymaker',          multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:134},
    honda:  {slot:'p:back',moveAnim:'soldier_butt_smash',    multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:21,recovery:27,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:68,hit1Bkb:22,hit1Kbg:22,hit2Angle:35,hit2Bkb:36,hit2Kbg:138},
    honda_fwd:{slot:'p:fwd',moveAnim:'soldier_rifle_shot',   multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:20,recovery:26,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:34,hit2Kbg:134},
    zangief:{slot:'p:fwd', moveAnim:'slump_timber_fall',     multiHit:2,multi:16,beatSplit:0.48,firstHitstop:4,hitstop:7,start:17,active:22,recovery:28,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:72,hit1Bkb:22,hit1Kbg:22,hit2Angle:34,hit2Bkb:38,hit2Kbg:144},
    dhalsim:{slot:'p:fwd', moveAnim:'hawk_rocket_punch',     multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:21,recovery:26,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:132},
    bored:  {slot:'p:fwd', moveAnim:'bored_chair_smash',     multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:130},
    neo:    {slot:'p:fwd', moveAnim:'neo_vac_double',        multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:65,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:30,hit2Kbg:128},
    bolt:   {slot:'p:fwd', moveAnim:'bolt_piston_double',    multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:21,recovery:27,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:22,hit1Kbg:22,hit2Angle:34,hit2Bkb:34,hit2Kbg:136},
    kuro:   {slot:'p:fwd', moveAnim:'kuro_karate_double',    multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:20,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:132},
    roller: {slot:'p:fwd', moveAnim:'roller_chip_double',    multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:20,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:20,hit1Kbg:20,hit2Angle:38,hit2Bkb:30,hit2Kbg:128},
    bubba:  {slot:'p:fwd', moveAnim:'bubba_shovel_double',   multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:21,recovery:27,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:22,hit1Kbg:22,hit2Angle:35,hit2Bkb:36,hit2Kbg:138},
    janitor:{slot:'p:fwd', moveAnim:'janitor_mop_double',    multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:21,recovery:26,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:68,hit1Bkb:20,hit1Kbg:20,hit2Angle:38,hit2Bkb:30,hit2Kbg:128},
    bride:  {slot:'p:fwd', moveAnim:'bride_katana_double',   multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:20,recovery:25,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:68,hit1Bkb:20,hit1Kbg:20,hit2Angle:35,hit2Bkb:32,hit2Kbg:132},
    ash:    {slot:'p:fwd', moveAnim:'ash_saw_double',        multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:21,recovery:27,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:22,hit1Kbg:22,hit2Angle:36,hit2Bkb:34,hit2Kbg:136},
    rocky:  {slot:'p:fwd', moveAnim:'rocky_combo_double',    multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:34,hit2Kbg:136},
    knight: {slot:'p:fwd', moveAnim:'knight_mace_double',    multiHit:2,multi:16,beatSplit:0.48,firstHitstop:4,hitstop:7,start:17,active:22,recovery:28,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:24,hit1Kbg:22,hit2Angle:35,hit2Bkb:38,hit2Kbg:142},
    news:   {slot:'p:fwd', moveAnim:'news_paper_double',     multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:20,hit1Kbg:20,hit2Angle:38,hit2Bkb:30,hit2Kbg:128},
    caveman:{slot:'p:fwd', moveAnim:'cave_stone_double',     multiHit:2,multi:16,beatSplit:0.48,firstHitstop:4,hitstop:7,start:17,active:22,recovery:28,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:24,hit1Kbg:22,hit2Angle:34,hit2Bkb:38,hit2Kbg:144},
    swatter:{slot:'p:fwd', moveAnim:'swatter_rapid_flurry',  multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:23,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:18,hit1Kbg:18,hit2Angle:38,hit2Bkb:30,hit2Kbg:128},
    ronin:  {slot:'p:fwd', moveAnim:'ronin_kesa_double',     multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:34,hit2Bkb:34,hit2Kbg:136},
    axeman: {slot:'p:fwd', moveAnim:'axeman_timber_double',  multiHit:2,multi:17,beatSplit:0.48,firstHitstop:5,hitstop:8,start:18,active:23,recovery:30,hit1DmgRatio:0.32,hit2DmgRatio:0.44,hit1Angle:64,hit1Bkb:26,hit1Kbg:24,hit2Angle:34,hit2Bkb:40,hit2Kbg:148},
    monkey: {slot:'p:fwd', moveAnim:'monkey_knuckle_double', multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:130},
    ninja:  {slot:'p:fwd', moveAnim:'ninja_x_scissor',       multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:23,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:64,hit1Bkb:18,hit1Kbg:18,hit2Angle:34,hit2Bkb:32,hit2Kbg:132},
    paladin:{slot:'p:fwd', moveAnim:'paladin_broad_double',  multiHit:2,multi:16,beatSplit:0.48,firstHitstop:5,hitstop:8,start:17,active:22,recovery:28,hit1DmgRatio:0.34,hit2DmgRatio:0.48,hit1Angle:62,hit1Bkb:24,hit1Kbg:22,hit2Angle:32,hit2Bkb:38,hit2Kbg:146},
    priest: {slot:'p:fwd', moveAnim:'priest_cross_double',   multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:66,hit1Bkb:22,hit1Kbg:20,hit2Angle:36,hit2Bkb:34,hit2Kbg:134},
    shaolin:{slot:'p:fwd', moveAnim:'shaolin_whirl_double',  multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:20,recovery:24,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:34,hit2Bkb:34,hit2Kbg:136},
    kaze:   {slot:'p:fwd', moveAnim:'kaze_crescent_twin',    multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:23,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:64,hit1Bkb:18,hit1Kbg:18,hit2Angle:34,hit2Bkb:33,hit2Kbg:134},
    balrog: {slot:'p:fwd', moveAnim:'fwd_punch',             multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:20,recovery:26,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:18,hit1Kbg:18,hit2Angle:42,hit2Bkb:24,hit2Kbg:102},
    vega:   {slot:'p:fwd', moveAnim:'fwd_punch',             multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:18,hit1Kbg:18,hit2Angle:42,hit2Bkb:22,hit2Kbg:98},
    sagat:  {slot:'p:fwd', moveAnim:'fwd_punch',             multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:17,active:21,recovery:28,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:66,hit1Bkb:16,hit1Kbg:16,hit2Angle:46,hit2Bkb:20,hit2Kbg:88},
    bison:  {slot:'p:fwd', moveAnim:'fwd_punch',             multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:20,recovery:27,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:65,hit1Bkb:16,hit1Kbg:16,hit2Angle:46,hit2Bkb:20,hit2Kbg:90},
    inkgoblin:{slot:'p:fwd',moveAnim:'imp_pencil_double',    multiHit:2,multi:12,beatSplit:0.48,firstHitstop:3,hitstop:6,start:13,active:18,recovery:22,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:16,hit1Kbg:18,hit2Angle:40,hit2Bkb:24,hit2Kbg:110},
    bouncer:{slot:'p:fwd', moveAnim:'bouncer_pole_double',   multiHit:2,multi:16,beatSplit:0.48,firstHitstop:4,hitstop:8,start:17,active:22,recovery:29,hit1DmgRatio:0.34,hit2DmgRatio:0.46,hit1Angle:66,hit1Bkb:24,hit1Kbg:22,hit2Angle:34,hit2Bkb:38,hit2Kbg:140},
    shadowink:{slot:'p:fwd',moveAnim:'shadow_scythe_double', multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:130},
    boss_king:{slot:'p:fwd',moveAnim:'king_scepter_double',  multiHit:2,multi:16,beatSplit:0.48,firstHitstop:4,hitstop:8,start:17,active:22,recovery:28,hit1DmgRatio:0.34,hit2DmgRatio:0.46,hit1Angle:66,hit1Bkb:24,hit1Kbg:22,hit2Angle:36,hit2Bkb:36,hit2Kbg:136},
    boss_mecha:{slot:'p:fwd',moveAnim:'mecha_clamp_double',  multiHit:2,multi:16,beatSplit:0.48,firstHitstop:5,hitstop:8,start:18,active:23,recovery:30,hit1DmgRatio:0.34,hit2DmgRatio:0.46,hit1Angle:64,hit1Bkb:26,hit1Kbg:24,hit2Angle:34,hit2Bkb:38,hit2Kbg:140},
    boss_reaper:{slot:'p:fwd',moveAnim:'reaper_scythe_double',multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:21,recovery:26,hit1DmgRatio:0.35,hit2DmgRatio:0.47,hit1Angle:66,hit1Bkb:22,hit1Kbg:22,hit2Angle:34,hit2Bkb:36,hit2Kbg:138}
  };
  const FALLBACK_MULTI2_KICKS={
    ken:     {slot:'k:fwd', moveAnim:'skel_femur_roundhouse',    multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:30,hit2Kbg:126},
    guile:   {slot:'k:fwd', moveAnim:'mariachi_spin_heel',       multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:30,hit2Kbg:128},
    nib:     {slot:'k:fwd', moveAnim:'hashi_roundhouse',         multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:26,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:66,hit1Bkb:20,hit1Kbg:20,hit2Angle:35,hit2Bkb:30,hit2Kbg:130},
    ryu:     {slot:'k:fwd', moveAnim:'cop_dropkick',             multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:130},
    chunli:  {slot:'k:fwd', moveAnim:'granny_vault_dropkick',    multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:21,recovery:26,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:22,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:130},
    blanka:  {slot:'k:fwd', moveAnim:'alien_predator_dropkick',  multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:62,hit1Bkb:20,hit1Kbg:20,hit2Angle:38,hit2Bkb:30,hit2Kbg:128},
    robber:  {slot:'k:fwd', moveAnim:'robber_sack_dropkick',     multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:21,recovery:26,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:22,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:132},
    bored:   {slot:'k:fwd', moveAnim:'bored_lazy_roundhouse',    multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:30,hit2Kbg:126},
    dhalsim: {slot:'k:fwd', moveAnim:'hawk_wheelie_burnout',     multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:130},
    neo:     {slot:'k:fwd', moveAnim:'neo_servo_kick',           multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:30,hit2Kbg:128},
    bolt:    {slot:'k:fwd', moveAnim:'bolt_breach_kick',         multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:21,recovery:26,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:22,hit1Kbg:20,hit2Angle:35,hit2Bkb:32,hit2Kbg:132},
    kuro:    {slot:'k:fwd', moveAnim:'kuro_double_mawashi',      multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:130},
    roller:  {slot:'k:fwd', moveAnim:'roller_table_kick',        multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:30,hit2Kbg:128},
    janitor: {slot:'k:fwd', moveAnim:'janitor_moon_kick',        multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:20,hit1Kbg:20,hit2Angle:38,hit2Bkb:30,hit2Kbg:128},
    bride:   {slot:'k:fwd', moveAnim:'bride_flip_kick',          multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:66,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:130},
    ash:     {slot:'k:fwd', moveAnim:'ash_boot_double',          multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:21,recovery:26,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:22,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:132},
    rocky:   {slot:'k:fwd', moveAnim:'rocky_weave_double',       multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:132},
    knight:  {slot:'k:fwd', moveAnim:'knight_sabatons_double',   multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:21,recovery:26,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:24,hit1Kbg:22,hit2Angle:36,hit2Bkb:36,hit2Kbg:138},
    news:    {slot:'k:fwd', moveAnim:'news_scooter_kick',        multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:30,hit2Kbg:128},
    caveman: {slot:'k:fwd', moveAnim:'cave_stomp_quake',         multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:22,recovery:28,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:22,hit1Kbg:22,hit2Angle:36,hit2Bkb:36,hit2Kbg:138},
    swatter: {slot:'k:fwd', moveAnim:'swatter_slipper_double',   multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:23,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:18,hit1Kbg:18,hit2Angle:38,hit2Bkb:30,hit2Kbg:126},
    ronin:   {slot:'k:fwd', moveAnim:'ronin_foot_sweep_slash',   multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:35,hit2Bkb:32,hit2Kbg:132},
    axeman:  {slot:'k:fwd', moveAnim:'axeman_pole_kick',         multiHit:2,multi:15,beatSplit:0.48,firstHitstop:4,hitstop:7,start:16,active:22,recovery:28,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:24,hit1Kbg:22,hit2Angle:36,hit2Bkb:36,hit2Kbg:140},
    monkey:  {slot:'k:fwd', moveAnim:'monkey_acro_double',       multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:130},
    ninja:   {slot:'k:fwd', moveAnim:'ninja_twin_heel',          multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:23,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:64,hit1Bkb:18,hit1Kbg:18,hit2Angle:34,hit2Bkb:32,hit2Kbg:132},
    paladin: {slot:'k:fwd', moveAnim:'paladin_gauntlet_march',   multiHit:2,multi:16,beatSplit:0.48,firstHitstop:5,hitstop:8,start:16,active:21,recovery:27,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:64,hit1Bkb:24,hit1Kbg:22,hit2Angle:34,hit2Bkb:38,hit2Kbg:142},
    priest:  {slot:'k:fwd', moveAnim:'priest_sandal_double',     multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:20,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:66,hit1Bkb:20,hit1Kbg:20,hit2Angle:36,hit2Bkb:32,hit2Kbg:130},
    shaolin: {slot:'k:fwd', moveAnim:'shaolin_pole_kick',        multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:15,active:21,recovery:25,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:22,hit1Kbg:20,hit2Angle:34,hit2Bkb:36,hit2Kbg:138},
    kaze:    {slot:'k:fwd', moveAnim:'kaze_wind_sweep_kick',     multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:23,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:64,hit1Bkb:18,hit1Kbg:18,hit2Angle:34,hit2Bkb:32,hit2Kbg:132}
  };
  const FALLBACK_MULTI2_EXTRA={
    'bride:p:back':{slot:'p:back',moveAnim:'bride_iaido_cleave',multiHit:2,multi:14,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:20,recovery:25,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:68,hit1Bkb:20,hit1Kbg:20,hit2Angle:38,hit2Bkb:34,hit2Kbg:134},
    'bride:p:up':  {slot:'p:up',  moveAnim:'bride_rising_cut',  multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:82,hit1Bkb:24,hit1Kbg:22,hit2Angle:78,hit2Bkb:36,hit2Kbg:118},
    'bride:k:up':  {slot:'k:up',  moveAnim:'bride_crane_kick',  multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:78,hit1Bkb:22,hit1Kbg:20,hit2Angle:74,hit2Bkb:34,hit2Kbg:116},
    'kuro:k:up':   {slot:'k:up',  moveAnim:'kuro_crescent_kick',multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:76,hit1Bkb:22,hit1Kbg:20,hit2Angle:70,hit2Bkb:34,hit2Kbg:118},
    'kuro:k:back': {slot:'k:back',moveAnim:'kuro_back_mule',    multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:64,hit1Bkb:22,hit1Kbg:20,hit2Angle:34,hit2Bkb:36,hit2Kbg:136},
    'ronin:p:up':  {slot:'p:up',  moveAnim:'ronin_moon_draw',   multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:24,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:80,hit1Bkb:22,hit1Kbg:20,hit2Angle:76,hit2Bkb:36,hit2Kbg:120},
    'monkey:k:up': {slot:'k:up',  moveAnim:'monkey_flip_kick',  multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:23,hit1DmgRatio:0.36,hit2DmgRatio:0.48,hit1Angle:78,hit1Bkb:22,hit1Kbg:20,hit2Angle:72,hit2Bkb:34,hit2Kbg:120},
    'ninja:p:up':  {slot:'p:up',  moveAnim:'ninja_lotus_fang',  multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:23,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:82,hit1Bkb:22,hit1Kbg:20,hit2Angle:76,hit2Bkb:36,hit2Kbg:122},
    'ninja:p:back':{slot:'p:back',moveAnim:'ninja_shadow_lunge',multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:23,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:32,hit2Bkb:36,hit2Kbg:136},
    'paladin:p:up':{slot:'p:up',  moveAnim:'paladin_sky_arc',   multiHit:2,multi:15,beatSplit:0.48,firstHitstop:5,hitstop:8,start:16,active:21,recovery:26,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:80,hit1Bkb:24,hit1Kbg:22,hit2Angle:74,hit2Bkb:40,hit2Kbg:128},
    'shaolin:p:back':{slot:'p:back',moveAnim:'shaolin_dragon_sweep',multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:20,recovery:24,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:64,hit1Bkb:22,hit1Kbg:20,hit2Angle:34,hit2Bkb:36,hit2Kbg:138},
    'kaze:p:up':   {slot:'p:up',  moveAnim:'kaze_gale_rise',    multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:23,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:82,hit1Bkb:22,hit1Kbg:20,hit2Angle:76,hit2Bkb:36,hit2Kbg:122},
    'kaze:p:back': {slot:'p:back',moveAnim:'kaze_wind_cross',   multiHit:2,multi:13,beatSplit:0.48,firstHitstop:4,hitstop:7,start:14,active:19,recovery:23,hit1DmgRatio:0.35,hit2DmgRatio:0.49,hit1Angle:64,hit1Bkb:20,hit1Kbg:20,hit2Angle:32,hit2Bkb:36,hit2Kbg:136}
  };
  function multi2Of(id,kick,angle){
    if(!ink)return null;
    const normAng=(angle==='upfwd'||angle==='upback')?'up':angle;
    const key=(kick?'k:':'p:')+normAng;
    const exKey=id+':'+key;
    const exTbl=window.WWInkConfig?.COMBO_DATA?.MULTI2_EXTRA||FALLBACK_MULTI2_EXTRA;
    if(exTbl[exKey]||FALLBACK_MULTI2_EXTRA[exKey])return exTbl[exKey]||FALLBACK_MULTI2_EXTRA[exKey];
    if(kick){
      const kTbl=window.WWInkConfig?.COMBO_DATA?.MULTI2_KICKS||FALLBACK_MULTI2_KICKS;
      const kSpec=kTbl[id]||FALLBACK_MULTI2_KICKS[id];
      return (kSpec&&kSpec.slot===key)?kSpec:null;
    }
    if(id==='honda'&&key==='p:fwd')return FALLBACK_MULTI2.honda_fwd;
    const tbl=window.WWInkConfig?.COMBO_DATA?.MULTI2_MOVES||FALLBACK_MULTI2;
    const spec=tbl[id]||FALLBACK_MULTI2[id];
    if(!spec)return null;
    return spec.slot===key?spec:null;
  }
  const FALLBACK_OFFICE_ARCS=[
    {id:0,vx:1.95,vy:-5.20,g:0.24,prop:'paperclip',  vrot:0.34},
    {id:1,vx:2.65,vy:-4.45,g:0.23,prop:'staple',     vrot:0.30},
    {id:2,vx:3.45,vy:-3.25,g:0.21,prop:'red_pen',    vrot:0.26},
    {id:3,vx:3.10,vy:-2.10,g:0.11,prop:'paper_plane',vrot:0.06},
    {id:4,vx:2.25,vy:-4.85,g:0.26,prop:'staple',     vrot:0.38}
  ];
  const FALLBACK_JUDGE_VERDICTS={
    1:{num:1,name:'FORM INCOMPLETE',    damage:3, selfDamage:6,angle:65,bkb:18,kbg:25,hitstop:3,effect:'self_recoil',sfx:'bored_sigh'},
    2:{num:2,name:'RE-SUBMIT',          damage:5, selfDamage:0,angle:15,bkb:24,kbg:35,hitstop:4,effect:'trip_lock',forcedTrip:true,sfx:'bored_slam'},
    3:{num:3,name:'WRONG WINDOW',       damage:7, selfDamage:0,angle:40,bkb:32,kbg:50,hitstop:4,effect:'reverse_shred',reverseFacing:true,guardPipDamage:2,sfx:'bored_slam'},
    4:{num:4,name:'STANDARD PROCESSING',damage:9, selfDamage:0,angle:45,bkb:40,kbg:68,hitstop:5,effect:'standard',sfx:'bored_slam'},
    5:{num:5,name:'STAPLER JAM',        damage:12,selfDamage:0,ticks:3,tickDamage:4,angle:55,bkb:38,kbg:66,hitstop:6,electric:true,effect:'stapler_shock',sfx:'bored_slam'},
    6:{num:6,name:'DENIED!',            damage:13,selfDamage:0,angle:40,bkb:52,kbg:92,hitstop:7,effect:'coffee_burst',down:true,sfx:'coffee_splash'},
    7:{num:7,name:'APPROVED!',          damage:14,selfDamage:0,healPct:14,healHp:14,angle:45,bkb:48,kbg:82,hitstop:7,effect:'heal_donut',sfx:'bored_slam'},
    8:{num:8,name:'PLEASE HOLD...',     damage:13,selfDamage:0,freezeFrames:32,angle:75,bkb:30,kbg:45,hitstop:8,effect:'clipboard_stasis',sfx:'bored_slam'},
    9:{num:9,name:'NEXT WINDOW!',       damage:28,selfDamage:0,angle:42,bkb:65,kbg:135,hitstop:12,effect:'homerun_ko',down:true,judgeNine:true,ringBell:true,knockVx:6.4,knockVy:-6.8,sfx:'judge_nine'}
  };
  function judgeVerdictOf(num){
    const ext=window.WWInkConfig?.BORED_KIT?.JUDGE_VERDICTS?.[num];
    const raw=ext?{...FALLBACK_JUDGE_VERDICTS[num],...ext}:(FALLBACK_JUDGE_VERDICTS[num]||FALLBACK_JUDGE_VERDICTS[4]);
    return {
      ...raw,
      selfDmg:raw.selfDmg||raw.selfDamage||0,
      trip:!!(raw.trip||raw.forcedTrip),
      flipDir:!!(raw.flipDir||raw.reverseFacing),
      shieldDmg:raw.shieldDmg||raw.guardPipDamage||0,
      multiTick:raw.multiTick||raw.ticks||1,
      heal:raw.heal||raw.healHp||raw.healPct||0,
      freezeFrames:raw.freezeFrames||0,
      judgeNine:!!(raw.judgeNine||raw.num===9||raw.ringBell)
    };
  }
  const FALLBACK_GAMBLER_JACKPOT={
    1:{num:1,label:'1',  name:'SNAKE EYES!',   damage:3, selfDamage:5,angle:65,bkb:18,kbg:24,hitstop:3,effect:'self_recoil',sfx:'bored_sigh'},
    2:{num:2,label:'2',  name:'COLD DECK!',    damage:6, selfDamage:0,angle:16,bkb:24,kbg:36,hitstop:4,effect:'trip_lock',forcedTrip:true,sfx:'coins'},
    3:{num:3,label:'3',  name:'DOUBLE DOWN!',  damage:8, selfDamage:0,angle:40,bkb:34,kbg:54,hitstop:5,effect:'shield_shred',guardPipDamage:2,sfx:'coins'},
    4:{num:4,label:'4',  name:'EVEN MONEY!',   damage:10,selfDamage:0,angle:44,bkb:40,kbg:70,hitstop:5,effect:'standard',sfx:'coins'},
    5:{num:5,label:'5',  name:'HOT STREAK!',   damage:13,selfDamage:0,angle:42,bkb:44,kbg:82,hitstop:6,effect:'steal_meter',stealMeter:14,sfx:'coins_heavy'},
    6:{num:6,label:'6',  name:'FULL HOUSE!',   damage:15,selfDamage:0,healPct:12,healHp:12,angle:45,bkb:50,kbg:92,hitstop:7,effect:'heal_chips',sfx:'coins_heavy'},
    7:{num:7,label:'777',name:'777 JACKPOT!!', damage:29,selfDamage:0,angle:42,bkb:66,kbg:138,hitstop:12,effect:'jackpot_ko',down:true,judgeNine:true,ringBell:true,knockVx:6.4,knockVy:-6.8,sfx:'judge_nine'}
  };
  function gamblerVerdictOf(num){
    const ext=window.WWInkConfig?.GAMBLER_JACKPOT?.[num];
    const raw=ext?{...FALLBACK_GAMBLER_JACKPOT[num],...ext}:(FALLBACK_GAMBLER_JACKPOT[num]||FALLBACK_GAMBLER_JACKPOT[4]);
    return {
      ...raw,
      selfDmg:raw.selfDmg||raw.selfDamage||0,
      trip:!!(raw.trip||raw.forcedTrip),
      shieldDmg:raw.shieldDmg||raw.guardPipDamage||0,
      stealMeter:raw.stealMeter||0,
      heal:raw.heal||raw.healHp||raw.healPct||0,
      judgeNine:!!(raw.judgeNine||raw.num===7||raw.ringBell)
    };
  }
  function computeKnockback(victimPctAfter,dmg,bkb,kbg,weight,kbMul=1,kbResist=1,staleMul=1){
    const p=Math.max(0,victimPctAfter||0);
    // Map 220-HP move damage cleanly onto Smash 0..130% scale so combos/Supers kill at 90-120%+ instead of 1-shotting at 150 HP!
    const d=Math.min(15,Math.max(1,(dmg||1)*0.45))*staleMul;
    const w=Math.max(50,weight||100);
    const base=(((p/10)+(p*d/20))*(200/(w+100))*1.4+18)*((kbg||60)/100)+(bkb||24);
    return Math.max(0,base*(kbMul||1)/Math.max(0.5,kbResist||1));
  }
  function resolveLaunchAngleDeg(moveAngle,kb,victimGrounded){
    if(moveAngle!==361)return moveAngle;
    if(!victimGrounded)return 38;
    if(kb<32)return 0;
    return 38+clamp((kb-32)/56,0,1)*6;
  }
  // Ink Circuit per-character crisp Smash Bros Ultimate single-impact punches & unique kick archetypes (classic SF2 stays 100% untouched!).
  // Snappy non-laggy hitstops (3f light, 4-5f med/sweep/arc, 6-7f heavy dir) & true distinct recovery ladder (11-13f / 16-20f / 22-28f / 25-30f).
  const INK_MOVES={
    ryu:{
      'p:fwd':{moveAnim:'cop_haymaker',startup:11,active:5,recovery:21,rangeAdd:5,dmgAdd:2,slide:2.5,hitstop:6,impact:24,minCancel:4},
      'p:back':{moveAnim:'cop_stop_sign',level:'high',startup:11,active:6,recovery:21,rangeAdd:9,dmgAdd:3,slide:1.0,hitstop:7,impact:24,minCancel:4,sfx:'stop_sign',swing:'swing_heavy'},
      'p:up':{moveAnim:'cop_badge_upper',startup:10,active:5,recovery:20,rangeAdd:4,dmgAdd:2,hitstop:6,impact:23,minCancel:4},
      'p:down':{moveAnim:'cop_coffee_flick',startup:6,active:5,recovery:12,rangeAdd:8,dmgAdd:-1,slide:0.4,hitstop:3,impact:19,minCancel:3,sfx:'coffee_splash',swing:'swing_splash'},
      'k:fwd':{moveAnim:'cop_dropkick',startup:11,active:6,recovery:22,rangeAdd:5,dmgAdd:2,slide:3.0,hover:12,down:true,hitstop:7,impact:24,minCancel:4,swing:'swing_kick_heavy'},
      'k:back':{moveAnim:'cop_axe_kick',level:'high',startup:11,active:6,recovery:22,rangeAdd:6,dmgAdd:2,slide:0.9,hitstop:7,impact:24,minCancel:4,swing:'swing_kick_over'},
      'k:up':{moveAnim:'cop_flying_knee',startup:10,active:5,recovery:20,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,swing:'swing_kick_up'},
      'k:down':{moveAnim:'cop_boot_trip',startup:9,active:5,recovery:16,rangeAdd:5,sweepSlide:2.4,hitstop:5,impact:22,minCancel:4}
    },
    honda:{
      'p:fwd':{moveAnim:'soldier_rifle_shot',startup:12,active:6,recovery:25,rangeAdd:10,dmgAdd:3,slide:1.4,hitstop:7,impact:24,minCancel:4,sfx:'rifle_shot',swing:'swing_gun'},
      'p:back':{moveAnim:'soldier_butt_smash',level:'high',startup:13,active:6,recovery:26,rangeAdd:6,dmgAdd:3,slide:1.0,hitstop:7,impact:24,minCancel:4,sfx:'rifle_butt',swing:'swing_gun'},
      'p:up':{moveAnim:'soldier_bayonet_upper',startup:12,active:5,recovery:24,rangeAdd:6,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'rifle_crack',swing:'swing_gun'},
      'p:down':{moveAnim:'soldier_grenade_lob',arcShot:true,projKind:'grenade',startup:9,active:5,recovery:18,dmgAdd:2,slide:0,hitstop:5,impact:22,minCancel:4,sfx:'grenade_pop',swing:'swing_punch_heavy',arcCfg:{vx:3.4,vy:-4.2,g:0.25,yOff:34,radius:16,bounces:1,vrot:0.26}},
      'k:fwd':{moveAnim:'soldier_boot_dropkick',startup:12,active:6,recovery:26,rangeAdd:5,dmgAdd:2,slide:3.3,hover:13,down:true,hitstop:7,impact:24,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_heavy'},
      'k:back':{moveAnim:'soldier_spin_boot',level:'high',startup:12,active:5,recovery:24,rangeAdd:6,dmgAdd:2,slide:1.1,hitstop:6,impact:24,minCancel:4,swing:'swing_kick_over'},
      'k:up':{moveAnim:'soldier_flying_knee',startup:12,active:5,recovery:24,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'soldier_tactical_slide',startup:9,active:5,recovery:18,rangeAdd:6,mkSlide:1.5,sweepSlide:3.3,hitstop:5,impact:22,minCancel:4}
    },
    blanka:{
      'p:fwd':{moveAnim:'alien_claw_pounce',startup:11,active:5,recovery:23,rangeAdd:9,dmgAdd:2,slide:3.0,hitstop:6,impact:24,minCancel:4,sfx:'alien_pounce',swing:'swing_alien'},
      'p:back':{moveAnim:'alien_scorpion_stab',level:'high',startup:12,active:6,recovery:25,rangeAdd:12,dmgAdd:3,slide:0.9,hitstop:7,impact:24,minCancel:4,sfx:'alien_stab',swing:'swing_tail'},
      'p:up':{moveAnim:'alien_rising_slash',startup:11,active:5,recovery:23,rangeAdd:6,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'alien_pounce',swing:'swing_alien'},
      'p:down':{moveAnim:'alien_acid_lob',arcShot:true,projKind:'acid',startup:8,active:5,recovery:16,dmgAdd:2,slide:0,hitstop:5,impact:22,minCancel:4,sfx:'alien_acid',swing:'swing_acid',arcCfg:{vx:3.6,vy:-3.9,g:0.23,yOff:34,radius:15,bounces:0,vrot:0.22}},
      'k:fwd':{moveAnim:'alien_predator_dropkick',startup:12,active:6,recovery:26,rangeAdd:6,dmgAdd:2,slide:3.5,hover:14,down:true,hitstop:7,impact:24,minCancel:4,sfx:'alien_pounce',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'alien_tail_guillotine',startup:12,active:5,recovery:24,rangeAdd:8,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'tail_whip',swing:'swing_tail'},
      'k:down':{moveAnim:'alien_low_tail_whip',level:'low',startup:9,active:5,recovery:18,rangeAdd:10,mkSlide:1.4,sweepSlide:3.2,hitstop:5,impact:22,minCancel:4,sfx:'tail_whip',swing:'swing_tail'}
    },
    guile:{
      'p:fwd':{moveAnim:'mariachi_guitar_swing',startup:12,active:6,recovery:25,rangeAdd:7,dmgAdd:3,slide:2.5,hitstop:7,impact:24,minCancel:4,sfx:'guitar_heavy',swing:'swing_guitar'},
      'p:back':{moveAnim:'mariachi_kabong_slam',level:'high',startup:13,active:6,recovery:26,rangeAdd:6,dmgAdd:3,slide:1.0,hitstop:7,impact:24,minCancel:4,sfx:'guitar_heavy',swing:'swing_guitar'},
      'p:up':{moveAnim:'mariachi_guitar_upper',startup:12,active:5,recovery:24,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'guitar',swing:'swing_guitar'},
      'p:down':{moveAnim:'mariachi_chord_toss',arcShot:true,projKind:'music',startup:9,active:5,recovery:18,dmgAdd:2,slide:0,hitstop:5,impact:22,minCancel:4,sfx:'guitar',swing:'swing_guitar',arcCfg:{vx:3.8,vy:-3.1,g:0.17,yOff:36,radius:16,bounces:0,vrot:0.32}},
      'k:fwd':{moveAnim:'mariachi_spin_heel',startup:11,active:5,recovery:23,rangeAdd:6,dmgAdd:2,slide:2.6,hitstop:6,impact:24,minCancel:4,sfx:'heel_whip',swing:'swing_heel'},
      'k:up':{moveAnim:'mariachi_backflip',startup:11,active:5,recovery:23,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,swing:'swing_kick_up'},
      'k:down':{moveAnim:'mariachi_capoeira_sweep',startup:9,active:5,recovery:17,rangeAdd:6,mkSlide:1.5,sweepSlide:3.3,hitstop:5,impact:22,minCancel:4,swing:'swing_heel'}
    },
    ken:{
      'p:fwd':{moveAnim:'skel_femur_smash',startup:11,active:5,recovery:22,rangeAdd:7,dmgAdd:2,slide:2.5,hitstop:6,impact:24,minCancel:4,sfx:'bone_heavy',swing:'swing_bone'},
      'p:up':{moveAnim:'skel_skull_pop',startup:11,active:5,recovery:22,rangeAdd:6,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'skull_pop',swing:'swing_bone'},
      'p:back':{moveAnim:'skel_rib_slam',level:'high',startup:11,active:5,recovery:23,rangeAdd:6,dmgAdd:2,slide:1.0,hitstop:6,impact:24,minCancel:4,sfx:'bone_heavy',swing:'swing_bone'},
      'p:down':{moveAnim:'skel_skull_roll',arcShot:true,projKind:'skull',level:'low',startup:8,active:5,recovery:16,dmgAdd:2,slide:0,hitstop:4,impact:22,minCancel:4,sfx:'skull_pop',swing:'swing_bone',arcCfg:{vx:3.8,vy:0,g:0,yOff:12,radius:15,roll:true,maxDist:230,vrot:0.34}},
      'k:fwd':{moveAnim:'skel_femur_roundhouse',startup:11,active:5,recovery:22,rangeAdd:7,dmgAdd:2,slide:2.6,hitstop:6,impact:24,minCancel:4,sfx:'bone',swing:'swing_bone'},
      'k:back':{moveAnim:'skel_axe_drop',level:'high',startup:12,active:5,recovery:23,rangeAdd:6,dmgAdd:2,slide:0.9,hitstop:6,impact:24,minCancel:4,sfx:'bone_heavy',swing:'swing_bone'},
      'k:up':{moveAnim:'skel_rising_knee',startup:11,active:5,recovery:22,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'bone',swing:'swing_bone'},
      'k:down':{moveAnim:'skel_shin_sweep',startup:8,active:5,recovery:16,rangeAdd:5,mkSlide:1.2,sweepSlide:3.0,hitstop:4,impact:22,minCancel:4,sfx:'bone',swing:'swing_bone'}
    },
    chunli:{
      'p:fwd':{moveAnim:'granny_bag_swing',startup:12,active:6,recovery:25,rangeAdd:7,dmgAdd:3,slide:2.6,hitstop:7,impact:24,minCancel:4,sfx:'coins_heavy',swing:'swing_purse'},
      'p:back':{moveAnim:'granny_bag_slam',level:'high',startup:13,active:6,recovery:26,rangeAdd:6,dmgAdd:3,slide:1.0,hitstop:7,impact:24,minCancel:4,sfx:'coins_heavy',swing:'swing_purse'},
      'p:up':{moveAnim:'granny_bag_upper',startup:12,active:5,recovery:24,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'coins',swing:'swing_purse'},
      'p:down':{moveAnim:'granny_baguette_lob',arcShot:true,projKind:'baguette',startup:9,active:5,recovery:18,dmgAdd:2,slide:0,hitstop:5,impact:22,minCancel:4,sfx:'baguette_hit',swing:'swing_purse',arcCfg:{vx:3.3,vy:-4.4,g:0.26,yOff:36,radius:15,bounces:0,vrot:0.30}},
      'k:neutral':{moveAnim:'granny_teep_shove',startup:7,active:5,recovery:13,rangeAdd:5,teepPush:2.3,hitstop:3,impact:20,minCancel:3,swing:'swing_kick'},
      'k:fwd':{moveAnim:'granny_vault_dropkick',startup:12,active:6,recovery:26,rangeAdd:6,dmgAdd:2,slide:3.4,hover:14,down:true,hitstop:7,impact:24,minCancel:4,swing:'swing_kick_heavy'},
      'k:down':{moveAnim:'granny_shin_kick',startup:8,active:5,recovery:17,rangeAdd:5,dmgAdd:1,sweepSlide:2.6,hitstop:4,impact:22,minCancel:4}
    },
    zangief:{
      'p:fwd':{moveAnim:'slump_timber_fall',startup:14,active:6,recovery:28,rangeAdd:5,dmgAdd:3,slide:3.2,hitstop:7,impact:25,minCancel:4,sfx:'stomp_heavy',swing:'swing_heavy'},
      'p:back':{moveAnim:'slump_bottle_overhead',level:'high',startup:14,active:6,recovery:28,rangeAdd:5,dmgAdd:3,slide:0.9,hitstop:7,impact:25,minCancel:4,sfx:'glass',swing:'swing_heavy'},
      'p:up':{moveAnim:'slump_snap_upper',startup:13,active:6,recovery:27,rangeAdd:4,dmgAdd:2,hitstop:7,impact:24,minCancel:4},
      'p:down':{moveAnim:'slump_cup_lob',arcShot:true,projKind:'cup',startup:9,active:5,recovery:19,dmgAdd:1,slide:0,hitstop:5,impact:22,minCancel:4,sfx:'soda_splash',swing:'swing_splash',arcCfg:{vx:3.2,vy:-3.8,g:0.23,yOff:34,radius:15,bounces:1,vrot:0.25}},
      'k:fwd':{moveAnim:'slump_heavy_boot',startup:13,active:6,recovery:27,rangeAdd:5,dmgAdd:2,slide:2.4,teepPush:2.2,hitstop:7,impact:24,minCancel:4,sfx:'stomp_heavy',swing:'swing_heavy'},
      'k:back':{moveAnim:'slump_donkey_kick',level:'high',startup:14,active:6,recovery:28,rangeAdd:5,dmgAdd:2,slide:1.0,hitstop:7,impact:24,minCancel:4,swing:'swing_heavy'},
      'k:down':{moveAnim:'slump_flop_sweep',startup:10,active:5,recovery:20,rangeAdd:4,mkSlide:1.1,sweepSlide:2.9,hitstop:5,impact:22,minCancel:4}
    },
    dhalsim:{
      'p:fwd':{moveAnim:'hawk_rocket_punch',startup:12,active:6,recovery:25,rangeAdd:7,dmgAdd:2,slide:2.0,hitstop:7,impact:24,minCancel:4,sfx:'robofist',swing:'swing_robo'},
      'p:back':{moveAnim:'hawk_robo_slam',level:'high',startup:13,active:6,recovery:26,rangeAdd:6,dmgAdd:3,slide:1.0,hitstop:7,impact:24,minCancel:4,sfx:'robo_slam',swing:'swing_robo'},
      'p:up':{moveAnim:'hawk_spin_upper',startup:12,active:5,recovery:24,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'robofist',swing:'swing_robo'},
      'p:down':{moveAnim:'hawk_chalk_lob',arcShot:true,projKind:'chalk',startup:9,active:5,recovery:19,dmgAdd:2,slide:0,hitstop:5,impact:22,minCancel:4,sfx:'robofist',swing:'swing_robo',arcCfg:{vx:3.5,vy:-4.2,g:0.25,yOff:36,radius:15,bounces:0,vrot:0.28}},
      'k:fwd':{moveAnim:'hawk_wheelie_burnout',startup:12,active:6,recovery:25,rangeAdd:5,dmgAdd:2,slide:3.3,hover:6,hitstop:7,impact:24,minCancel:4,sfx:'tire_burnout',swing:'swing_burnout'},
      'k:up':{moveAnim:'hawk_chair_bounce',startup:12,active:5,recovery:24,rangeAdd:4,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'tire_bounce',swing:'swing_burnout'},
      'k:down':{moveAnim:'hawk_tire_sweep',startup:10,active:5,recovery:19,rangeAdd:6,mkSlide:1.3,sweepSlide:3.0,hitstop:5,impact:22,minCancel:4,sfx:'tire_burnout',swing:'swing_burnout'}
    },
    nib:{
      'p:fwd':{moveAnim:'hashi_iaido_thrust',startup:14,active:5,recovery:27,rangeAdd:8,dmgAdd:2,slide:2.2,hitstop:6,impact:25,minCancel:7,sfx:'chopstick_heavy',swing:'swing_chop'},
      'p:back':{moveAnim:'hashi_samurai_chop',level:'high',startup:15,active:6,recovery:29,rangeAdd:6,dmgAdd:2,slide:0.9,hitstop:7,impact:25,minCancel:7,sfx:'chopstick_heavy',swing:'swing_chop'},
      'p:up':{moveAnim:'hashi_rising_draw',startup:14,active:5,recovery:27,rangeAdd:5,dmgAdd:2,hitstop:6,impact:24,minCancel:6,sfx:'chopstick',swing:'swing_chop'},
      'p:airup':{moveAnim:'hashi_air_up_arc',startup:8,active:9,recovery:16,rangeAdd:12,dmgAdd:2,hitstop:6,impact:24,minCancel:4,sfx:'chopstick',swing:'swing_chop'},
      'p:down':{moveAnim:'hashi_low_skewer',startup:10,active:5,recovery:17,rangeAdd:7,dmgAdd:0,slide:0.5,hitstop:3,impact:21,minCancel:6,sfx:'chopstick',swing:'swing_chop'},
      'k:neutral':{moveAnim:'hashi_teep',startup:10,active:5,recovery:19,rangeAdd:5,teepPush:1.9,hitstop:4,impact:22,minCancel:6,swing:'swing_kick'},
      'k:fwd':{moveAnim:'hashi_roundhouse',startup:15,active:6,recovery:28,rangeAdd:7,dmgAdd:2,slide:2.4,hitstop:6,impact:25,minCancel:7,swing:'swing_kick_heavy'},
      'k:back':{moveAnim:'hashi_axe_kick',level:'high',startup:15,active:6,recovery:29,rangeAdd:6,dmgAdd:2,slide:0.8,hitstop:7,impact:25,minCancel:7,swing:'swing_kick_over'},
      'k:up':{moveAnim:'hashi_crane_kick',startup:14,active:5,recovery:27,rangeAdd:5,dmgAdd:2,hitstop:6,impact:24,minCancel:6,swing:'swing_kick_up'},
      'k:down':{moveAnim:'hashi_capoeira_sweep',startup:11,active:5,recovery:22,rangeAdd:5,mkSlide:1.1,sweepSlide:2.6,hitstop:5,impact:23,minCancel:6}
    },
    bored:{
      'p:fwd':{moveAnim:'bored_chair_smash',startup:11,active:5,recovery:20,rangeAdd:6,dmgAdd:1,slide:1.8,hitstop:6,impact:24,minCancel:4,sfx:'bored_slap',swing:'swing_bored'},
      'p:back':{moveAnim:'bored_judge_stamp',judge:true,level:'high',startup:11,active:6,recovery:21,rangeAdd:7,dmgAdd:2,slide:0.9,hitstop:7,impact:24,minCancel:4,sfx:'bored_slam',swing:'swing_bored'},
      'p:up':{moveAnim:'bored_cabinet_up',startup:12,active:5,recovery:22,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,invulStart:7,invulEnd:12,sfx:'bored_thud',swing:'swing_bored'},
      'p:down':{moveAnim:'office_debris',officeDebris:true,startup:14,active:5,recovery:17,rangeAdd:6,dmgAdd:0,slide:0,hitstop:4,impact:20,minCancel:4,sfx:'bored_thud',swing:'swing_bored'},
      'k:neutral':{moveAnim:'bored_shin_push',startup:8,active:5,recovery:16,rangeAdd:6,teepPush:2.7,hitstop:4,impact:21,minCancel:4,sfx:'bored_shin',swing:'swing_bored'},
      'k:fwd':{moveAnim:'bored_lazy_roundhouse',startup:12,active:5,recovery:23,rangeAdd:7,dmgAdd:2,slide:2.5,hitstop:6,impact:24,minCancel:4,sfx:'bored_thud',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'bored_reluctant_knee',startup:12,active:5,recovery:22,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'bored_thud',swing:'swing_kick_up'},
      'k:down':{moveAnim:'bored_foot_trip',startup:10,active:5,recovery:17,rangeAdd:5,mkSlide:1.1,sweepSlide:2.8,hitstop:5,impact:22,minCancel:4,sfx:'bored_shin',swing:'swing_bored'}
    },
    robber:{
      'p:fwd':{moveAnim:'robber_sack_whip',startup:13,active:6,recovery:27,rangeAdd:8,dmgAdd:3,slide:3.0,down:true,hitstop:7,impact:25,minCancel:4,sfx:'sack_heavy',swing:'swing_sack'},
      'p:back':{moveAnim:'robber_sack_slam',level:'high',startup:13,active:6,recovery:27,rangeAdd:7,dmgAdd:3,slide:1.0,hitstop:7,impact:25,minCancel:4,sfx:'sack_heavy',swing:'swing_sack'},
      'p:up':{moveAnim:'robber_snatch_upper',startup:12,active:5,recovery:25,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'sack_thump',swing:'swing_sack'},
      'p:down':{moveAnim:'robber_bag_lob',arcShot:true,projKind:'moneybag',startup:10,active:5,recovery:20,dmgAdd:3,slide:0,hitstop:5,impact:22,minCancel:4,sfx:'sack_thump',swing:'swing_sack',arcCfg:{vx:3.3,vy:-4.0,g:0.27,yOff:34,radius:16,bounces:1,vrot:0.24}},
      'k:fwd':{moveAnim:'robber_sack_dropkick',startup:13,active:6,recovery:27,rangeAdd:6,dmgAdd:2,slide:3.5,hover:14,down:true,hitstop:7,impact:24,minCancel:4,sfx:'sack_heavy',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'robber_vault_knee',startup:12,active:5,recovery:25,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'sack_thump',swing:'swing_kick_up'},
      'k:down':{moveAnim:'robber_getaway_slide',startup:9,active:5,recovery:18,rangeAdd:6,mkSlide:1.5,sweepSlide:3.4,hitstop:5,impact:22,minCancel:4,sfx:'cash_rustle',swing:'swing_sack'}
    },
    neo:{
      'p:fwd':{moveAnim:'neo_vac_double',startup:11,active:6,recovery:23,rangeAdd:6,dmgAdd:2,slide:2.6,hitstop:6,impact:24,minCancel:4,sfx:'robofist',swing:'swing_robo'},
      'p:back':{moveAnim:'neo_vac_lance',level:'high',startup:12,active:6,recovery:24,rangeAdd:9,dmgAdd:3,slide:1.2,hitstop:7,impact:24,minCancel:4,sfx:'robo_slam',swing:'swing_robo'},
      'p:up':{moveAnim:'neo_tray_upper',startup:11,active:5,recovery:22,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'robofist',swing:'swing_robo'},
      'p:down':{moveAnim:'neo_roomba_roll',arcShot:true,projKind:'roomba',startup:10,active:5,recovery:19,dmgAdd:1,slide:0,hitstop:5,impact:22,minCancel:4,sfx:'robofist',swing:'swing_robo',arcCfg:{vx:3.2,vy:0,g:0,yOff:8,radius:14,roll:true,bounces:0,maxDist:280,vrot:0.25}},
      'k:fwd':{moveAnim:'neo_servo_kick',startup:12,active:6,recovery:24,rangeAdd:6,dmgAdd:2,slide:2.8,hitstop:6,impact:24,minCancel:4,sfx:'robofist',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'neo_hover_knee',startup:11,active:5,recovery:22,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'robofist',swing:'swing_kick_up'},
      'k:down':{moveAnim:'neo_dust_sweep',startup:9,active:5,recovery:17,rangeAdd:6,mkSlide:1.3,sweepSlide:3.2,hitstop:5,impact:22,minCancel:4,sfx:'robofist',swing:'swing_kick'}
    },
    bolt:{
      'p:fwd':{moveAnim:'bolt_piston_double',startup:13,active:6,recovery:26,rangeAdd:9,dmgAdd:3,slide:2.4,hitstop:7,impact:25,minCancel:4,sfx:'rifle_crack',swing:'swing_gun'},
      'p:back':{moveAnim:'bolt_captive_pierce',level:'mid',startup:13,active:6,recovery:26,rangeAdd:14,dmgAdd:4,slide:1.2,guardDamage:2,hitstop:7,impact:25,minCancel:4,sfx:'rifle_shot',swing:'swing_gun'},
      'p:up':{moveAnim:'bolt_hose_upper',startup:12,active:5,recovery:24,rangeAdd:6,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'rifle_butt',swing:'swing_gun'},
      'p:down':{moveAnim:'bolt_coin_flip',arcShot:true,projKind:'coin',coinFlip:true,startup:10,active:5,recovery:18,dmgAdd:1,slide:0,hitstop:5,impact:21,minCancel:4,sfx:'coins',swing:'swing_punch',arcCfg:{vx:3.6,vy:-4.3,g:0.22,yOff:38,radius:13,bounces:0,vrot:0.46}},
      'k:fwd':{moveAnim:'bolt_breach_kick',startup:13,active:6,recovery:26,rangeAdd:6,dmgAdd:3,slide:2.6,down:true,hitstop:7,impact:25,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'bolt_motel_knee',startup:12,active:5,recovery:24,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'bolt_boot_sweep',startup:10,active:5,recovery:18,rangeAdd:6,mkSlide:1.2,sweepSlide:3.0,hitstop:5,impact:22,minCancel:4,sfx:'hit_kick',swing:'swing_kick'}
    },
    kuro:{
      'p:fwd':{moveAnim:'kuro_karate_double',startup:11,active:5,recovery:22,rangeAdd:6,dmgAdd:2,slide:2.8,hitstop:6,impact:24,minCancel:4,sfx:'hit_punch_heavy',swing:'swing_punch_heavy'},
      'p:back':{moveAnim:'kuro_shuto_chop',level:'high',startup:11,active:6,recovery:23,rangeAdd:8,dmgAdd:3,slide:1.8,hover:9,hitstop:7,impact:24,minCancel:4,sfx:'chopstick_heavy',swing:'swing_punch_over'},
      'p:up':{moveAnim:'kuro_dragon_upper',startup:11,active:5,recovery:22,rangeAdd:5,dmgAdd:2,hover:8,hitstop:6,impact:23,minCancel:4,sfx:'hit_punch_heavy',swing:'swing_punch_up'},
      'p:down':{moveAnim:'kuro_low_knuckle',level:'low',startup:8,active:5,recovery:16,rangeAdd:7,dmgAdd:1,slide:2.2,hitstop:5,impact:22,minCancel:4,sfx:'hit_punch',swing:'swing_punch'},
      'k:neutral':{moveAnim:'kuro_mae_geri',startup:8,active:5,recovery:16,rangeAdd:7,teepPush:3.0,hitstop:4,impact:21,minCancel:4,sfx:'hit_kick',swing:'swing_kick'},
      'k:fwd':{moveAnim:'kuro_double_mawashi',startup:11,active:6,recovery:22,rangeAdd:9,dmgAdd:2,slide:3.4,hover:14,hitstop:6,impact:24,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_heavy'},
      'k:back':{moveAnim:'kuro_back_mule',level:'high',startup:11,active:6,recovery:22,rangeAdd:10,dmgAdd:3,slide:2.2,hover:0,hitstop:7,impact:25,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'kuro_crescent_kick',startup:11,active:6,recovery:22,rangeAdd:8,dmgAdd:2,slide:2.6,hover:13,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'kuro_ashi_barai',level:'low',startup:9,active:5,recovery:17,rangeAdd:8,mkSlide:1.6,sweepSlide:3.6,hitstop:5,impact:22,minCancel:4,sfx:'hit_kick',swing:'swing_kick'},
      'k:airdive':{moveAnim:'kuro_flying_kick',startup:8,active:10,recovery:16,rangeAdd:10,dmgAdd:3,sideAir:true,hitstop:7,impact:24,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_heavy'},
      'k:airneutral':{moveAnim:'kuro_jump_kick',startup:7,active:9,recovery:15,rangeAdd:8,dmgAdd:2,hitstop:6,impact:22,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_heavy'},
      'k:airup':{moveAnim:'kuro_air_flash',startup:7,active:10,recovery:15,rangeAdd:9,dmgAdd:3,hitstop:6,impact:24,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_up'},
      'k:airdown':{moveAnim:'kuro_dive_heel',level:'high',groundPound:true,startup:9,active:12,recovery:17,rangeAdd:10,dmgAdd:3,hitstop:7,impact:25,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_heavy'}
    },
    roller:{
      'p:fwd':{moveAnim:'roller_chip_double',startup:11,active:6,recovery:23,rangeAdd:6,dmgAdd:3,slide:2.6,hitstop:7,impact:24,minCancel:4,sfx:'hit_punch_heavy',swing:'swing_punch_heavy'},
      'p:back':{moveAnim:'roller_dice_roll',gamble:true,level:'high',startup:11,active:6,recovery:22,rangeAdd:8,dmgAdd:2,slide:1.0,hitstop:7,impact:24,minCancel:4,sfx:'coins_heavy',swing:'swing_purse'},
      'p:up':{moveAnim:'roller_roulette_upper',startup:11,active:5,recovery:22,rangeAdd:5,dmgAdd:3,hitstop:6,impact:23,minCancel:4,sfx:'hit_punch_heavy',swing:'swing_punch_up'},
      'p:down':{moveAnim:'roller_card_toss',arcShot:true,projKind:'card',startup:8,active:5,recovery:16,dmgAdd:1,slide:0,hitstop:5,impact:21,minCancel:4,sfx:'card_flick',swing:'swing_paper',arcCfg:{vx:5.2,vy:-0.45,g:0.03,yOff:35,radius:14,bounces:0,maxDist:260,vrot:0.48}},
      'k:fwd':{moveAnim:'roller_table_kick',startup:11,active:6,recovery:23,rangeAdd:6,dmgAdd:2,slide:2.8,hitstop:6,impact:24,minCancel:4,sfx:'coins',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'roller_lucky_knee',startup:11,active:5,recovery:22,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'roller_allin_slide',startup:9,active:5,recovery:18,rangeAdd:6,mkSlide:1.4,sweepSlide:3.4,hitstop:5,impact:22,minCancel:4,sfx:'coins',swing:'swing_kick'}
    },
    bubba:{
      'p:fwd':{moveAnim:'bubba_shovel_double',startup:13,active:6,recovery:26,rangeAdd:11,dmgAdd:3,slide:2.2,hitstop:7,impact:25,minCancel:4,sfx:'shovel_clang',swing:'swing_shovel'},
      'p:back':{moveAnim:'bubba_shovel_slam',level:'high',startup:14,active:6,recovery:27,rangeAdd:10,dmgAdd:4,slide:1.1,armorPct:6,hitstop:7,impact:25,minCancel:4,sfx:'shovel_heavy',swing:'swing_shovel'},
      'p:up':{moveAnim:'bubba_shovel_upper',startup:12,active:5,recovery:24,rangeAdd:8,dmgAdd:3,hitstop:6,impact:24,minCancel:4,sfx:'shovel_clang',swing:'swing_shovel'},
      'p:down':{moveAnim:'bubba_dirt_clod',arcShot:true,projKind:'dirtclod',startup:10,active:5,recovery:19,dmgAdd:2,slide:0,hitstop:5,impact:22,minCancel:4,sfx:'dirt_clod',swing:'swing_shovel',arcCfg:{vx:3.6,vy:-4.1,g:0.24,yOff:30,radius:16,bounces:0,vrot:0.28}},
      'k:fwd':{moveAnim:'bubba_heavy_boot',startup:13,active:6,recovery:26,rangeAdd:6,dmgAdd:4,slide:2.4,down:true,hitstop:7,impact:25,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'bubba_tailgate_knee',startup:12,active:5,recovery:24,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'bubba_mud_sweep',startup:10,active:5,recovery:19,rangeAdd:5,mkSlide:1.2,sweepSlide:3.0,hitstop:5,impact:22,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick'}
    },
    janitor:{
      'p:fwd':{moveAnim:'janitor_mop_double',startup:12,active:6,recovery:24,rangeAdd:10,dmgAdd:2,slide:2.2,hitstop:6,impact:24,minCancel:4,sfx:'robofist',swing:'swing_robo'},
      'p:back':{moveAnim:'janitor_vac_pull',level:'mid',startup:11,active:8,recovery:24,rangeAdd:34,dmgAdd:2,slide:0.5,pullIn:true,pullBehind:true,hitstop:7,impact:26,minCancel:4,sfx:'robo_slam',swing:'swing_robo'},
      'p:up':{moveAnim:'janitor_mop_upper',startup:11,active:5,recovery:23,rangeAdd:8,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'robofist',swing:'swing_robo'},
      'p:down':{moveAnim:'janitor_soap_lob',arcShot:true,projKind:'bubble',startup:10,active:5,recovery:18,dmgAdd:1,slide:0,hitstop:5,impact:22,minCancel:4,sfx:'coffee_splash',swing:'swing_robo',arcCfg:{vx:2.3,vy:-0.5,g:0.015,yOff:36,radius:16,bounces:0,maxDist:250,vrot:0.08}},
      'k:fwd':{moveAnim:'janitor_moon_kick',startup:12,active:6,recovery:24,rangeAdd:6,dmgAdd:2,slide:2.8,hover:12,hitstop:6,impact:24,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'janitor_zero_knee',startup:11,active:5,recovery:22,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'janitor_wax_slide',startup:9,active:5,recovery:17,rangeAdd:7,mkSlide:1.6,sweepSlide:3.6,hitstop:5,impact:22,minCancel:4,sfx:'hit_kick',swing:'swing_kick'}
    },
    bride:{
      'p:fwd':{moveAnim:'bride_katana_double',startup:11,active:5,recovery:23,rangeAdd:10,dmgAdd:2,slide:3.0,hitstop:6,impact:24,minCancel:4,sfx:'chopstick_heavy',swing:'swing_chop'},
      'p:back':{moveAnim:'bride_iaido_cleave',level:'high',startup:12,active:6,recovery:24,rangeAdd:12,dmgAdd:3,slide:1.4,hitstop:7,impact:24,minCancel:4,sfx:'chopstick_heavy',swing:'swing_chop'},
      'p:up':{moveAnim:'bride_rising_cut',startup:11,active:5,recovery:22,rangeAdd:8,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'chopstick',swing:'swing_chop'},
      'p:airup':{moveAnim:'bride_air_up_arc',startup:8,active:10,recovery:16,rangeAdd:16,dmgAdd:2,hitstop:6,impact:24,minCancel:4,sfx:'chopstick',swing:'swing_chop'},
      'p:down':{moveAnim:'bride_kunai_flick',arcShot:true,projKind:'kunai',startup:9,active:5,recovery:17,dmgAdd:1,slide:0,hitstop:5,impact:21,minCancel:4,sfx:'chopstick',swing:'swing_chop',arcCfg:{vx:5.4,vy:-0.4,g:0.04,yOff:35,radius:14,bounces:0,maxDist:240,vrot:0.04}},
      'k:fwd':{moveAnim:'bride_flip_kick',startup:11,active:6,recovery:23,rangeAdd:7,dmgAdd:2,slide:3.2,hover:12,hitstop:6,impact:24,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'bride_crane_kick',startup:11,active:5,recovery:22,rangeAdd:7,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'bride_low_sweep',startup:9,active:5,recovery:17,rangeAdd:6,mkSlide:1.5,sweepSlide:3.5,hitstop:5,impact:22,minCancel:4,sfx:'hit_kick',swing:'swing_kick'}
    },
    ash:{
      'p:fwd':{moveAnim:'ash_saw_double',startup:13,active:6,recovery:26,rangeAdd:9,dmgAdd:3,slide:2.6,armorPct:6,hitstop:7,impact:25,minCancel:4,sfx:'robo_slam',swing:'swing_robo'},
      'p:back':{moveAnim:'ash_saw_cleave',level:'high',startup:13,active:6,recovery:26,rangeAdd:9,dmgAdd:4,slide:1.2,armorPct:6,hitstop:7,impact:25,minCancel:4,sfx:'robo_slam',swing:'swing_robo'},
      'p:up':{moveAnim:'ash_saw_upper',startup:12,active:5,recovery:24,rangeAdd:7,dmgAdd:3,hitstop:6,impact:24,minCancel:4,sfx:'robo_slam',swing:'swing_robo'},
      'p:down':{moveAnim:'ash_boomstick',arcShot:true,projKind:'buckshot',startup:10,active:5,recovery:20,dmgAdd:3,slide:0,hitstop:6,impact:23,minCancel:4,sfx:'rifle_shot',swing:'swing_gun',arcCfg:{vx:5.1,vy:-0.6,g:0.05,yOff:34,radius:16,bounces:0,maxDist:205,vrot:0.10}},
      'k:fwd':{moveAnim:'ash_boot_double',startup:13,active:6,recovery:25,rangeAdd:6,dmgAdd:2,slide:2.8,hitstop:7,impact:24,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'ash_cabin_knee',startup:12,active:5,recovery:23,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'ash_deadite_sweep',startup:10,active:5,recovery:18,rangeAdd:6,mkSlide:1.3,sweepSlide:3.2,hitstop:5,impact:22,minCancel:4,sfx:'hit_kick',swing:'swing_kick'}
    },
    rocky:{
      'p:fwd':{moveAnim:'rocky_combo_double',startup:12,active:6,recovery:24,rangeAdd:6,dmgAdd:3,slide:2.8,hitstop:7,impact:24,minCancel:4,sfx:'hit_punch_heavy',swing:'swing_punch_heavy'},
      'p:back':{moveAnim:'rocky_overhand',level:'high',startup:13,active:6,recovery:25,rangeAdd:7,dmgAdd:4,slide:1.8,armorPct:6,hitstop:7,impact:25,minCancel:4,sfx:'stomp_heavy',swing:'swing_heavy'},
      'p:up':{moveAnim:'rocky_uppercut',startup:11,active:5,recovery:23,rangeAdd:5,dmgAdd:3,hitstop:6,impact:24,minCancel:4,sfx:'hit_punch_heavy',swing:'swing_punch_up'},
      'p:down':{moveAnim:'rocky_slip_body',level:'low',startup:9,active:5,recovery:17,rangeAdd:6,dmgAdd:2,slide:2.4,invulStart:3,invulEnd:8,hitstop:6,impact:22,minCancel:4,sfx:'hit_punch_heavy',swing:'swing_punch'},
      'k:fwd':{moveAnim:'rocky_weave_double',startup:12,active:6,recovery:24,rangeAdd:6,dmgAdd:2,slide:3.0,hitstop:7,impact:24,minCancel:4,sfx:'hit_punch_heavy',swing:'swing_punch_heavy'},
      'k:up':{moveAnim:'rocky_shoulder_upper',startup:11,active:5,recovery:23,rangeAdd:5,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'hit_punch_heavy',swing:'swing_punch_up'},
      'k:down':{moveAnim:'rocky_footwork_low',level:'low',startup:9,active:5,recovery:17,rangeAdd:5,mkSlide:1.3,sweepSlide:3.0,hitstop:5,impact:22,minCancel:4,sfx:'hit_punch',swing:'swing_punch'}
    },
    knight:{
      'p:fwd':{moveAnim:'knight_mace_double',startup:14,active:6,recovery:27,rangeAdd:22,dmgAdd:4,slide:2.5,armorPct:8,hitstop:7,impact:25,minCancel:4,sfx:'mace_clang',swing:'swing_mace'},
      'p:back':{moveAnim:'knight_flail_slam',level:'high',groundPound:true,startup:15,active:7,recovery:28,rangeAdd:23,dmgAdd:5,slide:1.3,armorPct:10,hitstop:8,impact:26,minCancel:4,sfx:'mace_heavy',swing:'swing_mace'},
      'p:up':{moveAnim:'knight_spire_upper',startup:13,active:6,recovery:25,rangeAdd:19,dmgAdd:4,slide:1.1,armorPct:6,hitstop:7,impact:24,minCancel:4,sfx:'mace_clang',swing:'swing_mace'},
      'p:down':{moveAnim:'knight_ball_lob',arcShot:true,projKind:'maceball',startup:12,active:5,recovery:22,dmgAdd:3,slide:0,hitstop:6,impact:23,minCancel:4,sfx:'mace_clang',swing:'swing_mace',arcCfg:{vx:3.8,vy:-3.9,g:0.26,yOff:36,radius:16,bounces:2,vrot:0.34}},
      'k:fwd':{moveAnim:'knight_sabatons_double',startup:13,active:6,recovery:25,rangeAdd:12,dmgAdd:3,slide:3.2,armorPct:6,hitstop:7,impact:24,minCancel:4,sfx:'bucket_clang',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'knight_helm_butt',startup:11,active:6,recovery:23,rangeAdd:9,dmgAdd:3,hover:8,armorPct:8,hitstop:7,impact:24,minCancel:4,sfx:'bucket_clang',swing:'swing_kick_up'},
      'k:down':{moveAnim:'knight_low_flail',level:'low',startup:12,active:6,recovery:22,rangeAdd:21,mkSlide:1.4,sweepSlide:3.2,hitstop:6,impact:23,minCancel:4,sfx:'mace_clang',swing:'swing_mace'},
      'p:airneutral':{moveAnim:'knight_air_whirl',startup:10,active:11,recovery:17,rangeAdd:19,dmgAdd:3,around:true,hitstop:7,impact:24,minCancel:4,sfx:'mace_clang',swing:'swing_mace'},
      'k:airdive':{moveAnim:'knight_bucket_torpedo',startup:10,active:10,recovery:18,rangeAdd:11,dmgAdd:3,sideAir:true,hitstop:7,impact:24,minCancel:4,sfx:'bucket_clang',swing:'swing_kick_heavy'}
    },
    news:{
      'p:fwd':{moveAnim:'news_paper_double',startup:11,active:5,recovery:22,rangeAdd:8,dmgAdd:2,slide:2.8,hitstop:6,impact:24,minCancel:4,sfx:'paper_slap',swing:'swing_paper'},
      'p:back':{moveAnim:'news_headline_slam',level:'high',startup:12,active:6,recovery:23,rangeAdd:10,dmgAdd:3,slide:1.3,hitstop:7,impact:24,minCancel:4,sfx:'paper_heavy',swing:'swing_paper'},
      'p:up':{moveAnim:'news_extra_upper',startup:11,active:5,recovery:21,rangeAdd:6,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'paper_slap',swing:'swing_paper'},
      'p:down':{moveAnim:'news_paper_toss',arcShot:true,projKind:'newspaper',startup:9,active:5,recovery:17,dmgAdd:1,slide:0,hitstop:5,impact:21,minCancel:4,sfx:'paper_slap',swing:'swing_paper',arcCfg:{vx:4.6,vy:-2.3,g:0.14,yOff:35,radius:15,bounces:1,vrot:0.38}},
      'k:fwd':{moveAnim:'news_scooter_kick',startup:11,active:6,recovery:22,rangeAdd:7,dmgAdd:2,slide:3.2,hover:10,hitstop:6,impact:24,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'news_vault_knee',startup:11,active:5,recovery:21,rangeAdd:6,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'news_curb_slide',level:'low',startup:9,active:5,recovery:17,rangeAdd:7,mkSlide:1.6,sweepSlide:3.7,hitstop:5,impact:22,minCancel:4,sfx:'paper_slap',swing:'swing_kick'}
    },
    caveman:{
      'p:fwd':{moveAnim:'cave_stone_double',startup:14,active:6,recovery:28,rangeAdd:8,dmgAdd:4,slide:2.6,armorPct:8,hitstop:7,impact:25,minCancel:4,sfx:'rock_smash',swing:'swing_heavy'},
      'p:back':{moveAnim:'cave_ground_pound',level:'high',groundPound:true,down:true,startup:14,active:7,recovery:28,rangeAdd:12,dmgAdd:5,slide:1.2,armorPct:10,hitstop:8,impact:26,minCancel:4,sfx:'cave_quake',swing:'swing_heavy'},
      'p:up':{moveAnim:'cave_boulder_upper',startup:13,active:6,recovery:26,rangeAdd:6,dmgAdd:3,armorPct:8,hitstop:7,impact:24,minCancel:4,sfx:'rock_smash',swing:'swing_heavy'},
      'p:down':{moveAnim:'cave_rock_lob',arcShot:true,projKind:'boulder',startup:11,active:5,recovery:21,dmgAdd:3,slide:0,hitstop:6,impact:23,minCancel:4,sfx:'rock_smash',swing:'swing_heavy',arcCfg:{vx:3.4,vy:-4.1,g:0.27,yOff:32,radius:17,bounces:1,vrot:0.28}},
      'k:fwd':{moveAnim:'cave_stomp_quake',startup:14,active:6,recovery:27,rangeAdd:7,dmgAdd:3,slide:2.8,hover:10,armorPct:6,hitstop:7,impact:25,minCancel:4,sfx:'stomp_heavy',swing:'swing_heavy'},
      'k:up':{moveAnim:'cave_ape_leap',startup:12,active:5,recovery:25,rangeAdd:6,dmgAdd:3,hitstop:6,impact:24,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'cave_knuckle_drag',level:'low',startup:10,active:5,recovery:20,rangeAdd:8,mkSlide:1.3,sweepSlide:3.1,hitstop:5,impact:22,minCancel:4,sfx:'rock_smash',swing:'swing_heavy'}
    },
    swatter:{
      'p:fwd':{moveAnim:'swatter_rapid_flurry',startup:10,active:6,recovery:21,rangeAdd:14,dmgAdd:2,slide:2.8,hitstop:6,impact:24,minCancel:4,sfx:'swatter_slap',swing:'swing_swatter'},
      'p:back':{moveAnim:'swatter_wall_splat',level:'high',groundPound:true,startup:11,active:6,recovery:22,rangeAdd:16,dmgAdd:4,slide:1.5,hitstop:7,impact:25,minCancel:4,sfx:'swatter_heavy',swing:'swing_swatter'},
      'p:up':{moveAnim:'swatter_ceiling_swat',startup:9,active:6,recovery:20,rangeAdd:14,dmgAdd:2,hover:8,hitstop:6,impact:23,minCancel:4,sfx:'swatter_slap',swing:'swing_swatter'},
      'p:down':{moveAnim:'swatter_fly_shoo',arcShot:true,projKind:'flyswarm',startup:9,active:5,recovery:17,dmgAdd:1,slide:0,hitstop:5,impact:21,minCancel:4,sfx:'swatter_slap',swing:'swing_swatter',arcCfg:{vx:3.4,vy:-0.8,g:0.03,yOff:36,radius:16,bounces:0,maxDist:255,vrot:0.22}},
      'k:fwd':{moveAnim:'swatter_slipper_double',startup:10,active:6,recovery:21,rangeAdd:7,dmgAdd:2,slide:3.0,hover:8,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick',swing:'swing_kick'},
      'k:up':{moveAnim:'swatter_apron_hop',startup:9,active:5,recovery:19,rangeAdd:6,dmgAdd:2,hover:10,hitstop:6,impact:23,minCancel:4,sfx:'swatter_slap',swing:'swing_kick_up'},
      'k:down':{moveAnim:'swatter_floor_slap',level:'low',startup:8,active:5,recovery:16,rangeAdd:14,mkSlide:1.4,sweepSlide:3.3,hitstop:5,impact:22,minCancel:4,sfx:'swatter_slap',swing:'swing_swatter'},
      'p:airneutral':{moveAnim:'swatter_air_windmill',startup:7,active:10,recovery:14,rangeAdd:14,dmgAdd:2,around:true,hitstop:5,impact:22,minCancel:4,sfx:'swatter_slap',swing:'swing_swatter'}
    },
    ronin:{
      'p:fwd':{moveAnim:'ronin_kesa_double',startup:11,active:6,recovery:23,rangeAdd:18,dmgAdd:3,slide:3.6,hitstop:7,impact:25,minCancel:4,sfx:'ronin_slash',swing:'swing_chop'},
      'p:back':{moveAnim:'ronin_kabuto_split',level:'high',startup:12,active:6,recovery:24,rangeAdd:20,dmgAdd:4,slide:2.8,hitstop:7,impact:25,minCancel:4,sfx:'ronin_heavy',swing:'swing_chop'},
      'p:up':{moveAnim:'ronin_moon_draw',startup:10,active:6,recovery:22,rangeAdd:16,dmgAdd:3,slide:2.2,hitstop:6,impact:24,minCancel:4,sfx:'ronin_slash',swing:'swing_chop'},
      'p:down':{moveAnim:'ronin_wind_wave',arcShot:true,projKind:'swordwave',startup:10,active:5,recovery:18,dmgAdd:2,slide:1.8,hitstop:5,impact:22,minCancel:4,sfx:'ronin_slash',swing:'swing_chop',arcCfg:{vx:5.4,vy:-0.15,g:0.008,yOff:34,radius:16,bounces:0,maxDist:250,vrot:0.0}},
      'k:fwd':{moveAnim:'ronin_foot_sweep_slash',startup:11,active:6,recovery:23,rangeAdd:10,dmgAdd:2,slide:3.4,hitstop:6,impact:24,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'ronin_flying_step',startup:10,active:5,recovery:21,rangeAdd:8,dmgAdd:2,hover:8,slide:2.0,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'ronin_low_draw',level:'low',startup:9,active:5,recovery:17,rangeAdd:18,mkSlide:2.2,sweepSlide:4.2,hitstop:5,impact:23,minCancel:4,sfx:'ronin_slash',swing:'swing_chop'},
      'p:airneutral':{moveAnim:'ronin_air_iai',startup:8,active:9,recovery:15,rangeAdd:16,dmgAdd:2,around:true,hitstop:6,impact:23,minCancel:4,sfx:'ronin_slash',swing:'swing_chop'},
      'p:airup':{moveAnim:'ronin_air_up_arc',startup:8,active:10,recovery:16,rangeAdd:20,dmgAdd:3,hitstop:6,impact:24,minCancel:4,sfx:'ronin_slash',swing:'swing_chop'}
    },
    axeman:{
      'p:fwd':{moveAnim:'axeman_timber_double',startup:15,active:7,recovery:29,rangeAdd:24,dmgAdd:5,slide:3.0,armorPct:10,hitstop:8,impact:26,minCancel:4,sfx:'axe_chop',swing:'swing_heavy'},
      'p:back':{moveAnim:'axeman_timber_fall',level:'high',groundPound:true,down:true,startup:16,active:7,recovery:30,rangeAdd:25,dmgAdd:6,slide:1.4,armorPct:12,hitstop:9,impact:27,minCancel:4,sfx:'axe_heavy',swing:'swing_heavy'},
      'p:up':{moveAnim:'axeman_catapult_swing',startup:14,active:6,recovery:27,rangeAdd:22,dmgAdd:4,hover:10,armorPct:8,hitstop:7,impact:25,minCancel:4,sfx:'axe_chop',swing:'swing_heavy'},
      'p:down':{moveAnim:'axeman_axe_toss',arcShot:true,projKind:'flyingaxe',startup:12,active:5,recovery:23,dmgAdd:4,slide:0,hitstop:6,impact:24,minCancel:4,sfx:'axe_chop',swing:'swing_heavy',arcCfg:{vx:3.6,vy:-3.4,g:0.20,yOff:34,radius:18,bounces:1,vrot:0.42}},
      'k:fwd':{moveAnim:'axeman_pole_kick',startup:13,active:6,recovery:26,rangeAdd:10,dmgAdd:3,slide:3.4,hover:10,armorPct:6,hitstop:7,impact:24,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'axeman_handle_vault',startup:11,active:6,recovery:24,rangeAdd:8,dmgAdd:3,hover:12,hitstop:6,impact:24,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'axeman_floor_drag',level:'low',startup:13,active:6,recovery:24,rangeAdd:23,mkSlide:1.6,sweepSlide:3.5,hitstop:6,impact:24,minCancel:4,sfx:'axe_chop',swing:'swing_heavy'},
      'p:airneutral':{moveAnim:'axeman_air_pinwheel',startup:10,active:11,recovery:18,rangeAdd:20,dmgAdd:3,around:true,hitstop:7,impact:24,minCancel:4,sfx:'axe_chop',swing:'swing_heavy'},
      'p:airdown':{moveAnim:'axeman_anvil_drop',level:'high',groundPound:true,startup:11,active:12,recovery:20,rangeAdd:16,dmgAdd:4,hitstop:8,impact:26,minCancel:4,sfx:'axe_heavy',swing:'swing_heavy'}
    },
    monkey:{
      'p:fwd':{moveAnim:'monkey_knuckle_double',startup:9,active:6,recovery:20,rangeAdd:8,dmgAdd:1,slide:3.4,hitstop:6,impact:23,minCancel:4,sfx:'monkey_slap',swing:'swing_punch'},
      'p:back':{moveAnim:'monkey_ground_slap',level:'high',groundPound:true,down:true,startup:11,active:6,recovery:22,rangeAdd:12,dmgAdd:3,slide:1.8,hitstop:7,impact:25,minCancel:4,sfx:'monkey_heavy',swing:'swing_heavy'},
      'p:up':{moveAnim:'monkey_tail_launch',startup:9,active:6,recovery:19,rangeAdd:12,dmgAdd:2,hover:10,hitstop:6,impact:23,minCancel:4,sfx:'tail_whip',swing:'swing_tail'},
      'p:down':{moveAnim:'monkey_banana_toss',arcShot:true,projKind:'banana',startup:9,active:5,recovery:17,dmgAdd:1,slide:0,hitstop:5,impact:22,minCancel:4,sfx:'monkey_slap',swing:'swing_punch',arcCfg:{vx:4.3,vy:-3.8,g:0.20,yOff:34,radius:14,bounces:1,vrot:0.46}},
      'k:fwd':{moveAnim:'monkey_acro_double',startup:9,active:6,recovery:20,rangeAdd:10,dmgAdd:1,slide:3.6,hover:10,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick',swing:'swing_kick'},
      'k:up':{moveAnim:'monkey_flip_kick',startup:9,active:6,recovery:19,rangeAdd:8,dmgAdd:2,hover:12,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'monkey_tail_sweep',level:'low',startup:8,active:5,recovery:16,rangeAdd:14,mkSlide:1.8,sweepSlide:3.8,hitstop:5,impact:22,minCancel:4,sfx:'tail_whip',swing:'swing_tail'},
      'p:airneutral':{moveAnim:'monkey_air_barrel',startup:7,active:10,recovery:14,rangeAdd:8,dmgAdd:1,around:true,hitstop:5,impact:22,minCancel:4,sfx:'monkey_slap',swing:'swing_punch'}
    },
    ninja:{
      'p:fwd':{moveAnim:'ninja_x_scissor',startup:9,active:6,recovery:19,rangeAdd:12,dmgAdd:2,slide:4.2,hitstop:6,impact:24,minCancel:4,sfx:'ninja_slash',swing:'swing_chop'},
      'p:back':{moveAnim:'ninja_shadow_lunge',level:'high',startup:10,active:6,recovery:20,rangeAdd:15,dmgAdd:3,slide:4.8,invulStart:3,invulEnd:7,hitstop:7,impact:25,minCancel:4,sfx:'ninja_heavy',swing:'swing_chop'},
      'p:up':{moveAnim:'ninja_lotus_fang',startup:8,active:6,recovery:18,rangeAdd:12,dmgAdd:2,hover:12,hitstop:6,impact:24,minCancel:4,sfx:'ninja_slash',swing:'swing_chop'},
      'p:down':{moveAnim:'ninja_shuriken_fan',arcShot:true,projKind:'shuriken',startup:8,active:4,recovery:15,dmgAdd:1,slide:-0.6,hitstop:5,impact:21,minCancel:4,sfx:'ninja_slash',swing:'swing_chop',arcCfg:{vx:6.0,vy:-0.12,g:0.005,yOff:35,radius:12,bounces:0,maxDist:265,vrot:0.55}},
      'k:fwd':{moveAnim:'ninja_twin_heel',startup:9,active:6,recovery:19,rangeAdd:10,dmgAdd:2,slide:3.8,hover:8,hitstop:6,impact:24,minCancel:4,sfx:'ninja_slash',swing:'swing_kick'},
      'k:up':{moveAnim:'ninja_invert_flip',startup:8,active:6,recovery:18,rangeAdd:10,dmgAdd:2,hover:12,hitstop:6,impact:24,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_up'},
      'k:down':{moveAnim:'ninja_smoke_slide',level:'low',startup:8,active:5,recovery:16,rangeAdd:14,mkSlide:2.4,sweepSlide:4.8,hitstop:5,impact:22,minCancel:4,sfx:'ninja_slash',swing:'swing_chop'},
      'p:airneutral':{moveAnim:'ninja_air_lotus',startup:6,active:10,recovery:13,rangeAdd:13,dmgAdd:2,around:true,hitstop:5,impact:23,minCancel:4,sfx:'ninja_slash',swing:'swing_chop'},
      'p:airdive':{moveAnim:'ninja_air_xcross',sideAir:true,startup:7,active:9,recovery:15,rangeAdd:12,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'ninja_slash',swing:'swing_chop'},
      'p:airup':{moveAnim:'ninja_air_up_fang',startup:7,active:10,recovery:15,rangeAdd:14,dmgAdd:2,hitstop:6,impact:24,minCancel:4,sfx:'ninja_slash',swing:'swing_chop'},
      'p:airdown':{moveAnim:'ninja_air_dive_cross',level:'high',groundPound:true,startup:9,active:11,recovery:17,rangeAdd:12,dmgAdd:3,hitstop:7,impact:25,minCancel:4,sfx:'ninja_heavy',swing:'swing_chop'}
    },
    paladin:{
      'p:fwd':{moveAnim:'paladin_broad_double',startup:14,active:7,recovery:27,rangeAdd:28,dmgAdd:4,slide:3.8,armorPct:12,hitstop:8,impact:26,minCancel:4,sfx:'paladin_slash',swing:'swing_heavy'},
      'p:back':{moveAnim:'paladin_crown_breaker',level:'high',groundPound:true,down:true,startup:15,active:7,recovery:28,rangeAdd:30,dmgAdd:5,slide:2.8,armorPct:14,hitstop:8,impact:27,minCancel:4,sfx:'paladin_heavy',swing:'swing_heavy'},
      'p:up':{moveAnim:'paladin_sky_arc',startup:13,active:6,recovery:25,rangeAdd:26,dmgAdd:4,slide:2.6,armorPct:10,hitstop:7,impact:25,minCancel:4,sfx:'paladin_slash',swing:'swing_heavy'},
      'p:down':{moveAnim:'paladin_sword_beam',arcShot:true,projKind:'holywave',startup:12,active:5,recovery:21,dmgAdd:3,slide:2.2,hitstop:6,impact:24,minCancel:4,sfx:'paladin_slash',swing:'swing_heavy',arcCfg:{vx:5.0,vy:-0.08,g:0.004,yOff:36,radius:18,bounces:0,maxDist:270,vrot:0.0}},
      'k:fwd':{moveAnim:'paladin_gauntlet_march',startup:13,active:6,recovery:25,rangeAdd:12,dmgAdd:3,slide:3.6,armorPct:8,hitstop:7,impact:25,minCancel:4,sfx:'mace_clang',swing:'swing_kick_heavy'},
      'k:up':{moveAnim:'paladin_shield_rise',startup:11,active:6,recovery:23,rangeAdd:10,dmgAdd:3,hover:9,slide:2.4,hitstop:7,impact:24,minCancel:4,sfx:'mace_clang',swing:'swing_kick_up'},
      'k:down':{moveAnim:'paladin_low_cleave',level:'low',startup:11,active:6,recovery:21,rangeAdd:28,mkSlide:2.4,sweepSlide:4.4,hitstop:6,impact:24,minCancel:4,sfx:'paladin_slash',swing:'swing_heavy'},
      'p:airneutral':{moveAnim:'paladin_air_wheel',startup:9,active:10,recovery:17,rangeAdd:24,dmgAdd:3,around:true,hitstop:6,impact:24,minCancel:4,sfx:'paladin_slash',swing:'swing_heavy'},
      'p:airdive':{moveAnim:'paladin_air_cleave',sideAir:true,startup:9,active:9,recovery:17,rangeAdd:26,dmgAdd:3,hitstop:7,impact:25,minCancel:4,sfx:'paladin_slash',swing:'swing_heavy'},
      'p:airup':{moveAnim:'paladin_air_up_arc',startup:9,active:10,recovery:18,rangeAdd:26,dmgAdd:3,hitstop:6,impact:25,minCancel:4,sfx:'paladin_slash',swing:'swing_heavy'},
      'p:airdown':{moveAnim:'paladin_helm_plunge',level:'high',groundPound:true,startup:10,active:12,recovery:19,rangeAdd:20,dmgAdd:4,hitstop:8,impact:26,minCancel:4,sfx:'paladin_heavy',swing:'swing_heavy'}
    },
    priest:{
      'p:fwd':{moveAnim:'priest_cross_double',startup:12,active:6,recovery:23,rangeAdd:16,dmgAdd:2,slide:2.8,hitstop:6,impact:24,minCancel:4,sfx:'priest_smite',swing:'swing_wood'},
      'p:back':{moveAnim:'priest_exorcism_slam',level:'high',groundPound:true,down:true,startup:13,active:6,recovery:24,rangeAdd:18,dmgAdd:3,slide:2.0,hitstop:7,impact:25,minCancel:4,sfx:'priest_heavy',swing:'swing_wood'},
      'p:up':{moveAnim:'priest_cross_up',startup:10,active:6,recovery:21,rangeAdd:16,dmgAdd:2,hover:8,hitstop:6,impact:24,minCancel:4,sfx:'priest_smite',swing:'swing_wood'},
      'p:down':{moveAnim:'priest_holy_beam',arcShot:true,projKind:'holycross',startup:10,active:5,recovery:19,dmgAdd:2,slide:0,hitstop:5,impact:23,minCancel:4,sfx:'priest_smite',swing:'swing_wood',arcCfg:{vx:4.8,vy:-0.08,g:0.004,yOff:36,radius:16,bounces:0,maxDist:265,vrot:0.22}},
      'k:fwd':{moveAnim:'priest_sandal_double',startup:11,active:6,recovery:22,rangeAdd:8,dmgAdd:1,slide:2.8,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick',swing:'swing_kick'},
      'k:down':{moveAnim:'priest_low_sweep',level:'low',startup:9,active:5,recovery:17,rangeAdd:14,mkSlide:1.6,sweepSlide:3.4,hitstop:5,impact:22,minCancel:4,sfx:'priest_smite',swing:'swing_wood'},
      'p:airneutral':{moveAnim:'priest_air_halo',startup:8,active:10,recovery:15,rangeAdd:16,dmgAdd:2,around:true,hitstop:5,impact:23,minCancel:4,sfx:'priest_smite',swing:'swing_wood'},
      'p:airdive':{moveAnim:'priest_air_smite',sideAir:true,startup:8,active:9,recovery:15,rangeAdd:18,dmgAdd:2,hitstop:6,impact:24,minCancel:4,sfx:'priest_smite',swing:'swing_wood'},
      'p:airup':{moveAnim:'priest_air_up_cross',startup:8,active:10,recovery:16,rangeAdd:18,dmgAdd:2,hitstop:6,impact:24,minCancel:4,sfx:'priest_smite',swing:'swing_wood'},
      'p:airdown':{moveAnim:'priest_air_plunge',level:'high',groundPound:true,startup:9,active:11,recovery:18,rangeAdd:14,dmgAdd:3,hitstop:7,impact:25,minCancel:4,sfx:'priest_heavy',swing:'swing_wood'}
    },
    shaolin:{
      'p:fwd':{moveAnim:'shaolin_whirl_double',startup:11,active:6,recovery:22,rangeAdd:24,dmgAdd:2,slide:3.6,hitstop:6,impact:25,minCancel:4,sfx:'staff_crack',swing:'swing_chop'},
      'p:back':{moveAnim:'shaolin_dragon_sweep',level:'high',startup:12,active:6,recovery:23,rangeAdd:26,dmgAdd:3,slide:3.0,hitstop:7,impact:25,minCancel:4,sfx:'staff_heavy',swing:'swing_heavy'},
      'p:up':{moveAnim:'shaolin_pole_airkick',startup:10,active:7,recovery:21,rangeAdd:18,dmgAdd:3,hover:24,hitstop:7,impact:25,minCancel:4,sfx:'staff_heavy',swing:'swing_kick_up'},
      'p:down':{moveAnim:'shaolin_chi_sweep',arcShot:true,projKind:'chiwave',startup:10,active:5,recovery:18,dmgAdd:2,slide:1.6,hitstop:5,impact:23,minCancel:4,sfx:'staff_crack',swing:'swing_chop',arcCfg:{vx:5.4,vy:-0.06,g:0.003,yOff:26,radius:15,bounces:0,maxDist:255,vrot:0.42}},
      'k:fwd':{moveAnim:'shaolin_pole_kick',startup:11,active:6,recovery:23,rangeAdd:16,dmgAdd:3,slide:3.8,hover:12,hitstop:7,impact:25,minCancel:4,sfx:'staff_heavy',swing:'swing_kick_heavy'},
      'k:down':{moveAnim:'shaolin_low_pole_sweep',level:'low',startup:9,active:5,recovery:17,rangeAdd:24,mkSlide:2.0,sweepSlide:4.2,hitstop:6,impact:23,minCancel:4,sfx:'staff_crack',swing:'swing_chop'},
      'p:airneutral':{moveAnim:'shaolin_air_heli',startup:7,active:11,recovery:14,rangeAdd:22,dmgAdd:2,around:true,hitstop:5,impact:24,minCancel:4,sfx:'staff_crack',swing:'swing_chop'},
      'p:airdive':{moveAnim:'shaolin_air_thrust',sideAir:true,startup:8,active:9,recovery:15,rangeAdd:24,dmgAdd:2,hitstop:6,impact:24,minCancel:4,sfx:'staff_crack',swing:'swing_chop'},
      'p:airup':{moveAnim:'shaolin_air_up_arc',startup:8,active:10,recovery:16,rangeAdd:24,dmgAdd:2,hitstop:6,impact:24,minCancel:4,sfx:'staff_crack',swing:'swing_chop'},
      'p:airdown':{moveAnim:'shaolin_staff_dive',level:'high',groundPound:true,startup:9,active:12,recovery:18,rangeAdd:18,dmgAdd:3,hitstop:7,impact:25,minCancel:4,sfx:'staff_heavy',swing:'swing_heavy'}
    },
    kaze:{
      'p:fwd':{moveAnim:'kaze_crescent_twin',startup:9,active:6,recovery:19,rangeAdd:14,dmgAdd:2,slide:4.4,hitstop:6,impact:24,minCancel:4,sfx:'kaze_slash',swing:'swing_chop'},
      'p:back':{moveAnim:'kaze_wind_cross',level:'high',startup:10,active:6,recovery:20,rangeAdd:16,dmgAdd:3,slide:4.6,invulStart:3,invulEnd:7,hitstop:7,impact:25,minCancel:4,sfx:'kaze_heavy',swing:'swing_chop'},
      'p:up':{moveAnim:'kaze_gale_rise',startup:8,active:6,recovery:18,rangeAdd:14,dmgAdd:2,hover:12,hitstop:6,impact:24,minCancel:4,sfx:'kaze_slash',swing:'swing_chop'},
      'p:down':{moveAnim:'kaze_kunai_toss',arcShot:true,projKind:'kunai',startup:8,active:4,recovery:15,dmgAdd:1,slide:-0.6,hitstop:5,impact:22,minCancel:4,sfx:'kaze_slash',swing:'swing_chop',arcCfg:{vx:6.4,vy:-0.08,g:0.004,yOff:35,radius:11,bounces:0,maxDist:275,vrot:0.0}},
      'k:fwd':{moveAnim:'kaze_wind_sweep_kick',startup:9,active:6,recovery:19,rangeAdd:12,dmgAdd:2,slide:4.0,hover:8,hitstop:6,impact:24,minCancel:4,sfx:'kaze_slash',swing:'swing_kick'},
      'k:down':{moveAnim:'kaze_gale_slide',level:'low',startup:8,active:5,recovery:16,rangeAdd:16,mkSlide:2.4,sweepSlide:4.8,hitstop:5,impact:22,minCancel:4,sfx:'kaze_slash',swing:'swing_chop'},
      'p:airneutral':{moveAnim:'kaze_air_whirl',startup:6,active:10,recovery:13,rangeAdd:14,dmgAdd:2,around:true,hitstop:5,impact:23,minCancel:4,sfx:'kaze_slash',swing:'swing_chop'},
      'p:airdive':{moveAnim:'kaze_air_twin_cut',sideAir:true,startup:7,active:9,recovery:15,rangeAdd:14,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'kaze_slash',swing:'swing_chop'},
      'p:airup':{moveAnim:'kaze_air_up_twin',startup:7,active:10,recovery:15,rangeAdd:14,dmgAdd:2,hitstop:6,impact:23,minCancel:4,sfx:'kaze_slash',swing:'swing_chop'},
      'p:airdown':{moveAnim:'kaze_air_meteor',level:'high',groundPound:true,startup:9,active:11,recovery:17,rangeAdd:13,dmgAdd:3,hitstop:7,impact:25,minCancel:4,sfx:'kaze_heavy',swing:'swing_chop'}
    },
    batter:{
      'p:fwd':{moveAnim:'batter_double_swing',startup:11,active:6,recovery:22,rangeAdd:16,dmgAdd:3,slide:2.8,hitstop:7,impact:25,minCancel:4,sfx:'bat_crack',swing:'swing_heavy'},
      'p:back':{moveAnim:'batter_homerun_swing',level:'high',startup:14,active:6,recovery:25,rangeAdd:18,dmgAdd:5,slide:1.6,homeRun:true,hitstop:8,impact:27,minCancel:4,sfx:'bat_homerun',swing:'swing_heavy'},
      'p:up':{moveAnim:'batter_popfly_upper',startup:10,active:6,recovery:21,rangeAdd:14,dmgAdd:3,hover:8,hitstop:7,impact:24,minCancel:4,sfx:'bat_crack',swing:'swing_heavy'},
      'p:down':{moveAnim:'batter_fastball',arcShot:true,projKind:'baseball',startup:8,active:5,recovery:16,dmgAdd:2,slide:0.4,hitstop:5,impact:22,minCancel:4,sfx:'bat_crack',swing:'swing_punch_heavy',arcCfg:{vx:6.2,vy:-0.25,g:0.015,yOff:38,radius:11,bounces:1,maxDist:280,vrot:0.45}},
      'k:fwd':{moveAnim:'batter_steal_slide',startup:10,active:6,recovery:21,rangeAdd:10,dmgAdd:2,slide:4.2,hitstop:6,impact:24,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick'},
      'k:down':{moveAnim:'batter_base_slide',level:'low',startup:8,active:5,recovery:16,rangeAdd:12,mkSlide:2.4,sweepSlide:4.8,hitstop:5,impact:22,minCancel:4,sfx:'hit_kick',swing:'swing_kick'},
      'p:airdive':{moveAnim:'batter_air_swing',sideAir:true,startup:8,active:9,recovery:16,rangeAdd:16,dmgAdd:3,hitstop:6,impact:24,minCancel:4,sfx:'bat_crack',swing:'swing_heavy'},
      'p:airdown':{moveAnim:'batter_air_slam',level:'high',groundPound:true,startup:10,active:11,recovery:18,rangeAdd:14,dmgAdd:3,hitstop:7,impact:25,minCancel:4,sfx:'bat_homerun',swing:'swing_heavy'}
    },
    buster:{
      'p:fwd':{moveAnim:'buster_cross_slash',startup:12,active:6,recovery:23,rangeAdd:30,dmgAdd:3,slide:3.6,iaidoCut:true,hitstop:7,impact:26,minCancel:4,sfx:'buster_slash',swing:'swing_heavy'},
      'p:back':{moveAnim:'buster_braver_cleave',level:'high',groundPound:true,down:true,startup:14,active:7,recovery:25,rangeAdd:32,dmgAdd:5,slide:2.4,armorPct:8,hitstop:8,impact:27,minCancel:4,sfx:'buster_heavy',swing:'swing_heavy'},
      'p:up':{moveAnim:'buster_clim_arc',startup:11,active:7,recovery:23,rangeAdd:30,dmgAdd:3,hover:14,hitstop:7,impact:26,minCancel:4,sfx:'buster_slash',swing:'swing_heavy'},
      'p:down':{moveAnim:'buster_blade_beam',arcShot:true,projKind:'bladebeam',startup:10,active:5,recovery:19,dmgAdd:3,slide:1.0,hitstop:6,impact:24,minCancel:4,sfx:'buster_slash',swing:'swing_heavy',arcCfg:{vx:5.6,vy:0.0,g:0.002,yOff:30,radius:18,bounces:0,maxDist:285,vrot:0.0}},
      'k:fwd':{moveAnim:'buster_spin_kick',startup:11,active:6,recovery:22,rangeAdd:10,dmgAdd:2,slide:3.2,hitstop:6,impact:24,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_heavy'},
      'k:down':{moveAnim:'buster_low_sweep',level:'low',startup:10,active:5,recovery:18,rangeAdd:28,mkSlide:2.0,sweepSlide:4.0,hitstop:6,impact:23,minCancel:4,sfx:'buster_slash',swing:'swing_chop'},
      'p:airdive':{moveAnim:'buster_air_cleave',sideAir:true,startup:9,active:10,recovery:16,rangeAdd:28,dmgAdd:3,hitstop:7,impact:25,minCancel:4,sfx:'buster_slash',swing:'swing_heavy'},
      'p:airup':{moveAnim:'buster_air_up',startup:9,active:10,recovery:17,rangeAdd:28,dmgAdd:3,hitstop:7,impact:25,minCancel:4,sfx:'buster_slash',swing:'swing_heavy'},
      'p:airdown':{moveAnim:'buster_air_plunge',level:'high',groundPound:true,startup:10,active:13,recovery:19,rangeAdd:24,dmgAdd:4,hitstop:8,impact:26,minCancel:4,sfx:'buster_heavy',swing:'swing_heavy'}
    },
    aegis:{
      'p:fwd':{moveAnim:'aegis_shield_sword',startup:12,active:6,recovery:23,rangeAdd:18,dmgAdd:3,slide:2.8,armorPct:10,hitstop:7,impact:26,minCancel:4,sfx:'shield_bash',swing:'swing_heavy'},
      'p:back':{moveAnim:'aegis_shield_slam',level:'high',groundPound:true,down:true,startup:13,active:6,recovery:24,rangeAdd:18,dmgAdd:4,slide:1.8,armorPct:12,guardDamage:2,hitstop:8,impact:26,minCancel:4,sfx:'shield_heavy',swing:'swing_heavy'},
      'p:up':{moveAnim:'aegis_shield_upper',startup:11,active:6,recovery:22,rangeAdd:14,dmgAdd:3,hover:10,armorPct:8,hitstop:7,impact:25,minCancel:4,sfx:'shield_bash',swing:'swing_heavy'},
      'p:down':{moveAnim:'aegis_shield_toss',arcShot:true,projKind:'shield_disc',startup:10,active:5,recovery:19,dmgAdd:2,slide:0.6,hitstop:5,impact:23,minCancel:4,sfx:'shield_bash',swing:'swing_heavy',arcCfg:{vx:5.2,vy:-0.12,g:0.004,yOff:36,radius:15,bounces:0,maxDist:240,vrot:0.42,boomerang:true}},
      'k:fwd':{moveAnim:'aegis_shield_charge',startup:11,active:7,recovery:23,rangeAdd:14,dmgAdd:3,slide:4.4,armorPct:12,hitstop:7,impact:26,minCancel:4,sfx:'shield_heavy',swing:'swing_heavy'},
      'k:down':{moveAnim:'aegis_low_slash',level:'low',startup:9,active:5,recovery:17,rangeAdd:16,mkSlide:1.8,sweepSlide:3.6,hitstop:5,impact:23,minCancel:4,sfx:'paladin_slash',swing:'swing_chop'}
    },
    lancer:{
      'p:fwd':{moveAnim:'lancer_joust_double',startup:11,active:6,recovery:23,rangeAdd:32,dmgAdd:3,slide:3.8,hitstop:7,impact:25,minCancel:4,sfx:'lance_pierce',swing:'swing_chop'},
      'p:back':{moveAnim:'lancer_dragoon_slam',level:'high',groundPound:true,down:true,startup:13,active:6,recovery:25,rangeAdd:30,dmgAdd:4,slide:2.2,armorPct:8,hitstop:8,impact:26,minCancel:4,sfx:'lance_heavy',swing:'swing_heavy'},
      'p:up':{moveAnim:'lancer_sky_pierce',startup:10,active:6,recovery:21,rangeAdd:30,dmgAdd:3,hover:12,hitstop:7,impact:25,minCancel:4,sfx:'lance_pierce',swing:'swing_chop'},
      'p:down':{moveAnim:'lancer_javelin_throw',arcShot:true,projKind:'javelin',startup:9,active:5,recovery:18,dmgAdd:2,slide:0.4,hitstop:5,impact:23,minCancel:4,sfx:'lance_pierce',swing:'swing_chop',arcCfg:{vx:6.8,vy:-0.30,g:0.02,yOff:38,radius:13,bounces:0,maxDist:290,vrot:0.0}},
      'k:fwd':{moveAnim:'lancer_spur_kick',startup:10,active:6,recovery:22,rangeAdd:12,dmgAdd:2,slide:3.6,hitstop:6,impact:24,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_heavy'},
      'k:down':{moveAnim:'lancer_low_poke',level:'low',startup:9,active:5,recovery:17,rangeAdd:28,mkSlide:2.0,sweepSlide:3.8,hitstop:5,impact:23,minCancel:4,sfx:'lance_pierce',swing:'swing_chop'}
    },
    noir:{
      'p:fwd':{moveAnim:'noir_alley_brawl',startup:11,active:6,recovery:22,rangeAdd:12,dmgAdd:4,slide:3.0,armorPct:8,hitstop:7,impact:26,minCancel:4,sfx:'noir_punch',swing:'swing_heavy'},
      'p:back':{moveAnim:'noir_pipe_slam',level:'high',groundPound:true,down:true,startup:13,active:6,recovery:24,rangeAdd:16,dmgAdd:5,slide:1.8,armorPct:10,hitstop:8,impact:27,minCancel:4,sfx:'noir_heavy',swing:'swing_heavy'},
      'p:up':{moveAnim:'noir_coat_upper',startup:10,active:6,recovery:21,rangeAdd:10,dmgAdd:3,hover:8,hitstop:7,impact:25,minCancel:4,sfx:'noir_punch',swing:'swing_punch_heavy'},
      'p:down':{moveAnim:'noir_revolver',arcShot:true,projKind:'noir_bullet',startup:9,active:4,recovery:18,dmgAdd:3,slide:-0.5,hitstop:6,impact:23,minCancel:4,sfx:'rifle_shot',swing:'swing_gun',arcCfg:{vx:7.8,vy:0.0,g:0.0,yOff:38,radius:12,bounces:0,maxDist:295,vrot:0.0}},
      'k:fwd':{moveAnim:'noir_boot_stomp',startup:11,active:6,recovery:22,rangeAdd:10,dmgAdd:3,slide:3.2,hitstop:7,impact:25,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_heavy'},
      'k:down':{moveAnim:'noir_alley_sweep',level:'low',startup:9,active:5,recovery:17,rangeAdd:10,mkSlide:1.8,sweepSlide:3.6,hitstop:5,impact:23,minCancel:4,sfx:'hit_kick',swing:'swing_kick'}
    },
    sniper:{
      'p:fwd':{moveAnim:'sniper_hip_double',startup:11,active:6,recovery:22,rangeAdd:18,dmgAdd:2,slide:2.2,hitstop:6,impact:24,minCancel:4,sfx:'sniper_shot',swing:'swing_gun'},
      'p:back':{moveAnim:'sniper_prone_pierce',arcShot:true,projKind:'sniper_round',level:'mid',startup:14,active:5,recovery:22,dmgAdd:5,slide:-0.6,guardDamage:2,hitstop:8,impact:26,minCancel:4,sfx:'sniper_heavy',swing:'swing_gun',arcCfg:{vx:9.6,vy:0.0,g:0.0,yOff:20,radius:13,bounces:0,maxDist:440,aimed:true,pattern:'prone'}},
      'p:up':{moveAnim:'sniper_sky_snipe',arcShot:true,projKind:'sniper_round',startup:11,active:5,recovery:19,dmgAdd:3,slide:0,hitstop:7,impact:24,minCancel:4,sfx:'sniper_shot',swing:'swing_gun',arcCfg:{vx:8.8,vy:-4.4,g:0.0,yOff:44,radius:13,bounces:0,maxDist:420,aimed:true,pattern:'sky'}},
      'p:down':{moveAnim:'sniper_direct_snipe',arcShot:true,projKind:'sniper_round',startup:11,active:5,recovery:19,dmgAdd:4,slide:-0.4,hitstop:7,impact:25,minCancel:4,sfx:'sniper_shot',swing:'swing_gun',arcCfg:{vx:9.4,vy:0.0,g:0.0,yOff:36,radius:13,bounces:0,maxDist:430,aimed:true,pattern:'direct'}},
      'k:fwd':{moveAnim:'sniper_roll_kick',startup:9,active:6,recovery:20,rangeAdd:10,dmgAdd:2,slide:3.8,hitstop:6,impact:23,minCancel:4,sfx:'hit_kick',swing:'swing_kick'},
      'k:down':{moveAnim:'sniper_tripod_sweep',level:'low',startup:8,active:5,recovery:16,rangeAdd:12,mkSlide:1.8,sweepSlide:3.8,hitstop:5,impact:22,minCancel:4,sfx:'hit_kick',swing:'swing_kick'}
    },
    kingpin:{
      'p:fwd':{moveAnim:'kingpin_double_crush',startup:14,active:7,recovery:27,rangeAdd:20,dmgAdd:2,slide:2.8,armorPct:16,hitstop:8,impact:28,minCancel:4,sfx:'kingpin_slam',swing:'swing_heavy'},
      'p:back':{moveAnim:'kingpin_cane_quake',level:'high',groundPound:true,down:true,startup:15,active:7,recovery:28,rangeAdd:22,dmgAdd:6,slide:1.6,armorPct:16,guardDamage:2,hitstop:9,impact:28,minCancel:4,sfx:'kingpin_heavy',swing:'swing_heavy'},
      'p:up':{moveAnim:'kingpin_bearhug_toss',startup:13,active:6,recovery:25,rangeAdd:14,dmgAdd:5,hover:6,armorPct:14,hitstop:8,impact:27,minCancel:4,sfx:'kingpin_heavy',swing:'swing_heavy'},
      'p:down':{moveAnim:'kingpin_thunderclap',arcShot:true,projKind:'shockwave',startup:12,active:5,recovery:21,dmgAdd:4,slide:0.4,armorPct:12,hitstop:7,impact:25,minCancel:4,sfx:'kingpin_slam',swing:'swing_heavy',arcCfg:{vx:5.0,vy:0.0,g:0.0,yOff:34,radius:20,bounces:0,maxDist:240,vrot:0.0}},
      'k:fwd':{moveAnim:'kingpin_shoulder_ram',startup:13,active:7,recovery:26,rangeAdd:14,dmgAdd:5,slide:4.2,armorPct:16,hitstop:8,impact:27,minCancel:4,sfx:'kingpin_heavy',swing:'swing_heavy'},
      'k:down':{moveAnim:'kingpin_quake_stomp',level:'low',startup:11,active:6,recovery:21,rangeAdd:16,mkSlide:1.4,sweepSlide:2.6,hitstop:7,impact:25,minCancel:4,sfx:'kingpin_slam',swing:'swing_heavy'}
    },
    whip:{
      'p:fwd':{moveAnim:'whip_twin_lash',startup:11,active:7,recovery:22,rangeAdd:38,dmgAdd:2,slide:2.0,hitstop:6,impact:25,minCancel:4,sfx:'whip_crack',swing:'swing_tail'},
      'p:back':{moveAnim:'whip_overhead_snare',level:'high',startup:12,active:7,recovery:24,rangeAdd:38,dmgAdd:3,slide:1.2,hitstop:7,impact:26,minCancel:4,sfx:'whip_heavy',swing:'swing_tail'},
      'p:up':{moveAnim:'whip_sky_arc',startup:10,active:7,recovery:21,rangeAdd:36,dmgAdd:3,hover:8,hitstop:6,impact:25,minCancel:4,sfx:'whip_crack',swing:'swing_tail'},
      'p:down':{moveAnim:'whip_boomerang',arcShot:true,projKind:'boomerang_sickle',startup:10,active:5,recovery:18,dmgAdd:2,slide:0,hitstop:5,impact:23,minCancel:4,sfx:'whip_crack',swing:'swing_tail',arcCfg:{vx:5.8,vy:-0.15,g:0.0,yOff:36,radius:14,bounces:0,maxDist:280,vrot:0.46,boomerang:true}},
      'k:fwd':{moveAnim:'whip_slide_lash',startup:10,active:6,recovery:21,rangeAdd:16,dmgAdd:2,slide:3.8,hitstop:6,impact:24,minCancel:4,sfx:'whip_crack',swing:'swing_kick'},
      'k:down':{moveAnim:'whip_wave_low',level:'low',startup:9,active:6,recovery:18,rangeAdd:34,mkSlide:1.6,sweepSlide:3.2,hitstop:5,impact:23,minCancel:4,sfx:'whip_crack',swing:'swing_tail'},
      'p:airdive':{moveAnim:'whip_air_lash',sideAir:true,startup:8,active:10,recovery:16,rangeAdd:36,dmgAdd:2,hitstop:6,impact:24,minCancel:4,sfx:'whip_crack',swing:'swing_tail'},
      'p:airup':{moveAnim:'whip_air_up',startup:8,active:10,recovery:16,rangeAdd:34,dmgAdd:2,hitstop:6,impact:24,minCancel:4,sfx:'whip_crack',swing:'swing_tail'}
    },
    breacher:{
      'p:fwd':{moveAnim:'breacher_ram_blast',startup:12,active:6,recovery:24,rangeAdd:22,dmgAdd:4,slide:3.0,armorPct:10,hitstop:7,impact:26,minCancel:4,sfx:'rifle_shot',swing:'swing_gun'},
      'p:back':{moveAnim:'breacher_shield_slam',level:'high',groundPound:true,down:true,startup:13,active:6,recovery:25,rangeAdd:18,dmgAdd:4,slide:1.8,armorPct:12,hitstop:8,impact:26,minCancel:4,sfx:'shield_heavy',swing:'swing_heavy'},
      'p:up':{moveAnim:'breacher_sky_blast',startup:11,active:6,recovery:22,rangeAdd:18,dmgAdd:3,hover:8,hitstop:7,impact:25,minCancel:4,sfx:'rifle_shot',swing:'swing_gun'},
      'p:down':{moveAnim:'breacher_flashbang',arcShot:true,projKind:'flashbang',startup:9,active:5,recovery:18,dmgAdd:2,slide:0,hitstop:5,impact:24,minCancel:4,sfx:'flashbang',swing:'swing_punch_heavy',arcCfg:{vx:3.9,vy:-4.0,g:0.24,yOff:36,radius:16,bounces:1,vrot:0.32}},
      'k:fwd':{moveAnim:'breacher_door_kick',startup:11,active:6,recovery:23,rangeAdd:14,dmgAdd:3,slide:3.8,armorPct:10,hitstop:7,impact:25,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_heavy'},
      'k:down':{moveAnim:'breacher_low_sweep',level:'low',startup:9,active:5,recovery:17,rangeAdd:12,mkSlide:1.8,sweepSlide:3.6,hitstop:5,impact:23,minCancel:4,sfx:'hit_kick',swing:'swing_kick'}
    },
    demoman:{
      'p:fwd':{moveAnim:'demoman_rpg_bash',startup:12,active:6,recovery:24,rangeAdd:20,dmgAdd:4,slide:2.6,hitstop:7,impact:26,minCancel:4,sfx:'demo_blast',swing:'swing_heavy'},
      'p:back':{moveAnim:'demoman_bazooka_blast',arcShot:true,projKind:'rpg_rocket',startup:13,active:5,recovery:23,dmgAdd:5,slide:-1.2,hitstop:8,impact:26,minCancel:4,sfx:'demo_blast',swing:'swing_gun',arcCfg:{vx:6.0,vy:0.0,g:0.005,yOff:38,radius:17,bounces:0,maxDist:300,vrot:0.0}},
      'p:up':{moveAnim:'demoman_mortar_lob',arcShot:true,projKind:'grenade',startup:11,active:5,recovery:20,dmgAdd:3,slide:0,hitstop:6,impact:24,minCancel:4,sfx:'grenade_pop',swing:'swing_heavy',arcCfg:{vx:2.8,vy:-5.6,g:0.26,yOff:44,radius:16,bounces:1,vrot:0.30}},
      'p:down':{moveAnim:'demoman_c4_plant',arcShot:true,projKind:'c4_mine',startup:9,active:5,recovery:17,dmgAdd:4,slide:0,hitstop:6,impact:25,minCancel:4,sfx:'c4_plant',swing:'swing_punch',arcCfg:{vx:1.2,vy:-1.2,g:0.24,yOff:14,radius:18,bounces:0,c4:true,fuse:480}},
      'k:fwd':{moveAnim:'demoman_combat_boot',startup:11,active:6,recovery:22,rangeAdd:10,dmgAdd:2,slide:3.2,hitstop:6,impact:24,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_heavy'},
      'k:down':{moveAnim:'demoman_mine_sweep',level:'low',startup:9,active:5,recovery:17,rangeAdd:12,mkSlide:1.6,sweepSlide:3.4,hitstop:5,impact:22,minCancel:4,sfx:'hit_kick',swing:'swing_kick'}
    },
    recon:{
      'p:fwd':{moveAnim:'recon_karambit_twin',startup:11,active:6,recovery:19,rangeAdd:14,dmgAdd:2,slide:4.2,hitstop:6,impact:24,minCancel:4,sfx:'ninja_slash',swing:'swing_chop'},
      'p:back':{moveAnim:'recon_karambit_spin',level:'high',startup:10,active:6,recovery:20,rangeAdd:16,dmgAdd:3,slide:3.8,invulStart:3,invulEnd:7,hitstop:7,impact:25,minCancel:4,sfx:'ninja_heavy',swing:'swing_chop'},
      'p:up':{moveAnim:'recon_sky_slash',startup:8,active:6,recovery:18,rangeAdd:14,dmgAdd:2,hover:12,hitstop:6,impact:24,minCancel:4,sfx:'ninja_slash',swing:'swing_chop'},
      'p:down':{moveAnim:'recon_drone_deploy',arcShot:true,projKind:'recon_drone',startup:9,active:5,recovery:18,dmgAdd:2,slide:-0.4,hitstop:5,impact:23,minCancel:4,sfx:'drone_zap',swing:'swing_robo',arcCfg:{vx:3.6,vy:0.0,g:0.0,yOff:46,radius:16,bounces:0,maxDist:310,hitsLeft:2,drone:true}},
      'k:fwd':{moveAnim:'recon_cqc_sweep',startup:9,active:6,recovery:19,rangeAdd:12,dmgAdd:2,slide:4.2,hitstop:6,impact:24,minCancel:4,sfx:'hit_kick',swing:'swing_kick'},
      'k:down':{moveAnim:'recon_tactical_slide',level:'low',startup:8,active:5,recovery:16,rangeAdd:14,mkSlide:2.4,sweepSlide:4.8,hitstop:5,impact:22,minCancel:4,sfx:'hit_kick',swing:'swing_kick'}
    },
    elektra:{
      'p:fwd':{moveAnim:'elektra_sai_flurry',startup:11,active:6,recovery:19,rangeAdd:15,dmgAdd:2,slide:4.4,hitstop:6,impact:24,minCancel:4,sfx:'sai_cut',swing:'swing_chop'},
      'p:back':{moveAnim:'elektra_sai_drill',level:'high',startup:10,active:6,recovery:20,rangeAdd:17,dmgAdd:3,slide:4.8,invulStart:3,invulEnd:7,hitstop:7,impact:25,minCancel:4,sfx:'sai_heavy',swing:'swing_chop'},
      'p:up':{moveAnim:'elektra_sai_rise',startup:8,active:6,recovery:18,rangeAdd:15,dmgAdd:2,hover:14,hitstop:6,impact:24,minCancel:4,sfx:'sai_cut',swing:'swing_chop'},
      'p:down':{moveAnim:'elektra_sai_throw',arcShot:true,projKind:'sai',startup:8,active:4,recovery:15,dmgAdd:2,slide:-0.6,hitstop:5,impact:22,minCancel:4,sfx:'sai_cut',swing:'swing_chop',arcCfg:{vx:6.6,vy:-0.06,g:0.003,yOff:36,radius:12,bounces:0,maxDist:285,vrot:0.0}},
      'k:fwd':{moveAnim:'elektra_acro_scissor',startup:9,active:6,recovery:19,rangeAdd:14,dmgAdd:2,slide:4.4,hover:12,hitstop:6,impact:24,minCancel:4,sfx:'sai_cut',swing:'swing_kick_heavy'},
      'k:down':{moveAnim:'elektra_low_sai_slide',level:'low',startup:8,active:5,recovery:16,rangeAdd:16,mkSlide:2.4,sweepSlide:4.8,hitstop:5,impact:22,minCancel:4,sfx:'sai_cut',swing:'swing_chop'},
      'p:airdive':{moveAnim:'elektra_air_dive',sideAir:true,startup:7,active:9,recovery:15,rangeAdd:15,dmgAdd:2,hitstop:6,impact:24,minCancel:4,sfx:'sai_cut',swing:'swing_chop'},
      'p:airdown':{moveAnim:'elektra_air_meteor',level:'high',groundPound:true,startup:9,active:11,recovery:17,rangeAdd:14,dmgAdd:3,hitstop:7,impact:25,minCancel:4,sfx:'sai_heavy',swing:'swing_chop'}
    },
    samus:{
      'p:fwd':{moveAnim:'samus_grapple_cannon',startup:10,active:6,recovery:21,rangeAdd:28,dmgAdd:3,slide:2.2,hitstop:7,impact:25,minCancel:4,sfx:'samus_shot',swing:'swing_robo'},
      'p:back':{moveAnim:'samus_cannon_blast',level:'high',startup:12,active:6,recovery:23,rangeAdd:22,dmgAdd:4,slide:1.4,hitstop:8,impact:26,minCancel:4,sfx:'samus_shot',swing:'swing_robo'},
      'p:up':{moveAnim:'samus_up_cannon',startup:10,active:6,recovery:20,rangeAdd:18,dmgAdd:3,hover:8,hitstop:6,impact:24,minCancel:4,sfx:'samus_shot',swing:'swing_robo'},
      'p:down':{moveAnim:'samus_missile',arcShot:true,projKind:'missile',startup:9,active:5,recovery:18,dmgAdd:3,slide:-0.5,hitstop:6,impact:23,minCancel:4,sfx:'samus_shot',swing:'swing_gun',arcCfg:{vx:5.4,vy:0.0,g:0.0,yOff:36,radius:14,bounces:0,maxDist:310,homing:true}},
      'k:fwd':{moveAnim:'samus_jet_kick',startup:10,active:6,recovery:21,rangeAdd:12,dmgAdd:2,slide:3.6,hitstop:6,impact:24,minCancel:4,sfx:'hit_kick_heavy',swing:'swing_kick_heavy'},
      'k:down':{moveAnim:'samus_morph_bomb',arcShot:true,projKind:'morph_bomb',level:'low',startup:8,active:5,recovery:17,dmgAdd:2,slide:0,hitstop:5,impact:23,minCancel:4,sfx:'morph_bomb',swing:'swing_robo',arcCfg:{vx:0.4,vy:-1.0,g:0.22,yOff:14,radius:16,bounces:2,morphBomb:true,fuse:46}},
      'p:airdive':{moveAnim:'samus_zair_grapple',sideAir:true,startup:7,active:10,recovery:14,rangeAdd:34,dmgAdd:2,hitstop:5,impact:23,minCancel:4,sfx:'samus_shot',swing:'swing_robo'},
      'p:airdown':{moveAnim:'samus_morph_bomb',arcShot:true,projKind:'morph_bomb',startup:8,active:5,recovery:16,dmgAdd:2,slide:0,hitstop:5,impact:23,minCancel:4,sfx:'morph_bomb',swing:'swing_robo',arcCfg:{vx:0.2,vy:0.4,g:0.18,yOff:12,radius:16,bounces:2,morphBomb:true,fuse:46}}
    },
    yogamom:{
      'p:fwd':{moveAnim:'yoga_warrior_double',startup:11,active:6,recovery:20,rangeAdd:12,dmgAdd:2,slide:2.8,hitstop:6,impact:24,minCancel:4,sfx:'yoga_strike',swing:'swing_punch'},
      'p:back':{moveAnim:'yoga_sun_salutation',arcShot:true,projKind:'sun_orb',startup:11,active:5,recovery:19,dmgAdd:3,slide:0,hitstop:6,impact:24,minCancel:4,sfx:'yoga_breath',swing:'swing_punch_heavy',arcCfg:{vx:5.6,vy:0.0,g:0.0,yOff:38,radius:16,bounces:0,maxDist:300,sunHeal:true}},
      'p:up':{moveAnim:'yoga_tree_pose',startup:9,active:6,recovery:19,rangeAdd:12,dmgAdd:2,hover:10,hitstop:6,impact:24,minCancel:4,sfx:'yoga_strike',swing:'swing_punch_up'},
      'p:down':{moveAnim:'yoga_header',arcShot:true,projKind:'header_ball',startup:9,active:5,recovery:18,dmgAdd:3,hover:10,slide:1.0,hitstop:6,impact:24,minCancel:4,sfx:'yoga_heavy',swing:'swing_punch_heavy',arcCfg:{vx:4.8,vy:-2.4,g:0.22,yOff:44,radius:15,bounces:2,vrot:0.38}},
      'k:fwd':{moveAnim:'yoga_crescent_pose',startup:10,active:6,recovery:20,rangeAdd:12,dmgAdd:2,slide:3.4,hitstop:6,impact:24,minCancel:4,sfx:'yoga_strike',swing:'swing_kick'},
      'k:down':{moveAnim:'yoga_plank_sweep',level:'low',startup:8,active:5,recovery:16,rangeAdd:14,mkSlide:2.0,sweepSlide:3.8,hitstop:5,impact:22,minCancel:4,sfx:'yoga_strike',swing:'swing_kick'}
    },
    inkgoblin:{
      'p:fwd':{moveAnim:'imp_pencil_double',startup:9,active:5,recovery:19,rangeAdd:6,dmgAdd:0,slide:2.8,hitstop:5,impact:22,minCancel:4,sfx:'hit_punch',swing:'swing_punch'},
      'p:down':{moveAnim:'imp_ink_spit',arcShot:true,projKind:'inkglob',startup:9,active:5,recovery:17,dmgAdd:0,slide:0,hitstop:4,impact:20,minCancel:4,sfx:'hit_punch',swing:'swing_punch',arcCfg:{vx:3.8,vy:-3.0,g:0.18,yOff:26,radius:11,bounces:0,vrot:0.36}},
      'k:fwd':{moveAnim:'imp_leap_kick',startup:9,active:5,recovery:19,rangeAdd:5,dmgAdd:0,slide:3.0,hover:8,hitstop:5,impact:22,minCancel:4,sfx:'hit_kick',swing:'swing_kick'}
    },
    bouncer:{
      'p:fwd':{moveAnim:'bouncer_pole_double',startup:14,active:6,recovery:27,rangeAdd:14,dmgAdd:4,slide:2.6,armorPct:12,hitstop:8,impact:26,minCancel:4,sfx:'stomp_heavy',swing:'swing_heavy'},
      'p:back':{moveAnim:'bouncer_stanchion_slam',level:'high',groundPound:true,down:true,startup:15,active:6,recovery:28,rangeAdd:16,dmgAdd:5,slide:1.6,armorPct:14,hitstop:8,impact:26,minCancel:4,sfx:'stomp_heavy',swing:'swing_heavy'},
      'p:down':{moveAnim:'bouncer_rope_toss',arcShot:true,projKind:'boulder',startup:12,active:5,recovery:22,dmgAdd:3,slide:0,hitstop:6,impact:23,minCancel:4,sfx:'stomp_heavy',swing:'swing_heavy',arcCfg:{vx:3.4,vy:-3.5,g:0.22,yOff:34,radius:15,bounces:0,vrot:0.32}},
      'k:fwd':{moveAnim:'bouncer_boot_shove',startup:13,active:6,recovery:26,rangeAdd:8,dmgAdd:3,slide:2.8,down:true,armorPct:10,hitstop:7,impact:25,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_heavy'}
    },
    shadowink:{
      'p:fwd':{moveAnim:'shadow_scythe_double',startup:10,active:6,recovery:22,rangeAdd:14,dmgAdd:2,slide:3.6,hitstop:6,impact:24,minCancel:4,sfx:'ronin_slash',swing:'swing_chop'},
      'p:back':{moveAnim:'shadow_cross_sever',level:'high',startup:11,active:6,recovery:23,rangeAdd:15,dmgAdd:3,slide:2.8,hitstop:7,impact:24,minCancel:4,sfx:'ronin_heavy',swing:'swing_chop'},
      'p:down':{moveAnim:'shadow_dart_throw',arcShot:true,projKind:'swordwave',startup:8,active:5,recovery:16,dmgAdd:1,slide:0,hitstop:5,impact:21,minCancel:4,sfx:'ronin_slash',swing:'swing_chop',arcCfg:{vx:5.6,vy:-0.12,g:0.006,yOff:34,radius:13,bounces:0,maxDist:240,vrot:0.0}}
    },
    boss_king:{
      'p:fwd':{moveAnim:'king_scepter_double',startup:14,active:7,recovery:27,rangeAdd:18,dmgAdd:4,slide:2.6,armorPct:12,hitstop:8,impact:26,minCancel:4,sfx:'mace_heavy',swing:'swing_heavy'},
      'p:back':{moveAnim:'king_royal_slam',level:'high',groundPound:true,down:true,startup:15,active:7,recovery:28,rangeAdd:20,dmgAdd:5,slide:1.6,armorPct:14,hitstop:8,impact:27,minCancel:4,sfx:'mace_heavy',swing:'swing_heavy'},
      'p:down':{moveAnim:'king_ink_bomb',arcShot:true,projKind:'inkglob',startup:11,active:5,recovery:20,dmgAdd:3,slide:0,hitstop:6,impact:24,minCancel:4,sfx:'coins_heavy',swing:'swing_heavy',arcCfg:{vx:3.9,vy:-4.4,g:0.22,yOff:44,radius:18,bounces:1,vrot:0.32}},
      'k:down':{moveAnim:'king_cape_sweep',level:'low',startup:12,active:6,recovery:22,rangeAdd:14,mkSlide:1.6,sweepSlide:3.4,hitstop:6,impact:23,minCancel:4,sfx:'stomp_heavy',swing:'swing_kick_heavy'}
    },
    boss_mecha:{
      'p:fwd':{moveAnim:'mecha_clamp_double',startup:15,active:7,recovery:28,rangeAdd:18,dmgAdd:5,slide:2.4,armorPct:14,hitstop:8,impact:27,minCancel:4,sfx:'robo_slam',swing:'swing_heavy'},
      'p:back':{moveAnim:'mecha_quake_stomp',level:'high',groundPound:true,down:true,startup:16,active:7,recovery:29,rangeAdd:18,dmgAdd:6,slide:1.2,armorPct:16,hitstop:9,impact:28,minCancel:4,sfx:'cave_quake',swing:'swing_heavy'},
      'p:down':{moveAnim:'mecha_plasma_bolt',arcShot:true,projKind:'plasma',startup:11,active:5,recovery:20,dmgAdd:3,slide:0,hitstop:6,impact:24,minCancel:4,sfx:'taser',swing:'swing_heavy',arcCfg:{vx:5.4,vy:0.0,g:0.002,yOff:44,radius:16,bounces:0,maxDist:280,vrot:0.0}}
    },
    boss_reaper:{
      'p:fwd':{moveAnim:'reaper_scythe_double',startup:12,active:6,recovery:24,rangeAdd:22,dmgAdd:4,slide:3.6,armorPct:10,hitstop:7,impact:26,minCancel:4,sfx:'ronin_heavy',swing:'swing_chop'},
      'p:back':{moveAnim:'reaper_eraser_cleave',level:'high',groundPound:true,down:true,startup:13,active:7,recovery:25,rangeAdd:24,dmgAdd:5,slide:2.2,armorPct:12,hitstop:8,impact:27,minCancel:4,sfx:'ronin_heavy',swing:'swing_chop'},
      'p:down':{moveAnim:'reaper_wave_cut',arcShot:true,projKind:'swordwave',startup:10,active:5,recovery:18,dmgAdd:3,slide:1.0,hitstop:6,impact:24,minCancel:4,sfx:'ronin_slash',swing:'swing_chop',arcCfg:{vx:5.8,vy:-0.1,g:0.004,yOff:38,radius:18,bounces:0,maxDist:290,vrot:0.0}},
      'k:down':{moveAnim:'reaper_low_scythe',level:'low',startup:10,active:6,recovery:20,rangeAdd:20,mkSlide:2.0,sweepSlide:4.0,hitstop:6,impact:24,minCancel:4,sfx:'ronin_slash',swing:'swing_chop'}
    }
  };
  const FALLBACK_ANIM={
    p:{neutral:'jab_1',fwd:'fwd_punch',down:'low_punch',downfwd:'launch_punch',downback:'backstep_punch',back:'overhead_punch',up:'upper_punch',upfwd:'upper_punch',upback:'upper_punch',airneutral:'air_neutral',airdive:'air_fwd',airback:'air_back',airup:'air_up',airdown:'meteor_spike'},
    k:{neutral:'stand_kick',fwd:'fwd_kick',down:'low_kick',downfwd:'slide_sweep',downback:'backstep_kick',back:'axe_kick',up:'up_kick',upfwd:'up_kick',upback:'up_kick',airneutral:'air_neutral',airdive:'air_fwd',airback:'air_back',airup:'air_up',airdown:'meteor_spike'}
  };
  function sigMoveOf(id,kick,angle){
    if(!ink)return null;
    const tbl=INK_MOVES[id];if(!tbl)return null;
    const slot=(angle==='up'||angle==='upfwd'||angle==='upback')?'up':(kick&&angle==='downfwd')?'down':angle;
    return tbl[(kick?'k:':'p:')+slot]||null;
  }
  const HEAVY_BODY=new Set(['honda','zangief','sagat']);
  const SKILLS={ryu:['hadoken','shoryuken','tatsu'],ken:['hadoken','shoryuken','tatsu'],chunli:['lightninglegs','spinningbird'],guile:['sonicboom','flashkick'],honda:['headbutt','hundredhands'],blanka:['rollingattack','electricity'],zangief:['piledriver','lariat'],dhalsim:['yogafire','yogaflame'],balrog:['rush','rushupper'],vega:['walldive','clawroll'],sagat:['tiger','tigerupper','lowtiger'],bison:['scissor','crusher']};
  // Ink Circuit AI specials: ZERO rapid multi-hit mash flurries (100-hand slap, lightning legs, electricity removed!).
  const INK_SKILLS={ryu:['hadoken','shoryuken','tatsu'],ken:['hadoken','shoryuken','tatsu'],chunli:['spinningbird'],guile:['sonicboom','flashkick'],honda:['headbutt'],blanka:['rollingattack'],zangief:['piledriver','lariat'],dhalsim:['yogafire','yogaflame'],balrog:['rush','rushupper'],vega:['walldive','clawroll'],sagat:['tiger','tigerupper','lowtiger'],bison:['scissor','crusher']};
  const ATTACK=['lp','mp','hp','lk','mk','hk'],DIR=['left','right','up','down'];
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const keyboard=()=>ink?({left:false,right:false,up:false,down:false,lp:false,mp:false,hp:false,lk:false,mk:false,hk:false,dodge:false,special:false,guard:false}):({left:false,right:false,up:false,down:false,lp:false,mp:false,hp:false,lk:false,mk:false,hk:false});
  const strength=k=>['l','m','h'].indexOf(k[0]);
  function makeMove(id,pose,start,active,recovery,range,damage,opts={}){
    return {id,pose,start,active,recovery,range,damage,impact:16,blockStun:14,hitstop:10,blockstop:7,level:'mid',...opts};
  }
  const SP={
    hadoken:makeMove('hadoken','special',10,2,26,0,13,{shot:true,impact:17,blockStun:15,hitstop:9,blockstop:7}),
    sonicboom:makeMove('sonicboom','special',5,2,21,0,12,{shot:true,impact:16,blockStun:15,hitstop:9,blockstop:7}),
    yogafire:makeMove('yogafire','special',14,2,24,0,13,{shot:true,impact:17,blockStun:15,hitstop:9,blockstop:7}),
    tiger:makeMove('tiger','special',7,2,21,0,13,{shot:true,impact:17,blockStun:15,hitstop:9,blockstop:7}),
    lowtiger:makeMove('lowtiger','special',8,2,22,0,13,{shot:true,level:'low',impact:17,blockStun:15,hitstop:9,blockstop:7}),
    shoryuken:makeMove('shoryuken','special',3,14,22,42,18,{rise:true,impact:20,blockStun:16,hitstop:11,blockstop:8,invul:7,down:true}),
    tigerupper:makeMove('tigerupper','special',4,14,22,48,19,{rise:true,impact:21,blockStun:16,hitstop:11,blockstop:8,invul:6,down:true}),
    flashkick:makeMove('flashkick','special',4,13,21,50,18,{rise:true,impact:20,blockStun:16,hitstop:11,blockstop:8,invul:7,down:true}),
    tatsu:makeMove('tatsu','special',6,22,12,48,11,{slide:2.25,multi:9,hover:16,impact:17,blockStun:14,hitstop:9,blockstop:6}),
    spinningbird:makeMove('spinningbird','special',8,24,14,54,9,{slide:2.15,multi:8,hover:22,impact:16,blockStun:14,hitstop:8,blockstop:6}),
    lightninglegs:makeMove('lightninglegs','special',3,23,10,54,6,{multi:6,impact:14,blockStun:12,hitstop:6,blockstop:5}),
    hundredhands:makeMove('hundredhands','special',4,22,10,52,6,{multi:6,slide:.6,impact:14,blockStun:12,hitstop:6,blockstop:5}),
    headbutt:makeMove('headbutt','special',6,20,14,44,17,{slide:4.5,hover:16,down:true,impact:19,blockStun:16,hitstop:11,blockstop:8}),
    rollingattack:makeMove('rollingattack','special',5,22,15,40,16,{slide:4.75,hover:18,down:true,rebound:true,impact:19,blockStun:15,hitstop:11,blockstop:8}),
    electricity:makeMove('electricity','special',3,26,11,44,7,{multi:7,invul:3,around:true,impact:15,blockStun:12,hitstop:7,blockstop:5}),
    piledriver:makeMove('piledriver','throw',2,3,24,52,32,{grab:true,down:true,impact:27,hitstop:12}),
    lariat:makeMove('lariat','special',5,32,12,50,10,{multi:12,slide:.5,invul:5,around:true,impact:16,blockStun:14,hitstop:9,blockstop:6}),
    yogaflame:makeMove('yogaflame','special',11,22,15,74,17,{multi:13,impact:18,blockStun:16,hitstop:10,blockstop:7}),
    rush:makeMove('rush','special',5,16,13,46,15,{slide:3.6,impact:17,blockStun:15,hitstop:10,blockstop:7}),
    rushupper:makeMove('rushupper','special',6,15,16,46,18,{slide:3.3,down:true,impact:19,blockStun:15,hitstop:11,blockstop:8}),
    walldive:makeMove('walldive','special',9,20,14,54,15,{slide:3.9,hover:44,level:'high',impact:18,blockStun:15,hitstop:10,blockstop:7}),
    clawroll:makeMove('clawroll','special',6,16,15,62,14,{slide:3.1,impact:17,blockStun:14,hitstop:9,blockstop:7}),
    scissor:makeMove('scissor','special',6,18,14,52,10,{slide:3.0,hover:15,multi:9,impact:17,blockStun:14,hitstop:9,blockstop:6}),
    crusher:makeMove('crusher','special',8,22,16,48,17,{slide:4.2,hover:18,down:true,impact:20,blockStun:16,hitstop:11,blockstop:8})
  };
  // Clean single-impact Ink-mode special overrides (ZERO rapid multi-tick flurries; snappy 5-7f hitstop; Classic SF2 SP stays 100% untouched!).
  const INK_SP={
    ...SP,
    hadoken:makeMove('hadoken','special',10,2,26,0,13,{shot:true,impact:17,blockStun:15,hitstop:5,blockstop:4}),
    sonicboom:makeMove('sonicboom','special',5,2,21,0,12,{shot:true,impact:16,blockStun:15,hitstop:5,blockstop:4}),
    yogafire:makeMove('yogafire','special',14,2,24,0,13,{shot:true,impact:17,blockStun:15,hitstop:5,blockstop:4}),
    tiger:makeMove('tiger','special',7,2,21,0,13,{shot:true,impact:17,blockStun:15,hitstop:5,blockstop:4}),
    lowtiger:makeMove('lowtiger','special',8,2,22,0,13,{shot:true,level:'low',impact:17,blockStun:15,hitstop:5,blockstop:4}),
    tatsu:makeMove('tatsu','special',8,14,18,58,16,{slide:2.2,hover:14,down:true,impact:23,blockStun:15,hitstop:7,blockstop:5}),
    spinningbird:makeMove('spinningbird','special',9,14,18,60,16,{slide:2.0,hover:18,down:true,impact:23,blockStun:15,hitstop:7,blockstop:5}),
    lariat:makeMove('lariat','special',8,16,18,60,18,{slide:0.4,invul:5,around:true,down:true,impact:24,blockStun:15,hitstop:7,blockstop:5}),
    yogaflame:makeMove('yogaflame','special',11,14,18,80,18,{down:true,impact:23,blockStun:16,hitstop:7,blockstop:5}),
    scissor:makeMove('scissor','special',8,14,18,60,16,{slide:2.6,hover:14,down:true,impact:23,blockStun:15,hitstop:7,blockstop:5}),
    shoryuken:makeMove('shoryuken','special',5,12,23,52,18,{rise:true,impact:23,blockStun:16,hitstop:7,blockstop:5,invul:7,down:true}),
    tigerupper:makeMove('tigerupper','special',5,12,23,56,19,{rise:true,impact:24,blockStun:16,hitstop:7,blockstop:5,invul:6,down:true}),
    flashkick:makeMove('flashkick','special',5,12,22,58,18,{rise:true,impact:23,blockStun:16,hitstop:7,blockstop:5,invul:7,down:true}),
    headbutt:makeMove('headbutt','special',8,16,18,56,18,{slide:3.6,hover:14,down:true,impact:24,blockStun:16,hitstop:7,blockstop:5}),
    rollingattack:makeMove('rollingattack','special',8,16,18,54,17,{slide:3.8,hover:16,down:true,rebound:true,impact:24,blockStun:15,hitstop:7,blockstop:5}),
    piledriver:makeMove('piledriver','throw',2,3,26,52,32,{grab:true,down:true,impact:27,hitstop:8}),
    rush:makeMove('rush','special',5,16,16,46,15,{slide:3.6,impact:17,blockStun:15,hitstop:6,blockstop:5}),
    rushupper:makeMove('rushupper','special',6,15,18,46,18,{slide:3.3,down:true,impact:19,blockStun:15,hitstop:7,blockstop:5}),
    walldive:makeMove('walldive','special',9,20,16,54,15,{slide:3.9,hover:44,level:'high',impact:18,blockStun:15,hitstop:7,blockstop:5}),
    clawroll:makeMove('clawroll','special',6,16,17,62,14,{slide:3.1,impact:17,blockStun:14,hitstop:6,blockstop:5}),
    crusher:makeMove('crusher','special',8,22,18,48,17,{slide:4.2,hover:18,down:true,impact:20,blockStun:16,hitstop:7,blockstop:5})
  };
  const spOf=id=>(ink?INK_SP[id]:SP[id]);
  const THROW=makeMove('throw','throw',2,2,21,42,18,{grab:true,down:true,impact:23,hitstop:11});
  // Unique combo-charged Super Special for every single character (auto-triggers on next hit at 100% Super Meter!).
  const SUPERS={
    nib:makeMove('super_nib','special',4,34,16,64,7,{isSuper:true,superName:'CHOPSTICK BLITZ',multi:5,slide:2.8,invul:14,impact:18,blockStun:14,hitstop:7,blockstop:5,down:true}),
    ryu:makeMove('super_ryu','special',5,32,16,120,7,{isSuper:true,superName:'HIGH-VOLTAGE TASER',multi:6,invul:14,impact:22,blockStun:16,hitstop:8,blockstop:6,down:true}),
    ken:makeMove('super_ken','special',4,34,16,66,7,{isSuper:true,superName:'BONE PILE AVALANCHE',multi:5,around:true,slide:3.2,hover:10,invul:14,impact:20,blockStun:15,hitstop:8,blockstop:5,down:true}),
    honda:makeMove('super_honda','special',4,36,16,96,6,{isSuper:true,superName:'FULL-AUTO SUPPRESSION',multi:4,slide:1.8,invul:14,impact:19,blockStun:15,hitstop:7,blockstop:5,down:true}),
    blanka:makeMove('super_blanka','special',4,34,16,74,7,{isSuper:true,superName:'PERFECT ORGANISM',multi:5,slide:3.6,hover:14,invul:14,impact:20,blockStun:15,hitstop:8,blockstop:5,down:true}),
    guile:makeMove('super_guile','special',5,28,16,64,6,{isSuper:true,superName:'EL KABONG SERENADE',multi:6,slide:2.8,hover:12,invul:10,impact:20,blockStun:15,hitstop:8,blockstop:6,down:true}),
    chunli:makeMove('super_chunli','special',9,14,18,68,34,{isSuper:true,superName:'GROCERY BAG SLAM',hover:28,slide:2.3,invul:14,level:'high',impact:24,blockStun:16,hitstop:14,blockstop:7,down:true}),
    zangief:makeMove('super_zangief','special',13,9,20,70,44,{isSuper:true,superName:'BOTTLE CRASH',slide:2.2,invul:16,level:'high',impact:28,blockStun:16,hitstop:16,blockstop:8,down:true}),
    dhalsim:makeMove('super_dhalsim','special',4,36,16,66,6,{isSuper:true,superName:'ROBO-FIST OVERDRIVE',multi:5,slide:3.4,invul:14,impact:19,blockStun:15,hitstop:7,blockstop:5,down:true}),
    bored:makeMove('super_bored','special',5,32,16,74,8,{isSuper:true,superName:'MONDAY MORNING',multi:6,slide:2.7,invul:14,impact:20,blockStun:15,hitstop:9,blockstop:6,down:true}),
    robber:makeMove('super_robber','special',4,36,16,72,7,{isSuper:true,superName:'HEIST GETAWAY',multi:5,around:true,slide:3.4,hover:12,invul:14,impact:21,blockStun:15,hitstop:8,blockstop:5,down:true}),
    neo:makeMove('super_neo','special',6,24,18,74,34,{isSuper:true,superName:'FACTORY RESET SLAM',slide:3.0,invul:14,impact:24,blockStun:15,hitstop:10,blockstop:6,down:true}),
    bolt:makeMove('super_bolt','special',6,24,18,86,38,{isSuper:true,superName:'FRIENDSHIP COIN BREACH',slide:2.8,invul:14,impact:25,blockStun:16,hitstop:11,blockstop:6,down:true}),
    kuro:makeMove('super_kuro','special',5,24,16,78,36,{isSuper:true,superName:'THOUSAND-PALM BREAKER',slide:3.4,invul:14,impact:24,blockStun:15,hitstop:10,blockstop:6,down:true}),
    roller:makeMove('super_roller','special',6,24,18,78,34,{isSuper:true,superName:'CASINO BANKRUPT 777',slide:2.6,invul:14,impact:24,blockStun:15,hitstop:10,blockstop:6,down:true}),
    bubba:makeMove('super_bubba','special',6,24,18,100,40,{isSuper:true,superName:'BACKYARD GRAVEDIGGER',slide:2.4,invul:14,impact:26,blockStun:16,hitstop:11,blockstop:6,down:true}),
    janitor:makeMove('super_janitor','special',6,24,18,92,36,{isSuper:true,superName:'AIRLOCK DECOMPRESSION',slide:2.4,invul:14,impact:24,blockStun:15,hitstop:10,blockstop:6,down:true}),
    bride:makeMove('super_bride','special',5,24,16,96,38,{isSuper:true,superName:'CRAZY 88 FLASH CUT',slide:3.8,invul:16,impact:25,blockStun:15,hitstop:11,blockstop:6,down:true}),
    ash:makeMove('super_ash','special',6,24,18,108,40,{isSuper:true,superName:'THIS IS MY BOOMSTICK!',slide:2.2,invul:14,impact:26,blockStun:16,hitstop:11,blockstop:6,down:true}),
    rocky:makeMove('super_rocky','special',6,24,18,78,40,{isSuper:true,superName:'BELL-TO-BELL KNOCKOUT',slide:3.2,invul:16,impact:26,blockStun:16,hitstop:12,blockstop:6,down:true}),
    knight:makeMove('super_knight','special',6,24,18,94,42,{isSuper:true,superName:'MORGENSTERN WRECKING BALL',slide:2.6,invul:14,impact:26,blockStun:16,hitstop:11,blockstop:6,down:true}),
    news:makeMove('super_news','special',5,24,16,92,36,{isSuper:true,superName:'FRONT PAGE HEADLINE!',slide:3.4,invul:14,impact:24,blockStun:15,hitstop:10,blockstop:6,down:true}),
    caveman:makeMove('super_caveman','special',7,24,18,92,45,{isSuper:true,superName:'EXTINCTION BOULDER DROP!',slide:2.4,invul:16,impact:28,blockStun:16,hitstop:12,blockstop:6,down:true}),
    swatter:makeMove('super_swatter','special',5,24,16,98,36,{isSuper:true,superName:'MEGA FLIEGENKLATSCHE!',slide:3.2,invul:14,impact:25,blockStun:15,hitstop:10,blockstop:6,down:true}),
    ronin:makeMove('super_ronin','special',5,24,16,112,42,{isSuper:true,superName:'SENBON-ZAKURA IAIDO!',slide:4.2,invul:16,impact:26,blockStun:16,hitstop:11,blockstop:6,down:true}),
    axeman:makeMove('super_axeman','special',7,24,18,110,46,{isSuper:true,superName:'TIMBER PAULDRON-SPLITTER!',slide:2.6,invul:16,impact:28,blockStun:16,hitstop:12,blockstop:6,down:true}),
    monkey:makeMove('super_monkey','special',5,24,16,96,38,{isSuper:true,superName:'MEGA BANANA STAMPEDE!',slide:3.8,hover:14,invul:14,impact:25,blockStun:15,hitstop:10,blockstop:6,down:true}),
    ninja:makeMove('super_ninja','special',4,24,15,112,42,{isSuper:true,superName:'PHANTOM HUNDRED-SHADOW X!',slide:5.0,invul:16,impact:26,blockStun:15,hitstop:11,blockstop:6,down:true}),
    paladin:makeMove('super_paladin','special',7,24,18,126,46,{isSuper:true,superName:'EXCALIBUR JUDGEMENT!',slide:3.6,invul:16,impact:28,blockStun:16,hitstop:12,blockstop:6,down:true}),
    priest:makeMove('super_priest','special',6,24,17,112,42,{isSuper:true,superName:'EXORCISM HALLELUJAH!',slide:3.0,invul:16,impact:27,blockStun:16,hitstop:11,blockstop:6,down:true}),
    shaolin:makeMove('super_shaolin','special',5,24,16,120,44,{isSuper:true,superName:'1000-STRIKE CYCLONE!',slide:4.2,invul:16,impact:27,blockStun:16,hitstop:11,blockstop:6,down:true}),
    kaze:makeMove('super_kaze','special',4,24,15,118,43,{isSuper:true,superName:'TEMPEST THOUSAND KUNAIS!',slide:5.2,invul:18,impact:27,blockStun:15,hitstop:11,blockstop:6,down:true}),
    batter:makeMove('super_batter','special',6,24,17,112,44,{isSuper:true,superName:'WALK-OFF GRAND SLAM!',slide:3.4,invul:16,impact:28,blockStun:16,hitstop:12,blockstop:6,down:true}),
    buster:makeMove('super_buster','special',6,24,17,128,46,{isSuper:true,superName:'OMNISLASH LIMIT BREAK!',slide:4.4,invul:16,impact:28,blockStun:16,hitstop:12,blockstop:6,down:true}),
    aegis:makeMove('super_aegis','special',6,24,18,112,44,{isSuper:true,superName:'AEGIS FORTRESS BREAKER!',slide:3.8,invul:16,impact:27,blockStun:16,hitstop:11,blockstop:6,down:true}),
    lancer:makeMove('super_lancer','special',6,24,17,132,45,{isSuper:true,superName:'ROYAL GRAND JOUST!',slide:5.0,invul:16,impact:28,blockStun:16,hitstop:11,blockstop:6,down:true}),
    noir:makeMove('super_noir','special',6,24,17,110,45,{isSuper:true,superName:'THE HARD GOODBYE!',slide:3.6,invul:16,impact:28,blockStun:16,hitstop:12,blockstop:6,down:true}),
    sniper:makeMove('super_sniper','special',7,24,18,180,46,{isSuper:true,superName:'ORBITAL TRI-LASER KILLSHOT!',slide:0.6,invul:16,impact:28,blockStun:16,hitstop:12,blockstop:6,down:true}),
    kingpin:makeMove('super_kingpin','special',7,24,19,118,48,{isSuper:true,superName:'EMPIRE UNDERWORLD CRUSH!',slide:3.4,invul:18,impact:29,blockStun:16,hitstop:12,blockstop:6,down:true}),
    whip:makeMove('super_whip','special',6,24,17,140,44,{isSuper:true,superName:'GRAND CHAIN TEMPEST!',slide:2.8,invul:16,impact:27,blockStun:16,hitstop:11,blockstop:6,down:true}),
    breacher:makeMove('super_breacher','special',6,24,18,124,44,{isSuper:true,superName:'FLASH & CLEAR BREACH!',slide:3.6,invul:16,impact:27,blockStun:16,hitstop:11,blockstop:6,down:true}),
    demoman:makeMove('super_demoman','special',7,24,18,130,46,{isSuper:true,superName:'CARPET BOMBARDMENT!',slide:2.4,invul:16,impact:28,blockStun:16,hitstop:12,blockstop:6,down:true}),
    recon:makeMove('super_recon','special',5,24,16,126,43,{isSuper:true,superName:'DANGER CLOSE AIRSTRIKE!',slide:4.4,invul:18,impact:27,blockStun:15,hitstop:11,blockstop:6,down:true}),
    elektra:makeMove('super_elektra','special',4,24,15,120,44,{isSuper:true,superName:'CRIMSON SAI EXECUTION!',slide:5.2,invul:18,impact:27,blockStun:15,hitstop:11,blockstop:6,down:true}),
    samus:makeMove('super_samus','special',7,24,18,220,46,{isSuper:true,superName:'ZERO LASER OVERDRIVE!',slide:0.8,invul:18,impact:29,blockStun:16,hitstop:12,blockstop:6,down:true}),
    yogamom:makeMove('super_yogamom','special',6,24,17,148,43,{isSuper:true,superName:'WII FIT SILHOUETTE WAVE!',slide:2.2,invul:16,impact:27,blockStun:16,hitstop:11,blockstop:6,down:true}),
    balrog:makeMove('super_balrog','special',4,30,16,54,8,{isSuper:true,superName:'BRAWL PIT HAYMAKER',multi:7,slide:4.4,invul:14,impact:20,blockStun:16,hitstop:10,blockstop:7,down:true}),
    vega:makeMove('super_vega','special',4,32,14,68,7,{isSuper:true,superName:'BOWIE BLADE TEMPEST',multi:6,slide:3.6,hover:22,invul:14,impact:18,blockStun:14,hitstop:8,blockstop:6,down:true}),
    sagat:makeMove('super_sagat','special',5,26,18,56,9,{isSuper:true,superName:'TIGER CANYON BREAKER',volley:{count:2,gap:6,speed:5.6,kind:'supertiger'},rise:true,multi:8,invul:14,impact:22,blockStun:16,hitstop:10,blockstop:7,down:true}),
    bison:makeMove('super_bison','special',5,34,16,58,7,{isSuper:true,superName:'HEADLINE CRUSHER',multi:6,slide:5.0,hover:18,invul:16,impact:20,blockStun:16,hitstop:9,blockstop:6,down:true})
  };
  // Ink Circuit iconic single-hit Mr. Game & Watch / Smash Bros Supers (ZERO rapid multi-tick flurries; crisp 8f superFreeze + 10-11f Smash holds, Hashi Iaido 11f, Judge 9! = 12f!).
  const INK_SUPERS={
    ryu:makeMove('super_ryu','special',8,8,24,126,38,{isSuper:true,superName:'HIGH-VOLTAGE TASER',moveAnim:'super_ryu',invul:14,impact:30,blockStun:16,hitstop:10,blockstop:6,down:true,electricStun:true,knockVx:4.8,knockVy:-5.2,sfx:'taser'}),
    honda:makeMove('super_honda','special',9,8,25,148,42,{isSuper:true,superName:'ANTI-MATERIEL BLAST',moveAnim:'super_honda',invul:14,impact:32,blockStun:16,hitstop:10,blockstop:6,down:true,knockVx:5.4,knockVy:-5.6,sfx:'rifle_shot'}),
    blanka:makeMove('super_blanka','special',9,8,25,104,42,{isSuper:true,superName:'APEX TAIL-SPEAR',moveAnim:'super_blanka',invul:14,impact:32,blockStun:16,hitstop:10,blockstop:6,down:true,knockVx:5.2,knockVy:-5.4,sfx:'alien_stab'}),
    guile:makeMove('super_guile','special',10,8,25,84,42,{isSuper:true,superName:'EL KABONG!',moveAnim:'super_guile',level:'high',invul:14,impact:32,blockStun:16,hitstop:11,blockstop:6,down:true,bellRing:true,knockVx:4.8,knockVy:-5.8,sfx:'guitar_heavy'}),
    ken:makeMove('super_ken','special',9,8,25,86,42,{isSuper:true,superName:'FEMUR HOME-RUN',moveAnim:'super_ken',invul:14,impact:32,blockStun:16,hitstop:11,blockstop:6,down:true,homeRun:true,knockVx:5.8,knockVy:-6.2,sfx:'bone_heavy'}),
    chunli:makeMove('super_chunli','special',10,9,25,82,42,{isSuper:true,superName:'ANVIL BAG SLAM',moveAnim:'super_chunli',hover:24,level:'high',invul:14,impact:32,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:4.6,knockVy:-5.6,sfx:'coins_heavy'}),
    zangief:makeMove('super_zangief','special',10,8,26,84,45,{isSuper:true,superName:'TIMBER-FALL CRUSH',moveAnim:'super_zangief',level:'high',invul:16,impact:34,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:5.0,knockVy:-5.8,sfx:'stomp_heavy'}),
    dhalsim:makeMove('super_dhalsim','special',10,8,25,108,42,{isSuper:true,superName:'TWIN-PISTON CRUSH',moveAnim:'super_dhalsim',invul:14,impact:32,blockStun:16,hitstop:10,blockstop:6,down:true,knockVx:5.2,knockVy:-5.4,sfx:'robo_slam'}),
    nib:makeMove('super_nib','special',10,7,25,98,44,{isSuper:true,superName:'IAIDO FLASH DRAW',moveAnim:'super_nib',invul:16,impact:34,blockStun:16,hitstop:11,blockstop:6,down:true,iaidoCut:true,knockVx:5.4,knockVy:-5.6,sfx:'chopstick_heavy'}),
    bored:makeMove('super_bored','special',11,8,26,84,34,{isSuper:true,superName:'DMV JUDGE STAMP',moveAnim:'super_bored',judge:true,level:'high',invul:14,impact:32,blockStun:16,hitstop:10,blockstop:6,down:true,sfx:'bored_super'}),
    robber:makeMove('super_robber','special',10,8,26,90,43,{isSuper:true,superName:'WRECKING-BALL SACK',moveAnim:'super_robber',invul:14,impact:33,blockStun:16,hitstop:11,blockstop:6,down:true,homeRun:true,knockVx:5.8,knockVy:-6.0,sfx:'sack_heavy'}),
    neo:makeMove('super_neo','special',9,8,25,96,40,{isSuper:true,superName:'FACTORY RESET SLAM',moveAnim:'super_neo',invul:14,impact:32,blockStun:16,hitstop:10,blockstop:6,down:true,electricStun:true,knockVx:5.2,knockVy:-5.6,sfx:'taser'}),
    bolt:makeMove('super_bolt','special',10,8,25,112,44,{isSuper:true,superName:'FRIENDSHIP COIN BREACH',moveAnim:'super_bolt',invul:14,impact:33,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:5.8,knockVy:-5.4,sfx:'rifle_shot'}),
    kuro:makeMove('super_kuro','special',9,8,24,88,42,{isSuper:true,superName:'THOUSAND-PALM BREAKER',moveAnim:'super_kuro',invul:16,impact:33,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:5.8,knockVy:-5.6,sfx:'chopstick_heavy'}),
    roller:makeMove('super_roller','special',10,8,26,86,34,{isSuper:true,superName:'CASINO BANKRUPT 777',moveAnim:'super_roller',gamble:true,gambleHighRoll:true,level:'high',invul:14,impact:32,blockStun:16,hitstop:11,blockstop:6,down:true,bellRing:true,sfx:'coins_heavy'}),
    bubba:makeMove('super_bubba','special',10,8,26,104,44,{isSuper:true,superName:'BACKYARD GRAVEDIGGER',moveAnim:'super_bubba',level:'high',invul:14,impact:34,blockStun:16,hitstop:11,blockstop:6,down:true,homeRun:true,knockVx:5.8,knockVy:-6.0,sfx:'shovel_heavy'}),
    janitor:makeMove('super_janitor','special',9,8,25,116,40,{isSuper:true,superName:'AIRLOCK DECOMPRESSION',moveAnim:'super_janitor',invul:14,impact:32,blockStun:16,hitstop:10,blockstop:6,down:true,knockVx:5.6,knockVy:-5.6,sfx:'robo_slam'}),
    bride:makeMove('super_bride','special',9,7,24,104,44,{isSuper:true,superName:'CRAZY 88 FLASH CUT',moveAnim:'super_bride',invul:16,impact:34,blockStun:16,hitstop:11,blockstop:6,down:true,iaidoCut:true,knockVx:5.6,knockVy:-5.6,sfx:'chopstick_heavy'}),
    ash:makeMove('super_ash','special',10,8,26,124,44,{isSuper:true,superName:'THIS IS MY BOOMSTICK!',moveAnim:'super_ash',invul:14,impact:34,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:5.8,knockVy:-5.8,sfx:'rifle_shot'}),
    rocky:makeMove('super_rocky','special',10,8,25,84,45,{isSuper:true,superName:'BELL-TO-BELL KNOCKOUT',moveAnim:'super_rocky',invul:16,impact:34,blockStun:16,hitstop:12,blockstop:6,down:true,homeRun:true,bellRing:true,knockVx:6.0,knockVy:-6.4,sfx:'judge_nine'}),
    knight:makeMove('super_knight','special',11,8,27,108,45,{isSuper:true,superName:'MORGENSTERN WRECKING BALL',moveAnim:'super_knight',level:'high',invul:14,impact:34,blockStun:16,hitstop:11,blockstop:6,down:true,homeRun:true,bellRing:true,knockVx:5.8,knockVy:-6.2,sfx:'mace_heavy'}),
    news:makeMove('super_news','special',9,8,25,98,40,{isSuper:true,superName:'FRONT PAGE HEADLINE!',moveAnim:'super_news',level:'high',invul:14,impact:32,blockStun:16,hitstop:10,blockstop:6,down:true,knockVx:5.4,knockVy:-5.8,sfx:'paper_heavy'}),
    caveman:makeMove('super_caveman','special',11,8,26,96,46,{isSuper:true,superName:'EXTINCTION BOULDER DROP!',moveAnim:'super_caveman',level:'high',groundPound:true,invul:16,impact:35,blockStun:16,hitstop:12,blockstop:6,down:true,knockVx:5.6,knockVy:-6.2,sfx:'cave_quake'}),
    swatter:makeMove('super_swatter','special',9,8,24,104,40,{isSuper:true,superName:'MEGA FLIEGENKLATSCHE!',moveAnim:'super_swatter',level:'high',groundPound:true,invul:14,impact:33,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:5.4,knockVy:-6.0,sfx:'swatter_heavy'}),
    ronin:makeMove('super_ronin','special',9,7,24,118,45,{isSuper:true,superName:'SENBON-ZAKURA IAIDO!',moveAnim:'super_ronin',invul:16,impact:34,blockStun:16,hitstop:11,blockstop:6,down:true,iaidoCut:true,knockVx:5.8,knockVy:-5.6,sfx:'ronin_heavy'}),
    axeman:makeMove('super_axeman','special',11,8,27,114,47,{isSuper:true,superName:'TIMBER PAULDRON-SPLITTER!',moveAnim:'super_axeman',level:'high',groundPound:true,invul:16,impact:35,blockStun:16,hitstop:12,blockstop:6,down:true,homeRun:true,knockVx:6.0,knockVy:-6.4,sfx:'axe_heavy'}),
    monkey:makeMove('super_monkey','special',9,8,24,98,42,{isSuper:true,superName:'MEGA BANANA STAMPEDE!',moveAnim:'super_monkey',level:'high',groundPound:true,hover:16,invul:14,impact:33,blockStun:15,hitstop:11,blockstop:6,down:true,homeRun:true,knockVx:5.6,knockVy:-6.0,sfx:'monkey_heavy'}),
    ninja:makeMove('super_ninja','special',8,7,23,120,44,{isSuper:true,superName:'PHANTOM HUNDRED-SHADOW X!',moveAnim:'super_ninja',invul:18,impact:34,blockStun:15,hitstop:11,blockstop:6,down:true,iaidoCut:true,knockVx:5.8,knockVy:-5.6,sfx:'ninja_heavy'}),
    paladin:makeMove('super_paladin','special',11,8,26,132,48,{isSuper:true,superName:'EXCALIBUR JUDGEMENT!',moveAnim:'super_paladin',level:'high',groundPound:true,invul:16,impact:36,blockStun:16,hitstop:12,blockstop:6,down:true,iaidoCut:true,homeRun:true,knockVx:6.2,knockVy:-6.4,sfx:'paladin_heavy'}),
    priest:makeMove('super_priest','special',10,8,25,118,44,{isSuper:true,superName:'EXORCISM HALLELUJAH!',moveAnim:'super_priest',level:'high',groundPound:true,invul:16,impact:34,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:5.8,knockVy:-6.2,sfx:'priest_heavy',swing:'swing_wood'}),
    shaolin:makeMove('super_shaolin','special',9,8,24,126,45,{isSuper:true,superName:'1000-STRIKE CYCLONE!',moveAnim:'super_shaolin',invul:16,impact:35,blockStun:16,hitstop:11,blockstop:6,down:true,homeRun:true,knockVx:6.0,knockVy:-6.0,sfx:'staff_heavy'}),
    kaze:makeMove('super_kaze','special',8,7,23,124,44,{isSuper:true,superName:'TEMPEST THOUSAND KUNAIS!',moveAnim:'super_kaze',invul:18,impact:35,blockStun:15,hitstop:11,blockstop:6,down:true,iaidoCut:true,knockVx:6.0,knockVy:-5.8,sfx:'kaze_heavy'}),
    batter:makeMove('super_batter','special',9,8,24,118,45,{isSuper:true,superName:'WALK-OFF GRAND SLAM!',moveAnim:'super_batter',invul:16,impact:36,blockStun:16,hitstop:12,blockstop:6,down:true,homeRun:true,bellRing:true,knockVx:6.4,knockVy:-6.6,sfx:'bat_homerun'}),
    buster:makeMove('super_buster','special',9,8,25,134,47,{isSuper:true,superName:'OMNISLASH LIMIT BREAK!',moveAnim:'super_buster',invul:16,impact:36,blockStun:16,hitstop:12,blockstop:6,down:true,iaidoCut:true,homeRun:true,knockVx:6.2,knockVy:-6.2,sfx:'buster_heavy'}),
    aegis:makeMove('super_aegis','special',9,8,25,118,45,{isSuper:true,superName:'AEGIS FORTRESS BREAKER!',moveAnim:'super_aegis',level:'high',invul:16,impact:35,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:6.0,knockVy:-6.0,sfx:'shield_heavy'}),
    lancer:makeMove('super_lancer','special',9,8,24,142,46,{isSuper:true,superName:'ROYAL GRAND JOUST!',moveAnim:'super_lancer',invul:16,impact:35,blockStun:16,hitstop:11,blockstop:6,down:true,iaidoCut:true,knockVx:6.2,knockVy:-5.8,sfx:'lance_heavy'}),
    noir:makeMove('super_noir','special',9,8,25,116,46,{isSuper:true,superName:'THE HARD GOODBYE!',moveAnim:'super_noir',level:'high',invul:16,impact:35,blockStun:16,hitstop:12,blockstop:6,down:true,homeRun:true,knockVx:6.0,knockVy:-6.2,sfx:'noir_heavy'}),
    sniper:makeMove('super_sniper','special',11,9,25,210,46,{isSuper:true,superName:'ORBITAL TRI-LASER KILLSHOT!',moveAnim:'super_sniper',invul:16,impact:36,blockStun:16,hitstop:12,blockstop:6,down:true,knockVx:6.4,knockVy:-6.0,sfx:'sniper_heavy'}),
    kingpin:makeMove('super_kingpin','special',11,8,26,124,49,{isSuper:true,superName:'EMPIRE UNDERWORLD CRUSH!',moveAnim:'super_kingpin',level:'high',groundPound:true,invul:18,impact:36,blockStun:16,hitstop:12,blockstop:6,down:true,homeRun:true,knockVx:6.4,knockVy:-6.6,sfx:'kingpin_heavy'}),
    whip:makeMove('super_whip','special',9,8,24,148,44,{isSuper:true,superName:'GRAND CHAIN TEMPEST!',moveAnim:'super_whip',invul:16,impact:35,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:6.0,knockVy:-6.0,sfx:'whip_heavy'}),
    breacher:makeMove('super_breacher','special',9,8,25,130,45,{isSuper:true,superName:'FLASH & CLEAR BREACH!',moveAnim:'super_breacher',invul:16,impact:35,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:6.0,knockVy:-5.8,sfx:'rifle_shot'}),
    demoman:makeMove('super_demoman','special',10,8,25,138,47,{isSuper:true,superName:'CARPET BOMBARDMENT!',moveAnim:'super_demoman',level:'high',groundPound:true,invul:16,impact:36,blockStun:16,hitstop:12,blockstop:6,down:true,knockVx:6.2,knockVy:-6.4,sfx:'c4_boom'}),
    recon:makeMove('super_recon','special',9,8,24,136,44,{isSuper:true,superName:'DANGER CLOSE AIRSTRIKE!',moveAnim:'super_recon',invul:18,impact:35,blockStun:15,hitstop:11,blockstop:6,down:true,knockVx:6.0,knockVy:-6.0,sfx:'c4_boom'}),
    elektra:makeMove('super_elektra','special',8,7,23,126,45,{isSuper:true,superName:'CRIMSON SAI EXECUTION!',moveAnim:'super_elektra',invul:18,impact:35,blockStun:15,hitstop:11,blockstop:6,down:true,iaidoCut:true,knockVx:6.0,knockVy:-5.8,sfx:'sai_heavy'}),
    samus:makeMove('super_samus','special',10,10,26,240,47,{isSuper:true,superName:'ZERO LASER OVERDRIVE!',moveAnim:'super_samus',invul:18,impact:36,blockStun:16,hitstop:12,blockstop:6,down:true,electricStun:true,knockVx:6.4,knockVy:-6.0,sfx:'samus_laser'}),
    yogamom:makeMove('super_yogamom','special',9,9,24,160,44,{isSuper:true,superName:'WII FIT SILHOUETTE WAVE!',moveAnim:'super_yogamom',invul:16,impact:35,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:6.0,knockVy:-6.0,sfx:'yoga_heavy'}),
    balrog:makeMove('super_balrog','special',10,8,25,80,42,{isSuper:true,superName:'BRAWL PIT HAYMAKER',moveAnim:'super_balrog',invul:14,impact:32,blockStun:16,hitstop:10,blockstop:6,down:true,knockVx:5.2,knockVy:-5.6}),
    vega:makeMove('super_vega','special',9,8,24,88,40,{isSuper:true,superName:'BOWIE BLADE CLEAVE',moveAnim:'super_vega',hover:18,invul:14,impact:32,blockStun:16,hitstop:10,blockstop:6,down:true,knockVx:5.0,knockVy:-5.4}),
    sagat:makeMove('super_sagat','special',9,10,25,84,44,{isSuper:true,superName:'TIGER CANYON UPPER',moveAnim:'super_sagat',rise:true,invul:14,impact:33,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:4.8,knockVy:-6.0}),
    bison:makeMove('super_bison','special',10,8,25,88,42,{isSuper:true,superName:'HEADLINE CRUSHER',moveAnim:'super_bison',hover:14,invul:16,impact:33,blockStun:16,hitstop:11,blockstop:6,down:true,knockVx:5.4,knockVy:-5.6}),
    inkgoblin:makeMove('super_inkgoblin','special',8,8,22,74,30,{isSuper:true,superName:'DOODLE FRENZY!',moveAnim:'super_inkgoblin',invul:12,impact:28,blockStun:14,hitstop:9,blockstop:5,down:true,knockVx:4.6,knockVy:-5.2}),
    bouncer:makeMove('super_bouncer','special',11,8,27,96,44,{isSuper:true,superName:'VIP EJECTION!',moveAnim:'super_bouncer',level:'high',invul:16,impact:34,blockStun:16,hitstop:11,blockstop:6,down:true,homeRun:true,knockVx:5.8,knockVy:-6.0,sfx:'stomp_heavy'}),
    shadowink:makeMove('super_shadowink','special',9,8,24,104,40,{isSuper:true,superName:'ECLIPSE SEVER!',moveAnim:'super_shadowink',invul:16,impact:33,blockStun:16,hitstop:11,blockstop:6,down:true,iaidoCut:true,knockVx:5.6,knockVy:-5.4,sfx:'ronin_heavy'}),
    boss_king:makeMove('super_boss_king','special',11,8,26,112,46,{isSuper:true,superName:'ROYAL INK FLOOD!',moveAnim:'super_boss_king',level:'high',groundPound:true,invul:16,impact:35,blockStun:16,hitstop:12,blockstop:6,down:true,knockVx:5.8,knockVy:-6.2,sfx:'mace_heavy'}),
    boss_mecha:makeMove('super_boss_mecha','special',11,10,27,134,48,{isSuper:true,superName:'OVERDRIVE CANNON!',moveAnim:'super_boss_mecha',invul:16,impact:35,blockStun:16,hitstop:12,blockstop:6,down:true,electricStun:true,knockVx:6.0,knockVy:-6.0,sfx:'taser'}),
    boss_reaper:makeMove('super_boss_reaper','special',9,8,25,124,48,{isSuper:true,superName:'TOTAL ERASURE!!',moveAnim:'super_boss_reaper',invul:18,impact:36,blockStun:16,hitstop:12,blockstop:6,down:true,iaidoCut:true,homeRun:true,knockVx:6.2,knockVy:-6.2,sfx:'ronin_heavy'})
  };
  const superOf=f=>{const tbl=ink?INK_SUPERS:SUPERS;return tbl[f.id]||tbl[f.style]||tbl.ryu;};
  // Mr. Game & Watch JUDGE (1-9) DMV Stamp verdict table for Bored Guy (9! = dramatic 12f Smash hold)!
  const JUDGE_TABLE={
    1:{dmgMul:0.50,kbMul:0.55,hitstop:3,down:false,heal:0,extraStun:0},
    2:{dmgMul:0.72,kbMul:0.75,hitstop:4,down:false,heal:0,extraStun:0},
    3:{dmgMul:0.86,kbMul:0.90,hitstop:4,down:false,heal:0,extraStun:0},
    4:{dmgMul:1.00,kbMul:1.00,hitstop:5,down:false,heal:0,extraStun:0},
    5:{dmgMul:1.14,kbMul:1.10,hitstop:6,down:false,heal:0,extraStun:0},
    6:{dmgMul:1.28,kbMul:1.25,hitstop:7,down:true,heal:0,extraStun:0},
    7:{dmgMul:1.36,kbMul:1.28,hitstop:7,down:false,heal:12,extraStun:0},
    8:{dmgMul:1.45,kbMul:1.15,hitstop:8,down:false,heal:0,extraStun:12},
    9:{dmgMul:2.20,kbMul:2.00,hitstop:12,down:true,heal:0,extraStun:0,judgeNine:true,knockVx:6.4,knockVy:-6.8}
  };
  // Smash Charge is strictly gated to directional heavy strikes ONLY (neutral P/K & down P/K NEVER charge!).
  const CHARGEABLE_ANGLES=new Set(['fwd','back','up','upfwd','upback']);
  const CHARGE_HOLD_THRESHOLD=14;
  // 11 unique Punches & 11 unique Kicks:
  // Ground (9): neutral, fwd, downfwd, down, downback, back, upback, up, upfwd
  // Mid-air (2+): airup (Upward Pound / Up Kick), airdown (Ground Pound / Meteor Stomp), plus classic air neutral/dive.
  function angleOf(f,stance){
    const d=direction(f);
    if(stance==='air'){
      if(d===2)return 'airdown';
      if(d===7||d===8||d===9)return 'airup';
      if(d===6||d===3)return 'airdive';
      if(ink&&(d===4||d===1))return 'airback';
      return 'airneutral';
    }
    if(d===9)return 'upfwd';
    if(d===8)return 'up';
    if(d===7)return 'upback';
    if(d===6)return 'fwd';
    if(d===3)return 'downfwd';
    if(d===2)return 'down';
    if(d===1)return 'downback';
    if(d===4)return 'back';
    return 'neutral';
  }
  function normal(f,key,stance,gap,hasActiveArc=false){
    const s=strength(key),kick=key[1]==='k',a=attrOf(f),st=styleSpecOf(f),air=stance==='air',low=stance==='crouch';
    const angle=angleOf(f,stance);
    // In Ink Circuit, Prof. Hawk's telescoping steel robo-fists outrange his kicks (keeping low HK wheel-ram sweep long for arcade flow).
    const long=ink&&f.id==='dhalsim'
      ?((!kick&&gap>36&&s>0)||(kick&&low&&key==='hk'&&gap>42))
      :(f.style==='dhalsim'&&gap>42&&s>0);
    const longBonus=ink&&f.id==='dhalsim'&&!kick?(14+s*10):(18+s*13);
    const close=!low&&!air&&gap<(ink?48:40);
    let range=(kick?[41,51,61]:[34,42,51])[s]*a[2]+(long?longBonus:0)-(close?3:0)+(ink?8:0);
    // El Mariachi Passive ("Encore Rhythm"): alternating P & K on-beat grants +10% sweetspot range!
    if(ink&&f.id==='guile'&&f.encoreLastBtn&&((kick&&f.encoreLastBtn==='p')||(!kick&&f.encoreLastBtn==='k'))&&f.chainSeq.length>0){
      range=Math.round(range*1.10);
    }
    // The 910522 animation-chain measurements identify the first two spans of
    // Ryu's far standing LK/MK (Classic SF2 mode only; Ink mode uses crisp Smash frame tiers).
    const measuredKick=!ink&&f.style==='ryu'&&stance==='stand'&&!close&&kick&&s<2&&angle==='neutral';
    let startup,active,recovery,hitstop,blockstop,impact,minCancel=0;
    let damage=Math.round(((kick?[5,9,13]:[5,8,12])[s]+(air?1:0))*a[3]);
    let level=air?'high':low&&kick?'low':'mid';
    let down=low&&key==='hk',slide=0,launch=false,dive=false,sideAir=false,airLift=false,groundPound=false,meteorSpike=false,riseHop=0;
    let extraHs=0,extraImpact=0;
    let bkb=22,kbg=52,launchAngle=361,landLag=0,comboStep=0,finisher=false,blockLocked=false,armorPct=0;
    let jabAnim='';
    if(ink){
      const pSt=st?.pStart||0,kSt=st?.kStart||0,pRc=st?.pRec||0,kRc=st?.kRec||0,pH=st?.pHs||0,kH=st?.kHs||0;
      const isHeavyDir=!air&&(angle==='fwd'||angle==='back'||angle==='up'||angle==='upfwd'||angle==='upback');
      if(!kick){
        if(angle==='fwd'){slide=2.2;range+=7;damage+=2;bkb=54;kbg=118;launchAngle=38;blockLocked=true;}
        else if(angle==='downfwd'){launch=true;slide=1.7;range+=5;damage+=1;bkb=44;kbg=78;launchAngle=82;blockLocked=true;}
        else if(angle==='up'){launch=true;riseHop=1;range+=4;damage+=2;bkb=44;kbg=80;launchAngle=82;blockLocked=true;}
        else if(angle==='upfwd'){launch=true;riseHop=2;slide=1.8;range+=6;damage+=2;bkb=46;kbg=82;launchAngle=76;blockLocked=true;}
        else if(angle==='upback'){launch=true;riseHop=-1;range+=4;damage+=2;bkb=44;kbg=80;launchAngle=84;blockLocked=true;}
        else if(angle==='neutral'){if(gap>38&&s>=1)slide=0.9;bkb=16;kbg=42;launchAngle=361;}
        else if(angle==='down'){if(gap>40)slide=0.7;bkb=22;kbg=46;launchAngle=361;}
        else if(angle==='downback'){slide=-0.7;bkb=20;kbg=44;launchAngle=361;}
        else if(angle==='back'){level='high';damage+=2;range+=4;slide=0.8;bkb=58;kbg=124;launchAngle=40;blockLocked=true;}
        else if(angle==='airdive'){sideAir=true;range+=7;damage+=2;bkb=46;kbg=102;launchAngle=28;landLag=8;}
        else if(angle==='airback'){sideAir=true;damage+=3;range+=7;bkb=54;kbg=120;launchAngle=28;landLag=10;}
        else if(angle==='airup'){airLift=true;launch=true;damage+=2;range+=5;bkb=40;kbg=82;launchAngle=82;landLag=8;}
        else if(angle==='airdown'){groundPound=true;meteorSpike=true;level='high';damage+=3;range+=12;bkb=50;kbg=112;launchAngle=270;landLag=13;}
        else if(angle==='airneutral'){bkb=30;kbg=58;launchAngle=50;landLag=6;}
      }else{
        if(angle==='fwd'){slide=2.1;range+=7;damage+=1;bkb=56;kbg=118;launchAngle=38;blockLocked=true;}
        else if(angle==='downfwd'){level='low';slide=2.2;down=true;range+=6;bkb=36;kbg=62;launchAngle=20;}
        else if(angle==='up'){launch=true;riseHop=1;range+=5;damage+=2;bkb=44;kbg=80;launchAngle=82;blockLocked=true;}
        else if(angle==='upfwd'){launch=true;riseHop=2;slide=1.9;range+=7;damage+=2;bkb=46;kbg=82;launchAngle=76;blockLocked=true;}
        else if(angle==='upback'){launch=true;riseHop=-1;range+=5;damage+=2;bkb=44;kbg=80;launchAngle=84;blockLocked=true;}
        else if(angle==='down'){level='low';bkb=28;kbg=48;launchAngle=22;}
        else if(angle==='downback'){level='low';slide=-0.6;bkb=24;kbg=46;launchAngle=24;}
        else if(angle==='back'){level='high';damage+=2;range+=4;slide=0.7;bkb=58;kbg=122;launchAngle=40;blockLocked=true;}
        else if(angle==='airdive'){sideAir=true;range+=8;damage+=2;bkb=48;kbg=104;launchAngle=26;landLag=8;}
        else if(angle==='airback'){sideAir=true;damage+=3;range+=8;bkb=54;kbg=120;launchAngle=28;landLag=10;}
        else if(angle==='airup'){airLift=true;launch=true;damage+=2;range+=7;bkb=40;kbg=82;launchAngle=82;landLag=8;}
        else if(angle==='airdown'){groundPound=true;meteorSpike=true;level='high';damage+=3;range+=12;bkb=50;kbg=112;launchAngle=270;landLag=13;}
        else if(angle==='airneutral'){bkb=30;kbg=58;launchAngle=50;landLag=6;}
      }
      if(st){
        range=Math.max(38,range+(kick?(st.kRange||0):(st.pRange||0)));
        damage=Math.max(4,damage+(kick?(st.kDmg||0):(st.pDmg||0)));
        if(angle==='fwd'||(angle==='neutral'&&gap>38&&s>=1))slide+=(kick?(st.kSlide||0):(st.pSlide||0));
      }
      // Heavyweight Tough-Body Armor: Heavy directional swings gain armor during windup!
      if(isHeavyDir&&(f.id==='zangief'||f.id==='caveman'||f.id==='knight'||f.id==='axeman'||f.id==='paladin'||f.id==='balrog'||f.id==='sagat'||f.id==='bouncer'||f.id==='boss_king'||f.id==='boss_mecha'||f.id==='boss_reaper')){
        const fp=physicsOf(f,null);
        armorPct=fp.armorPct||10;
      }
      if(air){
        if(angle==='airdown'){startup=clamp(10+(kick?kSt:pSt),9,12);active=18;recovery=23;hitstop=8;blockstop=5;impact=24;minCancel=4;}
        else if(angle==='airback'){startup=clamp(10+(kick?kSt:pSt),9,12);active=6;recovery=20;hitstop=7;blockstop=5;impact=24;minCancel=4;}
        else if(angle==='airup'){startup=clamp(8+(kick?kSt:pSt),8,10);active=10;recovery=18;hitstop=5;blockstop=4;impact=22;minCancel=4;}
        else{startup=clamp(8+(kick?kSt:pSt),7,10);active=9;recovery=16;hitstop=kick?5:3;blockstop=kick?4:3;impact=21;minCancel=4;}
      }else if(isHeavyDir){
        const stOff=kick?kSt:pSt,rcOff=kick?kRc:pRc,hsOff=kick?kH:pH;
        startup=clamp(13+stOff,12,16);
        active=angle==='back'||stOff>0?6:5;
        recovery=clamp((angle==='back'?24:23)+rcOff,21,28);
        hitstop=clamp((angle==='back'?7:6)+hsOff,6,7);
        blockstop=5;
        impact=(angle==='up'||angle==='upfwd'||angle==='upback')?25:26;
        minCancel=6;
      }else if(!kick&&angle==='downfwd'){
        startup=clamp(11+pSt,10,13);active=5;recovery=clamp(20+pRc,19,24);hitstop=5;blockstop=4;impact=24;minCancel=6;
      }else if(!kick){
        // Dedicated 3-Hit Jab Chain Choreography (tap -> tap -> tap unique animations!)
        if(stance==='stand'&&angle==='neutral'){
          const prevAnim=f.action?.moveAnim||'';
          if(prevAnim==='jab_1'){
            jabAnim='jab_2_cross';comboStep=2;
            startup=clamp(10+pSt,9,12);active=4;recovery=clamp(18+pRc,17,21);
            hitstop=4;blockstop=3;impact=24;minCancel=5;
            damage=Math.max(6,damage);range+=5;slide=Math.max(slide,1.2);bkb=20;kbg=48;launchAngle=361;
          }else if(prevAnim==='jab_2_cross'||prevAnim==='kick_2_spin'){
            jabAnim='jab_3_finish';comboStep=3;finisher=true;down=true;blockLocked=true;
            startup=clamp(13+pSt,12,15);active=5;recovery=clamp(23+pRc,22,27);
            hitstop=6;blockstop=4;impact=26;minCancel=6;
            damage=Math.max(10,damage+2);range+=8;slide=Math.max(slide,1.8);bkb=50;kbg=106;launchAngle=35;
          }else{
            jabAnim='jab_1';comboStep=1;
            startup=clamp(7+pSt,7,11);active=4;recovery=clamp((s===0?14:15)+pRc+(long?1:0),14,19);
            hitstop=3;blockstop=3;impact=25;minCancel=st?.minCancel||6;
            bkb=16;kbg=42;launchAngle=361;
          }
        }else if(s===2){
          startup=clamp(11+pSt,10,14);active=5;recovery=clamp(20+pRc,19,24);hitstop=clamp(4+pH,4,5);blockstop=4;impact=25;minCancel=6;
        }else{
          const baseP=7;
          startup=clamp(baseP+pSt,7,11);
          active=s===0?4:5;
          recovery=clamp((s===0?14:15)+pRc+(long?1:0),14,19);
          hitstop=3;
          blockstop=3;
          impact=25;
          minCancel=st?.minCancel||6;
        }
      }else{
        // Dedicated Tap-Tap Kick Combos (K -> K spinning back-kick, P -> K lunging knee burst!)
        const prevAnim=f.action?.moveAnim||'';
        if(stance==='stand'&&angle==='neutral'&&prevAnim==='jab_1'){
          jabAnim='pk_knee_burst';comboStep=2;
          startup=clamp(9+kSt,8,12);active=5;recovery=clamp(18+kRc,17,22);
          hitstop=5;blockstop=4;impact=25;minCancel=5;
          damage=Math.max(8,damage+1);range+=6;slide=Math.max(slide,1.5);bkb=28;kbg=58;launchAngle=58;
        }else if(stance==='stand'&&angle==='neutral'&&(prevAnim==='stand_kick'||prevAnim==='kuro_mae_geri'||prevAnim==='granny_teep_shove'||prevAnim==='hashi_teep'||prevAnim==='bored_shin_push')){
          jabAnim='kick_2_spin';comboStep=2;
          startup=clamp(10+kSt,9,13);active=5;recovery=clamp(18+kRc,17,22);
          hitstop=5;blockstop=4;impact=25;minCancel=5;
          damage=Math.max(9,damage+1);range+=8;slide=Math.max(slide,1.6);bkb=26;kbg=56;launchAngle=361;
        }else{
          const sweepAdd=angle==='downfwd'?2:0;
          startup=clamp([9,10,12][s]+kSt,9,14);
          active=5;
          recovery=clamp([18,19,21][s]+kRc+sweepAdd,18,24);
          hitstop=clamp([4,4,5][s]+kH+(sweepAdd?1:0),4,5);
          blockstop=4;
          impact=26;
          minCancel=6;
        }
      }
    }else{
      startup=measuredKick?(s===0?12:11):(kick?[4,6,9]:[3,5,8])[s]-(close?1:0)+(long?3:0);
      active=measuredKick?(s===0?6:12):air?9:3+s;
      recovery=(kick?[8,13,18]:[7,10,17])[s]+(long?5:0);
      if(!kick){
        if(angle==='fwd'){slide=2.4;range+=7;damage+=2;}
        else if(angle==='downfwd'){launch=true;slide=1.8;range+=5;startup=Math.max(4,startup);damage+=1;}
        else if(angle==='up'){launch=true;riseHop=1;range+=4;damage+=2;active=Math.max(active,7);}
        else if(angle==='upfwd'){launch=true;riseHop=2;slide=1.9;range+=6;damage+=2;active=Math.max(active,7);}
        else if(angle==='upback'){launch=true;riseHop=-1;range+=4;damage+=2;active=Math.max(active,7);}
        else if(angle==='neutral'){if(gap>32&&s>=1)slide=0.9;}
        else if(angle==='down'){startup=Math.max(2,startup-1);if(gap>34)slide=0.7;}
        else if(angle==='downback'){slide=-0.7;recovery=Math.max(5,recovery-2);}
        else if(angle==='back'){level='high';startup+=2;damage+=2;range+=4;slide=0.8;}
        else if(angle==='airdive'){dive=true;damage+=1;}
        else if(angle==='airup'){airLift=true;launch=true;damage+=2;range+=5;active=10;}
        else if(angle==='airdown'){groundPound=true;level='high';damage+=3;range+=6;active=18;}
      }else{
        if(angle==='fwd'){slide=2.2;range+=7;damage+=1;}
        else if(angle==='downfwd'){level='low';slide=2.5;down=true;range+=6;}
        else if(angle==='up'){launch=true;riseHop=1;range+=5;damage+=2;active=Math.max(active,7);}
        else if(angle==='upfwd'){launch=true;riseHop=2;slide=2.1;range+=7;damage+=2;active=Math.max(active,7);}
        else if(angle==='upback'){launch=true;riseHop=-1;range+=5;damage+=2;active=Math.max(active,7);}
        else if(angle==='down'){level='low';startup=Math.max(3,startup-1);}
        else if(angle==='downback'){level='low';slide=-0.6;recovery=Math.max(6,recovery-2);}
        else if(angle==='back'){level='high';startup+=2;damage+=2;range+=4;slide=0.7;}
        else if(angle==='airdive'){dive=true;damage+=2;}
        else if(angle==='airup'){airLift=true;launch=true;damage+=2;range+=7;active=10;}
        else if(angle==='airdown'){groundPound=true;level='high';damage+=3;range+=6;active=18;}
      }
      const baseHs=[5,8,11][s];
      blockstop=[4,6,8][s];
      hitstop=Math.max(3,baseHs+extraHs+(launch?1:0)+(groundPound?2:0));
      impact=[12,16,20][s]+extraImpact+(launch?5:0)+(groundPound?4:0);
    }
    let hover=0,around=false,multi=0,multiHit=1,beatSplit=0,firstHitstop=0,sfx='',swing='',teepPush=0,arcShot=false,projKind='',arcCfg=null,judge=false,gamble=false,coinFlip=false,pullIn=false,pullBehind=false,guardDamage=0,officeDebris=false,invulStart=0,invulEnd=0,multi2Spec=null;
    const isComboFollow = jabAnim === 'kick_2_spin' || jabAnim === 'pk_knee_burst' || jabAnim === 'jab_2_cross' || jabAnim === 'jab_3_finish';
    const rawSig=isComboFollow?null:sigMoveOf(f.id,kick,angle);
    const sig=(rawSig&&rawSig.arcShot&&hasActiveArc)?null:rawSig;
    if(sig){
      // Crisp weighty Ink signature timing (snappy non-sluggish recovery — e.g. Cop Stop Sign 22f!)
      if(sig.startup!=null)startup=ink?(sig.startup+(f.id==='nib'?0:1)):sig.startup;
      if(sig.startupAdd)startup+=sig.startupAdd;
      if(sig.active!=null)active=sig.active;
      if(sig.recovery!=null)recovery=ink?(sig.recovery+(f.id==='nib'?-2:1)):sig.recovery;
      if(sig.rangeAdd)range+=sig.rangeAdd;
      if(sig.dmgAdd)damage+=sig.dmgAdd;
      if(sig.slide!=null)slide=sig.slide;
      if(angle==='down'&&s===1&&sig.mkSlide!=null)slide=sig.mkSlide;
      if(angle==='downfwd'&&sig.sweepSlide!=null)slide=sig.sweepSlide;
      if(sig.hover)hover=sig.hover;
      if(sig.around)around=true;
      if(sig.down)down=true;
      if(sig.dive)dive=true;
      if(sig.sideAir){sideAir=true;dive=false;}
      if(sig.groundPound)groundPound=true;
      if(sig.level)level=sig.level;
      if(sig.hitstop!=null)hitstop=sig.hitstop;
      if(sig.blockstop!=null)blockstop=sig.blockstop;
      if(sig.impact!=null)impact=ink?Math.max(sig.impact+3,25):sig.impact;
      if(sig.minCancel!=null)minCancel=ink?(f.id==='nib'?sig.minCancel:Math.max(6,sig.minCancel+2)):sig.minCancel;
      if(sig.teepPush)teepPush=sig.teepPush;
      if(sig.multiHit){multiHit=sig.multiHit;multi=sig.multi||4;firstHitstop=sig.firstHitstop||4;}
      if(sig.sfx)sfx=sig.sfx;
      if(sig.swing)swing=sig.swing;
      if(sig.arcShot){arcShot=true;projKind=sig.projKind||'';arcCfg=sig.arcCfg||null;}
      if(sig.officeDebris){officeDebris=true;arcShot=true;projKind='paperclip';}
      if(sig.invulStart){invulStart=sig.invulStart;invulEnd=sig.invulEnd||sig.invulStart+4;}
      if(sig.judge)judge=true;
      if(sig.gamble)gamble=true;
      if(sig.coinFlip)coinFlip=true;
      if(sig.pullIn)pullIn=true;
      if(sig.pullBehind)pullBehind=true;
      if(sig.guardDamage)guardDamage=sig.guardDamage;
      if(sig.armorPct)armorPct=Math.max(armorPct,sig.armorPct);
    }
    // Granny-style deliberate 2-hit signature moves (COMBO_DATA.MULTI2_MOVES)!
    const m2=ink&&!air?multi2Of(f.id,kick,angle):null;
    if(m2){
      multiHit=2;
      multi=m2.multi||10;
      beatSplit=m2.beatSplit||0.48;
      firstHitstop=m2.firstHitstop||4;
      hitstop=m2.hitstop||7;
      if(m2.start!=null)startup=m2.start;
      if(m2.active!=null)active=m2.active;
      if(m2.recovery!=null)recovery=m2.recovery;
      bkb=m2.hit2Bkb||48;
      kbg=m2.hit2Kbg||94;
      launchAngle=m2.hit2Angle||38;
      multi2Spec=m2;
    }
    if(ink)startup=Math.max(6,startup);
    const moveAnim=ink?(jabAnim||m2?.moveAnim||sig?.moveAnim||FALLBACK_ANIM[kick?'k':'p'][angle]||(kick?'stand_kick':'stand_punch')):'';
    return makeMove(key,kick?'kick':'punch',startup,active,recovery,range,damage,
      {impact,blockStun:[10,13,16][s],hitstop,blockstop,minCancel,
       level,stance,angle,normal:true,down,close,slide,hover,around,launch,dive,sideAir,airLift,groundPound,meteorSpike,riseHop,
       teepPush,multi,multiHit,beatSplit,firstHitstop,multi2Spec,sfx,swing,arcShot,projKind,arcCfg,judge,gamble,coinFlip,pullIn,pullBehind,guardDamage,officeDebris,
       invulStart,invulEnd,bkb,kbg,launchAngle,landLag,comboStep,finisher,blockLocked,armorPct,
       moveAnim,charStyle:st?st.tag:''});
  }
  function makeContextualMove(f,kind,key,gap){
    const kick=key[1]==='k',a=attrOf(f),st=styleSpecOf(f);
    if(kind==='dash_attack'){
      const isHeavy=f.id==='zangief'||f.id==='honda'||f.id==='axeman'||f.id==='paladin'||f.id==='knight'||f.id==='caveman';
      const stF=isHeavy?12:10;
      const slideV=clamp(Math.max(3.6,Math.abs(f.vx||0)*1.15),3.6,6.2);
      return makeMove(key,kick?'kick':'punch',stF,14,22,Math.round(54*a[2]+(st?(kick?st.kRange:st.pRange):0)),Math.round(11*a[3]),{
        impact:25,blockStun:14,hitstop:7,firstHitstop:4,blockstop:5,minCancel:4,level:'mid',stance:'stand',angle:'fwd',
        normal:true,down:true,multiHit:2,multi:8,beatSplit:0.46,slide:slideV,bkb:48,kbg:90,launchAngle:40,
        blockLocked:true,moveAnim:'dash_attack',contextual:'dash_attack',charStyle:st?st.tag:''
      });
    }
    if(kind==='pivot_tilt'){
      return makeMove(key,kick?'kick':'punch',8,5,18,Math.round(54*a[2]+(st?.pRange||0)),Math.round(10*a[3]),{
        impact:22,blockStun:13,hitstop:5,blockstop:4,minCancel:4,level:'mid',stance:'stand',angle:'back',
        normal:true,slide:1.4,bkb:38,kbg:76,launchAngle:42,blockLocked:false,
        moveAnim:'pivot_tilt',contextual:'pivot_tilt',charStyle:st?st.tag:''
      });
    }
    // Parry Riposte
    return makeMove(key,kick?'kick':'punch',7,5,16,Math.round(50*a[2]+(st?.pRange||0)),Math.round(12*a[3]*1.20),{
      impact:25,blockStun:14,hitstop:7,blockstop:5,minCancel:4,level:'mid',stance:'stand',angle:'fwd',
      normal:true,down:true,slide:2.2,bkb:46,kbg:84,launchAngle:40,blockLocked:false,
      moveAnim:'parry_riposte',contextual:'parry_riposte',parryRiposte:true,charStyle:st?st.tag:''
    });
  }
  function dirTokenOf(angle){
    if(angle==='up'||angle==='upfwd'||angle==='upback'||angle==='airup')return 'U';
    if(angle==='fwd'||angle==='back'||angle==='airdive'||angle==='airback')return 'S';
    if(angle==='down'||angle==='downfwd'||angle==='downback'||angle==='airdown')return 'D';
    return 'N';
  }
  function resolveSeqFinisherId(f,nextAngle,tick){
    if(!ink||!f.dirSeq||f.dirSeq.length<2||tick>(f.dirSeqUntil||0))return '';
    const p2=f.dirSeq.slice(-2).join('');
    const n=dirTokenOf(nextAngle);
    if(p2==='UU'&&n==='S')return 'seq_uu_side';
    if(p2==='SS'&&n==='S')return 'seq_sss_burst';
    if(p2==='SS'&&n==='U')return 'seq_ss_up';
    if(p2==='SS'&&n==='D')return 'seq_ss_down';
    if(p2==='DD'&&n==='U')return 'seq_dd_up';
    return '';
  }
  function resolveDirBridgeId(f,other,nextAngle,nextStance,tick){
    if(!ink||nextStance==='air'||!f.dirSeq||f.dirSeq.length<1||tick>(f.dirSeqUntil||0))return '';
    // Only dispatch the low-KB Step-2 combo bridge while actively chaining (mid-cancel off Step 1 OR target still reeling/airborne from Step 1 — never hijacks a fresh neutral kill blow!)
    const activeChain=!!((f.action&&f.affected&&!f.affectedBlocked)||(other&&(other.stun>0||other.hitstun>0||!other.ground||other.knock>0)));
    if(!activeChain)return '';
    const last=f.dirSeq[f.dirSeq.length-1];
    const prev2=f.dirSeq.length>=2?f.dirSeq.slice(-2).join(''):'';
    const n=dirTokenOf(nextAngle);
    if(last==='S'&&prev2!=='SS'&&n==='S'&&f.action?.moveAnim!=='side_chain_2')return 'side_chain_2';
    if(last==='U'&&prev2!=='UU'&&n==='U'&&f.action?.moveAnim!=='up_chain_2')return 'up_chain_2';
    if(last==='D'&&prev2!=='DD'&&n==='D'&&f.action?.moveAnim!=='down_chain_2')return 'down_chain_2';
    return '';
  }
  function makeDirBridgeMove(f,bridgeId,key,gap){
    const kick=key[1]==='k',a=attrOf(f),st=styleSpecOf(f);
    const baseRange=Math.round(52*a[2]+(st?(kick?st.kRange:st.pRange):0));
    const heavyChar=f.id==='zangief'||f.id==='honda'||f.id==='axeman'||f.id==='paladin';
    const propSfx=f.id==='zangief'?'stomp_heavy':f.id==='guile'?'guitar':f.id==='robber'?'sack_thump':f.id==='chunli'?'coins':f.id==='bored'?'bored_slap':f.id==='nib'?'chopstick':f.id==='blanka'?'alien_pounce':f.id==='ken'?'bone':f.id==='dhalsim'?'robofist':f.id==='honda'?'rifle_butt':f.id==='bubba'?'shovel_clang':f.id==='knight'?'mace_clang':f.id==='news'?'paper_slap':f.id==='caveman'?'rock_smash':f.id==='swatter'?'swatter_slap':f.id==='ronin'?'ronin_slash':f.id==='axeman'?'axe_chop':f.id==='monkey'?'monkey_slap':f.id==='ninja'?'ninja_slash':f.id==='paladin'?'paladin_slash':f.id==='priest'?'priest_smite':f.id==='shaolin'?'staff_crack':f.id==='kaze'?'kaze_slash':'';
    const propSwing=f.id==='guile'?'swing_guitar':f.id==='robber'?'swing_sack':f.id==='chunli'?'swing_purse':f.id==='nib'||f.id==='ronin'||f.id==='ninja'||f.id==='kaze'||f.id==='shaolin'?'swing_chop':f.id==='blanka'||f.id==='monkey'?'swing_alien':f.id==='ken'?'swing_bone':f.id==='dhalsim'?'swing_robo':f.id==='bored'?'swing_bored':f.id==='bubba'?'swing_shovel':f.id==='knight'?'swing_mace':f.id==='news'?'swing_paper':f.id==='swatter'?'swing_swatter':f.id==='priest'?'swing_wood':f.id==='caveman'||f.id==='axeman'||f.id==='paladin'?'swing_heavy':'swing_punch_heavy';
    if(bridgeId==='side_chain_2'){
      // Step-2 Forward-Lunging SINGLE-HIT Side Combo Bridge: crisp 1-hit chase (NO double-into-double spam!) with clean dodgeable gap into Step-3 Signature Finisher!
      const chaseSlide=(f.id==='ronin'||f.id==='paladin'||f.id==='ninja'||f.id==='kaze'||f.id==='shaolin')?clamp(Math.max(4.6,(gap||44)*0.10),4.6,6.4):clamp(Math.max(3.8,(gap||44)*0.088),3.8,5.6);
      return makeMove(key,kick?'kick':'punch',heavyChar?10:9,6,18,baseRange+(f.id==='paladin'?26:f.id==='ronin'||f.id==='shaolin'?22:16),Math.round(7*a[3]),{
        impact:15,blockStun:11,hitstop:5,blockstop:4,minCancel:4,
        level:'mid',stance:'stand',angle:'fwd',normal:true,isDirBridge:true,comboStep:2,
        multiHit:1,slide:chaseSlide,bkb:16,kbg:24,launchAngle:54,
        sfx:propSfx,swing:propSwing,moveAnim:'side_chain_2',charStyle:st?st.tag:''
      });
    }
    if(bridgeId==='up_chain_2'){
      // Step-2 Rising Bridge: pops target gently upward right in front for dodgeable U -> U -> S Sky Breaker!
      return makeMove(key,kick?'kick':'punch',heavyChar?10:9,6,18,baseRange+12,Math.round(7*a[3]),{
        impact:16,blockStun:11,hitstop:5,blockstop:4,minCancel:4,
        level:'mid',stance:'stand',angle:'up',normal:true,isDirBridge:true,comboStep:2,launch:true,
        slide:2.2,bkb:34,kbg:38,launchAngle:80,
        sfx:propSfx,swing:propSwing,moveAnim:'up_chain_2',charStyle:st?st.tag:''
      });
    }
    // down_chain_2 — Step-2 Low Poke Bridge: sets target up cleanly for dodgeable D -> D -> U Undercut Rise!
    return makeMove(key,kick?'kick':'punch',heavyChar?9:8,5,16,baseRange+12,Math.round(7*a[3]),{
      impact:15,blockStun:11,hitstop:4,blockstop:4,minCancel:4,
      level:'low',stance:'stand',angle:'down',normal:true,isDirBridge:true,comboStep:2,
      slide:2.6,bkb:16,kbg:24,launchAngle:60,
      sfx:propSfx,swing:propSwing,moveAnim:'down_chain_2',charStyle:st?st.tag:''
    });
  }
  function makeSequenceFinisher(f,seqId,key,gap){
    const kick=key[1]==='k',a=attrOf(f),st=styleSpecOf(f);
    const baseRange=Math.round(54*a[2]+(st?(kick?st.kRange:st.pRange):0));
    const dmgBase=Math.round(14*a[3]);
    if(seqId==='seq_uu_side'){
      // Double Up -> Side: Leaping Sky-Breaker Cross Slash (readable, dodgeable windup!)
      return makeMove(key,kick?'kick':'punch',17,18,22,baseRange+10,dmgBase+2,{
        impact:26,blockStun:15,hitstop:8,firstHitstop:4,blockstop:5,minCancel:6,
        level:'mid',stance:f.ground?'stand':'air',angle:'fwd',normal:true,down:true,finisher:true,isSeqFinisher:true,
        seqName:f.id==='nib'?'TWIN IAIDO HORIZON!':f.id==='ryu'?'TASER CROSS-SLASH!':'SKY BREAKER!',
        multiHit:2,multi:11,beatSplit:0.46,slide:3.2,hover:10,bkb:42,kbg:132,launchAngle:24,
        moveAnim:'seq_uu_side',sfx:f.id==='nib'?'chopstick_heavy':f.id==='chunli'?'coins_heavy':f.id==='guile'?'guitar_heavy':f.id==='robber'?'sack_heavy':f.id==='dhalsim'?'robofist':f.id==='ken'?'bone_heavy':'',charStyle:st?st.tag:''
      });
    }
    if(seqId==='seq_sss_burst'){
      // Triple Side (Side -> Side -> Side): Bespoke Character-Designed 3rd-Hit Signature Finishers — ALL with readable 18-19f dodgeable telegraphs!
      const slamStyle=f.id==='zangief'||f.id==='ryu'||f.id==='bored'||f.id==='ken'||f.id==='dhalsim'||f.id==='roller'||f.id==='bubba'||f.id==='knight'||f.id==='news'||f.id==='caveman'||f.id==='swatter'||f.id==='axeman'||f.id==='monkey'||f.id==='paladin'||f.id==='priest';
      const upStyle=f.id==='guile'||f.id==='ash'||f.id==='rocky';
      const sssNames={
        zangief:'HEAD-THUMP CRASH!',
        guile:'KABONG UPPERCUT!',
        ryu:'STOP-SIGN SLAM!',
        bored:'OVERTIME GAVEL!',
        robber:'HEIST JACKPOT!',
        chunli:'GROCERY TORNADO!',
        ken:'SKULL-CRACKER DROP!',
        dhalsim:'PISTON PILEDRIVER!',
        nib:'IAIDO DRAGON CLEAVE!',
        blanka:'SCORPION TAIL-PIERCE!',
        honda:'STOCK-BREAKER BARRAGE!',
        neo:'OVERCLOCKED SPIN-CYCLE!',
        bolt:'CALL IT: BOLT BLOWOUT!',
        kuro:'ONE-INCH PUNCH!',
        roller:'777 SLOT DROP!',
        bubba:'SHOVEL BURIAL SLAM!',
        janitor:'ZERO-G BLOWBACK!',
        bride:'FIVE-POINT PALM!',
        ash:'CHAINSAW UPPERCUT!',
        rocky:'SOUTHPAW HAYMAKER!',
        knight:'BUCKET HEADBUTT CRUSH!',
        news:'SUNDAY EDITION SLAM!',
        caveman:'STONE AGE QUAKE!',
        swatter:'GOTCHA! BUG SPLAT!',
        ronin:'TSUKI! ELEGANT STAB!',
        axeman:'TIMBERRRR!! GREAT-AXE CRUSH!',
        monkey:'BONGO DRUM BEATDOWN!',
        ninja:'SHADOW X-EXECUTION!',
        paladin:'SOVEREIGN EXECUTION!',
        priest:'DIVINE JUDGEMENT!',
        shaolin:'DRAGON STAFF TEMPEST!',
        kaze:'GALE NINE-CUT!',
        batter:'GRAND SLAM CRACK!',
        buster:'LIMIT CROSS-SLASH!',
        aegis:'BASTION SHIELD CRUSH!',
        lancer:'DRAGOON LANCE PIERCE!',
        noir:'ALLEYWAY EXECUTION!',
        sniper:'KILLSHOT CONFIRM!',
        kingpin:'KINGPIN THUNDERCRUSH!',
        whip:'BELFRY CHAIN SNAP!',
        breacher:'DOOR-BREACH CLEAR!',
        demoman:'SATCHEL DETONATION!',
        recon:'GHOST KARAMBIT FINISH!',
        elektra:'CRIMSON SAI DANCE!',
        samus:'PLASMA CANNON BREAKER!',
        yogamom:'SUN SALUTATION MAX!'
      };
      const sssSfx={
        zangief:'stomp_heavy',
        guile:'guitar_heavy',
        ryu:'stop_sign',
        bored:'bored_slam',
        robber:'sack_heavy',
        chunli:'coins_heavy',
        ken:'skull_pop',
        dhalsim:'robo_slam',
        nib:'chopstick_heavy',
        blanka:'alien_stab',
        honda:'rifle_butt',
        neo:'robo_slam',
        bolt:'rifle_shot',
        kuro:'chopstick_heavy',
        roller:'coins_heavy',
        bubba:'shovel_heavy',
        janitor:'robo_slam',
        bride:'chopstick_heavy',
        ash:'robo_slam',
        rocky:'stomp_heavy',
        knight:'bucket_clang',
        news:'paper_heavy',
        caveman:'cave_quake',
        swatter:'swatter_heavy',
        ronin:'ronin_heavy',
        axeman:'axe_heavy',
        monkey:'monkey_heavy',
        ninja:'ninja_heavy',
        paladin:'paladin_heavy',
        priest:'priest_heavy',
        shaolin:'staff_heavy',
        kaze:'kaze_heavy',
        batter:'bat_homerun',
        buster:'buster_heavy',
        aegis:'shield_heavy',
        lancer:'lance_heavy',
        noir:'noir_heavy',
        sniper:'sniper_heavy',
        kingpin:'kingpin_heavy',
        whip:'whip_heavy',
        breacher:'rifle_shot',
        demoman:'c4_boom',
        recon:'ninja_heavy',
        elektra:'sai_heavy',
        samus:'samus_laser',
        yogamom:'yoga_heavy'
      };
      const chaseLunge=clamp(Math.max(3.4,(gap||44)*0.075),3.4,5.0);
      if(f.id==='kaze'){
        // KAZE (TWIN-KUNAI RONIN) — GALE NINE-CUT!: Surgical wind-step blitz carving intersecting twin-kunai crescent!
        return makeMove(key,kick?'kick':'punch',18,8,22,baseRange+26,dmgBase+4,{
          impact:28,blockStun:15,hitstop:9,blockstop:6,minCancel:6,
          level:'mid',stance:'stand',angle:'fwd',normal:true,down:true,iaidoCut:true,
          finisher:true,isSeqFinisher:true,seqName:sssNames.kaze,
          slide:Math.max(chaseLunge,5.2),invulStart:4,invulEnd:11,guardDamage:2,bkb:50,kbg:144,launchAngle:25,
          moveAnim:'seq_sss_burst',sfx:'kaze_heavy',swing:'swing_chop',charStyle:st?st.tag:''
        });
      }
      if(f.id==='shaolin'){
        // MASTER BO (SHAOLIN MONK) — DRAGON STAFF TEMPEST!: Spinning 360° staff vortex finishing with crushing forward lance thrust!
        return makeMove(key,kick?'kick':'punch',18,8,23,baseRange+28,dmgBase+4,{
          impact:28,blockStun:16,hitstop:9,blockstop:6,minCancel:6,
          level:'mid',stance:'stand',angle:'fwd',normal:true,down:true,
          finisher:true,isSeqFinisher:true,seqName:sssNames.shaolin,
          slide:Math.max(chaseLunge,4.8),guardDamage:2,bkb:52,kbg:144,launchAngle:30,
          moveAnim:'seq_sss_burst',sfx:'staff_heavy',swing:'swing_heavy',charStyle:st?st.tag:''
        });
      }
      if(f.id==='ninja'){
        // KAGE (TWIN-BLADE SHINOBI) — SHADOW X-EXECUTION!: Vanishes in ink smoke & slices through with blazing giant X-cross!
        return makeMove(key,kick?'kick':'punch',18,8,22,baseRange+24,dmgBase+4,{
          impact:28,blockStun:15,hitstop:9,blockstop:6,minCancel:6,
          level:'mid',stance:'stand',angle:'fwd',normal:true,down:true,iaidoCut:true,
          finisher:true,isSeqFinisher:true,seqName:sssNames.ninja,
          slide:Math.max(chaseLunge,5.0),invulStart:4,invulEnd:11,guardDamage:2,bkb:50,kbg:144,launchAngle:26,
          moveAnim:'seq_sss_burst',sfx:'ninja_heavy',swing:'swing_chop',charStyle:st?st.tag:''
        });
      }
      if(f.id==='paladin'){
        // SIR VALIANT (GREATSWORD KNIGHT) — SOVEREIGN EXECUTION!: Heavy armored stepping cathedral-cleave!
        return makeMove(key,kick?'kick':'punch',19,8,24,baseRange+30,dmgBase+5,{
          impact:29,blockStun:16,hitstop:10,blockstop:6,minCancel:6,
          level:'high',stance:'stand',angle:'fwd',normal:true,down:true,groundPound:true,seqGroundBounce:true,iaidoCut:true,
          finisher:true,isSeqFinisher:true,seqName:sssNames.paladin,armorPct:14,
          slide:Math.max(chaseLunge,4.4),guardDamage:3,bkb:54,kbg:148,launchAngle:46,
          moveAnim:'seq_sss_burst',sfx:'paladin_heavy',swing:'swing_heavy',charStyle:st?st.tag:''
        });
      }
      if(f.id==='ronin'){
        // KENSEI (MASTER SAMURAI) — TSUKI! ELEGANT FORWARD STAB!: Deliberate suri-ashi lunge thrust piercing horizontally ahead!
        return makeMove(key,kick?'kick':'punch',18,8,23,baseRange+26,dmgBase+4,{
          impact:28,blockStun:16,hitstop:9,blockstop:6,minCancel:6,
          level:'mid',stance:'stand',angle:'fwd',normal:true,down:true,iaidoCut:true,
          finisher:true,isSeqFinisher:true,seqName:sssNames.ronin,
          slide:Math.max(chaseLunge,4.4),guardDamage:2,bkb:52,kbg:144,launchAngle:24,
          moveAnim:'seq_sss_burst',sfx:'ronin_heavy',swing:'swing_chop',charStyle:st?st.tag:''
        });
      }
      if(f.id==='blanka'){
        // XENO — SCORPION TAIL-PIERCE! Extends barbed tail straight out and punches straight THROUGH the tail (horizontal piercer, NOT downward slam — dodgeable!)
        return makeMove(key,kick?'kick':'punch',18,8,23,baseRange+22,dmgBase+3,{
          impact:28,blockStun:16,hitstop:9,blockstop:6,minCancel:6,
          level:'mid',stance:'stand',angle:'fwd',normal:true,down:true,
          finisher:true,isSeqFinisher:true,seqName:sssNames.blanka,
          slide:chaseLunge,guardDamage:2,bkb:50,kbg:142,launchAngle:26,
          moveAnim:'seq_sss_burst',sfx:'alien_stab',swing:'swing_tail',charStyle:st?st.tag:''
        });
      }
      if(upStyle){
        // UPWARD LAUNCHER 3RD FINISHERS: El Mariachi KABONG UPPERCUT, Chainsaw Ash CHAINSAW UPPERCUT, The Underdog SOUTHPAW HAYMAKER!
        return makeMove(key,kick?'kick':'punch',18,8,24,baseRange+14,dmgBase+3,{
          impact:28,blockStun:16,hitstop:9,blockstop:6,minCancel:6,
          level:'mid',stance:'stand',angle:'fwd',normal:true,launch:true,seqUpwardSlam:true,
          finisher:true,isSeqFinisher:true,seqName:sssNames[f.id]||'SKY UPPERCUT!',
          slide:chaseLunge,guardDamage:2,bkb:50,kbg:144,launchAngle:f.id==='rocky'?78:80,
          moveAnim:'seq_sss_burst',sfx:sssSfx[f.id]||'stomp_heavy',swing:f.id==='guile'?'swing_guitar':f.id==='ash'?'swing_robo':'swing_punch_up',charStyle:st?st.tag:''
        });
      }
      if(slamStyle){
        // Overhead / Head-Thump / 777 Slot Drop Ground-Bounce Crushers (all dodgeable!)
        return makeMove(key,kick?'kick':'punch',f.id==='zangief'?19:18,8,23,baseRange+14,dmgBase+(f.id==='zangief'?4:3),{
          impact:28,blockStun:16,hitstop:9,blockstop:6,minCancel:6,
          level:'high',stance:'stand',angle:'fwd',normal:true,down:true,groundPound:true,seqGroundBounce:true,
          finisher:true,isSeqFinisher:true,judge:f.id==='bored',judgeHighRoll:f.id==='bored',
          gamble:f.id==='roller',gambleHighRoll:f.id==='roller',
          seqName:sssNames[f.id]||'TRIPLE BREAKER!',
          slide:chaseLunge,guardDamage:2,bkb:f.id==='zangief'?52:48,kbg:f.id==='zangief'?146:140,launchAngle:58,
          moveAnim:'seq_sss_burst',sfx:sssSfx[f.id]||'stomp_heavy',charStyle:st?st.tag:''
        });
      }
      // Single-hit heavy horizontal climax finishers (Burglar, Granny, Hashi, Brass, NEO-01, Bolt-Man, Kuro One-Inch Punch, Bubba Double-Barrel, Space Janitor, The Bride Five-Point Palm!)
      return makeMove(key,kick?'kick':'punch',f.id==='bubba'?19:18,8,23,baseRange+(f.id==='bubba'||f.id==='bolt'?20:14),dmgBase+3,{
        impact:27,blockStun:16,hitstop:9,blockstop:6,minCancel:6,
        level:'mid',stance:'stand',angle:'fwd',normal:true,down:true,finisher:true,isSeqFinisher:true,
        iaidoCut:f.id==='nib'||f.id==='bride',
        seqName:sssNames[f.id]||'TRIPLE BREAKER!',
        multiHit:1,slide:chaseLunge,guardDamage:2,stealMeter:f.id==='robber'?10:0,bkb:f.id==='kuro'||f.id==='bolt'?52:48,kbg:f.id==='bubba'||f.id==='bolt'?146:140,launchAngle:f.id==='kuro'||f.id==='bolt'||f.id==='bride'?28:34,
        moveAnim:'seq_sss_burst',sfx:sssSfx[f.id]||'',charStyle:st?st.tag:''
      });
    }
    if(seqId==='seq_ss_up'){
      // Double Side -> Up: Rising Cyclone Spiral Launcher (readable, dodgeable windup!)
      return makeMove(key,kick?'kick':'punch',17,17,22,baseRange+8,dmgBase+1,{
        impact:25,blockStun:14,hitstop:7,firstHitstop:4,blockstop:5,minCancel:6,
        level:'mid',stance:'stand',angle:'up',normal:true,launch:true,riseHop:1,finisher:true,isSeqFinisher:true,
        seqName:f.id==='blanka'?'SCORPION VORTEX!':'CYCLONE RISE!',
        multiHit:2,multi:10,beatSplit:0.45,slide:2.0,bkb:42,kbg:96,launchAngle:82,
        moveAnim:'seq_ss_up',sfx:f.id==='blanka'?'tail_whip':f.id==='guile'?'guitar':f.id==='robber'?'sack_thump':f.id==='chunli'?'coins':f.id==='dhalsim'?'robofist':f.id==='nib'?'chopstick':'',charStyle:st?st.tag:''
      });
    }
    if(seqId==='seq_ss_down'){
      // Double Side -> Down: Earthshaker Quake Slam (guaranteed Ground Bounce — readable 18f dodgeable windup!)
      return makeMove(key,kick?'kick':'punch',18,7,23,baseRange+10,dmgBase+3,{
        impact:27,blockStun:16,hitstop:9,blockstop:6,minCancel:6,
        level:'high',stance:'stand',angle:'down',normal:true,down:true,groundPound:true,seqGroundBounce:true,
        finisher:true,isSeqFinisher:true,judge:f.id==='bored',judgeHighRoll:f.id==='bored',
        seqName:f.id==='ryu'?'STOP-SIGN QUAKE!':f.id==='bored'?'OVERTIME GAVEL!':f.id==='zangief'?'HEAD-THUMP CRASH!':'QUAKE SLAM!',
        slide:2.2,bkb:46,kbg:118,launchAngle:270,
        moveAnim:'seq_ss_down',sfx:f.id==='ryu'?'stop_sign':f.id==='bored'?'bored_slam':f.id==='guile'?'guitar_heavy':f.id==='robber'?'sack_heavy':f.id==='chunli'?'coins_heavy':f.id==='dhalsim'?'robo_slam':f.id==='ken'?'bone_heavy':f.id==='zangief'?'stomp_heavy':'stomp_heavy',charStyle:st?st.tag:''
      });
    }
    // seq_dd_up — Double Down -> Up: Spring-Loaded Undercut Reversal Upper (dodgeable windup!)
    return makeMove(key,kick?'kick':'punch',17,17,21,baseRange+8,dmgBase+1,{
      impact:26,blockStun:14,hitstop:8,firstHitstop:4,blockstop:5,minCancel:6,
      level:'mid',stance:'stand',angle:'up',normal:true,launch:true,riseHop:1,finisher:true,isSeqFinisher:true,
      seqName:'UNDERCUT RISE!',
      multiHit:2,multi:10,beatSplit:0.45,invulStart:4,invulEnd:10,slide:1.8,bkb:44,kbg:112,launchAngle:78,
      moveAnim:'seq_dd_up',charStyle:st?st.tag:''
    });
  }
  function makeUpRecoveryMove(f){
    const prof=recoveryOf(f);
    return makeMove('uprec_'+f.id,'special',prof.startup,prof.active,prof.recovery,prof.hitboxRange||44,prof.damage,{
      impact:23,blockStun:14,hitstop:prof.hitstop||6,blockstop:4,minCancel:6,
      level:'mid',stance:'air',angle:'airup',normal:false,isRecovery:true,isUpRecovery:true,recoverySpec:prof,
      airLift:true,launch:prof.angle>60&&prof.angle<120,down:prof.damage>=11,
      ledgeSnap:true,ledgeSnapFrame:prof.ledgeSnapFrame||14,omniLedgeSnap:!!prof.omniLedgeSnap,
      invulStart:prof.invulStart||0,invulEnd:prof.invulEnd||0,
      armorPct:prof.armorPct||0,armorStart:prof.armorStart||0,armorEnd:prof.armorEnd||0,
      bkb:prof.bkb||44,kbg:prof.kbg||74,launchAngle:prof.angle||80,
      moveAnim:prof.moveAnim||('uprec_'+f.id),charStyle:styleSpecOf(f)?.tag||''
    });
  }
  function makeTakeANumberMove(f){
    const spec=window.WWInkConfig?.BORED_KIT?.TAKE_A_NUMBER||{
      absorbStart:5,absorbActive:18,absorbMaxHold:45,absorbEndlag:12,
      releaseStart:6,releaseActive:5,releaseRecovery:24,releaseRangePx:78,
      damageScale:2.6,maxReleaseDamage:46,releaseBkb:62,releaseKbg:115,releaseAngle:36,releaseHitstop:10
    };
    if((f.tickets||0)>=3){
      const dmg=Math.min(spec.maxReleaseDamage||46,Math.max(22,Math.round((f.ticketDamage||20)*(spec.damageScale||2.6))));
      return makeMove('take_a_number_release','special',spec.releaseStart||6,spec.releaseActive||5,spec.releaseRecovery||24,spec.releaseRangePx||78,dmg,{
        impact:30,blockStun:18,hitstop:spec.releaseHitstop||10,blockstop:6,minCancel:6,
        level:'mid',stance:'stand',angle:'down',normal:false,down:true,breaksFullGuard:true,
        bkb:spec.releaseBkb||62,kbg:spec.releaseKbg||115,launchAngle:spec.releaseAngle||36,
        takeANumberRelease:true,moveAnim:'take_a_number_release',sfx:'takeANumberRelease',charStyle:'bored'
      });
    }
    return makeMove('take_a_number_hold','special',spec.absorbStart||5,spec.absorbActive||18,spec.absorbEndlag||12,0,0,{
      impact:0,blockStun:0,hitstop:0,blockstop:0,minCancel:6,
      level:'mid',stance:'stand',angle:'down',normal:false,
      absorbBox:true,absorbMaxHold:spec.absorbMaxHold||45,
      moveAnim:'take_a_number_hold',charStyle:'bored'
    });
  }
  function makeLedgeAttackMove(f){
    return makeMove('ledge_attack','punch',19,6,11,38,9,{
      impact:22,blockStun:12,hitstop:5,blockstop:4,minCancel:6,
      level:'mid',stance:'stand',angle:'fwd',normal:false,down:true,blockLocked:true,
      bkb:55,kbg:50,launchAngle:40,ledgeGetup:true,moveAnim:'ledge_attack',charStyle:styleSpecOf(f)?.tag||''
    });
  }
  const SHOTO_MOTIONS=[
    {name:'tatsu',button:'k',dirs:[2,1,4]},
    {name:'shoryuken',button:'p',dirs:[6,2,3]},
    {name:'hadoken',button:'p',dirs:[2,3,6]}
  ];
  function fighter(id,x,dir){
    const style=styleOf(id);
    const phys=ink?(window.WWInkConfig?.getPhysics?.(id)||FALLBACK_INK_PHYSICS[id]||FALLBACK_INK_PHYSICS.ryu):null;
    const base={id,style,x,y:GROUND,dir,vx:0,vy:0,carry:0,ground:true,onPlatform:null,airJumps:phys?phys.maxAirJumps:1,maxAirJumps:phys?phys.maxAirJumps:1,airWalkFrames:0,airWalkTime:PRIEST_AIRWALK_MAX,airWalkMax:PRIEST_AIRWALK_MAX,airWalkCooldown:0,airWalkY:GROUND,airWalking:false,dropThrough:0,dropWanted:-100,prevDown:false,jumpOriginY:GROUND,crouch:false,action:null,frame:0,normalKey:null,hitAt:-100,hitCount:0,swingPlayed:false,affected:false,affectedBlocked:false,
      hp:MAX_HP,maxHp:MAX_HP,trail:MAX_HP,pendingDamage:0,stun:0,blockStun:false,knock:0,knockAir:false,juggle:0,juggleHits:0,daze:0,dazeGrace:0,dizzy:0,
      combo:0,comboTime:0,invul:0,superMeter:0,chainSeq:[],chainAngles:[],dirSeq:[],dirSeqUntil:0,lastHitLevel:'',prevHitLevel:'',
      airLiftUsed:false,groundBouncePending:false,wallBounced:false,flow:null,autoChase:0,
      guardHits:0,guardDecay:0,guardBroken:0,guardFrames:0,guardLock:0,coma:false,blockCounted:false,
      charging:false,chargeFrames:0,chargeRatio:0,chargeBtn:'',chargeDir:'',holdKey:null,holdTicks:0,chargeMaxEmitted:false,
      judgeNum:0,lastJudgeNum:0,judgeShow:0,nextJudgeNum:0,
      keys:keyboard(),history:[],buffer:[],taps:[],chargeBack:0,chargeDown:0,backUntil:-100,downUntil:-100,
      motionStates:style==='ryu'||style==='ken'?SHOTO_MOTIONS.map(()=>({next:0,until:0})):null,
      jumpDelay:0,think:0,specialWait:0,hits:0,lastMove:'',guard:false,proxGuard:false};
    if(!ink)return base;
    return {...base,
      state:'IDLE',stateFrame:0,onMainStage:true,
      damagePct:0,stocks:3,maxStocks:3,respawnTimer:0,
      kbVx:0,kbVy:0,kbSpeed:0,kbDecayX:0,kbDecayY:0,
      hitstun:0,hitstunElapsed:0,balloonLaunch:false,tumble:false,lastLaunchDiag:null,
      fastFalling:false,hitfallBuffered:false,airFrames:0,shortHopReleased:false,
      airDodgeUsed:false,recoveryUsed:false,helpless:false,glide:false,glideTimer:0,glideFallMul:1,tetherCount:0,
      jetFuel:100,jetActive:false,jetLockout:0,
      landLag:0,whiffPenalty:0,
      dashTapDir:0,dashTapTick:-100,walkHoldFrames:0,pivotWindow:0,
      parryRiposteWindow:0,coffeeBuff:0,coffeeAlertBoost:false,coinBuff:0,gambleMode:false,gambleLabel:'',encoreLastBtn:'',
      dodgeType:'',dodgeFrame:0,dodgeLen:0,dodgeInvStart:0,dodgeInvEnd:0,dodgeDir:0,dodgeVx:0,dodgeVy:0,
      multiDodgeAt:0,multiDodgeUntil:0,
      spotDodgeStale:0,spotDodgeStaleTimer:0,
      ledge:null,ledgeTimer:0,ledgeAction:null,ledgeActionFrame:0,ledgeActionLen:0,
      ledgeStartX:0,ledgeStartY:0,ledgeTargetX:0,ledgeTargetY:0,ledgeRegrabCd:0,ledgeGrabCount:0,trumpStun:0,
      comboStep:0,comboRoute:'',
      tickets:0,ticketDamage:0,debrisRecentArcs:[],
      limitMeter:0,limitTimer:0,chargeShot:0,morphBall:0,deepBreathTimer:0,breathRing:0,sniperAim:null,c4Armed:false,
      clipboardFreeze:0,staplerTicks:0,staplerTickTimer:0,staplerFrom:null,
      holdBufferKey:null,holdBufferConsumed:false,
      hurtbox:null,hitboxes:[],ringWarnCd:0,
      prevUp:false,prevLeft:false,prevRight:false,downJustPressed:false
    };
  }
  function direction(f){
    const x=(+f.keys.right - +f.keys.left)*f.dir, y=+f.keys.up - +f.keys.down;
    return 5+x+3*y;
  }
  function sequence(f,wanted,time,span=20){
    let i=wanted.length-1;
    // The longer Yoga motions retain their own input history.
    for(let j=f.history.length-1;j>=0 && i>=0;j--){
      const h=f.history[j];if(time-h.t>span)return false;
      if(i===wanted.length-1&&time-h.t>10)return false;
      if(h.d===wanted[i])i--;
    }
    return i<0;
  }
  function command(f,k,time){
    const p=k[1]==='p',d=direction(f),forward=[3,6,9].includes(d),up=d>=7;
    const qcf=()=>sequence(f,[2,3,6],time)||sequence(f,[2,6],time,11);
    const dp=()=>sequence(f,[6,2,3],time,19);
    let count=0;for(const tap of f.taps)if(time-tap.t<=55&&tap.p===p)count++;
    const rapid=!ink&&count>=4;
    const bf=forward&&time<=f.backUntil,du=up&&time<=f.downUntil;
    switch(f.style){
      case 'ryu': case 'ken':{
        const n=SHOTO_MOTIONS.findIndex((motion,i)=>motion.button===k[1]&&f.motionStates[i].next===3&&time<=f.motionStates[i].until);
        if(n<0)return null;
        for(const state of f.motionStates)state.next=0;
        return SHOTO_MOTIONS[n].name;
      }
      case 'guile': return p&&bf?'sonicboom':!p&&du?'flashkick':null;
      case 'chunli':return !p?(du?'spinningbird':rapid?'lightninglegs':null):null;
      case 'honda':return p?(bf?'headbutt':rapid?'hundredhands':null):null;
      case 'blanka':return p?(bf?'rollingattack':rapid?'electricity':null):null;
      case 'zangief':{
        const dirs=new Set(f.history.filter(h=>time-h.t<=30).map(h=>h.d));
        const spin=dirs.has(6)&&dirs.has(4)&&[1,2,3].some(n=>dirs.has(n))&&[7,8,9].some(n=>dirs.has(n));
        if(p&&spin)return 'piledriver';
        const threePunch=p&&f.keys.lp&&f.keys.mp&&f.keys.hp;
        const touchChord=(k==='mp'||k==='mk')&&f.keys.mp&&f.keys.mk;
        return threePunch||touchChord?'lariat':null;
      }
      case 'dhalsim':return p?(sequence(f,[4,1,2,3,6],time,28)?'yogaflame':qcf()?'yogafire':null):null;
      case 'balrog':return bf?(p?'rush':'rushupper'):null;
      case 'vega':return du&&!p?'walldive':bf&&p?'clawroll':null;
      case 'sagat':return dp()&&p?'tigerupper':qcf()?(p?'tiger':'lowtiger'):null;
      case 'bison':return bf?(p?'crusher':'scissor'):null;
      default:return null;
    }
  }

  // Each row is a four-pixel bitmap. Build colour sheets once for both renderers.
  const FONT={
    A:'699F99',B:'E9E99E',C:'788887',D:'E9999E',E:'F8E88F',F:'F8E888',G:'788B97',H:'999F99',I:'E4444E',J:'711196',
    K:'9ACCA9',L:'88888F',M:'9FF999',N:'9DDBB9',O:'699996',P:'E99E88',Q:'6999A5',R:'E99EA9',S:'78861E',T:'F66666',
    U:'999996',V:'999966',W:'999FF9',X:'996699',Y:'996666',Z:'F1248F',
    0:'699996',1:'264446',2:'69168F',3:'E1611E',4:'99F111',5:'F8E11E',6:'68E996',7:'F11244',8:'696996',9:'699716',
    '.':'000006','!':'666006','-':'000F00',':':'060060','/':'112488',' ':'000000'
  };
  const sheets=new Map();
  function text(g,s,x,y,color='#fff0bf',scale=1,align='left'){
    s=String(s);let atlas=sheets.get(color);
    if(!atlas){
      atlas=document.createElement('canvas');atlas.width=96*5;atlas.height=6;
      const c=atlas.getContext('2d');c.fillStyle=color;
      for(const k in FONT){const bx=(k.charCodeAt(0)-32)*5;for(let j=0;j<6;j++){const bits=parseInt(FONT[k][j],16);for(let i=0;i<4;i++)if(bits&(8>>i))c.fillRect(bx+i,j,1,1);}}
      sheets.set(color,atlas);
    }
    const w=(s.length*5-1)*scale;let dx=Math.round(x-(align==='center'?w/2:align==='right'?w:0));
    for(let i=0;i<s.length;i++,dx+=5*scale){const n=s.charCodeAt(i);if(n>=32&&n<128)g.drawImage(atlas,(n-32)*5,0,4,6,dx,y,4*scale,6*scale);}
  }
  function box(g,x,y,w,h,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function title(g,s,x,y,scale=2,color='#ffda70'){
    text(g,s,x+1,y+2,'#683246',scale,'center');text(g,s,x,y,color,scale,'center');
  }
  // Low-resolution world map shared by the select and travel screens.
  // Points are deliberately coarse at the cabinet's 384-pixel resolution.
  const PINS={nib:[247,29],bored:[62,34],robber:[56,31],neo:[54,34],bolt:[58,38],kuro:[249,28],roller:[52,36],bubba:[66,37],janitor:[140,14],bride:[246,30],ash:[72,30],rocky:[76,32],knight:[146,24],news:[69,32],caveman:[155,44],ryu:[247,29],honda:[247,29],ken:[49,31],guile:[64,33],blanka:[99,64],chunli:[226,36],zangief:[175,20],dhalsim:[204,43],balrog:[50,32],vega:[139,30],sagat:[221,47],bison:[221,47]};
  let mapImage=null;
  function geography(){
    if(mapImage)return mapImage;
    const cv=document.createElement('canvas');cv.width=290;cv.height=89;const c=cv.getContext('2d');
    const land=[
      [[8,16],[22,9],[43,9],[64,6],[77,11],[92,10],[99,16],[85,25],[77,28],[73,36],[62,41],[62,49],[74,53],[69,55],[56,48],[51,40],[44,37],[38,30],[29,29],[26,20],[14,21]],
      [[82,2],[97,1],[104,5],[97,14],[89,16],[83,11]],
      [[72,54],[83,48],[94,51],[100,54],[111,58],[108,67],[99,72],[93,79],[86,86],[80,87],[82,74],[77,66]],
      [[120,23],[129,18],[138,17],[143,12],[148,13],[148,21],[157,17],[159,11],[176,8],[201,8],[212,11],[230,10],[242,14],[258,13],[277,17],[266,22],[254,22],[244,29],[237,28],[236,35],[229,41],[225,45],[219,45],[222,52],[217,51],[211,43],[207,44],[203,51],[197,43],[194,38],[186,37],[183,44],[178,41],[173,34],[163,32],[153,29],[145,33],[138,31],[138,26],[130,29],[125,28]],
      [[141,34],[151,32],[162,35],[168,43],[176,47],[171,50],[164,51],[163,63],[158,70],[152,73],[148,65],[145,55],[137,52],[130,46],[132,39]],
      [[228,64],[239,60],[245,58],[250,63],[257,66],[259,73],[250,78],[239,74],[228,76],[223,71]],
      [[244,30],[249,26],[248,31],[244,34]],[[217,55],[227,54],[231,57],[239,58],[230,59]],[[269,77],[271,71],[274,72],[272,77],[268,81]],[[169,63],[171,57],[173,57],[172,64]]];
    for(const p of land){
      const ymin=Math.min(...p.map(q=>q[1])),ymax=Math.max(...p.map(q=>q[1]));
      for(let y=ymin;y<ymax;y++){
        const hits=[];for(let j=0,k=p.length-1;j<p.length;k=j++){
          const a=p[k],b=p[j],yy=y+.5;
          if((a[1]<=yy&&yy<b[1])||(b[1]<=yy&&yy<a[1]))hits.push(a[0]+(b[0]-a[0])*(yy-a[1])/(b[1]-a[1]));
        }
        hits.sort((a,b)=>a-b);for(let j=0;j<hits.length;j+=2){
          const x=Math.round(hits[j]),r=Math.round(hits[j+1]);
          box(c,x,y+1,r-x+1,1,'#235170');box(c,x,y,r-x,1,(y%7===0)?'#498a8d':'#3d777e');
        }
      }
    }
    mapImage=cv;return cv;
  }
  class WWGame{
    constructor(canvas,callbacks={}){
      canvas.width=W;canvas.height=H;this.g=canvas.getContext('2d',{alpha:false});this.g.imageSmoothingEnabled=false;
      this.ink=ink;this.inputBuffer=ink?INK_BUF:9;
      this.cb=callbacks;this.phase='attract';this.age=0;this.tick=0;this.credits=0;this.rng=0x73199;this.selected=0;this.score=0;this.hi=50000;this.demo=false;
      this.primaryPort=0;this.pressed=new Set();this.p2Pressed=new Set();this.selectP2=false;this.versusMode=false;this.stage=0;this.route=[];this.hero='ryu';this.opponent='sagat';this.round=1;this.wins=[0,0];this.charSketches={};
      this.mode='circuit';this.trainingMode=false;this.stageId=this.opponent;this.stageSelected=0;this.stageMood='clear';
      this.difficulty=ink?(window.WWInkConfig?.get?.('gameplay.difficulty')||'normal'):'normal';
      this.mainStage=null;this.blastZone=null;this.ruleset=null;this.circuitRun=null;this.levelRun=null;this.selectedLevel=0;this.lastLevelResult=null;this.waveBanner=null;this.activeModifier=null;this.stampBonus=null;
      this.activeNodeDifficulty=null;this.windActive=false;this.windDir=1;this.lastGrade=null;
      this.resetMatchStats();
      this.setupRound();
    }
    resetMatchStats(){
      this.matchStats={koCount:[0,0],ringOuts:[0,0],maxCombo:[0,0],parries:[0,0],damageDealt:[0,0],matchFrames:0};
    }
    rand(){this.rng=(Math.imul(this.rng,1664525)+1013904223)>>>0;return this.rng/4294967296;}
    signal(c,meta){if(this.cb.onSound)this.cb.onSound(c,meta);}
    change(phase){this.phase=phase;this.age=0;if(this.cb.onPhase)this.cb.onPhase(phase,this);}
    clear(){
      this.pressed.clear();this.p2Pressed.clear();
      for(const f of this.f){
        f.keys=keyboard();f.buffer.length=0;f.history.length=0;f.taps.length=0;f.jumpDelay=0;f.dropThrough=0;f.dropWanted=-100;f.prevDown=false;
        f.chargeBack=f.chargeDown=0;f.backUntil=f.downUntil=-100;f.charging=false;f.chargeFrames=0;f.chargeRatio=0;f.chargeBtn='';f.chargeDir='';f.holdKey=null;f.holdTicks=0;f.chargeMaxEmitted=false;f.judgeShow=0;
        if(ink){f.holdBufferKey=null;f.holdBufferConsumed=false;f.downJustPressed=false;f.hitfallBuffered=false;}
        if(f.motionStates)for(const state of f.motionStates)state.next=0;
      }
    }
    releaseAll(){this.clear();}
    choose(id){if(this.phase!=='select'||!ROSTER.includes(id))return false;this.selected=ROSTER.indexOf(id);this.signal('select');return true;}
    getCharSketch(id){
      if(window.WWScreen?.getCharSketch)return window.WWScreen.getCharSketch(id);
      return this.charSketches[id]||0;
    }
    setCharSketch(id,idx){
      const v=((Number(idx)||0)%3+3)%3;
      this.charSketches[id]=v;
      if(window.WWScreen?.setCharSketch)window.WWScreen.setCharSketch(id,v);
      else if(window.WWArt?.setCharSketch)window.WWArt.setCharSketch(id,v);
      if(this.cb.onSketch)this.cb.onSketch(id,v);
      return v;
    }
    cycleCharSketch(id,delta=1){return this.setCharSketch(id,this.getCharSketch(id)+delta);}
    setMode(m){
      const next=(m==='versus'||m==='training'||m==='circuit'||m==='levels')?m:'circuit';
      this.mode=next;
      this.trainingMode=(next==='training');
      if(next!=='versus')this.versusMode=false;
      if(next!=='circuit'){this.circuitRun=null;}
      if(next!=='levels'){this.levelRun=null;this.lastLevelResult=null;this.waveBanner=null;}
      if(next!=='circuit'&&next!=='levels'){this.activeModifier=null;this.stampBonus=null;this.activeNodeDifficulty=null;}
      return this.mode;
    }
    chooseStage(id){
      const def=getMainStage(id);
      if(!def)return null;
      this.stageId=def.id;
      const ids=activeStageIds();
      const idx=ids.indexOf(def.id);
      this.stageSelected=idx>=0?idx:Math.max(0,ALL_STAGE_IDS.indexOf(def.id));
      if(ink&&['fight','intro','roundover'].includes(this.phase)){
        this.mainStage=def;
        this.blastZone=def.blastZone?{...def.blastZone}:null;
      }
      this.signal('select');
      return def;
    }
    syncCircuitNode(){
      if(!ink||!this.circuitRun||!window.WWInkProgression?.getNode)return null;
      const node=window.WWInkProgression.getNode(this.circuitRun);
      if(!node||!node.bout)return null;
      this.opponent=node.bout.opponent||this.opponent;
      this.stageId=node.bout.stageId||this.opponent;
      this.stageMood=node.bout.mood||'clear';
      this.activeModifier=window.WWInkProgression.getActiveModifiers?.(this.circuitRun)||null;
      this.stampBonus=window.WWInkProgression.getPlayerStampBonus?.(this.circuitRun)||null;
      this.activeNodeDifficulty=node.bout.difficulty||this.circuitRun.difficulty||null;
      return node;
    }
    startCircuitRun(heroId,difficulty,seed){
      this.setMode('circuit');
      this.demo=false;this.versusMode=false;this.trainingMode=false;
      this.hero=ROSTER.includes(heroId)?heroId:(ROSTER[this.selected]||'ryu');
      this.selected=Math.max(0,ROSTER.indexOf(this.hero));
      this.score=0;this.stage=0;this.lastGrade=null;
      this.resetMatchStats();
      if(ink&&window.WWInkProgression?.createRun){
        const diff=difficulty||window.WWInkConfig?.get?.('gameplay.difficulty')||'normal';
        this.circuitRun=window.WWInkProgression.createRun(this.hero,diff,seed);
        const node=this.syncCircuitNode();
        this.round=1;this.wins=[0,0];this.savedMeter=[0,0];
        if(node&&node.needsBranchChoice){this.change('circuitMap');return this.circuitRun;}
        this.setupRound(true);this.change('versus');this.signal('versus');
        return this.circuitRun;
      }
      this.launchCampaign();
      return null;
    }
    selectCircuitBranch(idx){
      if(!ink||!this.circuitRun||!window.WWInkProgression?.chooseBranch)return false;
      window.WWInkProgression.chooseBranch(this.circuitRun,idx);
      const node=this.syncCircuitNode();
      if(!node)return false;
      if(node.kind==='bonus'){
        this.bonusType=node.bout?.bonusType||'CAR';
        this.startBonus(this.bonusType);
        return true;
      }
      this.round=1;this.wins=[0,0];this.resetMatchStats();
      this.setupRound(true);this.change('versus');this.signal('versus');
      return true;
    }
    selectCircuitStamp(id){
      if(!ink||!this.circuitRun||!window.WWInkProgression?.applyStamp)return false;
      const ok=window.WWInkProgression.applyStamp(this.circuitRun,id);
      if(ok)this.stampBonus=window.WWInkProgression.getPlayerStampBonus?.(this.circuitRun)||null;
      return ok;
    }
    startCircuitBout(){
      if(!ink||!this.circuitRun)return this.nextMatch();
      const node=this.syncCircuitNode();
      if(!node)return this.nextMatch();
      if(node.needsBranchChoice){this.change('circuitMap');return false;}
      if(node.kind==='bonus'){
        this.bonusType=node.bout?.bonusType||'CAR';
        this.startBonus(this.bonusType);
        return true;
      }
      this.round=1;this.wins=[0,0];this.resetMatchStats();
      this.setupRound(true);this.change('versus');this.signal('versus');
      return true;
    }
    launchTraining(heroId,dummyId,stageId,mood){
      this.setMode('training');
      this.demo=false;this.versusMode=false;this.trainingMode=true;
      this.hero=ROSTER.includes(heroId)?heroId:(ROSTER[this.selected]||'ryu');
      const fallbackDummy=this.hero==='bored'?'ryu':'bored';
      this.opponent=(dummyId&&FALLBACK_INK_PHYSICS[dummyId])?dummyId:fallbackDummy;
      this.stageId=stageId||this.stageId||activeStageIds()[0]||'kyoto';
      this.stageMood=VALID_MOODS.includes(mood)?mood:(VALID_MOODS.includes(this.stageMood)?this.stageMood:'clear');
      this.activeModifier=null;this.stampBonus=null;this.circuitRun=null;
      this.round=1;this.wins=[0,0];this.resetMatchStats();
      this.setupRound(true);
      window.WWInkTraining?.init?.(this);
      this.change('fight');
      this.age=40;
      this.signal('fight');
      return true;
    }
    launchVersus(heroId,oppId,stageId,is2P=false,mood){
      this.setMode('versus');
      this.demo=false;this.trainingMode=false;this.versusMode=!!is2P;this.selectP2=false;
      this.hero=ROSTER.includes(heroId)?heroId:(ROSTER[this.selected]||'ryu');
      const defOpp=this.hero==='ken'?'ryu':'ken';
      this.opponent=(oppId&&FALLBACK_INK_PHYSICS[oppId])?oppId:defOpp;
      this.stageId=stageId||this.stageId||activeStageIds()[0]||'kyoto';
      this.stageMood=VALID_MOODS.includes(mood)?mood:(VALID_MOODS.includes(this.stageMood)?this.stageMood:'clear');
      this.activeModifier=null;this.stampBonus=null;this.circuitRun=null;
      this.round=1;this.wins=[0,0];this.resetMatchStats();
      this.setupRound(true);
      this.change('intro');
      this.signal('round');
      return true;
    }
    launchLevel(levelIdOrIdx,heroId,difficulty){
      if(!ink||!window.WWInkLevels?.createLevelRun)return false;
      this.setMode('levels');
      this.demo=false;this.trainingMode=false;this.versusMode=false;this.selectP2=false;
      this.hero=ROSTER.includes(heroId)?heroId:(ROSTER[this.selected]||'ryu');
      this.selected=Math.max(0,ROSTER.indexOf(this.hero));
      const diff=difficulty||this.difficulty||window.WWInkConfig?.get?.('gameplay.difficulty')||'normal';
      this.difficulty=diff;
      const run=window.WWInkLevels.createLevelRun(levelIdOrIdx??this.selectedLevel??0,this.hero,diff);
      this.levelRun=run;
      this.selectedLevel=run.levelIndex||0;
      this.lastLevelResult=null;
      this.score=0;this.lastGrade=null;
      const wave=window.WWInkLevels.getCurrentWave(run);
      this.opponent=wave.id;
      this.stageId=run.stageId||'kyoto';
      this.stageMood=run.mood||'clear';
      this.activeModifier=wave.modifierObj||null;
      this.stampBonus=null;
      this.activeNodeDifficulty=wave.aiDifficulty||diff;
      this.round=1;this.wins=[0,0];this.resetMatchStats();
      this.setupRound(true);
      this.f[0].stocks=run.maxLives;this.f[0].maxStocks=run.maxLives;
      this.f[1].stocks=wave.stocks;this.f[1].maxStocks=wave.stocks;
      this.f[1].isBoss=!!wave.isBoss;this.f[1].bossEnraged=false;
      this.waveBanner={title:'LVL '+run.levelNum+' · '+run.title,sub:'WAVE 1/'+run.totalWaves+' · '+wave.label,isBoss:!!wave.isBoss,frames:105};
      this.change('intro');
      this.signal('round');
      return run;
    }
    retryLevel(){
      if(this.levelRun)return this.launchLevel(this.levelRun.levelId,this.hero,this.levelRun.difficulty||this.difficulty);
      return this.launchLevel(this.selectedLevel||0,this.hero,this.difficulty);
    }
    nextLevel(){
      const levels=window.WWInkLevels?.listLevels?.()||[];
      const curIdx=this.levelRun?this.levelRun.levelIndex:(this.selectedLevel||0);
      const nextIdx=(curIdx+1)%Math.max(1,levels.length);
      this.selectedLevel=nextIdx;
      return this.launchLevel(nextIdx,this.hero,this.levelRun?.difficulty||this.difficulty);
    }
    returnToLevelSelect(){
      this.selectP2=false;this.waveBanner=null;this.clear();this.change('levelSelect');this.signal('select');
    }
    handleLevelStockLoss(loserIdx,edge=''){
      if(!ink||this.mode!=='levels'||!this.levelRun||!window.WWInkLevels)return false;
      const run=this.levelRun;
      const f=this.f[loserIdx];
      const st=this.mainStage;
      f.stocks=Math.max(0,(f.stocks||1)-1);
      if(loserIdx===0){
        run.livesLeft=f.stocks;
        run.stats.livesLost=Math.max(0,run.maxLives-f.stocks);
        if(f.stocks>0){
          this.respawnFighter(f,0,st);
          this.waveBanner={title:f.stocks+(f.stocks===1?' LIFE LEFT!':' LIVES LEFT'),sub:'WAVE '+(run.waveIndex+1)+'/'+run.totalWaves,isBoss:false,frames:72};
          return true;
        }
        window.WWInkLevels.advanceWave(run,{
          won:false,livesLeft:0,
          damageDealt:this.matchStats.damageDealt[0],
          ringOuts:this.matchStats.ringOuts[0],
          parries:this.matchStats.parries[0],
          maxCombo:this.matchStats.maxCombo[0]
        });
        f.hp=-1;f.pendingDamage=0;
        this.finishRound({ringOut:!!edge,winner:1,edge});
        return false;
      }
      // Enemy or Boss lost a stock!
      const curWave=window.WWInkLevels.getCurrentWave(run);
      if(f.stocks>0){
        this.respawnFighter(f,1,st);
        f.isBoss=!!curWave?.isBoss;
        // Boss Phase 2 Enrage on final stock!
        if(curWave&&curWave.isBoss&&f.stocks===1&&!run.waves[run.waveIndex].enraged){
          run.waves[run.waveIndex].enraged=true;
          f.bossEnraged=true;
          f.superMeter=Math.min(100,(f.superMeter||0)+55);
          this.activeNodeDifficulty='master';
          this.waveBanner={title:'BOSS ENRAGED!',sub:curWave.enrageCallout||'FINAL PHASE!!',isBoss:true,frames:96};
          this.signal('super',{x:f.x,f});
        }
        return true;
      }
      // Wave Enemy Defeated! Advance to next enemy or complete level!
      const res=window.WWInkLevels.advanceWave(run,{
        won:true,livesLeft:this.f[0].stocks,
        damageDealt:this.matchStats.damageDealt[0],
        ringOuts:this.matchStats.ringOuts[0],
        parries:this.matchStats.parries[0],
        maxCombo:this.matchStats.maxCombo[0]
      });
      if(res&&(res.event==='next_wave'||res.event==='boss_wave')&&res.wave){
        const p1=this.f[0];
        const healFrac=clamp((res.healPct||45)/100,0.1,0.8);
        p1.damagePct=Math.max(0,Math.round((p1.damagePct||0)*(1-healFrac)));
        p1.hp=Math.min(p1.maxHp,Math.round(p1.hp+p1.maxHp*healFrac));
        p1.trail=p1.hp;p1.pendingDamage=0;
        const midX=st?(st.x1+st.x2)*0.5:192;
        const nextWave=res.wave;
        const nextFoe=fighter(nextWave.id,Math.round(midX+64),-1);
        nextFoe.stocks=nextWave.stocks;nextFoe.maxStocks=nextWave.stocks;
        nextFoe.isBoss=!!nextWave.isBoss;nextFoe.bossEnraged=false;
        this.f[1]=nextFoe;
        this.opponent=nextWave.id;
        this.activeNodeDifficulty=nextWave.aiDifficulty||run.difficulty;
        this.shots=this.shots.filter(p=>p.owner===p1);
        this.clock=99*40;
        this.respawnFighter(nextFoe,1,st);
        nextFoe.respawnTimer=96; // brisk dramatic drop-in between waves!
        this.waveBanner=nextWave.isBoss
          ?{title:'WARNING · BOSS WAVE!',sub:nextWave.label,isBoss:true,frames:115}
          :{title:'WAVE '+nextWave.waveNumber+' / '+nextWave.totalWaves,sub:nextWave.label,isBoss:false,frames:94};
        this.signal(nextWave.isBoss?'super':'round',{x:midX});
        return true;
      }
      // All waves + Boss cleared!
      this.lastLevelResult=res?.summary||window.WWInkLevels.computeLevelResult(run);
      if(this.lastLevelResult?.score){
        this.score+=this.lastLevelResult.score;
        this.hi=Math.max(this.hi,this.score);
      }
      f.hp=-1;f.pendingDamage=0;
      this.finishRound({ringOut:!!edge,winner:0,edge});
      return false;
    }
    rematch(){
      if(ink&&this.mode==='levels')return this.retryLevel();
      this.round=1;this.wins=[0,0];this.resetMatchStats();
      this.setupRound(true);
      if(this.mode==='training'){
        window.WWInkTraining?.init?.(this);
        this.change('fight');
      }else{
        this.change('intro');this.signal('round');
      }
      return true;
    }
    returnToSelect(){
      this.selectP2=false;this.clear();this.change('select');this.signal('select');
    }
    returnToStageSelect(){
      this.selectP2=false;this.clear();this.change('stageSelect');this.signal('select');
    }
    returnToTitle(){
      this.demo=false;this.selectP2=false;this.versusMode=false;this.trainingMode=false;
      this.circuitRun=null;this.levelRun=null;this.lastLevelResult=null;this.waveBanner=null;this.activeModifier=null;this.stampBonus=null;
      this.clear();this.change('attract');
    }
    resetTraining(preset='center'){
      if(!ink)return false;
      const st=this.mainStage||getMainStage(this.stageId||this.opponent);
      this.mainStage=st;
      this.blastZone=st?{...st.blastZone}:null;
      const midX=st?(st.x1+st.x2)*0.5:192;
      const deckY=st?st.y:GROUND;
      const resetPct=window.WWInkTraining?.getState?.()?.options?.resetPctValue||0;
      const p1=fighter(this.hero,Math.round(midX-48),1);
      const p2=fighter(this.opponent,Math.round(midX+48),-1);
      p1.y=deckY;p2.y=deckY;p1.damagePct=0;p2.damagePct=resetPct;
      if(preset==='ledge_left'&&st){
        p1.x=st.x1+52;p1.dir=-1;p2.x=st.x1+16;p2.dir=1;
      }else if(preset==='ledge_right'&&st){
        p1.x=st.x2-52;p1.dir=1;p2.x=st.x2-16;p2.dir=-1;
      }else if(preset==='offstage'&&st){
        p1.x=st.x2-22;p1.dir=1;p2.x=st.x2+46;p2.y=deckY-10;p2.dir=-1;p2.ground=false;p2.onMainStage=false;p2.state='AIR';
      }
      this.f=[p1,p2];
      this.shots=[];this.fx=[];this.freeze=0;this.superFreeze=0;this.clock=99*40;
      this.clear();
      return true;
    }
    saveSnapshot(){
      const cloneF=f=>({
        ...f,
        keys:{...f.keys},
        action:f.action?{...f.action}:null,
        flow:f.flow?{...f.flow}:null,
        chainSeq:f.chainSeq.slice(),
        chainAngles:f.chainAngles.slice(),
        history:f.history.map(h=>({...h})),
        buffer:f.buffer.map(b=>({...b})),
        taps:f.taps.map(t=>({...t})),
        debrisRecentArcs:Array.isArray(f.debrisRecentArcs)?f.debrisRecentArcs.slice():[],
        lastLaunchDiag:f.lastLaunchDiag?{...f.lastLaunchDiag}:null,
        hurtbox:f.hurtbox?{...f.hurtbox}:null,
        hitboxes:Array.isArray(f.hitboxes)?f.hitboxes.map(b=>({...b})):[],
        motionStates:f.motionStates?f.motionStates.map(s=>({...s})):null
      });
      return {
        tick:this.tick,age:this.age,clock:this.clock,freeze:this.freeze,superFreeze:this.superFreeze,
        phase:this.phase,mode:this.mode,stageId:this.stageId,stageMood:this.stageMood,
        f:this.f.map(cloneF),
        shots:this.shots.map(p=>({...p,ownerIdx:p.owner===this.f[0]?0:1,m:p.m?{...p.m}:null})),
        matchStats:{
          koCount:this.matchStats.koCount.slice(),ringOuts:this.matchStats.ringOuts.slice(),
          maxCombo:this.matchStats.maxCombo.slice(),parries:this.matchStats.parries.slice(),
          damageDealt:this.matchStats.damageDealt.slice(),matchFrames:this.matchStats.matchFrames
        }
      };
    }
    loadSnapshot(snap){
      if(!snap||!Array.isArray(snap.f)||snap.f.length<2)return false;
      this.tick=snap.tick??this.tick;
      this.age=snap.age??this.age;
      this.clock=snap.clock??this.clock;
      this.freeze=snap.freeze??0;
      this.superFreeze=snap.superFreeze??0;
      if(snap.stageId)this.stageId=snap.stageId;
      if(snap.stageMood)this.stageMood=snap.stageMood;
      for(let i=0;i<2;i++){
        const s=snap.f[i];
        Object.assign(this.f[i],{
          ...s,
          keys:{...keyboard(),...(s.keys||{})},
          action:s.action?{...s.action}:null,
          flow:s.flow?{...s.flow}:null,
          chainSeq:Array.isArray(s.chainSeq)?s.chainSeq.slice():[],
          chainAngles:Array.isArray(s.chainAngles)?s.chainAngles.slice():[],
          history:Array.isArray(s.history)?s.history.map(h=>({...h})):[],
          buffer:Array.isArray(s.buffer)?s.buffer.map(b=>({...b})):[],
          taps:Array.isArray(s.taps)?s.taps.map(t=>({...t})):[],
          debrisRecentArcs:Array.isArray(s.debrisRecentArcs)?s.debrisRecentArcs.slice():[],
          lastLaunchDiag:s.lastLaunchDiag?{...s.lastLaunchDiag}:null,
          hurtbox:s.hurtbox?{...s.hurtbox}:null,
          hitboxes:Array.isArray(s.hitboxes)?s.hitboxes.map(b=>({...b})):[],
          motionStates:Array.isArray(s.motionStates)?s.motionStates.map(m=>({...m})):null
        });
      }
      this.shots=Array.isArray(snap.shots)?snap.shots.map(p=>({...p,owner:this.f[p.ownerIdx===1?1:0],m:p.m?{...p.m}:null})):[];
      this.fx=[];
      if(snap.matchStats){
        this.matchStats={
          koCount:snap.matchStats.koCount.slice(),ringOuts:snap.matchStats.ringOuts.slice(),
          maxCombo:snap.matchStats.maxCombo.slice(),parries:snap.matchStats.parries.slice(),
          damageDealt:snap.matchStats.damageDealt.slice(),matchFrames:snap.matchStats.matchFrames||0
        };
      }
      return true;
    }
    computeHurtbox(f){
      const y=this.fightHeight(f);
      const h=f.crouch?44:f.ground?68:62;
      return {x:Math.round(f.x-12),y:Math.round(y-h),w:24,h};
    }
    computeHitboxes(f){
      const m=f.action;
      if(!m||f.charging||m.shot||m.arcShot||m.absorbBox||f.frame<m.start||f.frame>=m.start+m.active)return [];
      const ay=this.fightHeight(f);
      let hitTop=ay-56,hitBot=ay-26;
      if(m.level==='low'){hitTop=ay-20;hitBot=ay-2;}
      else if(m.airLift){hitTop=ay-76;hitBot=ay-10;}
      else if(m.groundPound){hitTop=ink?ay-64:ay-44;hitBot=ay+14;}
      else if(m.stance==='air'){
        if(ink&&(m.sideAir||m.angle==='airdive'||m.angle==='airback'||m.angle==='airneutral')){hitTop=ay-58;hitBot=ay-12;}
        else{hitTop=ay-28;hitBot=ay+4;}
      }
      else if(ink&&m.charged){hitTop=ay-68;hitBot=ay-10;}
      else if(m.launch){hitTop=ay-66;hitBot=ay-14;}
      else if(m.stance==='crouch'){hitTop=ay-40;hitBot=ay-20;}
      else if(m.rise){hitTop=ay-74;hitBot=ay-14;}
      else if(m.around||m.hover||m.slide||m.isSuper){hitTop=ay-58;hitBot=ay-10;}
      const range=m.range||44;
      const x=m.around?(f.x-range):(f.dir===1?f.x-4:f.x-range);
      const w=m.around?(range*2):(range+4);
      const kind=m.grab?'grab':(m.meteorSpike||m.charged||m.judgeNine||m.takeANumberRelease)?'sweetspot':'hit';
      return [{x:Math.round(x),y:Math.round(hitTop),w:Math.round(w),h:Math.max(8,Math.round(hitBot-hitTop)),kind}];
    }
    getFrameTelemetry(){
      const st=this.mainStage;
      const ledges=st?[
        {side:'left', x:st.x1,y:st.y,box:{x:st.x1-24,y:st.y-16,w:30,h:34}},
        {side:'right',x:st.x2,y:st.y,box:{x:st.x2-6, y:st.y-16,w:30,h:34}}
      ]:[];
      const stageInfo=st?{x1:st.x1,x2:st.x2,y:st.y,thickness:st.thickness,width:st.width,widthTag:st.widthTag}:null;
      return {
        tick:this.tick,phase:this.phase,mode:this.mode,stageId:this.stageId,stageMood:this.stageMood,
        stage:stageInfo,mainStage:stageInfo,
        blastZone:this.blastZone?{...this.blastZone}:null,
        ledges,
        fighters:this.f.map(f=>{
          const m=f.action;
          const phase=!m?((f.invul>0&&!f.stun)?'intangible':(f.stun>0||f.hitstun>0)?(f.blockStun?'blockstun':'hitstun'):'idle')
            :(f.charging||f.frame<m.start)?'startup':(f.frame<m.start+m.active)?'active':'recovery';
          const hb=this.computeHurtbox(f);
          const hits=this.computeHitboxes(f);
          f.hurtbox=hb;f.hitboxes=hits;
          const frontReach=24,backReach=6;
          const ledgeGrabBox=(!f.ground&&!f.ledge)?{
            x:Math.round(f.dir===1?(f.x-backReach):(f.x-frontReach)),
            y:Math.round(f.y-64),w:frontReach+backReach,h:46
          }:null;
          return {
            id:f.id,x:f.x,y:f.y,vx:f.vx,vy:f.vy,kbVx:f.kbVx||0,kbVy:f.kbVy||0,dir:f.dir,
            ground:f.ground,onMainStage:!!f.onMainStage,state:f.state||'IDLE',stateFrame:f.stateFrame||0,
            damagePct:f.damagePct||0,hp:f.hp,stocks:f.stocks??3,invul:f.invul,
            stun:f.stun,hitstun:f.hitstun||0,blockStun:f.blockStun,
            ledge:f.ledge||null,ledgeTimer:f.ledgeTimer||0,ledgeAction:f.ledgeAction||null,
            helpless:!!f.helpless,glide:!!f.glide,tumble:!!f.tumble,tickets:f.tickets||0,
            jetFuel:Math.round(f.jetFuel??100),jetActive:!!f.jetActive,
            comboStep:f.comboStep||0,comboRoute:f.comboRoute||'',
            actionPhase:phase,
            frameData:m?{id:m.id,moveAnim:m.moveAnim||m.id,start:m.start,active:m.active,recovery:m.recovery,frame:f.frame,damage:m.damage}:null,
            hurtbox:hb,hitboxes:hits,ledgeGrabBox,
            lastLaunchDiag:f.lastLaunchDiag?{...f.lastLaunchDiag}:null
          };
        }),
        shots:this.shots.map(p=>({x:p.x,y:p.y,vx:p.vx??(p.dir*p.speed),vy:p.vy||0,radius:p.radius||16,projKind:p.projKind||p.kind||''}))
      };
    }
    demoMode(){this.demo=true;this.mode='circuit';this.trainingMode=false;this.circuitRun=null;this.credits=1;this.hero='ryu';this.score=0;this.launchCampaign();}
    launchCampaign(){
      this.hero=ROSTER[this.selected];this.score=0;this.stage=0;this.lastGrade=null;
      const pool=ink?INK_SELECT_ORDER.filter(id=>id!==this.hero):CLASSICS.filter(id=>id!==styleOf(this.hero));
      for(let i=pool.length-1;i>0;i--){const j=Math.floor(this.rand()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
      this.route=ink?pool.slice(0,7):pool;
      this.route.push(...BOSSES);
      this.resetMatchStats();
      if(ink&&!this.demo&&this.mode==='circuit'&&window.WWInkProgression?.createRun){
        const diff=window.WWInkConfig?.get?.('gameplay.difficulty')||'normal';
        this.circuitRun=window.WWInkProgression.createRun(this.hero,diff);
        this.syncCircuitNode();
        this.round=1;this.wins=[0,0];this.savedMeter=[0,0];
        this.setupRound(true);this.change('versus');this.signal('versus');
        return;
      }
      this.circuitRun=null;this.activeModifier=null;this.stampBonus=null;this.stageMood='clear';
      this.nextMatch();
    }
    nextMatch(){
      this.opponent=this.route[this.stage];
      if(ink)this.stageId=this.opponent;
      this.round=1;this.wins=[0,0];this.savedMeter=[0,0];
      this.resetMatchStats();
      this.setupRound(true);this.change('versus');this.signal('versus');
    }
    setupRound(freshMatch=false){
      const keepState=this.round>1&&!freshMatch&&Array.isArray(this.f)&&this.f.length===2;
      const meters=keepState?[this.f[0].superMeter||0,this.f[1].superMeter||0]:[0,0];
      const savedTickets=keepState?[this.f[0].tickets||0,this.f[1].tickets||0]:[0,0];
      const savedTicketDmg=keepState?[this.f[0].ticketDamage||0,this.f[1].ticketDamage||0]:[0,0];
      this.platforms=[];
      if(ink){
        const stageKey=this.stageId||this.opponent;
        this.mainStage=getMainStage(stageKey);
        this.blastZone=this.mainStage?{...this.mainStage.blastZone}:null;
        const deckY=this.mainStage?this.mainStage.y:GROUND;
        const midX=this.mainStage?(this.mainStage.x1+this.mainStage.x2)*0.5:192;
        this.f=[fighter(this.hero,Math.round(midX-84),1),fighter(this.opponent,Math.round(midX+84),-1)];
        this.f[0].y=deckY;this.f[1].y=deckY;
        const cfgStocks=window.WWInkConfig?.get?.('gameplay.stockCount')||3;
        const modEff=this.activeModifier?.effect||null;
        const stocks=(modEff&&Number.isFinite(modEff.stocks))?modEff.stocks:cfgStocks;
        for(let i=0;i<2;i++){
          this.f[i].stocks=stocks;this.f[i].maxStocks=stocks;
          this.f[i].tickets=savedTickets[i];this.f[i].ticketDamage=savedTicketDmg[i];
          if(modEff&&modEff.startDamagePct>0){
            this.f[i].damagePct=modEff.startDamagePct;
            this.f[i].hp=Math.max(1,Math.round(this.f[i].maxHp*(modEff.startHpRatio||0.25)));
            this.f[i].trail=this.f[i].hp;
          }
        }
        this.windActive=false;this.windDir=1;
      }else{
        this.mainStage=null;this.blastZone=null;
        this.f=[fighter(this.hero,108,1),fighter(this.opponent,276,-1)];
      }
      this.f[0].superMeter=meters[0];this.f[1].superMeter=meters[1];
      this.shots=[];this.fx=[];this.clock=99*40;this.freeze=0;this.superFreeze=0;this.winner=-1;this.timeOver=false;this.perfect=false;this.pressed.clear();this.p2Pressed.clear();this.firstHit=false;
    }
    pause(){if(this.phase==='paused'||!['versus','intro','fight','bonus','roundover','victory','stageSelect','circuitMap','levelSelect'].includes(this.phase))return;this.oldPhase=this.phase;this.oldAge=this.age;this.clear();this.change('paused');}
    resume(){if(this.phase!=='paused')return;this.change(this.oldPhase);this.age=this.oldAge;this.clear();}
    isCtrlKey(name){
      return DIR.includes(name)||ATTACK.includes(name)||name==='super'||(ink&&(name==='dodge'||name==='special'||name==='guard'));
    }
    key(name,down,port=0){
      if(this.phase==='attract'&&name==='start'&&down&&this.credits)this.primaryPort=port;
      if(port!==this.primaryPort){this.key2(name,down);return;}
      if(this.selectP2&&this.phase==='select'&&name!=='coin'){if(!down)this.pressed.delete(name);return;}
      if(!down){this.pressed.delete(name);if(this.isCtrlKey(name))this.ctrl(this.f[0],name,false);return;}
      if(this.pressed.has(name))return;this.pressed.add(name);
      if(name==='coin'){this.credits=Math.min(99,this.credits+1);this.signal('coin');return;}
      if(name==='pause'){if(this.phase==='paused')this.resume();else this.pause();return;}
      switch(this.phase){
        case 'attract':if(name==='start'&&this.credits){this.credits--;this.demo=false;this.selected=0;this.change('select');this.signal('start');}return;
        case 'select':
          if(DIR.includes(name)){this.selected=selectionMove(this.selected,name);this.signal('select');}
          else if(ATTACK.includes(name)||name==='start'){
            if(ink&&this.mode==='levels'){
              this.hero=ROSTER[this.selected];
              this.change('levelSelect');this.signal('select');
            }else if(ink&&(this.mode==='training'||this.mode==='versus')){
              this.hero=ROSTER[this.selected];
              if(!this.opponent||this.opponent===this.hero||!ROSTER.includes(this.opponent)){
                this.opponent=this.mode==='training'?(this.hero==='bored'?'ryu':'bored'):(this.hero==='ken'?'ryu':'ken');
              }
              const ids=activeStageIds();
              if(!ids.includes(this.stageId)){this.stageId=ids[0];this.stageSelected=0;}
              this.change('stageSelect');this.signal('select');
            }
            else this.launchCampaign();
          }return;
        case 'levelSelect':{
          const lvls=window.WWInkLevels?.listLevels?.()||[];
          const len=Math.max(1,lvls.length);
          if(name==='left'){this.selectedLevel=(this.selectedLevel+len-1)%len;this.signal('select');}
          else if(name==='right'){this.selectedLevel=(this.selectedLevel+1)%len;this.signal('select');}
          else if(name==='up'){this.selectedLevel=(this.selectedLevel+len-4)%len;this.signal('select');}
          else if(name==='down'){this.selectedLevel=(this.selectedLevel+4)%len;this.signal('select');}
          else if(ATTACK.includes(name)||name==='start'){this.launchLevel(this.selectedLevel,this.hero,this.difficulty);}
          return;
        }
        case 'stageSelect':
          if(DIR.includes(name)){
            const ids=activeStageIds(),len=ids.length;
            let idx=Math.max(0,ids.indexOf(this.stageId));
            if(name==='left'||name==='up')idx=(idx+len-1)%len;
            else if(name==='right'||name==='down')idx=(idx+1)%len;
            this.chooseStage(ids[idx]);
          }else if(ATTACK.includes(name)||name==='start'){
            if(this.mode==='training')this.launchTraining(this.hero,this.opponent,this.stageId);
            else this.launchVersus(this.hero,this.opponent,this.stageId,this.versusMode);
          }return;
        case 'circuitMap':
          if(name==='left'||name==='up'){this.circuitBranchCursor=0;this.signal('select');}
          else if(name==='right'||name==='down'){this.circuitBranchCursor=1;this.signal('select');}
          else if(ATTACK.includes(name)||name==='start'){
            const pending=window.WWInkProgression?.getPendingStampChoices?.(this.circuitRun)||[];
            if(pending.length){
              const pick=pending[(this.circuitBranchCursor||0)%pending.length];
              if(pick)this.selectCircuitStamp(pick.id);
              this.signal('select');
            }else{
              this.selectCircuitBranch(this.circuitBranchCursor||0);
            }
          }return;
        case 'versus':if(name==='start'){this.change('intro');this.signal('round');}return;
        case 'continue':if(name==='start'&&this.credits){this.credits--;this.nextMatch();}return;
        case 'ending':if(name==='start'&&this.age>25){this.demo=false;this.change('attract');}return;
        case 'roundover':if(name==='start'&&this.age>25)this.age=115;return;
        case 'victory':if(this.age>=30&&(ATTACK.includes(name)||name==='start'))this.afterMatch();return;
        case 'intro':case 'fight':case 'bonus':
          if(this.isCtrlKey(name))this.ctrl(this.f[0],name,true);
      }
    }
    motionWindow(){return 15;}
    sampleMotion(f,d){
      if(!f.motionStates)return;
      for(let i=0;i<SHOTO_MOTIONS.length;i++){
        const state=f.motionStates[i];
        if(state.next&&this.tick>state.until)state.next=0;
        if(SHOTO_MOTIONS[i].dirs[state.next]===d){
          state.next++;
          state.until=this.tick+this.motionWindow();
        }
      }
    }
    ctrl(f,k,down){
      if(k==='super'){
        if(!down)return;
        if(f.superMeter>=100){
          f.buffer.length=0;
          f.buffer.push({k:'hp',isSuper:true,expire:this.tick+16});
        }
        return;
      }
      if(ink&&(k==='dodge'||k==='guard')){
        if(f.keys.dodge===down&&k==='dodge')return;
        if(f.keys.guard===down&&k==='guard')return;
        f.keys[k]=down;
        if(down){
          f.buffer.push({k:'dodge',pushedAt:this.tick,expire:this.tick+INK_BUF});
          if(f.buffer.length>7)f.buffer.shift();
          f.holdBufferKey='dodge';f.holdBufferConsumed=false;
        }else if(f.holdBufferKey==='dodge'){
          f.holdBufferKey=null;f.holdBufferConsumed=false;
        }
        return;
      }
      if(ink&&k==='special'){
        if(f.keys.special===down)return;
        f.keys.special=down;
        if(down){
          f.buffer.push({k:'special',pushedAt:this.tick,expire:this.tick+INK_BUF});
          if(f.buffer.length>7)f.buffer.shift();
          f.holdBufferKey='special';f.holdBufferConsumed=false;
        }else if(f.holdBufferKey==='special'){
          f.holdBufferKey=null;f.holdBufferConsumed=false;
        }
        return;
      }
      if(f.keys[k]===down)return;
      f.keys[k]=down;
      if(DIR.includes(k)){
        const d=direction(f),last=f.history[f.history.length-1];
        if(!last||last.d!==d){f.history.push({d,t:this.tick});if(f.history.length>24)f.history.shift();}
        this.sampleMotion(f,d);
        if(f.chargeBack>=44&&d!==1&&d!==4&&d!==7){f.backUntil=this.tick+this.motionWindow();f.chargeBack=0;}
        if(f.chargeDown>=44&&d>=4){f.downUntil=this.tick+this.motionWindow();f.chargeDown=0;}
        if(down&&k==='up'){
          f.buffer.push({k:'jump',pushedAt:this.tick,expire:this.tick+6});
          if(ink){f.holdBufferKey='jump';f.holdBufferConsumed=false;}
        }else if(!down&&k==='up'&&ink&&f.holdBufferKey==='jump'){
          f.holdBufferKey=null;f.holdBufferConsumed=false;
        }
        if(ink&&down&&k==='down'){
          f.downJustPressed=true;
          if(this.freeze>0&&!f.ground)f.hitfallBuffered=true;
        }
        if(ink&&down&&(k==='left'||k==='right')){
          const dirSign=k==='right'?1:-1;
          if(f.dashTapDir===dirSign&&this.tick-f.dashTapTick<=12){
            f.dashWanted=dirSign;f.dashWantedUntil=this.tick+4;
          }
          f.dashTapDir=dirSign;f.dashTapTick=this.tick;
        }
        if(down&&f.dizzy)f.dizzy=Math.max(0,f.dizzy-(ink&&f.id==='ken'?4:3));
      }else{
        if(down){f.taps=f.taps.filter(t=>this.tick-t.t<=58);f.taps.push({t:this.tick,p:k[1]==='p'});}
        // Pressing Punch + Kick together when Super Meter is full unleashes the character's Super Special!
        const superChord=down&&f.superMeter>=100&&f.id!=='zangief'&&((k==='mp'&&f.keys.mk)||(k==='mk'&&f.keys.mp));
        if(superChord){
          f.buffer.length=0;
          f.buffer.push({k:'hp',isSuper:true,expire:this.tick+16});
          return;
        }
        if(ink&&!down&&f.holdBufferKey===k){f.holdBufferKey=null;f.holdBufferConsumed=false;}
        // A release can finish a Ryu/Ken motion without starting another ordinary strike.
        if(!down&&!f.motionStates)return;
        const special=command(f,k,this.tick);
        if(!down&&!special)return;
        if(special)f.buffer.length=0;
        if(ink&&down&&f.keys.up){
          const takeoffBase=f.jumpOriginY||GROUND;
          if(f.ground||(f.airJumps>0&&f.y>takeoffBase-28)){f.buffer=f.buffer.filter(it=>it.k!=='jump');f.jumpDelay=0;}
          else f.buffer=f.buffer.filter(it=>!(it.k==='jump'&&it.pushedAt===this.tick));
        }
        f.buffer.push({k,special,pushedAt:this.tick,expire:this.tick+(special?14:(ink?INK_BUF:9))});
        if(f.buffer.length>7)f.buffer.shift();
        if(ink&&down){f.holdBufferKey=k;f.holdBufferConsumed=false;}
        if(f.dizzy)f.dizzy=Math.max(0,f.dizzy-(ink&&f.id==='ken'?5:4));
      }
    }
    swingCue(f,m){
      if(m.swing)return m.swing;
      if(m.pose==='punch'){
        if(f.id==='honda')return 'swing_gun';
        if(f.id==='blanka')return 'swing_alien';
        if(f.id==='ken')return 'swing_bone';
        if(f.id==='bored')return 'swing_bored';
        if(f.id==='robber')return 'swing_sack';
        if(f.id==='dhalsim')return 'swing_robo';
        if(f.id==='nib')return 'swing_chop';
        if(f.id==='guile')return 'swing_guitar';
        if(f.id==='chunli')return 'swing_purse';
        if(f.id==='zangief'||f.id==='caveman')return 'swing_heavy';
        if(f.id==='bubba')return 'swing_shovel';
        if(f.id==='knight')return 'swing_mace';
        if(f.id==='news')return 'swing_paper';
        if(f.id==='priest')return 'swing_wood';
        return m.riseHop?'swing_punch_up':m.level==='high'?'swing_punch_over':m.angle==='fwd'?'swing_punch_heavy':'swing_punch';
      }
      if(f.id==='blanka')return 'swing_tail';
      if(f.id==='ken')return 'swing_bone';
      if(f.id==='bored')return 'swing_bored';
      if(f.id==='robber')return 'swing_sack';
      return m.riseHop?'swing_kick_up':m.level==='high'?'swing_kick_over':m.angle==='fwd'?'swing_kick_heavy':'swing_kick';
    }
    begin(f,m,s=1,inputKey=null){
      if(m.shot&&this.shots.some(p=>p.owner===f&&!p.arc))return false;
      if(!ink&&m.id==='tatsu'){
        m=f.style==='ryu'?{...m,damage:14,multi:16,down:true}:{...m,damage:8,multi:7,down:false};
      }
      if(ink&&m.gamble){
        // HIGH ROLLER ("Casino Jackpot 1-7"): Mr. Game & Watch-style anti-repeat gambling roll (7 = 777 JACKPOT!!)!
        let num=0;
        if(f.nextJudgeNum>=1&&f.nextJudgeNum<=7){
          num=Math.round(f.nextJudgeNum);f.nextJudgeNum=0;
        }else if(m.isSuper||m.gambleHighRoll){
          const pool=[5,6,7,7].filter(n=>n!==f.lastJudgeNum);
          num=pool[Math.floor(this.rand()*pool.length)]||7;
        }else{
          const pool=[1,2,3,4,5,6,7].filter(n=>n!==f.lastJudgeNum);
          num=pool[Math.floor(this.rand()*pool.length)]||4;
        }
        f.judgeNum=num;f.lastJudgeNum=num;f.judgeShow=52;f.gambleMode=true;f.gambleLabel=num===7?'777':String(num);
        const gv=gamblerVerdictOf(num);
        const js=JUDGE_TABLE[num===7?9:num]||JUDGE_TABLE[4];
        m={...m,judgeNum:num,gamble:true,gambleNum:num,judgeNine:!!gv.judgeNine,judgeSpec:js,judgeVerdict:gv,
          damage:m.isSuper?Math.max(m.damage,gv.damage):gv.damage,
          bkb:gv.bkb||40,kbg:gv.kbg||70,launchAngle:gv.angle||44,
          hitstop:m.isSuper?(gv.judgeNine?12:Math.max(m.hitstop||10,gv.hitstop)):gv.hitstop,
          down:m.down||!!gv.down||!!gv.forcedTrip,
          stealMeter:(m.stealMeter||0)+(gv.stealMeter||0),
          knockVx:gv.knockVx||m.knockVx||0,knockVy:gv.knockVy||m.knockVy||0,
          sfx:gv.sfx||m.sfx};
        window.WWScreen?.onEvent?.('judge',{f,side:f===this.f[0]?0:1,num,label:gv.label||String(num),name:gv.name,effect:gv.effect,judgeNine:!!m.judgeNine,gamble:true,isSuper:!!m.isSuper});
      }
      if(ink&&m.coinFlip){
        // THE BOLT-MAN ("Call it."): 50/50 silver quarter toss — HEADS primes +25% KB bolt; TAILS grants +18 Super Meter!
        const heads=this.rand()<0.5;
        if(heads){f.coinBuff=180;}
        else {f.superMeter=Math.min(100,f.superMeter+18);}
        window.WWScreen?.onEvent?.('callout',{text:heads?'CALL IT: HEADS! (+KB)':'CALL IT: TAILS! (+METER)',side:f===this.f[0]?0:1});
      }
      if(ink&&m.judge){
        f.gambleMode=false;f.gambleLabel='';
        let num=0;
        if(f.nextJudgeNum>=1&&f.nextJudgeNum<=9){
          num=Math.round(f.nextJudgeNum);f.nextJudgeNum=0;
        }else if(m.isSuper||m.judgeHighRoll){
          const pool=[6,7,8,9,9].filter(n=>n!==f.lastJudgeNum);
          num=pool[Math.floor(this.rand()*pool.length)]||9;
        }else{
          // Exact anti-repeat RNG: uniform {1..9} \ {lastJudgeNum} (12.5% each!)
          const pool=[1,2,3,4,5,6,7,8,9].filter(n=>n!==f.lastJudgeNum);
          num=pool[Math.floor(this.rand()*pool.length)]||4;
        }
        f.judgeNum=num;f.lastJudgeNum=num;f.judgeShow=48;
        const jv=judgeVerdictOf(num);
        const js=JUDGE_TABLE[num]||JUDGE_TABLE[4];
        m={...m,judgeNum:num,judgeNine:!!(jv.judgeNine||js.judgeNine),judgeSpec:js,judgeVerdict:jv,
          damage:m.isSuper?Math.max(m.damage,jv.damage):jv.damage,
          bkb:jv.bkb||40,kbg:jv.kbg||68,launchAngle:jv.angle||45,
          hitstop:m.isSuper?((jv.judgeNine||js.judgeNine)?12:Math.max(m.hitstop||10,jv.hitstop)):jv.hitstop,
          down:m.down||!!jv.down||!!jv.forcedTrip||!!js.down,
          knockVx:jv.knockVx||js.knockVx||m.knockVx||0,knockVy:jv.knockVy||js.knockVy||m.knockVy||0,
          sfx:jv.sfx||(js.judgeNine?'judge_nine':m.sfx)};
        window.WWScreen?.onEvent?.('judge',{f,side:f===this.f[0]?0:1,num,name:jv.name,effect:jv.effect,judgeNine:!!m.judgeNine,isSuper:!!m.isSuper});
      }
      if(m.isSuper){
        f.superMeter=0;
        this.superFreeze=ink?8:18;
      }
      if(ink&&m.isRecovery){
        f.recoveryUsed=true;
        f.airJumps=0;
        f.glide=false;
        f.glideTimer=0;
        f.fastFalling=false;
        const side=f===this.f[0]?0:1;
        window.WWScreen?.onEvent?.('upRecovery',{f,id:f.id,moveAnim:m.moveAnim,name:m.recoverySpec?.name||'',x:f.x,y:f.y,side});
        this.signal('upRecovery',{x:f.x,f,m,side});
      }
      if(ink&&m.takeANumberRelease){
        f.tickets=0;f.ticketDamage=0;
        const side=f===this.f[0]?0:1;
        window.WWScreen?.onEvent?.('takeANumberRelease',{f,damage:m.damage,x:f.x+f.dir*38,y:f.y-36,side});
        this.signal('takeANumberRelease',{x:f.x,f,m,side});
      }
      f.action=m;f.frame=0;f.hitAt=-100;f.hitCount=0;f.swingPlayed=false;f.affected=false;f.affectedBlocked=false;f.dropWanted=-100;f.blockCounted=false;f.lastMove=m.id;f.power=s;f.guard=false;f.proxGuard=false;
      f.charging=false;f.chargeFrames=0;f.chargeRatio=0;f.chargeBtn='';f.chargeDir='';f.chargeMaxEmitted=false;
      if(ink){
        f.state=m.ledgeGetup?'LEDGE_ACTION':'ATTACK';f.stateFrame=0;f.whiffPenalty=0;f.tumble=false;
        if(inputKey&&f.holdBufferKey===inputKey)f.holdBufferConsumed=true;
        if(m.comboStep)f.comboStep=m.comboStep;
        if(f.id==='guile'&&(m.pose==='punch'||m.pose==='kick'))f.encoreLastBtn=m.pose==='kick'?'k':'p';
        // Cancel respawn invul early on first attack
        if(f.respawnTimer>0){f.respawnTimer=0;f.invul=0;}
      }
      if(ink&&m.normal&&f.ground&&m.stance!=='air'&&CHARGEABLE_ANGLES.has(m.angle)&&!m.contextual&&inputKey&&f.keys[inputKey]){
        f.holdKey=inputKey;f.holdTicks=1;
      }else{
        f.holdKey=null;f.holdTicks=0;
      }
      f.throwDir=m.grab&&(+f.keys.right-+f.keys.left)===-f.dir?-f.dir:f.dir;
      if(!m.normal)f.jumpDelay=0;
      if(m.normal&&f.ground&&f.chainSeq.length>=1&&m.angle!=='downback'){
        const st=styleSpecOf(f);
        f.carry=f.dir*(st?st.chainCarry:2.3);
      }
      if(m.invul)f.invul=m.invul;
      if(ink&&m.meteorSpike&&!f.ground&&!f.airLiftUsed&&!f.recoveryUsed){
        const stM=this.mainStage;
        const overStage=!stM||(f.x>=stM.x1-8&&f.x<=stM.x2+8);
        f.airLiftUsed=true;
        if(overStage)f.vy=Math.min(f.vy,-2.8);
      }
      const voice={hadoken:'hadouken',shoryuken:'shoryuken',sonicboom:'sonic',yogafire:'yoga',yogaflame:'yoga',tiger:'tiger',lowtiger:'tiger'}[m.id];
      if(m.isSuper)window.WWScreen?.onEvent?.('super',{f,m,side:f===this.f[0]?0:1});
      else if(!m.normal&&!m.isRecovery&&!m.ledgeGetup)window.WWScreen?.onEvent?.('special',{f,m,side:f===this.f[0]?0:1});
      if(ink){
        const meta={x:f.x,f,m,side:f===this.f[0]?0:1};
        if(m.isSuper)this.signal('super_'+f.id,meta);
        else if(m.isRecovery||m.takeANumberRelease){/* already signaled */}
        else if(m.normal){
          // Defer normal swing whoosh to frame m.start-1 so audio locks tightly onto limb extension!
          if(m.start<=1){f.swingPlayed=true;this.signal(this.swingCue(f,m),meta);}
        }else this.signal(voice||(m.shot?'charge':m.grab?'throw':'special'),meta);
      }else{
        this.signal(m.isSuper?'super':voice||(m.shot?'charge':m.normal?'swing':m.grab?'throw':'special'));
      }
      return true;
    }
    ai(f,other){
      if(ink&&this.mode==='training')return;
      if(f.specialWait>0)f.specialWait--;
      // Delegate to modular human-like 4-tier WWInkAI when loaded (preserving f.think > 0 freeze hook for unit tests!)
      if(ink&&!this.demo&&window.WWInkAI?.think){
        if(f.think>0){f.think--;return;}
        const desiredDiff=this.activeNodeDifficulty||this.difficulty||window.WWInkConfig?.get?.('gameplay.difficulty')||'normal';
        if(f._aiBrain&&f._aiBrain.difficulty!==desiredDiff){
          f._aiBrain.difficulty=desiredDiff;
        }
        window.WWInkAI.think(this,f,other);
        return;
      }
      if(--f.think>0)return;
      // Edge-aware fallback Ink AI (when WWInkAI is not loaded in standalone Node tests OR in demoMode)
      if(ink){
        const st=this.mainStage;
        const midX=st?(st.x1+st.x2)*0.5:192;
        if(st&&f.ledge){
          f.keys.left=f.keys.right=f.keys.up=f.keys.down=false;
          if(f.ledgeTimer>=LEDGE_CATCH_LOCK){
            const toward=f.ledge==='left'?'right':'left';
            f.keys[toward]=true;
          }
          f.think=4;return;
        }
        if(st&&!f.ground&&(f.x<st.x1-4||f.x>st.x2+4)){
          const targetX=f.x<midX?st.x1:st.x2;
          const toward=targetX>=f.x?'right':'left';
          f.keys.left=f.keys.right=f.keys.down=f.keys.up=false;
          f.keys[toward]=true;
          if(f.y>st.y+10&&f.airJumps>0&&!f.action&&!f.helpless){
            f.keys.up=true;f.buffer.push({k:'jump',pushedAt:this.tick,expire:this.tick+6});
          }else if(f.airJumps<=0&&!f.recoveryUsed&&!f.helpless&&!f.action&&(f.y>st.y-4||Math.abs(targetX-f.x)>28)){
            f.keys.up=true;f.buffer.push({k:'mk',isRecovery:true,pushedAt:this.tick,expire:this.tick+8});
          }
          f.think=3;return;
        }
        const clampEdge=()=>{
          if(st&&f.ground){
            if(f.x<=st.x1+16)f.keys.left=false;
            if(f.x>=st.x2-16)f.keys.right=false;
          }
        };
        if(!this.demo){
          const lvl=Math.min(1,.08+this.stage/11);
          f.think=Math.round(16+this.rand()*11-lvl*11);
          const gap=f.seenGap,attack=f.seenAttack,incoming=f.seenShot;
          f.seenGap=Math.abs(f.x-other.x);
          f.seenAttack=other.action?.level||'';
          f.seenShot=this.shots.some(p=>p.owner!==f&&Math.abs(p.x-f.x)<125);
          if(gap===undefined)return;
          const r=this.rand();
          const back=f.dir===1?'left':'right',front=f.dir===1?'right':'left';
          f.keys.left=f.keys.right=f.keys.down=f.keys.up=false;
          const dy=other.y-f.y;
          const toward=other.x>f.x?'right':'left';
          if(!f.ground){
            if(Math.abs(other.x-f.x)>14)f.keys[toward]=true;
            if(!f.action&&Math.abs(other.x-f.x)<52){
              if(dy>10&&f.vy>=0&&r<.35+lvl*.35){f.keys.down=true;f.buffer.push({k:r<.5?'mp':'mk',expire:this.tick+6});return;}
              if(Math.abs(dy)<38&&r<.45+lvl*.25){f.buffer.push({k:r<.5?'mp':'mk',expire:this.tick+6});return;}
            }
            return;
          }
          if(other.stun>3&&!other.blockStun&&gap<58&&Math.abs(dy)<36&&r<.38+lvl*.45){
            if(f.superMeter>=100&&r<.35){f.buffer.push({k:'hp',isSuper:true,expire:this.tick+10});return;}
            const follow=f.chainSeq.length===1?'mk':f.chainSeq.length===2?(r<.5?'mp':'mk'):'mp';
            if(r<.32)f.keys[front]=true;
            f.buffer.push({k:follow,expire:this.tick+INK_BUF});clampEdge();return;
          }
          if(!other.ground&&gap<62&&f.ground&&!f.action&&r<.18+lvl*.42){
            const kickAA=['ryu','honda','blanka','guile','ken','dhalsim','nib','bored','robber'].includes(f.id)&&r<.55;
            f.keys.up=true;f.buffer.push({k:kickAA?'mk':'mp',expire:this.tick+6});clampEdge();return;
          }
          if(attack&&gap<72&&Math.abs(dy)<44&&!f.guardBroken&&r<.18+lvl*.36){
            f.keys[back]=true;f.keys.down=attack==='low'||r<.45;clampEdge();return;
          }
          if(incoming&&r<.24+lvl*.42){
            if(r<.38){f.keys[front]=true;f.buffer.push({k:'jump',pushedAt:this.tick,expire:this.tick+6});}
            else{f.keys[back]=true;f.keys.down=true;}
            clampEdge();return;
          }
          if(f.specialWait===0&&!f.action&&!f.stun&&f.ground&&Math.abs(dy)<34&&r<.06+lvl*.20){
            if(f.superMeter>=100&&r<.40){f.buffer.push({k:'hp',isSuper:true,expire:this.tick+10});f.specialWait=110;return;}
            const pool=INK_SKILLS[f.style].filter(id=>spOf(id).grab?gap<52:spOf(id).shot?gap>76:true);
            if(pool.length){const id=pool[Math.floor(this.rand()*pool.length)];f.buffer.push({k:'mp',special:id,expire:this.tick+7});f.specialWait=Math.round(120-65*lvl);return;}
          }
          if(gap>56){
            if(gap>72&&gap<140&&f.ground&&!f.action&&INK_MOVES[f.id]?.['p:down']?.arcShot&&!this.shots.some(p=>p.owner===f&&p.arc)&&r<.22+lvl*.16){
              f.keys.down=true;f.buffer.push({k:'mp',expire:this.tick+7});return;
            }
            f.keys[front]=true;clampEdge();
            if(gap<135&&gap>72&&r>.86-lvl*.14)f.buffer.push({k:'jump',pushedAt:this.tick,expire:this.tick+6});
            if(gap>72)return;
          }else if(r<.14){f.keys[back]=true;clampEdge();return;}
          if(other.guard&&r<.24+lvl*.28){f.keys[back]=true;f.buffer.push({k:r<.24?'mp':'mk',expire:this.tick+7});clampEdge();return;}
          if(r<.22){f.keys.down=true;f.keys[front]=true;}
          else if(r<.42){f.keys[front]=true;}
          else if(r<.58){f.keys.down=true;}
          clampEdge();
          f.buffer.push({k:r<.55?'mp':'mk',expire:this.tick+7});
          return;
        }
      }
      const level=Math.min(1,this.stage/10);
      f.think=Math.round(19+this.rand()*14-level*17);
      // Commit to the last observed position and attack, so the CPU cannot guard
      // on the same frame as an input or track a newly launched projectile.
      const gap=f.seenGap, attack=f.seenAttack, incoming=f.seenShot;
      f.seenGap=Math.abs(f.x-other.x);
      f.seenAttack=other.action?.level||'';
      f.seenShot=this.shots.some(p=>p.owner!==f&&Math.abs(p.x-f.x)<120);
      if(gap===undefined)return;
      const r=this.rand();
      const back=f.dir===1?'left':'right',front=f.dir===1?'right':'left';
      f.keys.left=f.keys.right=f.keys.down=false;
      const demoEdge=()=>{if(ink&&this.mainStage&&f.ground){if(f.x<=this.mainStage.x1+16)f.keys.left=false;if(f.x>=this.mainStage.x2-16)f.keys.right=false;}};
      if(attack&&gap<68&&r<.20+level*.34){f.keys[back]=true;f.keys.down=attack==='low';demoEdge();return;}
      if(incoming&&r<.28+level*.40){if(r<.3){f.keys[front]=true;f.buffer.push({k:'jump',expire:this.tick+5});}else f.keys[back]=true;demoEdge();return;}
      // Early opponents hesitate within reach and leave room after exchanges.
      if(gap<78&&this.rand()<.52-.42*level)return;
      if(f.specialWait===0&&!f.action&&!f.stun&&f.ground&&r<.045+level*.17){
        if(f.superMeter>=100&&level>.35&&r<.08+level*.10){
          f.buffer.push({k:'hp',isSuper:true,expire:this.tick+8});f.specialWait=120;return;
        }
        const pool=SKILLS[f.style].filter(id=>SP[id].grab?gap<48:SP[id].shot?gap>72:true);
        if(pool.length){const id=pool[Math.floor(this.rand()*pool.length)];f.buffer.push({k:'mp',special:id,expire:this.tick+6});f.specialWait=Math.round(145-80*level);return;}
      }
      if(gap>53){
        f.keys[front]=true;demoEdge();
        if(gap<135&&gap>70&&r>.94-level*.14)f.buffer.push({k:'jump',expire:this.tick+6});
        if(gap>67)return;
      }else if(r<.13){f.keys[back]=true;demoEdge();return;}
      if(gap<36&&r>.8)f.keys[front]=true;
      f.keys.down=f.ground&&r>.44&&r<.67;
      demoEdge();
      f.buffer.push({k:ATTACK[Math.floor(this.rand()*6)],expire:this.tick+6});
    }
    checkStageEdge(f){
      if(!ink||!this.mainStage||!f.ground)return;
      if(f.state==='ROLL'||f.state==='LEDGE_ACTION')return;
      const st=this.mainStage;
      const offEdge=f.x<st.x1-6||f.x>st.x2+6;
      const offDist=f.x<st.x1?(st.x1-f.x):(f.x>st.x2?(f.x-st.x2):0);
      // FATHER INK (priest) ACTIVE MIRACLE AIR-WALK (works seamlessly BOTH high over stage AND offstage past cliffs!)
      if(f.id==='priest'&&f.airWalking){
        const bz=this.blastZone;
        const inBounds=bz?(f.x>bz.left+16&&f.x<bz.right-16&&f.y>bz.top+16&&f.y<bz.bottom-16):true;
        // Walking back over solid deck at deck level -> smoothly transition onto solid stage!
        if(!offEdge&&f.y>=st.y-4&&!f.keys.down){
          f.airWalking=false;f.onMainStage=true;f.airWalkY=st.y;f.y=st.y;
          return;
        }
        const blocked=!!(f.knock||f.hitstun||(f.stun&&!f.blockStun)||f.keys.down);
        if(!blocked&&inBounds&&offDist<=230&&(f.airWalkCooldown||0)<=0&&(f.airWalkTime??PRIEST_AIRWALK_MAX)>0){
          const walkY=Number.isFinite(f.airWalkY)?f.airWalkY:st.y;
          f.ground=true;f.onMainStage=false;f.y=walkY;f.airWalkY=walkY;f.vy=0;
          if(f.airWalkTick!==this.tick){
            f.airWalkTick=this.tick;
            f.airWalkTime=Math.max(0,(f.airWalkTime??PRIEST_AIRWALK_MAX)-1);
            f.airWalkFrames=PRIEST_AIRWALK_MAX-f.airWalkTime;
            if(f.airWalkFrames%10===1)window.WWScreen?.onEvent?.('airWalkStep',{f,x:f.x,y:f.y,side:f===this.f[0]?0:1});
            if(f.airWalkTime<=0){
              // Full 3.0s (180f) exhausted -> drop cleanly into air and start strict 3.0s (180f) reset cooldown!
              f.airWalking=false;f.airWalkCooldown=PRIEST_AIRWALK_RESET;
              f.ground=false;f.onMainStage=false;f.onPlatform=null;f.crouch=false;f.guard=false;f.proxGuard=false;
              f.state='AIR';f.stateFrame=0;f.vy=Math.max(f.vy,0.5);
            }
          }
          return;
        }
        if((f.airWalkTime??PRIEST_AIRWALK_MAX)<=0&&(f.airWalkCooldown||0)<=0)f.airWalkCooldown=PRIEST_AIRWALK_RESET;
        if(f.keys.down)f.airWalkDropLock=18;
        f.airWalking=false;
        f.ground=false;f.onMainStage=false;f.onPlatform=null;f.crouch=false;f.guard=false;f.proxGuard=false;
        f.state='AIR';f.stateFrame=0;f.vy=Math.max(f.vy,0.5);
        return;
      }
      if(offEdge){
        // FATHER INK (priest) CLIFF-EDGE WALK — seamlessly strides right off either cliff onto thin air!
        if(f.id==='priest'&&!f.knock&&!f.hitstun&&!f.stun&&!f.keys.down){
          if(offDist<=230&&(f.airWalkCooldown||0)<=0&&(f.airWalkTime??PRIEST_AIRWALK_MAX)>0){
            f.ground=true;f.onMainStage=false;f.y=st.y;f.airWalkY=st.y;f.vy=0;
            f.airWalking=true;
            if(f.airWalkTick!==this.tick){
              f.airWalkTick=this.tick;
              f.airWalkTime=Math.max(0,(f.airWalkTime??PRIEST_AIRWALK_MAX)-1);
              f.airWalkFrames=PRIEST_AIRWALK_MAX-f.airWalkTime;
              if(f.airWalkFrames%10===1)window.WWScreen?.onEvent?.('airWalkStep',{f,x:f.x,y:f.y,side:f===this.f[0]?0:1});
              if(f.airWalkTime<=0){
                f.airWalking=false;f.airWalkCooldown=PRIEST_AIRWALK_RESET;
                f.ground=false;f.onMainStage=false;f.onPlatform=null;f.crouch=false;f.guard=false;f.proxGuard=false;
                f.state='AIR';f.stateFrame=0;f.vy=Math.max(f.vy,0.5);
              }
            }
            return;
          }
        }
        f.airWalking=false;
        f.ground=false;f.onMainStage=false;f.onPlatform=null;f.crouch=false;f.guard=false;f.proxGuard=false;
        f.state='AIR';f.stateFrame=0;f.vy=Math.max(f.vy,0.5);
      }
    }
    resolveStageBodyCollision(f,prevX,prevY,st,P){
      const halfW=12,bodyH=60;
      const deckTop=st.y,deckBot=st.y+Math.max(st.thickness||48,72),sL=st.x1,sR=st.x2;
      // A. Top Deck Landing (swept segment test)
      if(f.vy>=0&&prevY<=deckTop+2&&f.y>=deckTop&&f.x>=sL-6&&f.x<=sR+6){
        if(f.groundBouncePending){
          f.groundBouncePending=false;f.ground=false;f.onMainStage=false;f.y=deckTop-2;f.vy=-5.9;f.vx*=0.45;
          f.kbVx*=0.45;f.kbVy=0;f.juggle=34;f.juggleHits=0;f.knock=0;f.knockAir=false;f.tumble=false;f.hitstun=0;
          this.freeze=Math.max(this.freeze,4);
          window.WWScreen?.onEvent?.('groundBounce',{f,x:f.x,side:f===this.f[0]?1:0});
          this.signal('groundBounce',{x:f.x,f});
          return 'BOUNCED';
        }
        const m=f.action;
        const wasGroundPound=!!(m&&m.groundPound);
        const wasAirDodge=f.state==='AIR_DODGE';
        const airDodgeLag=f.dodgeType==='air_dir'?16:10;
        f.y=deckTop;f.vy=0;f.vx=0;f.kbVx=0;f.kbVy=0;
        f.ground=true;f.onMainStage=true;f.onPlatform=null;
        f.helpless=false;f.glide=false;f.glideTimer=0;f.recoveryUsed=false;f.tetherCount=0;f.jetActive=false;f.airWalking=false;f.airWalkDropLock=0;
        f.airJumps=f.maxAirJumps||1;f.airDodgeUsed=false;f.ledgeGrabCount=0;
        f.airFrames=0;f.fastFalling=false;f.hitfallBuffered=false;f.airLiftUsed=false;
        if(wasGroundPound){
          window.WWScreen?.onEvent?.('groundPoundLand',{f,x:f.x,side:f===this.f[0]?0:1});
          this.signal('groundPound',{x:f.x,f,m});
          const other=f===this.f[0]?this.f[1]:this.f[0];
          if(!f.affected&&other.ground&&!other.invul&&!other.knock&&Math.abs(other.x-f.x)<=56){
            const waveM={...m,id:'groundpound_wave',damage:Math.max(6,Math.round(m.damage*.7)),launch:true,groundPound:false,level:'low'};
            this.hit({a:f,b:other,m:waveM,x:other.x,y:deckTop-10,dir:other.x>=f.x?1:-1});
          }
        }else{
          window.WWScreen?.onEvent?.(f.knockAir||f.tumble?'thud':'land',f);
          this.signal(f.knockAir||f.tumble?'body_fall':'land',{x:f.x,f});
        }
        if(f.knockAir||f.tumble){f.knockAir=false;f.tumble=false;f.hitstun=0;f.balloonLaunch=false;f.knock=Math.max(f.knock,18);}
        else if(f.hitstun>0){f.hitstun=0;f.balloonLaunch=false;if(!f.juggle)f.stun=Math.min(f.stun,6);}
        if(f.juggle){f.juggle=0;f.juggleHits=0;f.hitstun=0;f.balloonLaunch=false;f.knock=Math.max(f.knock,14);}
        if(wasAirDodge){
          f.dodgeType='';f.dodgeFrame=0;f.dodgeLen=0;
          f.landLag=Math.max(4,airDodgeLag+(P.airLagDelta||0));
          f.state='LAND_LAG';f.stateFrame=0;
        }else if(m&&(m.stance==='air'||m.id==='rollbounce'||m.isRecovery)){
          const lag=m.landLag?Math.max(4,m.landLag+(P.airLagDelta||0)):0;
          f.action=null;
          if(lag>0){f.landLag=lag;f.state='LAND_LAG';f.stateFrame=0;}
          else{f.state='IDLE';f.stateFrame=0;}
        }else if(!f.action&&!f.knock&&!f.stun){
          f.state='IDLE';f.stateFrame=0;
        }
        return 'LANDED';
      }
      // B. Solid Deck Side Walls & Underside Ceiling (ZERO clipping through island belly!)
      const fLeft=f.x-halfW,fRight=f.x+halfW,fTop=f.y-bodyH,fBot=f.y;
      const overlapsX=fRight>sL&&fLeft<sR;
      const overlapsY=fBot>deckTop+2&&fTop<deckBot;
      if(overlapsX&&overlapsY){
        if(prevX+halfW<=sL+3){
          f.x=sL-halfW;
          if(f.vx>0)f.vx=0;
          if(f.kbVx>0)f.kbVx=-f.kbVx*0.55;
          return 'WALL_LEFT';
        }
        if(prevX-halfW>=sR-3){
          f.x=sR+halfW;
          if(f.vx<0)f.vx=0;
          if(f.kbVx<0)f.kbVx=-f.kbVx*0.55;
          return 'WALL_RIGHT';
        }
        if(prevY-bodyH>=deckBot-6){
          f.y=deckBot+bodyH;
          f.vy=Math.max(0.6,-f.vy*0.25);
          if(f.kbVy<0)f.kbVy=Math.abs(f.kbVy)*0.45;
          return 'CEILING_BONK';
        }
        // Fallback minimum penetration push-out so fighter can never remain inside solid body
        const dL=Math.abs(fRight-sL),dR=Math.abs(sR-fLeft),dB=Math.abs(deckBot-fTop);
        if(dB<=dL&&dB<=dR){f.y=deckBot+bodyH;f.vy=Math.max(0.6,f.vy);return 'CEILING_BONK';}
        if(dL<=dR){f.x=sL-halfW;if(f.vx>0)f.vx=0;return 'WALL_LEFT';}
        f.x=sR+halfW;if(f.vx<0)f.vx=0;return 'WALL_RIGHT';
      }
      return 'NONE';
    }
    snapToLedge(f,other,L,st){
      // STRICT 1-Fighter-Per-Ledge Occupancy: if opponent is ALREADY hanging on (or climbing from) this ledge, it is OCCUPIED — NEVER allow instant infinite swapping!
      if(other&&other.ledge===L.side&&(other.state==='LEDGE_HANG'||other.state==='LEDGE_ACTION')){
        return false;
      }
      // Capture incoming airborne position & momentum for a buttery-smooth swing-in transition (ZERO 1-frame teleport snap!)
      const startX=clamp(f.x,L.x-L.faceReq*56,L.x+L.faceReq*10);
      const startY=clamp(f.y,L.y+8,L.y+112);
      const targetX=L.x-L.faceReq*12;
      const targetY=L.y+88;
      f.ledgeCatchFromX=startX;f.ledgeCatchFromY=startY;
      f.ledgeCatchTargetX=targetX;f.ledgeCatchTargetY=targetY;
      f.ledgeCatchVx=clamp(f.vx||0,-6,6);f.ledgeCatchVy=clamp(f.vy||0,-6,6);
      const catchDist=Math.hypot(targetX-startX,targetY-startY);
      f.ledgeCatchDur=clamp(Math.round(7+catchDist*0.09),8,14);

      f.state='LEDGE_HANG';f.stateFrame=0;f.ledge=L.side;f.ledgeAction=null;f.ledgeActionFrame=0;f.ledgeActionLen=0;
      f.dir=L.faceReq;f.x=startX;f.y=startY;
      f.vx=0;f.vy=0;f.kbVx=0;f.kbVy=0;f.carry=0;
      f.ground=false;f.onMainStage=false;f.action=null;f.dodgeType='';f.dodgeFrame=0;f.dodgeLen=0;
      f.helpless=false;f.glide=false;f.glideTimer=0;f.recoveryUsed=false;f.jetActive=false;
      f.airJumps=f.maxAirJumps||1;f.airDodgeUsed=false;f.fastFalling=false;f.tumble=false;f.hitstun=0;f.knock=0;f.knockAir=false;
      // Ledge Intangibility Deterioration (LID — generous invul covering deliberate cliff-hang beat!)
      if(f.ledgeGrabCount===0){
        const airBonus=(Math.min(f.airFrames||0,240)/240)*24;
        const pctPenalty=(Math.min(f.damagePct||0,120)/120)*14;
        f.invul=Math.round(clamp(36+airBonus-pctPenalty,34,56));
      }else{
        f.invul=0;
      }
      f.ledgeGrabCount++;f.ledgeTimer=0;f.ledgeGrabTick=this.tick;
      window.WWScreen?.onEvent?.('ledgeGrab',{f,side:L.side,invul:f.invul,x:L.x,y:L.y,fighterSide:f===this.f[0]?0:1});
      this.signal('ledgeGrab',{x:L.x,f});
      return true;
    }
    tryLedgeGrab(f,other,st){
      if(!ink||!st||f.ground||f.hitstun>0||f.stun>0||f.knock>0||f.trumpStun>0)return false;
      if(f.state==='LEDGE_HANG'||f.state==='LEDGE_ACTION'||f.state==='RESPAWN')return false;
      if(f.state==='AIR_DODGE'&&f.dodgeFrame<5)return false;
      if(f.keys.down)return false;
      if(f.ledgeRegrabCd>0||f.ledgeGrabCount>=LEDGE_MAX_GRABS)return false;
      const canRiseSnap=!!(f.action&&f.action.ledgeSnap&&f.frame>=Math.min(f.action.ledgeSnapFrame||8,5))||!!f.glide;
      const omniFacing=!!(f.action&&f.action.omniLedgeSnap)||f.helpless||f.glide||f.state==='AIR_DODGE'||f.vy>=-2.5;
      const ledges=[
        {side:'left', x:st.x1,y:st.y,faceReq:1},
        {side:'right',x:st.x2,y:st.y,faceReq:-1}
      ];
      for(const L of ledges){
        // Strict 1-fighter occupancy: only one fighter can hang on a ledge at a time!
        if(other&&other.ledge===L.side&&(other.state==='LEDGE_HANG'||other.state==='LEDGE_ACTION'))continue;
        // Never grab ledge straight through the solid stage body from underneath center deck!
        if((L.side==='left'&&f.x>L.x+14)||(L.side==='right'&&f.x<L.x-14))continue;
        // Easy forgiving scoop when rising/drifting right next to the outside cliff lip!
        const nearCornerScoop=Math.abs(f.x-L.x)<=36&&f.y>=L.y-10&&f.y<=L.y+74;
        if(f.vy<-0.8&&!canRiseSnap&&!nearCornerScoop)continue;
        if(!omniFacing&&!nearCornerScoop&&f.dir!==L.faceReq)continue;
        const frontReach=canRiseSnap?52:42;
        const backReach=(omniFacing||nearCornerScoop)?28:18;
        const boxLeft=f.dir===1?(f.x-backReach):(f.x-frontReach);
        const boxRight=f.dir===1?(f.x+frontReach):(f.x+backReach);
        const boxTop=f.y-84,boxBot=f.y+10;
        if(L.x>=boxLeft&&L.x<=boxRight&&L.y>=boxTop&&L.y<=boxBot){
          return this.snapToLedge(f,other,L,st);
        }
      }
      return false;
    }
    startLedgeAction(f,kind,st,P){
      const ledgeX=f.ledge==='left'?st.x1:st.x2;
      const dir=f.ledge==='left'?1:-1;
      f.dir=dir;
      window.WWScreen?.onEvent?.('ledgeAction',{f,action:kind,side:f.ledge,x:ledgeX,y:st.y,fighterSide:f===this.f[0]?0:1});
      if(kind==='drop'){
        f.state='AIR';f.stateFrame=0;f.ledge=null;f.ledgeAction=null;f.ledgeActionFrame=0;f.ledgeActionLen=0;
        f.invul=0;f.ledgeRegrabCd=30;f.x=ledgeX-dir*14;f.vy=1.0;f.vx=-dir*0.6;
        return;
      }
      if(kind==='jump'){
        f.state='AIR';f.stateFrame=0;f.ledge=null;f.ledgeAction=null;f.ledgeActionFrame=0;f.ledgeActionLen=0;
        f.invul=18;f.ledgeReturnInvul=18;f.ledgeRegrabCd=20;f.x=ledgeX+dir*6;f.y=st.y-4;
        f.vy=-(P.jumpVel*0.96);f.vx=dir*2.4;f.airFrames=0;f.fastFalling=false;
        this.signal('jump',{x:f.x,f});
        return;
      }
      f.state='LEDGE_ACTION';f.stateFrame=0;f.ledgeAction=kind;f.ledgeActionFrame=0;
      f.ledgeStartX=f.x;f.ledgeStartY=f.y;
      if(kind==='climb'){
        f.ledgeActionLen=24;f.invul=24;f.ledgeReturnInvul=24;f.ledgeTargetX=ledgeX+dir*20;f.ledgeTargetY=st.y;
      }else if(kind==='roll'){
        // Ledge Flash-Dash back onto stage with crisp Smash return i-frames!
        f.ledgeActionLen=28;f.invul=26;f.ledgeReturnInvul=26;f.ledgeTargetX=clamp(ledgeX+dir*86,st.x1+10,st.x2-10);f.ledgeTargetY=st.y;
        this.signal('dodge',{x:f.x,f});
      }else if(kind==='attack'){
        f.ledgeActionLen=34;f.invul=20;f.ledgeReturnInvul=20;f.ledgeTargetX=clamp(ledgeX+dir*30,st.x1+10,st.x2-10);f.ledgeTargetY=st.y;
        this.begin(f,makeLedgeAttackMove(f),1);
      }
    }
    stepLedgeState(f,st,P){
      const ledgeX=f.ledge==='left'?st.x1:st.x2;
      const dir=f.ledge==='left'?1:-1;
      if(f.state==='LEDGE_HANG'){
        f.ledgeTimer++;f.stateFrame++;
        if(f.id==='janitor'){f.jetActive=false;f.jetFuel=Math.min(100,(f.jetFuel??100)+1.8);if(f.jetFuel>=18)f.jetLockout=0;}
        if(f.id==='priest'&&f.airWalkTick!==this.tick&&(f.airWalkCooldown||0)>0){f.airWalkTick=this.tick;if(--f.airWalkCooldown<=0){f.airWalkCooldown=0;f.airWalkTime=PRIEST_AIRWALK_MAX;f.airWalkFrames=0;}}
        const targetX=ledgeX-dir*12,targetY=st.y+88;
        const catchDur=f.ledgeCatchDur||10;
        if(f.ledgeTimer<=catchDur&&Number.isFinite(f.ledgeCatchFromX)&&Number.isFinite(f.ledgeCatchFromY)){
          // Smooth airborne-to-cliff-hang glide with subtle gravity catch-sag!
          const u=clamp(f.ledgeTimer/catchDur,0,1);
          const ease=1-Math.pow(1-u,3);
          const sag=Math.sin(u*Math.PI)*4.8;
          f.x=f.ledgeCatchFromX+(targetX-f.ledgeCatchFromX)*ease;
          f.y=f.ledgeCatchFromY+(targetY-f.ledgeCatchFromY)*ease+sag;
        }else{
          f.x=targetX;f.y=targetY;
        }
        f.vx=0;f.vy=0;
        if(f.ledgeTimer>=LEDGE_TIMEOUT_DROP){
          f.state='AIR';f.stateFrame=0;f.ledge=null;f.ledgeAction=null;f.invul=0;f.ledgeRegrabCd=45;f.vy=0.9;
          return true;
        }
        if(f.ledgeTimer>=LEDGE_CATCH_LOCK){
          f.buffer=f.buffer.filter(it=>it.expire>=this.tick);
          const minTick=(f.ledgeGrabTick||0)+LEDGE_CATCH_LOCK;
          const hasDodge=f.keys.dodge||f.keys.guard||f.buffer.some(it=>it.k==='dodge'&&it.pushedAt>=minTick);
          const hasAtk=f.buffer.some(it=>ATTACK.includes(it.k)&&it.pushedAt>=minTick)||f.keys.mp||f.keys.mk||f.keys.lp||f.keys.hp||f.keys.lk||f.keys.hk;
          // NEVER auto-climb/jump on raw held 'up' from Up-Recovery! Side toward stage is primary climb; ledge jump requires a FRESH Up tap AFTER the cliff-hang lock!
          const freshJump=f.buffer.some(it=>it.k==='jump'&&it.pushedAt>=minTick);
          const axis=+f.keys.right-+f.keys.left;
          if(axis===dir){f.buffer.length=0;this.startLedgeAction(f,'climb',st,P);}
          else if(hasDodge){f.buffer.length=0;this.startLedgeAction(f,'roll',st,P);}
          else if(hasAtk){f.buffer.length=0;this.startLedgeAction(f,'attack',st,P);}
          else if(freshJump){f.buffer.length=0;this.startLedgeAction(f,'jump',st,P);}
          else if(f.keys.down||axis===-dir){f.buffer.length=0;this.startLedgeAction(f,'drop',st,P);}
        }
        return true;
      }
      if(f.state==='LEDGE_ACTION'){
        f.ledgeActionFrame++;f.stateFrame++;
        const len=Math.max(1,f.ledgeActionLen||26);
        const moveRatio=clamp(f.ledgeActionFrame/Math.max(1,len*0.65),0,1);
        const smooth=moveRatio*moveRatio*(3-2*moveRatio);
        f.x=f.ledgeStartX+(f.ledgeTargetX-f.ledgeStartX)*smooth;
        f.y=f.ledgeStartY+(f.ledgeTargetY-f.ledgeStartY)*smooth;
        if(f.action&&++f.frame>=f.action.start+f.action.active+f.action.recovery)f.action=null;
        if(f.ledgeActionFrame>=len){
          f.x=f.ledgeTargetX;f.y=st.y;f.vx=0;f.vy=0;f.ground=true;f.onMainStage=true;
          f.ledge=null;f.ledgeAction=null;f.ledgeActionFrame=0;f.ledgeActionLen=0;f.ledgeGrabCount=0;
          f.action=null;f.state='IDLE';f.stateFrame=0;
        }
        return true;
      }
      return false;
    }
    startDodge(f,axis,st,P,allowNeutralSpot=false,slipInv=false){
      const side=f===this.f[0]?0:1;
      const invStart=slipInv?1:3;
      if(f.ground){
        if(f.keys.down||(allowNeutralSpot&&axis===0)){
          // Spot Dodge (stale-scaled; slip-dodge covers the full multi-hit Beat 2 active window cleanly!)
          const stale=Math.min(3,f.spotDodgeStale||0);
          const invEnd=Math.max(slipInv?16:6,14-stale*2);
          const total=25+stale*3;
          f.state='SPOT_DODGE';f.stateFrame=0;f.dodgeType='spot';
          f.dodgeFrame=0;f.dodgeLen=total;f.dodgeInvStart=invStart;f.dodgeInvEnd=invEnd;f.dodgeDir=0;f.dodgeVx=0;f.dodgeVy=0;
          if(slipInv)f.invul=Math.max(f.invul,3);
          f.spotDodgeStale=Math.min(3,stale+1);f.spotDodgeStaleTimer=60;
          f.action=null;f.guard=false;f.proxGuard=false;
          window.WWScreen?.onEvent?.('dodge',{f,kind:'spot_dodge',dir:0,x:f.x,y:f.y,side});
          this.signal('dodge',{x:f.x,f});
          return true;
        }
        if(axis!==0){
          // Blistering Edge-Clamped Anime Flash-Dash (replaces clumsy roll — NEVER dashes into void!)
          const speedRatio=clamp((P.runSpeed||4.15)/4.15,0.82,1.22);
          f.state='ROLL';f.stateFrame=0;f.dodgeType='dash';
          f.dodgeFrame=0;f.dodgeLen=22;f.dodgeInvStart=invStart;f.dodgeInvEnd=13;f.dodgeDir=axis;
          if(slipInv)f.invul=Math.max(f.invul,3);
          // Initial burst speed decays smoothly across frames 2..13 -> covers ~86..114px with crisp heel-brake stop!
          f.dodgeVx=axis*(14.8*speedRatio);f.dodgeVy=0;f.dir=axis;
          f.dashTrail=[{x:f.x,y:f.y,dir:axis,life:12}];
          f.action=null;f.guard=false;f.proxGuard=false;
          window.WWScreen?.onEvent?.('dodge',{f,kind:'anime_dash',dir:axis,x:f.x,y:f.y,side});
          this.signal('dodge',{x:f.x,f});
          return true;
        }
        return false; // Neutral grounded dodge holds Shield/Guard!
      }
      // Airborne: Neutral Air Dodge OR Blistering Horizontal Mid-Air Flash-Dash (1 per airtime, blocked once Up-Recovery is spent!)
      if(f.airDodgeUsed||f.helpless||f.recoveryUsed)return false;
      const sy=(+f.keys.down-+f.keys.up);
      const hasDir=(axis!==0||sy!==0);
      f.airDodgeUsed=true;f.glide=false;f.glideTimer=0;f.fastFalling=false;f.tumble=false;f.jetActive=false;
      f.state='AIR_DODGE';f.stateFrame=0;f.dodgeFrame=0;f.action=null;
      if(hasDir){
        const speedRatio=clamp((P.runSpeed||4.15)/4.15,0.85,1.20);
        f.dodgeType='air_dir';f.dodgeLen=24;f.dodgeInvStart=3;f.dodgeInvEnd=13;
        f.dodgeDir=axis||f.dir;
        if(axis!==0)f.dir=axis;
        // Crisp horizontal mid-air Flash-Dash (~62-72px) while capping upward lift strictly (ZERO 3rd jump!)
        f.dodgeVx=axis!==0?axis*(11.8*speedRatio):0;
        f.dodgeVy=sy>0?4.2:(sy<0?-1.4:0);
        f.vx=f.dodgeVx;f.vy=f.dodgeVy;
        f.dashTrail=[{x:f.x,y:f.y,dir:f.dir,life:11}];
      }else{
        f.dodgeType='air_neutral';f.dodgeLen=30;f.dodgeInvStart=4;f.dodgeInvEnd=18;f.dodgeDir=0;f.dodgeVx=0;f.dodgeVy=0;
      }
      window.WWScreen?.onEvent?.('dodge',{f,kind:hasDir?'air_dash':'air_dodge',directional:hasDir,dir:f.dodgeDir,x:f.x,y:f.y,side});
      this.signal('dodge',{x:f.x,f});
      return true;
    }
    stepDodgeState(f,other,st,P){
      if(f.state!=='SPOT_DODGE'&&f.state!=='ROLL'&&f.state!=='AIR_DODGE')return false;
      f.dodgeFrame++;f.stateFrame++;
      if(f.dodgeFrame>=f.dodgeInvStart&&f.dodgeFrame<=f.dodgeInvEnd){
        f.invul=Math.max(f.invul,2);
      }
      if(f.state==='ROLL'){
        if(f.dodgeFrame>=2&&f.dodgeFrame<=14){
          const minX=st?(st.x1+10):17,maxX=st?(st.x2-10):(W-17);
          f.x=clamp(f.x+f.dodgeVx,minX,maxX);
          f.dodgeVx*=0.855;
          if(f.dodgeFrame%3===0){
            if(!f.dashTrail)f.dashTrail=[];
            f.dashTrail.push({x:f.x,y:f.y,dir:f.dir,life:11});
            if(f.dashTrail.length>4)f.dashTrail.shift();
          }
        }
        // Flash-Dash -> Dash Attack Cancel! Press Strike (K/J) or Kick (L/I) while dashing to burst straight into Dash Attack!
        if(f.dodgeType==='dash'&&f.dodgeFrame>=3&&f.dodgeFrame<=16&&!f.keys.up&&!f.keys.down&&f.buffer&&f.buffer.length){
          const aIdx=f.buffer.findIndex(it=>ATTACK.includes(it.k)&&!it.special&&!it.isSuper&&!it.isRecovery&&it.expire>=this.tick);
          if(aIdx>=0){
            const item=f.buffer[aIdx];
            f.dodgeType='';f.dodgeFrame=0;f.dodgeLen=0;f.invul=0;
            f.vx=f.dir*Math.max(3.6,Math.abs(f.dodgeVx||0)*0.48);
            const dm=makeContextualMove(f,'dash_attack',item.k,Math.abs(f.x-other.x));
            if(this.begin(f,dm,strength(item.k),item.k)){
              f.buffer.splice(aIdx,1);
              return true;
            }
          }
        }
      }else if(f.state==='AIR_DODGE'){
        const prevX=f.x,prevY=f.y;
        if(f.dodgeType==='air_dir'){
          if(f.dodgeFrame<=12){
            f.vx*=0.855;f.vy*=0.78;
            if(f.dodgeFrame%2===0){
              if(!f.dashTrail)f.dashTrail=[];
              f.dashTrail.push({x:f.x,y:f.y,dir:f.dir,life:10});
              if(f.dashTrail.length>5)f.dashTrail.shift();
            }
          }else{
            f.vx*=0.90;f.vy=Math.min(P.fallSpeed,f.vy+P.gravity);
          }
        }else{
          f.vx*=0.96;f.vy=Math.min(P.fallSpeed,f.vy+P.gravity*0.92);
        }
        f.x+=f.vx;f.y+=f.vy;f.airFrames++;
        if(st){
          const col=this.resolveStageBodyCollision(f,prevX,prevY,st,P);
          if(col==='LANDED')return true;
          if(this.tryLedgeGrab(f,other,st))return true;
        }
      }
      if(f.dodgeFrame>=f.dodgeLen){
        f.dodgeType='';f.dodgeFrame=0;f.dodgeLen=0;
        f.state=f.ground?'IDLE':'AIR';f.stateFrame=0;
      }
      return true;
    }
    applyLaunchWithDI(victim,kb,rawAngleDeg,knockDir,stickX,stickY,opts){
      const angleDeg=resolveLaunchAngleDeg(rawAngleDeg,kb,victim.ground);
      const rad=angleDeg*Math.PI/180;
      const ux=Math.cos(rad)*knockDir;
      const uy=-Math.sin(rad);
      const px=-uy,py=ux;
      const smag=Math.hypot(stickX,stickY);
      let diRad=0;
      if(smag>0.20){
        const sx=stickX/Math.max(1,smag);
        const sy=stickY/Math.max(1,smag);
        const perpDot=clamp(sx*px+sy*py,-1,1);
        diRad=perpDot*MAX_DI_RAD;
      }
      const cosD=Math.cos(diRad),sinD=Math.sin(diRad);
      const fx=ux*cosD-uy*sinD;
      const fy=ux*sinD+uy*cosD;
      const v0=Math.max(kb*INK_VEL_PER_KB,opts?.minSpeed||0);
      // Finite capped Smash hitstun (<=46f normally; up to opts.maxHitstun on guaranteed 200%+ lethal blast KOs!)
      const hitstun=clamp(Math.floor(kb*0.36)-1,opts?.minHitstun||1,opts?.maxHitstun||46);
      const isBalloon=!opts?.noBalloon&&kb>=106&&hitstun>32;
      const decScale=opts?.decayScale!=null?opts.decayScale:1;
      victim.kbVx=fx*v0;
      victim.kbVy=fy*v0;
      victim.kbGravVy=0;
      victim.kbSpeed=v0;
      victim.kbDecayX=Math.abs(fx)*INK_KB_DECAY*decScale;
      victim.kbDecayY=Math.abs(fy)*INK_KB_DECAY*decScale;
      victim.vx=victim.kbVx;
      victim.vy=victim.kbVy;
      victim.hitstun=hitstun;
      victim.hitstunElapsed=0;
      victim.balloonLaunch=isBalloon;
      victim.tumble=!opts?.noBalloon&&kb>=TUMBLE_KB;
      victim.state=victim.tumble?'TUMBLE':'HITSTUN';
      victim.stateFrame=0;
      victim.helpless=false;victim.glide=false;
      if(fy<-0.15||kb>=45){
        if(victim.ground)victim.y-=1;
        victim.ground=false;victim.onMainStage=false;victim.onPlatform=null;
      }
      victim.lastLaunchDiag={ux,uy,fx,fy,v0,kb,hitstun,angleDeg,diDeg:Number((diRad*180/Math.PI).toFixed(2))};
      return victim.lastLaunchDiag;
    }
    solveLethalKnockback(victim,baseKb,rawAngleDeg,knockDir,stickX,stickY,st,bz,P){
      const deckBot=st?(st.y+Math.max(st.thickness||48,72)):999;
      const startY=victim.ground?victim.y-1:victim.y;
      const smag=Math.hypot(stickX,stickY);
      const testTraj=(kb,maxHs,angDegIn,kDir)=>{
        const angleDeg=resolveLaunchAngleDeg(angDegIn,Math.max(kb,200),victim.ground);
        const rad=angleDeg*Math.PI/180;
        const ux=Math.cos(rad)*kDir,uy=-Math.sin(rad);
        const px=-uy,py=ux;
        let diRad=0;
        if(smag>0.20){
          const sx=stickX/Math.max(1,smag),sy=stickY/Math.max(1,smag);
          diRad=clamp(sx*px+sy*py,-1,1)*MAX_DI_RAD;
        }
        const cosD=Math.cos(diRad),sinD=Math.sin(diRad);
        const fx=ux*cosD-uy*sinD,fy=ux*sinD+uy*cosD;
        const v0=kb*INK_VEL_PER_KB;
        const hs=clamp(Math.floor(kb*0.36)-1,1,maxHs);
        const balloon=kb>=106&&hs>32;
        const decX=Math.abs(fx)*INK_KB_DECAY,decY=Math.abs(fy)*INK_KB_DECAY;
        let x=victim.x,y=startY,kvx=fx*v0,kvy=fy*v0,gvy=0;
        for(let t=1;t<=hs;t++){
          const burst=balloon&&t<=11?(1+0.48*Math.exp(-t/4.5)):1;
          kvx=approach(kvx,0,decX*burst);
          kvy=approach(kvy,0,decY*burst);
          const gMul=balloon&&t<9?0.55:1;
          gvy=Math.min(P.fallSpeed,gvy+P.gravity*gMul);
          const prevY=y;
          const vyStep=kvy*burst+gvy;
          x+=kvx*burst;y+=vyStep;
          if(st){
            if(vyStep>=0&&prevY<=st.y+2&&y>=st.y&&x>=st.x1-6&&x<=st.x2+6)return false;
            if(x+12>st.x1&&x-12<st.x2&&y>st.y+2&&y-60<deckBot)return false;
          }
          if(x<bz.left-4||x>bz.right+4||y>bz.bottom+4||(y<bz.top-4&&(hs-t>6||kb>=TUMBLE_KB)))return true;
        }
        return false;
      };
      const maxHitstun=56;
      const trySolve=(angIn,kDir)=>{
        let kb=Math.max(baseKb,340);
        while(kb<=900&&!testTraj(kb,maxHitstun,angIn,kDir))kb+=40;
        if(kb<=900)return {kb:Math.round(kb*1.08),maxHitstun,angle:angIn,dir:kDir};
        return null;
      };
      const primary=trySolve(rawAngleDeg,knockDir);
      if(primary)return primary;
      // Fallback if victim was wedged directly underneath island underside: launch cleanly outward toward nearest void edge!
      const outDir=st&&victim.x<(st.x1+st.x2)*0.5?-1:1;
      const altAng=startY>st.y+4?315:42;
      const fallback=trySolve(altAng,outDir)||trySolve(42,outDir);
      return fallback||{kb:Math.max(baseKb,620),maxHitstun,angle:42,dir:outDir};
    }
    predictBlastKO(victim,st,bz){
      if(!st||!bz||!victim.lastLaunchDiag||victim.lastLaunchDiag.kb<125)return false;
      let px=victim.x,py=victim.y,kvx=victim.kbVx,kvy=victim.kbVy,gvy=0;
      const decX=victim.kbDecayX,decY=victim.kbDecayY;
      const P=physicsOf(victim,this);
      const steps=clamp(victim.hitstun||22,22,56);
      for(let t=1;t<=steps;t++){
        const burst=victim.balloonLaunch&&t<=11?(1+0.48*Math.exp(-t/4.5)):1;
        kvx=approach(kvx,0,decX*burst);
        kvy=approach(kvy,0,decY*burst);
        const gMul=victim.balloonLaunch&&t<9?0.55:1;
        gvy=Math.min(P.fallSpeed,gvy+P.gravity*gMul);
        px+=kvx*burst;py+=kvy*burst+gvy;
        if(px<bz.left||px>bz.right||py>bz.bottom||py<bz.top)return true;
      }
      return false;
    }
    stepKnockbackPhysics(f,P,st){
      f.hitstunElapsed++;
      const burst=f.balloonLaunch&&f.hitstunElapsed<=11?(1+0.48*Math.exp(-f.hitstunElapsed/4.5)):1;
      f.kbVx=approach(f.kbVx,0,f.kbDecayX*burst);
      f.kbVy=approach(f.kbVy,0,f.kbDecayY*burst);
      const gravMul=(f.balloonLaunch&&f.hitstunElapsed<9)?0.55:(f.juggle>0?0.84:1);
      f.kbGravVy=Math.min(P.fallSpeed,(f.kbGravVy||0)+P.gravity*gravMul);
      const prevX=f.x,prevY=f.y;
      f.vx=f.kbVx*burst;
      f.vy=(f.kbVy*burst)+f.kbGravVy;
      f.x+=f.vx;
      f.y+=f.vy;
      if(st){
        const col=this.resolveStageBodyCollision(f,prevX,prevY,st,P);
        if(col==='LANDED'||col==='BOUNCED'){f.kbGravVy=0;f.hitstun=0;f.balloonLaunch=false;return;}
      }
      if(--f.hitstun<=0){
        f.vx=clamp(f.kbVx,-P.airMaxSpeed*1.25,P.airMaxSpeed*1.25);
        f.vy=clamp(f.kbVy+(f.kbGravVy||0),-P.jumpVel,P.fallSpeed);
        f.kbVx=0;f.kbVy=0;f.kbGravVy=0;f.balloonLaunch=false;
        // CRITICAL: Clear airborne knock/stun lockout immediately so launched players can Double-Jump, Air-Dodge, Aerial, or ↑+P/K Up-Recover!
        f.knock=0;f.knockAir=false;f.stun=0;
        f.state=f.ground?'IDLE':(f.tumble?'TUMBLE':'AIR');f.stateFrame=0;
      }
    }
    respawnFighter(f,idx,st){
      const midX=st?(st.x1+st.x2)*0.5:192;
      f.x=midX+(idx===0?-32:32);f.y=-240;f.vx=0;f.vy=0;f.kbVx=0;f.kbVy=0;f.carry=0;
      f.dir=idx===0?1:-1;
      f.ground=false;f.onMainStage=false;f.onPlatform=null;
      f.action=null;f.frame=0;f.stun=0;f.hitstun=0;f.blockStun=false;
      f.knock=0;f.knockAir=false;f.juggle=0;f.juggleHits=0;f.dizzy=0;f.coma=false;
      f.tumble=false;f.helpless=false;f.glide=false;f.glideTimer=0;f.recoveryUsed=false;f.tetherCount=0;
      f.jetFuel=100;f.jetActive=false;f.jetLockout=0;
      f.airWalkTime=PRIEST_AIRWALK_MAX;f.airWalkCooldown=0;f.airWalkFrames=0;f.airWalking=false;
      f.limitMeter=0;f.limitTimer=0;f.chargeShot=0;f.morphBall=0;f.deepBreathTimer=0;f.breathRing=0;f.sniperAim=null;f.c4Armed=false;
      f.airJumps=f.maxAirJumps||1;f.airDodgeUsed=false;f.ledge=null;f.ledgeAction=null;
      f.ledgeRegrabCd=0;f.ledgeGrabCount=0;f.guardHits=0;f.guardBroken=0;
      f.dirSeq=[];f.dirSeqUntil=0;
      f.damagePct=0;f.hp=f.maxHp;f.trail=f.hp;f.pendingDamage=0;
      // Deliberate KO pause ('wait' 46f offscreen) -> Hand-inked Respawn Drone slowly carries fighter in ('carry' 48f) -> drops with exact 2.0s (120f) invincibility!
      f.invul=260;f.stockInvul=0;f.ledgeReturnInvul=0;
      f.respawnPhase='wait';f.respawnTimer=136;f.state='RESPAWN';f.stateFrame=0;
      f.buffer.length=0;
      // Note: Bored Guy f.tickets & f.ticketDamage persist across stocks!
    }
    motion(f,other){
      if(f.invul>0)f.invul--;if(f.stockInvul>0)f.stockInvul--;if(f.ledgeReturnInvul>0)f.ledgeReturnInvul--;if(f.stun>0)f.stun--;
      if(f.dizzy>0){if(--f.dizzy===0)f.coma=false;}
      if(f.comboTime>0)f.comboTime--;
      if(f.juggle>0)f.juggle--;
      if(f.guardBroken>0)f.guardBroken--;
      if(f.guardDecay>0&&--f.guardDecay===0)f.guardHits=0;
      if(ink){
        if(f.judgeShow>0)f.judgeShow--;
        if(f.dropThrough>0)f.dropThrough--;
        if(f.ledgeRegrabCd>0)f.ledgeRegrabCd--;
        if(f.trumpStun>0)f.trumpStun--;
        if(f.parryRiposteWindow>0&&!f.stun)f.parryRiposteWindow--;
        if(f.coffeeBuff>0)f.coffeeBuff--;
        if(f.coinBuff>0)f.coinBuff--;
        if(f.limitTimer>0){if(--f.limitTimer<=0)f.limitMeter=0;}
        if(f.deepBreathTimer>0)f.deepBreathTimer--;
        if(f.morphBall>0)f.morphBall--;
        if(f.breathRing>0)f.breathRing--;
        // Wave 36 Smash Archetype Live Frame Loops (Cloud Limit Charge, Samus Storable Charge Shot, Wii Fit Deep Breathing, Sniper Live Target-Lock Laser!)
        if(f.id==='buster'&&f.action?.moveAnim==='buster_limit_charge'&&!f.stun){
          f.limitMeter=Math.min(100,(f.limitMeter||0)+3.2);
          if(f.limitMeter>=100){
            f.limitTimer=900;f.action=null;f.frame=0;
            this.signal('chargeMax',{x:f.x,f});
          }else if(!f.keys.special&&f.frame>=10){f.action=null;f.frame=0;}
        }
        if(f.id==='samus'&&f.action?.moveAnim==='samus_charge_shot'&&!f.stun){
          f.chargeShot=Math.min(100,(f.chargeShot||0)+2.5);
          if(f.frame%8===0)this.signal('samus_charge',{x:f.x,f});
          if(f.chargeShot>=100||(!f.keys.special&&f.frame>=8)){
            f.action=null;f.frame=0;
            if(f.chargeShot>=100)this.signal('chargeMax',{x:f.x,f});
          }
        }
        if(f.id==='yogamom'&&f.action?.moveAnim==='yoga_deep_breath'&&!f.stun){
          if(f.frame===f.action.start){
            f.damagePct=Math.max(0,(f.damagePct||0)-6);
            f.hp=Math.min(f.maxHp,f.hp+10);
            f.deepBreathTimer=360;
            this.signal('yoga_breath',{x:f.x,f});
          }
        }
        if(f.id==='sniper'&&other&&f.action&&(f.action.moveAnim==='sniper_direct_snipe'||f.action.moveAnim==='sniper_sky_snipe'||f.action.moveAnim==='sniper_prone_pierce'||f.action.moveAnim==='sniper_ricochet_snipe'||f.action.moveAnim==='super_sniper')){
          const pat=f.action.moveAnim==='sniper_sky_snipe'?'sky':f.action.moveAnim==='sniper_prone_pierce'?'prone':f.action.moveAnim==='sniper_ricochet_snipe'?'ricochet':f.action.moveAnim==='super_sniper'?'orbital':'direct';
          if(f.frame<=f.action.start){
            const ox=other.x,oy=this.fightHeight(other)-36;
            f.sniperAim={active:true,pattern:pat,tx:ox,ty:oy,lockT:clamp(f.frame/Math.max(1,f.action.start),0,1)};
            if(f.frame===2)this.signal('sniper_lock',{x:f.x,f});
          }else if(f.frame>f.action.start+6){
            f.sniperAim=null;
          }
        }else if(f.sniperAim){
          f.sniperAim=null;
        }
        if(f.id==='demoman'){
          f.c4Armed=this.shots.some(p=>p.owner===f&&p.projKind==='c4_mine'&&!p.dead);
        }
        if(f.pivotWindow>0)f.pivotWindow--;
        if(f.ringWarnCd>0)f.ringWarnCd--;
        if(f.spotDodgeStaleTimer>0&&--f.spotDodgeStaleTimer===0)f.spotDodgeStale=0;
        if(f.dashTrail&&f.dashTrail.length){
          for(let ti=f.dashTrail.length-1;ti>=0;ti--){
            if(--f.dashTrail[ti].life<=0)f.dashTrail.splice(ti,1);
          }
        }
        if(f.keys.down&&!f.prevDown)f.downJustPressed=true;
        if(f.keys.down&&!f.prevDown)f.dropWanted=Math.max(f.dropWanted,this.tick+5);
        // Judge 5 Stapler Buzz follow-up ticks (3 x 4% total!)
        if(f.staplerTicks>0){
          if(--f.staplerTickTimer<=0){
            f.staplerTicks--;f.staplerTickTimer=3;
            f.pendingDamage+=4;f.damagePct=clamp((f.damagePct||0)+4,0,999);
            this.fx.push({x:f.x,y:f.y-36,t:0,blocked:false});
            if(f.staplerFrom){
              const sIdx=f.staplerFrom===this.f[0]?0:1;
              this.matchStats.damageDealt[sIdx]+=4;
            }
          }
        }
        // Judge 8 Clipboard Stasis Freeze (32f bureaucratic freeze!)
        if(f.clipboardFreeze>0){
          f.clipboardFreeze--;f.frozenFrames=f.clipboardFreeze;f.vx=0;f.vy=0;f.kbVx=0;f.kbVy=0;f.carry=0;
          f.stun=Math.max(f.stun,f.clipboardFreeze);
          f.prevDown=!!f.keys.down;f.downJustPressed=false;
          return;
        }
      }
      f.prevDown=!!f.keys.down;
      if(f.knock>0){
        if(ink){
          // In Ink Smash mode, hitstun governs airborne launch lockout — NEVER trap f.knock forever while falling off-stage!
          if(!f.ground&&f.hitstun<=0){f.knock=0;f.knockAir=false;}
          else if(!f.knockAir||f.ground){if(--f.knock===0)f.invul=Math.max(f.invul,10);}
        }else{
          if(f.knockAir&&!f.ground)f.knock=Math.max(f.knock,20);
          else if(--f.knock===0)f.invul=Math.max(f.invul,4);
        }
      }
      if(!f.stun&&!f.dizzy&&!f.action&&f.ground&&f.dazeGrace>0&&!--f.dazeGrace)f.daze=0;
      const st=ink&&this.phase!=='bonus'?this.mainStage:null;
      const P=ink?physicsOf(f,this):null;
      // Ink Respawn Drone Carry-In: brief KO pause (46f offscreen) -> drone flies fighter slowly in (48f) -> hovers -> drops with exact 2.0s (120f) invincibility!
      if(ink&&f.state==='RESPAWN'){
        f.stateFrame++;
        if(f.respawnTimer>0)f.respawnTimer--;
        const deckY=st?st.y:GROUND;
        const hoverY=deckY-54;
        const waitDur=46;
        const carryDur=48;
        if(f.stateFrame<=waitDur){
          f.respawnPhase='wait';
          f.y=-240;f.vx=0;f.vy=0;f.invul=120;
        }else if(f.stateFrame<=waitDur+carryDur){
          f.respawnPhase='carry';
          const u=(f.stateFrame-waitDur)/carryDur;
          const ease=1-Math.pow(1-u,3);
          f.y=-72+(hoverY+72)*ease;
          f.vx=0;f.vy=0;f.invul=120;
        }else{
          f.respawnPhase='hover';
          const axisR=+f.keys.right-+f.keys.left;
          if(axisR!==0){
            const minX=st?st.x1+32:36,maxX=st?st.x2-32:W-36;
            f.x=clamp(f.x+axisR*(P.walkSpeed*0.85),minX,maxX);
          }
          f.y=hoverY+Math.sin((f.stateFrame-waitDur-carryDur)*0.13)*2.2;
          f.invul=120;
          const wantsDrop=f.stateFrame>=waitDur+carryDur+8&&(f.keys.down||f.keys.up||f.keys.mp||f.keys.mk||f.keys.special||f.keys.dodge||f.buffer.length>0);
          if(wantsDrop||f.respawnTimer<=0){
            window.WWScreen?.onEvent?.('droneRelease',{x:f.x,y:f.y-76,side:f===this.f[0]?0:1});
            f.state='AIR';f.stateFrame=0;f.respawnTimer=0;f.respawnPhase='';
            f.vy=1.1;f.vx=0;
            // Exact 2.0 seconds (120f at 60fps) of post-drop invincibility!
            f.invul=120;f.stockInvul=120;
          }
        }
        f.downJustPressed=false;
        return;
      }
      // Ink Ledge Hang & 5 Ledge Options
      if(ink&&st&&(f.state==='LEDGE_HANG'||f.state==='LEDGE_ACTION')){
        this.stepLedgeState(f,st,P);
        f.downJustPressed=false;
        return;
      }
      // Ink Spot Dodge, Edge-Clamped Roll & Air Dodge
      if(ink&&(f.state==='SPOT_DODGE'||f.state==='ROLL'||f.state==='AIR_DODGE')){
        this.stepDodgeState(f,other,st,P);
        f.downJustPressed=false;
        return;
      }
      // Ink Smash Hitstun / Tumble + Balloon Knockback Physics
      if(ink&&f.hitstun>0){
        f.stun=Math.max(f.stun,f.hitstun);
        this.stepKnockbackPhysics(f,P,st);
        f.downJustPressed=false;
        return;
      }
      // Ink Landing Lag countdown
      if(ink&&f.landLag>0){
        f.landLag--;f.state='LAND_LAG';f.stateFrame++;
        f.vx=approach(f.vx,0,P.traction);
        f.x+=f.vx;
        this.checkStageEdge(f);
        if(f.landLag<=0){f.state=f.ground?'IDLE':'AIR';f.stateFrame=0;}
        f.downJustPressed=false;
        return;
      }
      // Hold-to-Charge Smash Attack (Ink mode ONLY, directional heavy strikes ONLY; normal taps <=10f NEVER hijack!)
      if(ink&&f.action&&f.action.normal&&f.ground&&f.action.stance!=='air'&&CHARGEABLE_ANGLES.has(f.action.angle)&&!f.action.contextual&&!f.affected&&!f.stun&&!f.knock&&!f.dizzy&&!f.juggle){
        const curM=f.action;
        const stillHeld=!!(f.holdKey&&f.keys[f.holdKey]);
        if(f.charging){
          const negSpecial=!stillHeld&&f.buffer.some(it=>it.special&&it.expire>=this.tick);
          if(negSpecial){
            f.charging=false;f.chargeFrames=0;f.chargeRatio=0;f.chargeBtn='';f.chargeDir='';f.holdKey=null;f.holdTicks=0;f.chargeMaxEmitted=false;
            f.action=null;
          }else if(!stillHeld||f.chargeFrames>=42){
            const cf=clamp(f.chargeFrames,0,42);
            const t=cf/42;
            const ratio=Number((0.25+0.75*t).toFixed(3));
            const dmgMul=1.18+t*(1.55-1.18);
            const kbMul=1.25+t*(1.65-1.25);
            const hs=Math.round(8+t);
            const rec=clamp(Math.max(curM.recovery||25,25)+Math.round(t*4),25,30);
            const cm={...curM,
              charged:ratio,
              chargeFrames:cf,
              damage:Math.max(curM.damage+2,Math.round(curM.damage*dmgMul)),
              kbMul,
              hitstop:curM.judgeNine?12:Math.max(curM.hitstop||6,hs),
              recovery:rec,
              range:(curM.range||46)+Math.round(6+t*8),
              impact:Math.max(curM.impact||24,28),
              down:curM.down||ratio>=0.40,
              knockVx:curM.knockVx||(3.8+t*2.2),
              knockVy:curM.knockVy||-(4.2+t*2.0)
            };
            f.action=cm;
            f.frame=Math.max(0,cm.start-1);
            f.swingPlayed=true;
            const side=f===this.f[0]?0:1;
            const btn=f.chargeBtn,dir=f.chargeDir;
            f.charging=false;f.chargeFrames=0;f.chargeRatio=0;f.chargeBtn='';f.chargeDir='';f.holdKey=null;f.holdTicks=0;f.chargeMaxEmitted=false;
            window.WWScreen?.onEvent?.('chargeRelease',{f,side,btn,dir,charged:ratio,maxCharge:ratio>=0.99,moveAnim:cm.moveAnim});
            this.signal(ratio>=0.99?'chargeReleaseMax':'chargeRelease',{x:f.x,f,m:cm,side,charged:ratio});
          }else{
            f.chargeFrames++;
            f.chargeRatio=Number((f.chargeFrames/42).toFixed(3));
            if(f.judgeShow>0)f.judgeShow=Math.max(f.judgeShow,40);
            if(!f.chargeMaxEmitted&&f.chargeFrames>=36){
              f.chargeMaxEmitted=true;
              const side=f===this.f[0]?0:1;
              window.WWScreen?.onEvent?.('chargeMax',{f,side,btn:f.chargeBtn,dir:f.chargeDir,moveAnim:curM.moveAnim});
              this.signal('chargeMax',{x:f.x,f,m:curM,side});
            }
          }
        }else if(stillHeld&&!curM.charged&&f.frame<curM.start){
          f.holdTicks++;
          if(f.holdTicks>=CHARGE_HOLD_THRESHOLD){
            f.charging=true;
            f.chargeFrames=0;
            f.chargeRatio=0;
            f.chargeBtn=curM.pose==='kick'?'k':'p';
            f.chargeDir=curM.angle||'fwd';
            f.chargeMaxEmitted=false;
            f.frame=Math.max(1,curM.start-1);
            const side=f===this.f[0]?0:1;
            window.WWScreen?.onEvent?.('chargeStart',{f,side,btn:f.chargeBtn,dir:f.chargeDir,moveAnim:curM.moveAnim});
            this.signal('chargeStart',{x:f.x,f,m:curM,side});
          }
        }else if(!stillHeld){
          f.holdKey=null;f.holdTicks=0;
        }
      }else if(f.charging){
        f.charging=false;f.chargeFrames=0;f.chargeRatio=0;f.chargeBtn='';f.chargeDir='';f.holdKey=null;f.holdTicks=0;f.chargeMaxEmitted=false;
      }else if(!f.action||!(f.holdKey&&f.keys[f.holdKey])){
        f.holdKey=null;f.holdTicks=0;
      }
      // Bored Guy Take-a-Number hold extension while holding Special (up to 45f!), or crisp release into endlag!
      if(ink&&f.action&&f.action.absorbBox){
        if(f.keys.special&&f.frame>=f.action.start&&f.frame<f.action.start+(f.action.absorbMaxHold||45)){
          f.action.active=Math.max(f.action.active,(f.frame-f.action.start)+2);
        }else if(!f.keys.special&&f.frame>=f.action.start+4&&f.frame<f.action.start+f.action.active){
          f.frame=f.action.start+f.action.active;
        }
      }
      if(f.action&&f.action.groundPound&&!f.ground&&f.frame>=f.action.start+f.action.active-1)f.frame=f.action.start+2;
      const holdGate=ink&&f.action&&f.action.normal&&!f.action.charged&&CHARGEABLE_ANGLES.has(f.action.angle)&&!f.action.contextual&&f.holdKey&&f.keys[f.holdKey]&&f.frame>=f.action.start-1&&f.frame<f.action.start;
      if(f.action&&!f.charging&&!holdGate){
        f.frame++;
        // Mid-move invulnerability frames (Up-Recovery invulStart..invulEnd, Bored Guy Filing Cabinet upper invul)
        if(ink&&f.action.invulStart>0&&f.frame>=f.action.invulStart&&f.frame<=f.action.invulEnd){
          f.invul=Math.max(f.invul,2);
        }
        // Rivals-style +2f whiff penalty on missed heavy finishers (strict 0-leak whiff lockout!)
        if(ink&&!f.affected&&f.whiffPenalty===0&&f.frame===f.action.start+f.action.active&&(f.action.recovery>=22||f.action.charged>0||f.action.finisher)){
          f.whiffPenalty=2;
        }
        const totalDur=f.action.start+f.action.active+f.action.recovery+(ink?f.whiffPenalty:0);
        if(f.frame>=totalDur){
          const finishedM=f.action;
          f.action=null;f.whiffPenalty=0;
          if(ink&&finishedM.isRecovery&&!f.ground){
            const prof=finishedM.recoverySpec;
            if(prof&&prof.glide){
              f.glide=true;f.glideTimer=42;f.glideFallMul=prof.glideFallMul||0.68;f.helpless=false;f.state='AIR';f.stateFrame=0;
            }else if(!prof||prof.helpless||prof.hopHelpless){
              f.helpless=true;f.state='HELPLESS';f.stateFrame=0;
            }
          }else if(ink){
            // Ending an aerial attack after Up-Recovery folds any umbrella glide cleanly into helpless fall!
            if(!f.ground&&f.recoveryUsed&&f.glide){
              f.glide=false;f.glideTimer=0;f.helpless=true;f.state='HELPLESS';f.stateFrame=0;
            }else{
              f.state=f.ground?'IDLE':'AIR';f.stateFrame=0;
            }
          }
        }
      }
      // Reset active chain & bounce tracking once opponent recovers.
      if(!other.stun&&!other.juggle&&!other.knock&&(!ink||!other.hitstun)){
        f.chainSeq.length=0;f.chainAngles.length=0;f.lastHitLevel='';other.wallBounced=false;other.groundBouncePending=false;
        if(ink&&!f.action){f.comboStep=0;f.comboRoute='';}
      }
      // Grounded facing + Ink Circuit Air Turnaround (Classic SF2 keeps 1991 air facing-lock untouched!)
      const keepDashFace=ink&&(f.state==='DASH_START'||f.state==='RUN'||f.state==='TURNAROUND');
      if(f.ground&&!f.action&&!f.stun&&!f.knock&&!f.juggle&&!keepDashFace&&Math.abs(f.x-other.x)>4)f.dir=other.x>f.x?1:-1;
      if(ink&&!f.ground&&!f.action&&!f.stun&&!f.knock&&!f.juggle&&!(f.hitstun>0)&&!f.ledge&&!f.dodge&&!f.helpless&&!f.tumble){
        const airTurnAxis=+f.keys.right-+f.keys.left;
        if(airTurnAxis!==0)f.dir=airTurnAxis;
      }
      const axis=+f.keys.right-+f.keys.left,back=axis===-f.dir;
      this.sampleMotion(f,direction(f));
      if(back)f.chargeBack++;else{if(f.chargeBack>=44)f.backUntil=this.tick+this.motionWindow();f.chargeBack=0;}
      if(f.keys.down)f.chargeDown++;else{if(f.chargeDown>=44)f.downUntil=this.tick+this.motionWindow();f.chargeDown=0;}
      const locked=f.stun||f.knock||f.dizzy||f.juggle||(ink&&(f.hitstun>0||f.trumpStun>0));
      f.crouch=f.ground&&(f.action?f.action.stance==='crouch':f.keys.down);
      const prevGuard=f.guard;
      const holdShieldKey=ink&&(f.keys.dodge||f.keys.guard)&&axis===0&&!f.keys.down;
      f.guard=f.ground&&!locked&&!f.action&&!f.guardBroken&&(back||(ink&&(f.keys.down||holdShieldKey)));
      if(ink){
        if(f.guardLock>0)f.guardLock--;
        const holdingGuard=back||f.keys.down||holdShieldKey;
        if(holdingGuard)f.guardFrames++;
        else{
          if(prevGuard&&f.guardFrames>0&&!f.blockStun)f.guardLock=12;
          f.guardFrames=0;
        }
      }
      const sameTierThreat=!ink||Math.abs(this.fightHeight(other)-this.fightHeight(f))<54;
      const threat=f.guard&&((sameTierThreat&&other.action&&!other.action.grab&&!other.action.shot&&Math.abs(other.x-f.x)<other.action.range+46&&(f.x-other.x)*other.dir>(other.action.stance==='air'?-40:-10))||
        this.shots.some(p=>p.owner!==f&&(!ink||Math.abs(p.y-(f.y-34))<48)&&(f.x-p.x)*p.dir>-10&&(f.x-p.x)*p.dir<130));
      f.proxGuard=!!threat;
      const gap=Math.abs(f.x-other.x);
      f.buffer=f.buffer.filter(it=>it.expire>=this.tick);
      // Ink Hold-Buffer (SSBU parity): holding an action button during final frames of stun/recovery fires on frame 1 actionable!
      if(ink&&!locked&&!f.action&&!f.jumpDelay&&!f.helpless&&f.holdBufferKey&&!f.holdBufferConsumed&&f.buffer.length===0){
        const hk=f.holdBufferKey;
        const stillDown=hk==='jump'?f.keys.up:(hk==='dodge'?(f.keys.dodge||f.keys.guard):f.keys[hk]);
        if(stillDown){
          f.buffer.push({k:hk,pushedAt:this.tick,expire:this.tick+INK_BUF,fromHold:true});
          f.holdBufferConsumed=true;
        }
      }
      // Balanced Slip-Dodge Escape: lets a defender dodge Beat 2 of a 2-hit double attack OR a telegraphed 3rd-hit sequence finisher!
      if(ink&&locked&&f.stun>0&&!f.knock&&!f.dizzy&&!f.juggle&&f.hitstun<=0&&!f.helpless&&!f.action&&!f.jumpDelay){
        const inMultiSlip=this.tick>=(f.multiDodgeAt||0)&&this.tick<=(f.multiDodgeUntil||0);
        const inSeqSlip=!!(other.action&&other.action.isSeqFinisher&&other.frame<other.action.start&&f.stun<=6);
        if(inMultiSlip||inSeqSlip){
          const dIdx=f.buffer.findIndex(it=>it.k==='dodge');
          const tapDash=!!(f.dashWanted&&f.dashWantedUntil>=this.tick&&axis===f.dashWanted);
          if(dIdx>=0||tapDash){
            const slipAxis=tapDash?f.dashWanted:axis;
            f.stun=0;f.blockStun=false;f.multiDodgeUntil=0;f.dashWanted=0;
            if(this.startDodge(f,slipAxis,st,P,true,true)){
              if(f.holdBufferKey==='dodge')f.holdBufferConsumed=true;
              if(dIdx>=0)f.buffer.splice(dIdx,1);
              f.downJustPressed=false;return;
            }
          }
        }
      }
      if(!locked&&(!ink||!f.helpless)){
        // Prioritize explicit Flash-Dash / Dodge inputs before older buffered attacks so players can always dash cleanly out of a landed double hit!
        if(ink){
          const dIdx=f.buffer.findIndex(it=>it.k==='dodge');
          if(dIdx>=0){
            const canDashOutMulti2=!!(f.action&&f.action.normal&&f.action.multiHit>1&&f.affected&&!f.affectedBlocked&&f.hitCount>=f.action.multiHit&&f.frame-f.hitAt>=4);
            const vsSeqFin=!!(other.action&&other.action.isSeqFinisher&&other.frame<other.action.start);
            if((!f.action||canDashOutMulti2)&&!f.jumpDelay){
              const prevAct=f.action;
              if(canDashOutMulti2){f.action=null;f.whiffPenalty=0;}
              if(this.startDodge(f,axis,st,P,vsSeqFin,false)){
                if(f.holdBufferKey==='dodge')f.holdBufferConsumed=true;
                f.buffer.splice(dIdx,1);f.downJustPressed=false;return;
              }
              if(canDashOutMulti2)f.action=prevAct;
            }
          }
        }
        for(let j=0;j<f.buffer.length;j++){
          const item=f.buffer[j];
          if(ink&&item.k==='dodge')continue;
          const multiPending=!!(f.action&&f.action.normal&&f.action.multiHit>1&&f.hitCount<f.action.multiHit&&f.frame<f.action.start+f.action.active);
          // In Ink mode, require a crisp post-hitstop follow-through beat (minCancel: 3-4f) before transitioning into the next combo hit,
          // strictly forbid whiff-cancelling (!f.affected), and lock heavy/unsafe moves on block so they remain truly punishable!
          const minCancel=ink?(f.action?.minCancel??6):0;
          const takeoffBase=f.jumpOriginY||(st?st.y:GROUND);
          const overDeck=!st||(f.x>=st.x1-8&&f.x<=st.x2+8);
          const risingTakeoff=ink&&overDeck&&item.k!=='jump'&&item.k!=='special'&&!item.isRecovery&&!f.ground&&f.airJumps>0&&f.y>takeoffBase-28&&f.vy<0&&[7,8,9].includes(direction(f));
          const nextStance=(!f.ground&&!risingTakeoff)?'air':f.keys.down?'crouch':'stand';
          const nextAngle=angleOf(f,nextStance);
          const nextTok=item.k[1]==='k'?'K':'P';
          const seqFinId=item.k!=='jump'&&item.k!=='special'&&!item.special&&!item.isSuper?resolveSeqFinisherId(f,nextAngle,this.tick):'';
          const dirBridgeId=item.k!=='jump'&&item.k!=='special'&&!item.special&&!item.isSuper&&!seqFinId?resolveDirBridgeId(f,other,nextAngle,nextStance,this.tick):'';
          const effMinCancel=(seqFinId||dirBridgeId)?Math.min(minCancel,4):minCancel;
          const afterBeat=!ink||(f.frame-f.hitAt>=effMinCancel);
          const launchExtra=(ink&&(f.action?.launch||f.action?.isDirBridge))?18:(seqFinId||dirBridgeId)?16:10;
          const cancelEnd=f.action?(ink?Math.max(f.action.start+f.action.active+launchExtra,f.hitAt+effMinCancel+launchExtra):(f.action.start+f.action.active+10)):0;
          const heavyUnsafe=!!(ink&&f.action&&(f.action.recovery>=26||f.action.charged>0||f.action.down||f.action.level==='high'||f.action.launch||f.action.judge||f.action.blockLocked||f.action.finisher));
          const blockLocked=!!(ink&&f.affectedBlocked&&heavyUnsafe);
          const inWindow=f.action&&f.action.normal&&f.affected&&!blockLocked&&!multiPending&&afterBeat&&f.frame<=cancelEnd;
          const isJabNext=ink&&!f.action?.finisher&&(f.action?.moveAnim==='jab_1'||f.action?.moveAnim==='jab_2_cross')&&nextTok==='P'&&nextStance==='stand'&&nextAngle==='neutral';
          const sameTail2=f.chainSeq.length>=2&&f.chainSeq[f.chainSeq.length-1]===nextTok&&f.chainSeq[f.chainSeq.length-2]===nextTok;
          // Grounded discipline: committed double-hit side moves play out cleanly without arbitrary attack/jump cancels (only Flash-Dash out after Beat 2, designed directional combo follow-ups, or 100% Super!)
          const maxNormalChain=ink?(f.ground?3:4):5;
          const allowDirFlow=!!((seqFinId||dirBridgeId)&&!f.affectedBlocked&&!f.action?.finisher&&!f.action?.isSeqFinisher&&!(f.action?.charged>0));
          const multi2NoCancel=!!(ink&&f.action&&f.action.normal&&f.action.multiHit>1&&!allowDirFlow);
          const heavyNoNormal=!!(ink&&!allowDirFlow&&f.ground&&f.action&&(f.action.finisher||f.action.down||f.action.level==='high'||f.action.charged>0||(f.action.recovery>=26&&!f.action.launch)));
          const diffNormal=item.k!=='jump'&&item.k!=='special'&&!item.special&&!item.isSuper&&!heavyNoNormal&&!multi2NoCancel&&(allowDirFlow||f.chainSeq.length<maxNormalChain)&&(
            allowDirFlow||isJabNext||(item.k[1]!==f.action?.id?.[1])||(nextAngle!==f.action?.angle)||(!sameTail2)
          );
          const cancel=inWindow&&(
            (item.isSuper&&f.superMeter>=100)||
            (!multi2NoCancel&&(item.special||item.k==='special'))||
            (!multi2NoCancel&&item.k==='jump'&&f.action.launch)||
            diffNormal
          )||((item.isSuper&&f.superMeter>=100)&&f.action&&!f.action.isSuper&&f.affected&&!blockLocked&&!multiPending);
          if(f.action&&!cancel)continue;
          if(item.k==='jump'){
            if(f.ground&&!f.jumpDelay&&(!f.airWalking||f.airJumps>0)){
              if(f.airWalking)f.airJumps=Math.max(0,f.airJumps-1);
              if(f.action&&f.action.launch)f.action=null;
              f.jumpDelay=f.affected?1:(ink?JUMP_SQUAT_FRAMES:4);
              if(ink){f.state='JUMP_SQUAT';f.stateFrame=0;f.shortHopReleased=!f.keys.up;}
            }else if(ink&&!f.ground&&!f.action&&!f.jumpDelay&&f.airJumps>0&&!item.fromHold){
              const side=f===this.f[0]?0:1;
              f.airJumps--;f.vy=-P.doubleJumpVel;
              if(axis!==0){f.dir=axis;f.vx=clamp(axis*Math.max(2.4,P.airMaxSpeed*0.95),-P.airMaxSpeed,P.airMaxSpeed);}
              f.ground=false;f.onMainStage=false;f.onPlatform=null;f.crouch=false;f.proxGuard=false;f.dropThrough=0;
              f.fastFalling=false;f.glide=false;f.tumble=false;f.state='AIR';f.stateFrame=0;
              window.WWScreen?.onEvent?.('doubleJump',{f,x:f.x,y:f.y,side});
              this.signal('doubleJump',{x:f.x,f,side});
            }else if(ink&&f.id==='priest'&&st&&!f.ground&&!f.action&&!f.jumpDelay&&!f.helpless&&!f.keys.down&&f.airJumps<=0&&!item.fromHold&&(f.airWalkCooldown||0)<=0&&(f.airWalkTime??PRIEST_AIRWALK_MAX)>0){
              // Pressing Jump once out of jumps immediately engages Miracle Air-Walk at current altitude!
              const bz=this.blastZone;
              const inBounds=bz?(f.x>bz.left+16&&f.x<bz.right-16&&f.y>bz.top+16&&f.y<bz.bottom-16):true;
              const offDist=f.x<st.x1?(st.x1-f.x):(f.x>st.x2?(f.x-st.x2):0);
              if(inBounds&&offDist<=230){
                f.ground=true;f.onMainStage=false;f.onPlatform=null;f.vy=0;f.fastFalling=false;f.tumble=false;
                f.airWalking=true;f.airWalkY=f.y;f.state=axis!==0?'WALK':'IDLE';f.stateFrame=0;
                window.WWScreen?.onEvent?.('airWalkStep',{f,x:f.x,y:f.y,side:f===this.f[0]?0:1});
              }else continue;
            }else continue;
          }else if(ink&&item.k==='special'){
            let m=null;
            if(f.keys.up&&!f.recoveryUsed&&!f.helpless)m=makeUpRecoveryMove(f);
            else if(f.id==='bored'&&f.ground)m=makeTakeANumberMove(f);
            else if(f.id==='roller'&&f.ground)m=makeMove('mp','punch',12,6,22,56,10,{impact:25,blockStun:13,hitstop:7,blockstop:5,minCancel:6,level:'high',stance:'stand',angle:'back',normal:true,gamble:true,slide:1.0,moveAnim:'roller_dice_roll',sfx:'coins_heavy',swing:'swing_purse',charStyle:'gambler'});
            else if(f.id==='janitor'&&f.ground)m=makeMove('mp','punch',11,8,24,84,10,{impact:26,blockStun:13,hitstop:7,blockstop:5,minCancel:6,level:'mid',stance:'stand',angle:'back',normal:true,pullIn:true,pullBehind:true,slide:0.5,moveAnim:'janitor_vac_pull',sfx:'robo_slam',swing:'swing_robo',charStyle:'spacemop'});
            else if(f.id==='shaolin'&&f.ground)m=makeMove('mp','punch',10,8,22,94,14,{impact:26,blockStun:14,hitstop:8,blockstop:5,minCancel:6,level:'mid',stance:'stand',angle:'fwd',normal:true,slide:4.2,bkb:42,kbg:118,launchAngle:34,moveAnim:'shaolin_cyclone_special',sfx:'staff_heavy',swing:'swing_heavy',charStyle:'bostaff'});
            else if(f.id==='buster'){
              if((f.limitTimer||0)>0){
                f.limitTimer=0;f.limitMeter=0;
                m=makeMove('buster_limit_beam','special',9,6,20,0,22,{arcShot:true,projKind:'limit_beam',down:true,bkb:58,kbg:148,launchAngle:36,impact:30,blockStun:16,hitstop:9,blockstop:6,moveAnim:'buster_blade_beam',sfx:'buster_heavy',swing:'swing_heavy',arcCfg:{vx:7.6,vy:0,g:0,yOff:34,radius:24,bounces:0,maxDist:360}});
              }else{
                m=makeMove('buster_limit_charge','special',4,36,8,0,0,{impact:0,blockStun:0,hitstop:0,moveAnim:'buster_limit_charge',charStyle:'bustersword'});
              }
            }else if(f.id==='samus'){
              if((f.chargeShot||0)>=22){
                const cRatio=clamp((f.chargeShot||0)/100,0.22,1);
                f.chargeShot=0;
                m=makeMove('samus_charge_fire','special',7,5,18,0,Math.round(10+cRatio*18),{arcShot:true,projKind:'charge_shot',down:cRatio>=0.65,charged:cRatio,bkb:Math.round(36+cRatio*28),kbg:Math.round(92+cRatio*58),launchAngle:36,impact:28,blockStun:16,hitstop:8,blockstop:5,moveAnim:'samus_charge_fire',sfx:'samus_shot',swing:'swing_gun',arcCfg:{vx:5.4+cRatio*3.4,vy:0,g:0,yOff:36,radius:Math.round(11+cRatio*13),bounces:0,maxDist:360,chargeRatio:cRatio}});
              }else{
                m=makeMove('samus_charge_shot','special',4,42,8,0,0,{impact:0,blockStun:0,hitstop:0,moveAnim:'samus_charge_shot',charStyle:'bountyhunter'});
              }
            }else if(f.id==='yogamom'){
              f.breathRing=26;
              m=makeMove('yoga_deep_breath','special',16,6,10,0,0,{impact:0,blockStun:0,hitstop:0,moveAnim:'yoga_deep_breath',charStyle:'wiifityoga'});
            }else if(f.id==='demoman'){
              const mine=this.shots.find(p=>p.owner===f&&p.projKind==='c4_mine'&&!p.dead);
              if(mine){
                mine.dead=true;f.c4Armed=false;
                const blastM=makeMove('c4_detonate','special',1,4,10,0,22,{down:true,bkb:58,kbg:148,launchAngle:58,impact:30,hitstop:10,sfx:'c4_boom',projKind:'c4_mine'});
                window.WWScreen?.onEvent?.('projLand',{p:mine,x:mine.x,y:mine.y,projKind:'c4_boom',owner:f,side:f===this.f[0]?0:1});
                this.signal('c4_boom',{x:mine.x,f});
                if(other&&!other.invul&&other.state!=='RESPAWN'&&Math.hypot(other.x-mine.x,(other.y-30)-mine.y)<=78){
                  this.hit({a:f,b:other,m:blastM,x:mine.x,y:mine.y-16,dir:other.x>=mine.x?1:-1,projectile:true,shot:mine});
                }
                m=makeMove('demoman_detonate','special',4,4,12,0,0,{impact:0,moveAnim:'demoman_c4_detonate',charStyle:'demoman'});
              }else{
                m=makeMove('demoman_c4_plant','special',9,5,17,0,14,{arcShot:true,projKind:'c4_mine',down:true,bkb:52,kbg:136,launchAngle:58,impact:26,blockStun:15,hitstop:7,moveAnim:'demoman_c4_plant',sfx:'c4_plant',arcCfg:{vx:1.2,vy:-1.2,g:0.24,yOff:14,radius:18,bounces:0,c4:true,fuse:480}});
              }
            }else if(f.id==='sniper'){
              m=makeMove('sniper_ricochet_snipe','special',12,5,20,0,15,{arcShot:true,projKind:'sniper_round',down:true,bkb:46,kbg:128,launchAngle:42,impact:26,blockStun:15,hitstop:7,moveAnim:'sniper_ricochet_snipe',sfx:'sniper_shot',arcCfg:{vx:7.6,vy:4.8,g:0.0,yOff:36,radius:13,bounces:1,ricochet:true,maxDist:420,pattern:'ricochet'}});
            }else if(f.id==='aegis'&&f.ground){
              m=makeMove('aegis_shield_punch','special',10,8,20,76,15,{down:true,armorPct:14,slide:4.4,bkb:48,kbg:126,launchAngle:36,impact:27,blockStun:15,hitstop:8,moveAnim:'aegis_shield_charge',sfx:'shield_heavy',swing:'swing_heavy',charStyle:'shieldknight'});
            }else if(f.id==='lancer'&&f.ground){
              m=makeMove('lancer_tilt_charge','special',10,10,22,102,16,{down:true,armorPct:10,slide:5.4,bkb:50,kbg:132,launchAngle:34,impact:27,blockStun:15,hitstop:8,moveAnim:'lancer_joust_double',sfx:'lance_heavy',swing:'swing_chop',charStyle:'joustlance'});
            }else if(f.id==='batter'&&f.ground){
              m=makeMove('batter_fastball','special',8,5,16,0,13,{arcShot:true,projKind:'baseball',down:true,bkb:42,kbg:116,launchAngle:38,impact:24,blockStun:14,hitstop:6,moveAnim:'batter_fastball',sfx:'bat_crack',arcCfg:{vx:6.8,vy:-0.20,g:0.012,yOff:38,radius:12,bounces:1,maxDist:300,vrot:0.48}});
            }else if(f.id==='noir'&&f.ground){
              m=makeMove('noir_revolver','special',9,4,18,0,15,{arcShot:true,projKind:'noir_bullet',down:true,bkb:46,kbg:124,launchAngle:36,impact:25,blockStun:14,hitstop:7,moveAnim:'noir_revolver',sfx:'rifle_shot',arcCfg:{vx:8.2,vy:0,g:0,yOff:38,radius:12,bounces:0,maxDist:310}});
            }else if(f.id==='kingpin'&&f.ground){
              m=makeMove('kingpin_thunderclap','special',12,6,21,0,18,{arcShot:true,projKind:'shockwave',down:true,armorPct:14,bkb:54,kbg:136,launchAngle:40,impact:28,blockStun:16,hitstop:8,moveAnim:'kingpin_thunderclap',sfx:'kingpin_heavy',arcCfg:{vx:5.4,vy:0,g:0,yOff:34,radius:22,bounces:0,maxDist:260}});
            }else if(f.id==='whip'){
              m=makeMove('whip_boomerang','special',10,5,18,0,14,{arcShot:true,projKind:'boomerang_sickle',down:true,bkb:44,kbg:120,launchAngle:38,impact:25,blockStun:14,hitstop:6,moveAnim:'whip_boomerang',sfx:'whip_crack',arcCfg:{vx:6.2,vy:-0.12,g:0,yOff:36,radius:15,bounces:0,maxDist:300,vrot:0.46,boomerang:true}});
            }else if(f.id==='breacher'&&f.ground){
              m=makeMove('breacher_flashbang','special',9,5,18,0,14,{arcShot:true,projKind:'flashbang',down:true,bkb:44,kbg:118,launchAngle:42,impact:26,blockStun:15,hitstop:7,moveAnim:'breacher_flashbang',sfx:'flashbang',arcCfg:{vx:4.2,vy:-4.0,g:0.24,yOff:36,radius:17,bounces:1,vrot:0.32}});
            }else if(f.id==='recon'){
              m=makeMove('recon_drone_deploy','special',9,5,18,0,13,{arcShot:true,projKind:'recon_drone',down:true,bkb:42,kbg:118,launchAngle:38,impact:24,blockStun:14,hitstop:6,moveAnim:'recon_drone_deploy',sfx:'drone_zap',arcCfg:{vx:3.8,vy:0,g:0,yOff:46,radius:16,bounces:0,maxDist:320,hitsLeft:2,drone:true}});
            }else if(f.id==='elektra'){
              m=makeMove('elektra_sai_drill','special',8,10,18,84,15,{down:true,invulStart:2,invulEnd:7,slide:5.4,bkb:46,kbg:128,launchAngle:34,impact:26,blockStun:14,hitstop:7,moveAnim:'elektra_sai_drill',sfx:'sai_heavy',swing:'swing_chop',charStyle:'twinsai'});
            }
            else if(f.ground){
              const sk=INK_SKILLS[f.style]?.[0];
              m=sk?spOf(sk):normal(f,'mp','crouch',gap,this.shots.some(p=>p.owner===f&&p.arc));
            }else if(!f.recoveryUsed&&!f.helpless)m=makeUpRecoveryMove(f);
            if(!m||!this.begin(f,m,1,'special'))continue;
            f.jumpDelay=0;
          }else{
            let m;
            const throwGap=ink?46:(f.style==='zangief'?42:38);
            const canThrowKey=ink?(item.k==='hp'||item.k==='hk'):['mp','hp','mk','hk'].includes(item.k);
            const hasActiveArc=ink&&this.shots.some(p=>p.owner===f&&p.arc);
            const isKickBtn=item.k[1]==='k';
            // Up + L (Kick Up) = Saving Up-Recovery Attack everywhere; Up + K (Strike Up) = Dedicated Up-Strike / Up-Slash!
            const isUpRecInput=ink&&!item.isSuper&&!item.special&&!f.recoveryUsed&&!f.helpless&&(item.isRecovery||(isKickBtn&&f.keys.up&&!f.action));
            const isDashingOrRunning=ink&&(f.state==='DASH_START'||(f.state==='RUN'&&Math.abs(f.vx)>=((P.walkSpeed||2.0)*1.02)));
            if(item.isSuper&&f.superMeter>=100&&f.ground)m=superOf(f);
            else if(item.special&&f.ground)m=spOf(item.special);
            else if(isUpRecInput)m=makeUpRecoveryMove(f);
            else if(seqFinId){
              m=makeSequenceFinisher(f,seqFinId,item.k,gap);
              f.dirSeq.length=0;f.dirSeqUntil=0;
            }else if(dirBridgeId){
              m=makeDirBridgeMove(f,dirBridgeId,item.k,gap);
            }else if(ink&&!f.action&&f.ground&&f.parryRiposteWindow>0&&!f.keys.down&&!f.keys.up){
              f.parryRiposteWindow=0;m=makeContextualMove(f,'parry_riposte',item.k,gap);
            }else if(ink&&!f.action&&f.ground&&f.pivotWindow>0&&!f.keys.down&&!f.keys.up){
              f.pivotWindow=0;m=makeContextualMove(f,'pivot_tilt',item.k,gap);
            }else if(ink&&!f.action&&f.ground&&isDashingOrRunning&&!f.keys.down&&!f.keys.up&&axis!==-f.dir){
              m=makeContextualMove(f,'dash_attack',item.k,gap);
            }else if(!f.action&&f.ground&&!f.keys.down&&!f.keys.up&&axis!==0&&gap<=throwGap&&canThrowKey&&other.ground&&Math.abs(f.y-other.y)<=8&&!other.knock&&!other.juggle&&!other.stun)m=THROW;
            else m=normal(f,item.k,nextStance,gap,hasActiveArc);
            if(!this.begin(f,m,strength(item.k),item.k))continue;
            f.jumpDelay=0;
          }
          if(ink&&item.k===f.holdBufferKey)f.holdBufferConsumed=true;
          f.buffer.splice(j,1);break;
        }
      }
      if(f.autoChase>0&&!locked){
        if(--f.autoChase===0&&f.ground){
          f.ground=false;f.onMainStage=false;f.onPlatform=null;f.y=Math.min(f.y-1,(st?st.y:GROUND)-1);f.vy=-6.7;f.vx=f.dir*2.1;f.crouch=false;f.action=null;f.airLiftUsed=false;
          if(ink){f.state='AIR';f.stateFrame=0;}
          window.WWScreen?.onEvent?.('chase',f);this.signal('airLift',{x:f.x,f});
        }
      }
      if(f.jumpDelay&&!locked&&!f.action){
        if(ink&&!f.keys.up)f.shortHopReleased=true;
        if(!--f.jumpDelay){
          f.jumpOriginY=f.y;
          f.ground=false;f.onMainStage=false;f.onPlatform=null;f.crouch=false;f.proxGuard=false;f.airLiftUsed=false;f.airWalking=false;
          if(ink){
            const isShort=f.shortHopReleased;
            f.vy=-(isShort?(P.jumpVel*(P.shortHopMul||0.72)):P.jumpVel);
            f.vx=clamp(f.vx*0.75+axis*P.airMaxSpeed*0.55,-P.airMaxSpeed,P.airMaxSpeed);
            f.fastFalling=false;f.airFrames=0;f.state='AIR';f.stateFrame=0;
          }else{
            const fa=attrOf(f);
            f.vy=-fa[1];f.vx=axis*fa[5];
          }
          this.signal('jump',{x:f.x,f});
          window.WWScreen?.onEvent?.('jump',f);
        }
      }
      let dx=0;
      const m=f.action,active=m&&!f.charging&&f.frame>=m.start&&f.frame<m.start+m.active;
      const holdingCharge=!!(ink&&f.holdKey&&f.keys[f.holdKey]&&m&&CHARGEABLE_ANGLES.has(m.angle)&&!m.contextual);
      if(ink&&m&&m.normal&&!f.swingPlayed&&!f.charging&&!holdGate&&!holdingCharge&&f.frame>=Math.max(0,m.start-1)){
        f.swingPlayed=true;this.signal(this.swingCue(f,m),{x:f.x,f,m});
      }
      // Realistic prop-hitting-ground foley on overhead / downward ground-slam moves & 3rd-hit signature slams!
      if(ink&&m&&!f.charging&&f.ground&&f.frame===m.start+1){
        const ma=m.moveAnim||'';
        const isSeqSlam=(ma==='seq_ss_down'||ma==='seq_sss_burst');
        const propGround=
          (ma==='mariachi_kabong_slam'||(ma==='seq_ss_down'&&f.id==='guile'))?'guitar_ground':
          (ma==='robber_sack_slam'||(ma==='seq_ss_down'&&f.id==='robber'))?'sack_ground':
          (ma==='granny_bag_slam'||(ma==='seq_ss_down'&&f.id==='chunli'))?'grocery_bag_ground':
          (ma==='cop_stop_sign'||(isSeqSlam&&f.id==='ryu'))?'stop_sign_ground':
          (ma==='bored_judge_stamp'||(isSeqSlam&&f.id==='bored'))?'gavel_ground':
          (ma==='hawk_robo_slam'||(isSeqSlam&&f.id==='dhalsim'))?'robo_ground':
          ma==='slump_bottle_overhead'?'bottle_ground':
          (ma==='bubba_shovel_slam'||(isSeqSlam&&f.id==='bubba'))?'shovel_heavy':
          (ma==='knight_flail_slam'||(isSeqSlam&&f.id==='knight'))?'mace_heavy':
          (ma==='news_headline_slam'||(isSeqSlam&&f.id==='news'))?'paper_heavy':
          (ma==='cave_ground_pound'||(isSeqSlam&&f.id==='caveman'))?'cave_quake':
          (ma==='swatter_wall_splat'||(isSeqSlam&&f.id==='swatter'))?'swatter_heavy':
          (ma==='axeman_timber_fall'||(isSeqSlam&&f.id==='axeman'))?'axe_heavy':
          (ma==='monkey_ground_slap'||(isSeqSlam&&f.id==='monkey'))?'monkey_heavy':
          (ma==='paladin_crown_breaker'||(isSeqSlam&&f.id==='paladin'))?'paladin_heavy':
          (ma==='priest_exorcism_slam'||(isSeqSlam&&f.id==='priest'))?'priest_heavy':
          (ma==='shaolin_pole_kick'||ma==='shaolin_pole_airkick')?'staff_crack':
          (isSeqSlam&&f.id==='zangief')?'groundPound':
          (ma==='skel_rib_slam'||(isSeqSlam&&f.id==='ken'))?'bone_ground':'';
        if(propGround)this.signal(propGround,{x:f.x+f.dir*24,f,m});
        if(ma==='cave_ground_pound'||ma==='axeman_timber_fall'||ma==='swatter_wall_splat'||ma==='monkey_ground_slap'||ma==='paladin_crown_breaker'||ma==='priest_exorcism_slam'||(isSeqSlam&&(f.id==='caveman'||f.id==='axeman'||f.id==='swatter'||f.id==='monkey'||f.id==='paladin'||f.id==='priest'))){
          window.WWScreen?.onEvent?.('groundPoundLand',{f,x:f.x+f.dir*26,side:f===this.f[0]?0:1});
        }
      }
      // APOLLO (janitor): Active Lunar Gravity Tractor-Beam — pulls nearby opponents TOWARDS Apollo before slingshotting them behind him!
      if(ink&&m&&m.pullBehind&&!f.charging&&f.frame>=Math.max(1,m.start-3)&&f.frame<m.start+m.active+2&&other&&!other.invul&&other.state!=='RESPAWN'){
        const ahead=(other.x-f.x)*f.dir;
        const dy=Math.abs(this.fightHeight(f)-this.fightHeight(other));
        if(ahead>6&&ahead<=(m.range||80)+66&&dy<74){
          const pullStep=other.guard?0.9:2.9;
          other.x-=f.dir*pullStep;
          if(!other.ground)other.vx=clamp((other.vx||0)-f.dir*0.55,-5.5,5.5);
          if(f.frame%3===0)window.WWScreen?.onEvent?.('lunarPull',{f,other,x:other.x,y:other.y-34,dir:f.dir,side:f===this.f[0]?0:1});
        }
      }
      if(m&&!f.charging&&f.frame===m.start){
        if(m.shot)this.shots.push({owner:f,x:f.x+f.dir*26,y:f.y-(m.level==='low'?15:36),dir:f.dir,speed:(m.id==='sonicboom'?2.6:3)+f.power+(this.tick%2)*.5,m});
        // Bored Guy Office Debris Flick (5-arc anti-repeat trajectory table!)
        if(ink&&m.officeDebris){
          const arcs=window.WWInkConfig?.BORED_KIT?.OFFICE_DEBRIS?.arcs||FALLBACK_OFFICE_ARCS;
          const recent=Array.isArray(f.debrisRecentArcs)?f.debrisRecentArcs:[];
          const pool=arcs.filter(ar=>!recent.includes(ar.id));
          const pick=(pool.length?pool:arcs)[Math.floor(this.rand()*(pool.length||arcs.length))];
          f.debrisRecentArcs=[...recent.slice(-1),pick.id];
          const backMod=axis===-f.dir?{vxMul:0.72,vyMul:1.18}:axis===f.dir?{vxMul:1.24,vyMul:0.82}:{vxMul:1,vyMul:1};
          const sx=f.x+f.dir*18,sy=f.y-36;
          const vx=f.dir*pick.vx*backMod.vxMul,vy=pick.vy*backMod.vyMul;
          const shot={
            owner:f,x:sx,y:sy,startX:sx,dir:f.dir,vx,vy,speed:Math.abs(vx),gravity:pick.g,
            rot:0,vrot:(pick.vrot||0.30)*f.dir,age:0,radius:14,
            arc:true,roll:false,bounces:0,maxDist:280,
            projKind:pick.prop,kind:pick.prop,debrisArcId:pick.id,m,hitsLeft:1,hitCd:0,dead:false
          };
          this.shots.push(shot);
          window.WWScreen?.onEvent?.('projSpawn',{p:shot,owner:f,x:sx,y:sy,dir:f.dir,projKind:pick.prop,arcId:pick.id,side:f===this.f[0]?0:1});
          this.signal('arc_lob',{x:sx,f,m,projKind:pick.prop});
        }else if(ink&&m.arcShot&&m.arcCfg){
          const cfg=m.arcCfg,chargeT=m.charged?clamp((m.charged-0.25)/0.75,0,1):0;
          let vx=f.dir*cfg.vx*(1+chargeT*0.24),vy=cfg.vy*(1+chargeT*0.10);
          const sx=f.x+f.dir*20,sy=f.y-(cfg.yOff||34);
          if(cfg.aimed&&other){
            const tx=f.sniperAim?f.sniperAim.tx:other.x;
            const ty=f.sniperAim?f.sniperAim.ty:(this.fightHeight(other)-36);
            const dxA=tx-sx,dyA=ty-sy,distA=Math.max(12,Math.hypot(dxA,dyA));
            const spd=Math.max(8.5,cfg.vx||9.2);
            const aimDx=(dxA*f.dir>8)?dxA:(f.dir*Math.max(40,Math.abs(dxA)));
            const dNorm=Math.max(12,Math.hypot(aimDx,dyA));
            vx=(aimDx/dNorm)*spd;vy=(dyA/dNorm)*spd;
          }
          if(cfg.morphBomb){f.morphBall=26;if(!f.ground&&f.vy>0)f.vy=Math.min(f.vy,1.2);}
          if(cfg.sunHeal){f.damagePct=Math.max(0,(f.damagePct||0)-2);f.hp=Math.min(f.maxHp,f.hp+3);}
          const shot={
            owner:f,x:sx,y:sy,startX:sx,dir:f.dir,vx,vy,speed:Math.abs(vx),gravity:cfg.g||0,
            rot:0,vrot:(cfg.vrot||0.25)*f.dir,age:0,radius:cfg.radius||16,
            arc:true,roll:!!cfg.roll,bounces:cfg.bounces||0,maxDist:cfg.maxDist||260,
            boomerang:!!cfg.boomerang,homing:!!cfg.homing,morphBomb:!!cfg.morphBomb,c4:!!cfg.c4,
            ricochet:!!cfg.ricochet,drone:!!cfg.drone,fuse:cfg.fuse||0,chargeRatio:cfg.chargeRatio||0,
            projKind:m.projKind,kind:m.projKind,charged:m.charged||0,m,hitsLeft:cfg.hitsLeft||1,hitCd:0,dead:false
          };
          this.shots.push(shot);
          window.WWScreen?.onEvent?.('projSpawn',{p:shot,owner:f,x:sx,y:sy,dir:f.dir,projKind:m.projKind,side:f===this.f[0]?0:1});
          this.signal(m.sfx||'arc_lob',{x:sx,f,m,projKind:m.projKind});
        }
        // Per-Fighter Up-Recovery Impulse & Burglar Grappling-Rope Tether Snap!
        if(ink&&m.isRecovery){
          const prof=m.recoverySpec||recoveryOf(f);
          let tethered=false;
          if(prof.tetherRange>0&&st&&f.tetherCount<(prof.maxTethers||2)){
            const ledges=[
              {side:'left', x:st.x1,y:st.y,faceReq:1},
              {side:'right',x:st.x2,y:st.y,faceReq:-1}
            ];
            let bestL=null,bestD=Infinity;
            for(const L of ledges){
              // Require clear outside-side line-of-sight so tether NEVER teleports through solid stage rock!
              const onOutside=(L.side==='left'&&f.x<=L.x+8)||(L.side==='right'&&f.x>=L.x-8);
              if(!onOutside||f.y<L.y-24)continue;
              const dist=Math.hypot(L.x-f.x,L.y-(f.y-36));
              if(dist<=prof.tetherRange&&dist<bestD){bestD=dist;bestL=L;}
            }
            if(bestL){
              f.tetherCount++;
              this.snapToLedge(f,other,bestL,st);
              tethered=true;
            }
          }
          if(!tethered){
            const stageMid=st?(st.x1+st.x2)*0.5:192;
            const aimDir=axis!==0?axis:(f.x<stageMid?1:-1);
            f.dir=aimDir;
            if(f.ground)f.y-=1;
            f.ground=false;f.onMainStage=false;f.onPlatform=null;f.airWalking=false;
            f.vy=-(prof.vyBoost||9.0);
            f.vx=aimDir*(prof.vxBoost||3.0);
          }
        }
        if(m.rise){
          f.ground=false;f.onMainStage=false;f.onPlatform=null;f.airWalking=false;f.vy=-6.7-f.power*.85-(m.isSuper?1.0:0);
          f.vx=f.dir*((f.style==='ken'&&m.id==='shoryuken'?1.55:1.25)+f.power*.35+(m.isSuper?.8:0));
          window.WWScreen?.onEvent?.('rise',f);
        }
        if(m.riseHop){
          if(f.ground)f.y-=1;
          f.ground=false;f.onMainStage=false;f.onPlatform=null;f.airWalking=false;f.vy=ink?-3.4:-5.5;
          f.vx=m.riseHop===2?f.dir*(ink?1.4:2.0):m.riseHop===-1?-f.dir*(ink?1.2:1.6):f.dir*0.45;
          f.airLiftUsed=false;window.WWScreen?.onEvent?.('rise',f);
        }
        if(m.dive&&!f.ground){f.vx=f.dir*3.6;f.vy=Math.max(f.vy,3.5);}
        if(ink&&m.sideAir&&!f.ground){f.vx=f.dir*(m.angle==='airback'?2.4:3.2);f.vy=Math.min(f.vy,0.35);}
        if(!ink&&m.airLift&&!m.isRecovery&&!f.ground&&!f.airLiftUsed){
          f.airLiftUsed=true;f.vy=Math.min(f.vy,0)-4.4;f.vx=f.dir*1.65;
          window.WWScreen?.onEvent?.('airLift',f);this.signal('airLift',{x:f.x,f});
        }
        if(m.groundPound&&!f.ground){
          if(ink&&m.meteorSpike&&!other.ground){
            f.vy=Math.max(f.vy,7.2);f.vx=f.dir*clamp((other.x-f.x)*f.dir*0.08,0.4,2.2);
          }else{
            f.vy=Math.max(f.vy,8.8);f.vx*=0.25;
          }
          window.WWScreen?.onEvent?.('groundPoundStart',f);
        }
      }
      // Super projectile volleys (Classic / Boss volleys)
      if(m&&m.volley&&f.frame>=m.start){
        const rel=f.frame-m.start;
        if(rel%m.volley.gap===0){
          const idx=rel/m.volley.gap;
          if(idx<m.volley.count){
            const yOff=m.volley.kind==='supertiger'?(idx===0?38:16):m.volley.kind==='bullet'?(36+(idx%2?4:-3)):36;
            this.shots.push({
              owner:f,x:f.x+f.dir*26,y:f.y-yOff,dir:f.dir,speed:m.volley.speed,m,
              kind:m.volley.kind,hitsLeft:m.volley.hits||1,hitCd:0,radius:m.volley.radius||16,isSuper:true
            });
            window.WWScreen?.onEvent?.('volley',{f,kind:m.volley.kind,idx,x:f.x+f.dir*26,y:f.y-yOff,dir:f.dir});
            this.signal('volley',{x:f.x+f.dir*26,f,m});
          }
        }
      }
      const prevX=f.x;
      if(!f.ground){
        const prevY=f.y;
        if(ink){
          f.airFrames++;
          // Double-tap Left/Right mid-air triggers a crisp horizontal Air Flash-Dash (1 per airtime, blocked once Up-Recovery is spent!)
          const tapAirDash=(!locked&&!m&&!f.helpless&&!f.airDodgeUsed&&!f.recoveryUsed&&f.dashWanted&&f.dashWantedUntil>=this.tick&&axis===f.dashWanted);
          if(tapAirDash){
            f.dashWanted=0;
            if(this.startDodge(f,axis,st,P)){f.downJustPressed=false;return;}
          }
          // Finite umbrella glide duration (42f) — folds cleanly into helpless freefall so NO fighter can float infinitely!
          if(f.glide&&f.glideTimer>0&&--f.glideTimer<=0){
            f.glide=false;f.helpless=true;f.state='HELPLESS';f.stateFrame=0;
          }
          // APOLLO (janitor) O2 Jetpack Fuel Tank: hold Jump mid-air to freely float & steer while fuel lasts; empties to lockout & refills on ground/ledge!
          let jetThrust=false;
          if(f.id==='janitor'){
            const canJet=!locked&&f.keys.up&&f.airFrames>=7&&!(f.jetLockout>0)&&(f.jetFuel??100)>0&&(!m||m.isRecovery);
            if(canJet){
              jetThrust=true;f.jetActive=true;f.helpless=false;f.glide=false;f.fastFalling=false;
              const ceilY=st?(st.y-135):40;
              f.vy=f.y>ceilY?approach(f.vy,-1.75,0.52):approach(f.vy,0.05,0.45);
              if(axis!==0)f.vx=approach(f.vx,axis*P.airMaxSpeed*1.18,P.airAccel*1.28);
              else f.vx=approach(f.vx,0,P.airAccel*0.30);
              f.jetFuel=Math.max(0,(f.jetFuel??100)-0.95);
              if(this.tick%10===0)this.signal('jetpack_thrust',{x:f.x,f});
              if(f.jetFuel<=0){f.jetActive=false;f.jetLockout=36;jetThrust=false;}
            }else{
              f.jetActive=false;
              if(f.jetLockout>0)f.jetLockout--;
              else f.jetFuel=Math.min(100,(f.jetFuel??100)+0.16);
            }
          }
          if(f.airWalkDropLock>0)f.airWalkDropLock--;
          // FATHER INK (priest) AUTO MIRACLE AIR-WALK: automatically triggers the instant he is OUT OF JUMPS (airJumps <= 0)
          // and begins descending (vy >= 0) — anywhere in the arena (over stage OR offstage!), unless holding Down to drop!
          if(f.id==='priest'&&st&&!locked&&!m&&!f.helpless&&!f.keys.down&&!(f.airWalkDropLock>0)&&f.airJumps<=0&&f.vy>=0&&(f.airWalkCooldown||0)<=0&&(f.airWalkTime??PRIEST_AIRWALK_MAX)>0){
            const bz=this.blastZone;
            const inBounds=bz?(f.x>bz.left+16&&f.x<bz.right-16&&f.y>bz.top+16&&f.y<bz.bottom-16):true;
            const offEdge=f.x<st.x1-6||f.x>st.x2+6;
            const offDist=f.x<st.x1?(st.x1-f.x):(f.x>st.x2?(f.x-st.x2):0);
            if(inBounds&&offDist<=230&&(offEdge||f.y<st.y-4)){
              f.ground=true;f.onMainStage=false;f.onPlatform=null;f.vy=0;f.fastFalling=false;f.tumble=false;
              f.airWalking=true;f.airWalkY=f.y;f.state=axis!==0?'WALK':'IDLE';f.stateFrame=0;
              if(f.airWalkTick!==this.tick){
                f.airWalkTick=this.tick;
                f.airWalkTime=Math.max(0,(f.airWalkTime??PRIEST_AIRWALK_MAX)-1);
                f.airWalkFrames=PRIEST_AIRWALK_MAX-f.airWalkTime;
                window.WWScreen?.onEvent?.('airWalkStep',{f,x:f.x,y:f.y,side:f===this.f[0]?0:1});
                if(f.airWalkTime<=0){f.airWalking=false;f.airWalkCooldown=PRIEST_AIRWALK_RESET;f.ground=false;f.state='AIR';f.vy=0.5;}
              }
              f.downJustPressed=false;
              return;
            }
          }
          // FATHER INK 3-SECOND RESET TICK WHILE AIRBORNE (strict 180f cooldown when depleted!)
          if(f.id==='priest'&&!f.airWalking&&f.airWalkTick!==this.tick){
            if((f.airWalkCooldown||0)>0){
              f.airWalkTick=this.tick;
              if(--f.airWalkCooldown<=0){f.airWalkCooldown=0;f.airWalkTime=PRIEST_AIRWALK_MAX;f.airWalkFrames=0;}
            }
          }
          const driftScale=f.helpless?0.65:(f.glide?0.85:1.0);
          if(!jetThrust&&!locked&&!(m&&(m.dive||m.groundPound||m.rise||m.id==='rollbounce'))){
            if(axis!==0)f.vx=approach(f.vx,axis*P.airMaxSpeed*driftScale,P.airAccel*driftScale);
            else f.vx=approach(f.vx,0,P.airAccel*0.22);
          }
          // Fast-Fall (tap down at/after apex, or buffered via Hitfall!)
          if(!jetThrust&&!f.fastFalling&&!f.helpless&&!f.glide&&!locked&&f.vy>=-0.4&&(f.downJustPressed||f.hitfallBuffered)){
            f.fastFalling=true;f.hitfallBuffered=false;
            f.vy=Math.max(f.vy,P.fastFallSpeed);
            window.WWScreen?.onEvent?.('fastFallSpark',{f,x:f.x,y:f.y-34,side:f===this.f[0]?0:1});
            this.signal('fastFallSpark',{x:f.x,f});
          }
          if(!jetThrust){
            const sideAirGlide=!!(m&&m.sideAir&&f.frame>=m.start&&f.frame<m.start+m.active);
            const grav=(m&&m.meteorSpike&&f.frame<m.start)?0.16:(sideAirGlide?P.gravity*0.52:(f.juggle>0?P.gravity*0.84:(f.glide?P.gravity*0.64:P.gravity)));
            const termVy=f.glide?(P.fallSpeed*(f.glideFallMul||0.68)):(f.fastFalling?P.fastFallSpeed:P.fallSpeed);
            f.vy=Math.min(termVy,f.vy+grav);
          }
          f.y+=f.vy;dx=f.vx;
          if(st){
            f.x+=dx+f.carry;f.carry*=.70;if(Math.abs(f.carry)<.04)f.carry=0;
            const col=this.resolveStageBodyCollision(f,prevX,prevY,st,P);
            if(col!=='LANDED'&&col!=='BOUNCED'){
              this.tryLedgeGrab(f,other,st);
            }
            if(f.ground&&!f.action&&!f.stun&&!f.knock&&Math.abs(f.x-other.x)>4)f.dir=other.x>f.x?1:-1;
            f.downJustPressed=false;
            return;
          }
          // Fallback ground landing (e.g. bonus stage where mainStage is null)
          if(f.y>=GROUND){
            f.y=GROUND;f.ground=true;f.vy=0;f.vx=0;f.airJumps=f.maxAirJumps||1;f.helpless=false;f.glide=false;f.recoveryUsed=false;f.airDodgeUsed=false;f.fastFalling=false;
            if(m&&(m.stance==='air'||m.id==='rollbounce'||m.isRecovery))f.action=null;
            f.state='IDLE';
          }
        }else{
          const grav=f.style==='dhalsim'?.28:.45;
          f.vy+=grav;f.y+=f.vy;dx=f.vx;
          if(f.knockAir&&!f.wallBounced&&Math.abs(f.vx)>=2.4&&((f.x<=19&&f.vx<0)||(f.x>=W-19&&f.vx>0))){
            f.wallBounced=true;f.knock=0;f.knockAir=false;f.juggle=34;f.juggleHits=0;
            f.vx=f.x<=19?2.5:-2.5;f.vy=-5.3;this.freeze=Math.max(this.freeze,7);
            window.WWScreen?.onEvent?.('wallBounce',{f,x:f.x<=19?17:W-17,y:f.y-36,side:f===this.f[0]?1:0});
            this.signal('wallBounce',{x:f.x<=19?17:W-17,f});
          }
          if(f.y>=GROUND){
            f.airLiftUsed=false;f.onPlatform=null;f.airJumps=f.maxAirJumps||1;f.airWalking=false;f.airWalkFrames=0;
            if(f.groundBouncePending){
              f.groundBouncePending=false;f.ground=false;f.y=GROUND-2;f.vy=-5.9;f.vx*=0.45;
              f.juggle=34;f.juggleHits=0;f.knock=0;f.knockAir=false;this.freeze=Math.max(this.freeze,6);
              window.WWScreen?.onEvent?.('groundBounce',{f,x:f.x,side:f===this.f[0]?1:0});
              this.signal('groundBounce',{x:f.x,f});
            }else{
              const wasGroundPound=!!(m&&m.groundPound);
              f.y=GROUND;f.ground=true;f.vy=0;f.vx=0;
              if(wasGroundPound){
                window.WWScreen?.onEvent?.('groundPoundLand',{f,x:f.x,side:f===this.f[0]?0:1});
                this.signal('groundPound',{x:f.x,f,m});
                if(!f.affected&&other.ground&&!other.invul&&!other.knock&&Math.abs(other.x-f.x)<=56){
                  const waveM={...m,id:'groundpound_wave',damage:Math.max(6,Math.round(m.damage*.7)),launch:true,groundPound:false,level:'low'};
                  this.hit({a:f,b:other,m:waveM,x:other.x,y:GROUND-10,dir:other.x>=f.x?1:-1});
                }
              }else{
                window.WWScreen?.onEvent?.(f.knockAir?'thud':'land',f);
              }
              if(f.knockAir){f.knockAir=false;f.knock=22;}
              if(f.juggle){f.juggle=0;f.juggleHits=0;f.knock=14;}
              if(m&&(m.stance==='air'||m.id==='rollbounce'))f.action=null;
              if(!f.action&&!f.stun&&!f.knock&&Math.abs(f.x-other.x)>4)f.dir=other.x>f.x?1:-1;
            }
          }
        }
      }else if(ink&&!locked&&f.ground&&!f.jumpDelay&&m&&m.normal&&m.multiHit>1&&f.affected&&!f.affectedBlocked&&f.hitCount>=m.multiHit&&f.frame-f.hitAt>=4&&f.dashWanted&&f.dashWantedUntil>=this.tick&&axis===f.dashWanted){
        // Allow crisp double-tap Flash-Dash right out of a landed double-hit's Beat-2 recovery!
        f.action=null;f.whiffPenalty=0;
        f.dir=axis;f.state='DASH_START';f.stateFrame=0;
        f.vx=axis*P.runSpeed*1.12;f.dashWanted=0;f.walkHoldFrames=0;
        this.signal('dash',{x:f.x,f,back:false});
      }else if(!locked&&!m&&!f.crouch&&!f.jumpDelay&&!f.proxGuard){
        if(ink){
          // Smash Ground Movement FSM (DASH_START / RUN / TURNAROUND / WALK / IDLE with traction!)
          const tapDash=(f.dashWanted&&f.dashWantedUntil>=this.tick&&axis===f.dashWanted);
          if(tapDash&&(f.state==='IDLE'||f.state==='WALK'||(f.state==='DASH_START'&&axis===-f.dir))){
            f.dir=axis;f.state='DASH_START';f.stateFrame=0;
            f.vx=axis*P.runSpeed*1.08;f.dashWanted=0;f.walkHoldFrames=0;
          }else if(f.state==='DASH_START'){
            f.stateFrame++;
            if(f.stateFrame>=11){
              f.state=(axis===f.dir)?'RUN':'IDLE';f.stateFrame=0;
            }
          }else if(f.state==='RUN'){
            if(axis===-f.dir){
              f.state='TURNAROUND';f.stateFrame=0;f.dir=axis;f.pivotWindow=4;
            }else if(axis===0){
              f.vx=approach(f.vx,0,P.traction);
              if(Math.abs(f.vx)<0.12){f.vx=0;f.state='IDLE';f.stateFrame=0;}
            }else{
              f.vx=approach(f.vx,axis*P.runSpeed,P.groundAccel);
            }
          }else if(f.state==='TURNAROUND'){
            f.vx=approach(f.vx,0,P.traction*1.45);
            if(++f.stateFrame>=6){
              f.state=(axis===f.dir)?'RUN':'IDLE';f.stateFrame=0;
              if(f.state==='RUN')f.vx=f.dir*P.runSpeed*0.85;
            }
          }else if(axis!==0){
            if(!back){
              f.walkHoldFrames++;
              if(f.walkHoldFrames>4){
                f.state='RUN';f.stateFrame=0;
                f.vx=approach(f.vx,axis*P.runSpeed,P.groundAccel);
              }else{
                f.state='WALK';
                f.vx=approach(f.vx,axis*P.walkSpeed,P.groundAccel);
              }
            }else{
              // Brisk athletic backpedal while facing opponent (keeps guard & back-charge specials rock-solid; double-tap away or Shift Flash-Dash for instant full-speed retreat!)
              f.walkHoldFrames=0;f.state='WALK';
              f.vx=approach(f.vx,axis*(P.walkBackSpeed||P.walkSpeed*0.80),P.groundAccel);
            }
          }else{
            f.walkHoldFrames=0;
            f.vx=approach(f.vx,0,P.traction);
            if(Math.abs(f.vx)<0.05){f.vx=0;f.state='IDLE';}
          }
          dx=f.vx;
          if(Math.abs(dx)>0.2&&((this.tick+(f===this.f[0]?0:7))%14===0))this.signal('step',{x:f.x,f});
        }else{
          const fa=attrOf(f);
          dx=axis*(back?fa[4]:fa[0]);
        }
      }else if(ink&&f.ground){
        f.walkHoldFrames=0;
        f.vx=approach(f.vx,0,P.traction);
        if(!m&&!locked&&!f.jumpDelay){
          f.state=f.proxGuard||f.guard?'GUARD':f.crouch?'CROUCH':'IDLE';
        }
      }
      if(f.flow){
        if(!locked&&f.ground){dx=f.flow.vx;f.flow.vx*=.91;}
        if(--f.flow.frames<=0)f.flow=null;
      }
      if(active&&m.slide&&!(ink&&m.normal&&m.level==='low'&&f.affected&&!(m.multiHit>1)))dx=m.slide*f.dir*(.92+.08*f.power);
      let nextX=(ink&&st)?(f.x+dx+f.carry):clamp(f.x+dx+f.carry,17,W-17);
      // Smash Edge-Slip Protection: active block/blockstun, stationary crouch, and grounded attacks/flows clamp to deck edges;
      // intentional walking/running off the cliff or taking hitstun/knockback goes freely into open void!
      if(ink&&st&&f.ground&&!f.airWalking&&!f.knock&&!f.hitstun&&!(f.stun>0&&!f.blockStun)){
        if(f.blockStun||f.proxGuard||(f.crouch&&axis===0)||!!f.action||!!f.flow){
          nextX=clamp(nextX,st.x1+4,st.x2-4);
        }
      }
      // Ink Clean Silhouette Spacing: clamp forward attack/flow lunge so fighters NEVER overlap heads!
      if(ink&&this.phase==='fight'&&(f.action||f.flow)&&Math.abs(this.fightHeight(f)-this.fightHeight(other))<44){
        const sep=(HEAVY_BODY.has(f.style)||HEAVY_BODY.has(other.style))?42:38;
        if(prevX<=other.x&&nextX>other.x-sep)nextX=Math.min(prevX,other.x-sep);
        else if(prevX>other.x&&nextX<other.x+sep)nextX=Math.max(prevX,other.x+sep);
        if(!st)nextX=clamp(nextX,17,W-17);
      }
      f.x=nextX;f.carry*=.70;if(Math.abs(f.carry)<.04)f.carry=0;
      if(ink){
        if(f.ground&&f.id==='janitor'){f.jetActive=false;f.jetFuel=Math.min(100,(f.jetFuel??100)+1.8);if(f.jetFuel>=18)f.jetLockout=0;}
        this.checkStageEdge(f);
        // FATHER INK (priest) 3-SECOND RESET TIMER (180f strict cooldown after depletion, or 180f linear refill when back on solid stage!)
        if(f.id==='priest'&&!f.airWalking&&f.airWalkTick!==this.tick){
          if((f.airWalkCooldown||0)>0){
            f.airWalkTick=this.tick;
            if(--f.airWalkCooldown<=0){f.airWalkCooldown=0;f.airWalkTime=PRIEST_AIRWALK_MAX;f.airWalkFrames=0;}
          }else if(f.ground&&f.onMainStage&&(f.airWalkTime??PRIEST_AIRWALK_MAX)<PRIEST_AIRWALK_MAX){
            f.airWalkTick=this.tick;
            f.airWalkTime=Math.min(PRIEST_AIRWALK_MAX,(f.airWalkTime??0)+1);
            f.airWalkFrames=PRIEST_AIRWALK_MAX-f.airWalkTime;
          }
        }
        f.downJustPressed=false;
      }
    }
    fightHeight(f){
      const m=f.action;if(!m||!m.hover)return f.y;
      const progress=clamp((f.frame-m.start+4)/(m.active+8),0,1);
      return f.y-m.hover*Math.sin(Math.PI*progress);
    }
    contact(a,b){
      const m=a.action;const knockImmune=!!(b.knock&&!(ink&&(m?.isDirBridge||m?.isSeqFinisher)&&(!b.ground||b.hitstun>0||b.stun>0)));if(!m||a.charging||m.shot||m.arcShot||m.absorbBox||(m.volley&&!m.range)||(m.damage<=0&&!m.grab)||b.invul||knockImmune||(ink&&b.state==='RESPAWN')||a.frame<m.start||a.frame>=m.start+m.active)return null;
      if(a.affected&&(m.multiHit>1?(a.hitCount>=m.multiHit||a.frame-a.hitAt<m.multi):(!m.multi||a.frame-a.hitAt<m.multi)))return null;
      const ahead=(b.x-a.x)*a.dir;
      if(m.around){if(Math.abs(b.x-a.x)>m.range+4)return null;}
      else if(ahead<(m.stance==='air'?-36:-6)||ahead>m.range+4)return null;
      const ay=this.fightHeight(a),by=this.fightHeight(b);
      if(m.grab&&(!b.ground||b.stun||b.knock||b.juggle||Math.abs(ay-by)>8))return null;
      const hurtTop=by-(b.crouch?44:b.ground?68:62),hurtBot=b.ground?by:by-6;
      let hitTop=ay-56,hitBot=ay-26;
      if(m.level==='low'){hitTop=ay-20;hitBot=ay-2;}
      else if(m.airLift){hitTop=ay-76;hitBot=ay-10;}
      else if(m.groundPound){hitTop=ink?ay-64:ay-44;hitBot=ay+14;}
      else if(m.stance==='air'){
        if(ink&&(m.sideAir||m.angle==='airdive'||m.angle==='airback'||m.angle==='airneutral')){hitTop=ay-58;hitBot=ay-12;}
        else{hitTop=ay-28;hitBot=ay+4;}
      }
      else if(ink&&m.charged){hitTop=ay-68;hitBot=ay-10;}
      else if(m.launch){hitTop=ay-66;hitBot=ay-14;}
      else if(m.stance==='crouch'){hitTop=ay-40;hitBot=ay-20;}
      else if(m.rise||m.isUpRecovery){hitTop=ay-74;hitBot=ay-14;}
      else if(m.around||m.hover||m.slide||m.isSuper||m.moveAnim==='take_a_number_release'){hitTop=ay-64;hitBot=ay-6;}
      if(hitBot<hurtTop||hitTop>hurtBot)return null;
      let y=Math.round((Math.max(hitTop,hurtTop)+Math.min(hitBot,hurtBot))/2);
      if(ink){
        let strikeY=y;
        if(m.level==='low')strikeY=ay-14;
        else if(m.groundPound)strikeY=by-16;
        else if(m.airLift||m.rise||m.riseHop||m.isUpRecovery||(m.launch&&m.pose==='punch'))strikeY=ay-72;
        else if(m.launch&&m.pose==='kick')strikeY=ay-68;
        else if(m.stance==='air'&&!m.groundPound&&!m.airLift)strikeY=m.pose==='kick'?ay-42:ay-48;
        else if(m.stance==='crouch'&&m.pose==='punch')strikeY=ay-33;
        else if(m.level==='high'&&m.stance!=='air')strikeY=m.pose==='kick'?ay-56:ay-58;
        else if(m.pose==='punch')strikeY=ay-54;
        else if(m.pose==='kick')strikeY=m.angle==='fwd'?ay-52:ay-46;
        y=Math.round(clamp(strikeY,hurtTop+4,hurtBot-4));
      }
      const xOff=ink?Math.min(6,Math.max(2,Math.abs(b.x-a.x)*0.22)):6;
      const tipper=!!(ink&&(a.id==='nib'||a.id==='bride')&&!m.grab&&ahead>=(m.range||40)*0.65);
      const reachSweetspot=!!(ink&&a.id==='dhalsim'&&!m.grab&&ahead>=(m.range||40)*0.75);
      const whiffPunish=!!(ink&&a.id==='robber'&&!m.grab&&b.action&&!b.affected&&b.frame>=b.action.start+b.action.active);
      return {a,b,m,x:b.x-a.dir*xOff,y,dir:a.dir,tipper,reachSweetspot,whiffPunish};
    }
    hit(h){
      const {a,b,m,x,y,dir}=h;
      const aSide=a===this.f[0]?0:1,bSide=1-aSide;
      const awayKey=h.projectile?(dir===1?'right':'left'):(a.x>b.x?'left':'right');
      const downBlock=ink&&b.keys.down&&!b.action;
      const shieldHold=ink&&!b.action&&b.ground&&!b.dodgeType&&(b.keys.guard||b.keys.dodge);
      const blocked=!m.grab&&!b.juggle&&!b.guardBroken&&(!ink||b.state!=='LEDGE_HANG')&&(b.guard||(b.blockStun&&b.stun>0)||shieldHold)&&(b.keys[awayKey]||downBlock||shieldHold)&&(shieldHold||m.level!=='low'||b.keys.down)&&(shieldHold||m.level!=='high'||!b.keys.down);
      const perfectBlock=!!(ink&&blocked&&!b.blockStun&&b.guardFrames>0&&b.guardFrames<=5&&!b.guardLock);
      const chain=(b.stun>0&&!b.blockStun)||b.juggle>0||(ink&&b.hitstun>0);
      const wasTargetGround=b.ground;
      const modEff=ink?(this.activeModifier?.effect||null):null;
      const p1Stamp=ink?(this.stampBonus||null):null;

      // Slump (zangief) Dead-Weight & Boss Phase 2 Heavy Tough-Body Armor
      if(ink&&!blocked&&!m.grab&&!m.isSuper&&!m.judgeNine&&!m.breaksFullGuard&&b.action&&b.action.armorPct>0&&b.frame>=(b.action.armorStart||Math.min(5,Math.max(2,b.action.start-8)))&&b.frame<=(b.action.armorEnd||(b.action.start+b.action.active))&&m.damage<=b.action.armorPct){
        if(!h.projectile&&a.action===m){a.hitAt=a.frame;a.affected=true;a.hitCount=(a.hitCount||0)+1;}
        const armDmg=Math.max(1,Math.round(m.damage*0.5));
        b.pendingDamage+=armDmg;
        b.damagePct=Math.min(999,(b.damagePct||0)+armDmg*0.8);
        this.matchStats.damageDealt[aSide]+=armDmg;
        this.freeze=Math.max(this.freeze,3);
        this.fx.push({x,y,t:0,blocked:true});
        window.WWScreen?.onEvent?.('hit',{x,y,dir,heavy:false,armored:true,impactTier:'light',hitstop:3,moveAnim:m.moveAnim||m.id||'',side:aSide,m,a,b,combo:a.combo});
        this.signal('hit_punch_light',{x,y,a,b,m,side:aSide,armored:true});
        return;
      }

      if(!h.projectile&&a.action===m){a.hitAt=a.frame;a.affected=true;a.affectedBlocked=!!blocked;a.hitCount=(a.hitCount||0)+1;}
      const isMultiNormal=!!(ink&&m.normal&&m.multiHit>1&&!h.projectile);
      const isMultiFirst=isMultiNormal&&a.hitCount<m.multiHit;
      const isMultiFinal=isMultiNormal&&a.hitCount>=m.multiHit;
      if(isMultiFirst&&a.action===m&&a.hitAt+m.multi+2>=m.start+m.active){
        m.active=Math.max(m.active,(a.hitAt-m.start)+m.multi+3);
      }
      const counter=!blocked&&!m.grab&&!!b.action&&b.frame<b.action.start+b.action.active;
      const wasFirst=!blocked&&!this.firstHit;
      const judgeSpec=ink&&m.judgeSpec?m.judgeSpec:null;
      const judgeVerdict=ink&&m.judgeVerdict?m.judgeVerdict:null;
      const judgeNum=ink?(m.judgeNum||0):0;
      const judgeNine=!!(ink&&m.judgeNine);
      const judgeMul=judgeVerdict?1:(judgeSpec?judgeSpec.dmgMul:1);
      const coffeeMul=(ink&&!blocked&&a.coffeeBuff>0)?1.12:1;
      if(ink&&!blocked&&a.coffeeBuff>0)a.coffeeBuff=0;
      const tipperMul=(ink&&!blocked&&h.tipper)?1.15:1;
      const reachMul=(ink&&!blocked&&h.reachSweetspot)?1.12:1;
      const whiffMul=(ink&&!blocked&&h.whiffPunish)?1.10:1;
      const stampDmgMul=(ink&&!blocked&&a===this.f[0]&&p1Stamp?.damageDealtMul)?p1Stamp.damageDealtMul:1;
      const apexKbMul=(ink&&!blocked&&a.id==='blanka'&&(!wasTargetGround||(this.mainStage&&(b.x<this.mainStage.x1+10||b.x>this.mainStage.x2-10))))?1.12:1;
      const giantKbMul=(ink&&modEff?.kbMul)?modEff.kbMul:1;
      const stampKickKbMul=(ink&&a===this.f[0]&&m.pose==='kick'&&p1Stamp?.kickKbMul)?p1Stamp.kickKbMul:1;
      const stampKbTakenMul=(ink&&b===this.f[0]&&p1Stamp?.kbTakenMul)?p1Stamp.kbTakenMul:1;
      const coinKbMul=(ink&&!blocked&&a.id==='bolt'&&a.coinBuff>0&&!m.coinFlip)?1.25:1;
      if(ink&&!blocked&&a.id==='bolt'&&a.coinBuff>0&&!m.coinFlip)a.coinBuff=0;
      const limitAuraMul=(ink&&!blocked&&a.id==='buster'&&(a.limitTimer||0)>0)?1.18:1;
      const breathAuraMul=(ink&&!blocked&&a.id==='yogamom'&&(a.deepBreathTimer||0)>0)?1.18:1;
      // Cloud Limit Gauge fills naturally on both dealing and taking hits!
      if(ink&&!blocked){
        if(a.id==='buster'&&(a.limitTimer||0)<=0&&m.id!=='buster_limit_beam'){
          a.limitMeter=Math.min(100,(a.limitMeter||0)+(isMultiFirst?4:9));
          if(a.limitMeter>=100){a.limitTimer=900;this.signal('chargeMax',{x:a.x,f:a});}
        }
        if(b.id==='buster'&&(b.limitTimer||0)<=0){
          b.limitMeter=Math.min(100,(b.limitMeter||0)+(isMultiFirst?5:11));
          if(b.limitMeter>=100){b.limitTimer=900;this.signal('chargeMax',{x:b.x,f:b});}
        }
      }
      const kbMul=(ink&&m.kbMul?m.kbMul:1)*(judgeSpec&&!judgeVerdict?judgeSpec.kbMul:1)*apexKbMul*giantKbMul*stampKickKbMul*stampKbTakenMul*coinKbMul*limitAuraMul*breathAuraMul*(h.tipper?1.20:1)*(h.reachSweetspot?1.18:1);
      // THE KINGPIN — Smash Ultimate Bowser "Tough Guy" Super Armor: shrugs off weak light pokes while standing/walking below 110%!
      const kingpinToughGuy=!!(ink&&!blocked&&b.id==='kingpin'&&b.ground&&!b.stun&&!b.hitstun&&!b.knock&&!m.isSuper&&!m.down&&!m.grab&&!(m.charged>0)&&!m.isSeqFinisher&&!m.groundPound&&!(m.multiHit>=2)&&(m.damage<=9)&&(b.damagePct||0)<110);
      if(kingpinToughGuy){
        const chipDmg=Math.max(1,Math.round(m.damage*0.55));
        b.damagePct=Math.min(999,(b.damagePct||0)+chipDmg*0.7);
        b.hp=Math.max(1,b.hp-chipDmg);
        this.fx.push({x,y,t:0,blocked:true});
        this.freeze=Math.max(this.freeze,3);
        this.signal('shield_bash',{x,y,f:b});
        return;
      }
      const isMeteorHit=!!(ink&&!blocked&&m.meteorSpike&&!wasTargetGround);

      // Order-sensitive Combo Engine + Continuous Flowing Movement on specific combo routes!
      let routeBonus=0,routeName='',routeLaunch=false,routeDown=false,routeDaze=0,routeHitstop=0,routeMeter=0,routeFlow='';
      if(!blocked){
        const tok=m.pose==='kick'?'K':m.pose==='punch'?'P':'S';
        if(!isMultiFinal){
          a.prevHitLevel=chain?a.lastHitLevel:'';
          if(chain){a.chainSeq.push(tok);if(a.chainSeq.length>8)a.chainSeq.shift();}
          else {a.chainSeq=[tok];a.chainAngles=[];}
          if(m.angle)a.chainAngles.push(m.angle);
          // Directional Chain-Sequence Finisher tracker (U/S/D/N tokens within generous 115f link window!)
          if(ink){
            if(m.isSeqFinisher){
              a.dirSeq.length=0;a.dirSeqUntil=0;a.dirBridgeUntil=0;
            }else if(m.normal&&m.angle){
              if(this.tick>(a.dirSeqUntil||0))a.dirSeq.length=0;
              a.dirSeq.push(dirTokenOf(m.angle));
              if(a.dirSeq.length>4)a.dirSeq.shift();
              a.dirSeqUntil=this.tick+115;
              a.dirBridgeUntil=this.tick+36;
            }
          }
        }else if(ink&&m.normal&&m.angle&&!m.isSeqFinisher){
          // Refresh generous link window on Beat 2 of 2-hit moves so heavy fighters (e.g. The Slump) NEVER expire mid-swing!
          a.dirSeqUntil=this.tick+115;
          a.dirBridgeUntil=this.tick+36;
        }
        const evalRoutes=!isMultiFirst;
        if(evalRoutes&&m.isSeqFinisher){
          routeName=m.seqName||'CHAIN BREAKER!';routeBonus=0.24;routeMeter=16;
          if(m.stealMeter>0){
            const stolen=Math.min(m.stealMeter,b.superMeter);
            b.superMeter=Math.max(0,b.superMeter-stolen);
            a.superMeter=Math.min(100,a.superMeter+m.stealMeter);
          }
        }
        const tail3=a.chainSeq.slice(-3).join('');
        if(evalRoutes&&(chain||isMultiFinal)&&a.chainSeq.length>=3&&m.normal){
          if(tail3==='PPK'){routeName='SALOON BARRAGE!';routeBonus=.25;routeDown=true;routeHitstop=ink?1:0;routeMeter=12;routeFlow='barrage';}
          else if(tail3==='KKP'){routeName='HIGH-NOON HAYMAKER!';routeBonus=.22;routeDaze=14;routeHitstop=ink?1:4;routeMeter=12;routeFlow='haymaker';}
          else if(tail3==='PKP'){routeName='QUICK-DRAW LAUNCH!';routeBonus=.15;routeLaunch=true;routeHitstop=ink?1:0;routeMeter=12;routeFlow='chase';}
          else if(tail3==='KPK'){routeName='SPUR CYCLONE!';routeBonus=.20;routeHitstop=ink?1:0;routeMeter=18;routeFlow='cyclone';}
        }
        const priorLevel=isMultiFinal?a.prevHitLevel:a.lastHitLevel;
        if(evalRoutes&&!routeName&&(chain||isMultiFinal)&&priorLevel==='low'&&m.level==='high'){
          routeName='FRONTIER MIXUP!';routeBonus=.20;routeHitstop=ink?1:0;routeMeter=14;routeFlow='mixup';
        }
        if(evalRoutes&&!routeName&&isMeteorHit){
          routeName='METEOR SPIKE!';routeBonus=.22;routeMeter=16;
        }
        if(evalRoutes&&!routeName&&m.groundPound){
          routeName='GROUND POUND!';routeBonus=.18;routeMeter=12;
        }
        if(evalRoutes&&!routeName&&m.airLift&&b.juggle>0){
          routeName=m.pose==='kick'?'SKY UP-KICK!':'UPWARD POUND!';routeBonus=.16;routeMeter=14;
        }
        if(evalRoutes&&!routeName&&b.juggle>0&&!(isMultiFinal&&m.launch)){
          routeName='AIR JUGGLE!';routeBonus=.12;routeMeter=12;
        }
        a.lastHitLevel=m.level;
      }

      const nextCombo=chain?a.combo+1:1;
      const scale=m.isSuper?Math.max(.78,1-Math.max(0,nextCombo-1)*.04):Math.max(.55,1-Math.max(0,nextCombo-1)*.08);
      const m1Ratio=m.multi2Spec?.hit1DmgRatio||(m.beatSplit?0.36:0.40);
      const m2Ratio=m.multi2Spec?.hit2DmgRatio||(m.beatSplit?0.48:0.52);
      const base=m.grab?Math.max(7,Math.round(b.hp*m.damage/125)):
        isMultiFirst?Math.max(2,Math.round(m.damage*m1Ratio)):
        isMultiFinal?Math.max(3,Math.round(m.damage*m2Ratio)):m.damage;
      const chip=m.normal||perfectBlock?0:Math.max(1,Math.round(m.damage*(m.isSuper?.24:.16)));
      const randJitter=isMultiNormal?Math.floor(this.rand()*2):Math.floor(this.rand()*4);
      const damage=blocked?chip:Math.max(1,Math.round(base*judgeMul*coffeeMul*tipperMul*reachMul*whiffMul*stampDmgMul*scale*(1+routeBonus)*(counter?(ink?1.20:1.18):1)*(b.hp<31?.72:1))+randJitter);
      const cfgRulesHit=ink?(this.ruleset||window.WWInkConfig?.get?.('gameplay.ruleset')||'hybrid'):'stamina';
      const ringOutsOnHit=ink&&(window.WWInkConfig?.get?.('gameplay.ringOutEnabled')!==false);
      const stockNoHpKill=ink&&(this.mode==='training'||this.trainingMode||((this.mode==='levels'||cfgRulesHit==='stock')&&ringOutsOnHit));
      if(m.grab)b.hp=Math.max(stockNoHpKill?1:-1,b.hp-damage);else b.pendingDamage+=damage;
      if(ink){
        if(!blocked){
          // Balanced Smash percentage curve (~5-7% lights, ~12-18% heavies -> true 100-140% KO climb!)
          b.damagePct=Math.min(999,(b.damagePct||0)+damage*0.92);
        }
        this.matchStats.damageDealt[aSide]+=damage;
        if(!blocked&&nextCombo>this.matchStats.maxCombo[aSide])this.matchStats.maxCombo[aSide]=nextCombo;
        if(!blocked&&judgeVerdict?.selfDmg){
          a.damagePct=Math.min(999,(a.damagePct||0)+judgeVerdict.selfDmg);
          a.hp=Math.max(1,a.hp-Math.round(judgeVerdict.selfDmg*0.65));
        }
        if(!blocked&&(judgeVerdict?.heal||judgeSpec?.heal)){
          const healAmt=judgeVerdict?.heal||judgeSpec.heal;
          a.hp=Math.min(a.maxHp,a.hp+healAmt);
          a.damagePct=Math.max(0,(a.damagePct||0)-healAmt);
        }
        if(!blocked&&judgeVerdict?.flipDir)b.dir=-b.dir;
        if(!blocked&&(m.stealMeter>0||judgeVerdict?.stealMeter>0)&&!m.isSeqFinisher){
          const stAmt=Math.max(m.stealMeter||0,judgeVerdict?.stealMeter||0);
          const stolen=Math.min(stAmt,b.superMeter);
          b.superMeter=Math.max(0,b.superMeter-stolen);
          a.superMeter=Math.min(100,a.superMeter+stAmt);
        }
        if(!blocked&&judgeVerdict?.multiTick>1){b.staplerTicks=judgeVerdict.multiTick-1;b.staplerTickTimer=3;b.staplerFrom=a;}
      }else{
        if(!blocked&&judgeSpec&&judgeSpec.heal)a.hp=Math.min(a.maxHp,a.hp+judgeSpec.heal);
      }

      b.action=null;b.jumpDelay=0;b.blockStun=!!blocked;
      b.charging=false;b.chargeFrames=0;b.chargeRatio=0;b.chargeBtn='';b.chargeDir='';b.holdKey=null;b.holdTicks=0;b.chargeMaxEmitted=false;
      if(ink&&!blocked){
        b.ledge=null;b.ledgeAction=null;b.dodgeType='';b.helpless=false;b.glide=false;b.fastFalling=false;b.hitfallBuffered=false;b.jetActive=false;b.airWalking=false;
        // Smash rule: getting hit in midair refreshes Up-Recovery so you can always attempt to recover back to the cliff!
        if(!b.ground)b.recoveryUsed=false;
      }
      const rawBlockStun=m.blockStun||12;
      const rawStun=blocked?(perfectBlock?Math.max(4,rawBlockStun-6):rawBlockStun):(m.impact+(counter?(ink?4:3):0)+(judgeSpec?.extraStun||0));
      b.stun=(isMultiFirst&&!perfectBlock)?Math.max(rawStun,(m.multi||4)+(blocked?7:13)):rawStun;
      if(ink&&isMultiFirst){
        const fhs=m.firstHitstop||4;
        const mGap=m.multi||14;
        b.multiDodgeAt=this.tick+fhs+Math.max(4,mGap-6);
        b.multiDodgeUntil=this.tick+fhs+mGap+2;
      }else if(ink){
        b.multiDodgeUntil=0;
      }
      b.guard=false;b.proxGuard=false;
      const knockDir=m.grab?a.throwDir:(ink&&!blocked&&m.pullIn?-dir:dir);
      if(m.grab&&knockDir!==dir){
        const throwSep=ink?38:26;
        if(ink){
          b.x=a.x+knockDir*throwSep;
          a.x=b.x-knockDir*throwSep;
        }else{
          b.x=clamp(a.x+knockDir*throwSep,17,W-17);
          a.x=b.x-knockDir*throwSep;
        }
      }
      let push=blocked?(m.normal?(m.hitstop>=(ink?6:10)?2.7:m.hitstop>=(ink?4:8)?2.1:1.5):2.3):(m.grab?4.5:(m.launch||routeLaunch)?1.2:m.damage>=12?(ink&&m.normal&&!m.down&&!routeDown?2.3:3.5):1.8);
      if(ink&&blocked&&a.id==='honda')push*=1.5; // Suppressing Fire passive
      if(ink&&m.teepPush&&!chain&&!m.grab)push+=m.teepPush*(blocked?0.55:1);
      if(perfectBlock)push*=.35;
      else if(isMultiFirst)push*=.22;
      else if(ink&&m.isDirBridge&&!blocked)push=Math.min(push,0.85);
      else if(chain&&!blocked&&!m.down&&!routeDown&&!m.grab&&!(m.charged>0))push*=.65;
      if(ink&&!blocked&&!m.grab)push*=kbMul;
      if(ink&&counter&&!blocked&&!m.grab)push*=1.20;
      b.carry=knockDir*push;
      if(!ink&&!h.projectile&&!m.grab&&(b.x<=24||b.x>=W-24))a.carry=-knockDir*push*.85;
      if(m.rebound&&!h.projectile&&a.action===m){
        a.ground=false;a.onMainStage=false;a.onPlatform=null;a.y=Math.min(a.y-1,(this.mainStage?this.mainStage.y:GROUND)-1);a.vy=-4.2;a.vx=-a.dir*2.1;
        a.action=makeMove('rollbounce','jump',0,1,22,0,0);a.frame=0;
      }
      const prevMeter=a.superMeter;
      let meterGain=0,triggeredComa=false,triggeredGuardBreak=false,triggeredBlowout=false,finisherZoom=false;
      const meterMul=(ink&&modEff?.meterMul?modEff.meterMul:1)*(ink&&a===this.f[0]&&p1Stamp?.meterGainMul?p1Stamp.meterGainMul:1);
      if(!blocked){
        b.dizzy=0;b.coma=false;b.dazeGrace=100+Math.floor(this.rand()*31);
        const rawDaze=clamp(Math.round(m.damage*.75)+5,8,15)+Math.floor(this.rand()*7)-3;
        b.daze+=isMultiFirst?Math.max(2,Math.round(rawDaze*.35)):isMultiFinal?(Math.max(3,Math.round(rawDaze*.65))+routeDaze):(rawDaze+routeDaze);
        a.hits++;a.combo=nextCombo;a.comboTime=a.combo>1?52:0;
        if(ink&&h.whiffPunish){
          // Burglar Heist Counter: steal +8 meter on whiff punish!
          const stolen=Math.min(8,b.superMeter);
          b.superMeter=Math.max(0,b.superMeter-stolen);
          a.superMeter=Math.min(100,a.superMeter+8);
        }
        // Guaranteed 200%+ Knockout Check: at >=200%, ANY heavy hit or special attack (Super, Special button, charged smash, finisher, heavy directional, projectile special) ALWAYS delivers enough knockback to KO!
        const willAutoSuper=!!(ink&&!isMultiFirst&&!m.isSuper&&!m.charged&&!h.projectile&&a.ground&&prevMeter>=100&&superOf(a));
        const isSpecialAtk200=!!(m.isSuper||m.type==='special'||m.isUpRecovery||m.takeANumberRelease||m.shot||m.arcShot||m.pullBehind||m.judge||m.gamble||m.moveAnim==='shaolin_cyclone_special'||m.moveAnim==='roller_dice_roll'||m.moveAnim==='janitor_vac_pull');
        const isHeavyOrSpecial200=!!(isSpecialAtk200||(m.charged>0)||m.isSeqFinisher||m.finisher||m.down||routeDown||judgeNine||isMeteorHit||m.groundPound||m.grab||m.angle==='fwd'||m.angle==='back'||m.angle==='up'||m.angle==='upfwd'||m.angle==='upback'||m.angle==='airback'||m.angle==='airdive'||m.moveAnim==='jab_3_finish'||m.moveAnim==='dash_attack'||m.moveAnim==='parry_riposte'||m.damage>=12);
        const lethal200=!!(ink&&this.mainStage&&this.blastZone&&!isMultiFirst&&!m.isDirBridge&&!willAutoSuper&&(b.damagePct||0)>=200&&isHeavyOrSpecial200);
        // Skullgirls-style Juggle Decay & Combo-Length Throw-Away Blowout (5-hit or 4-air-juggle cap; 3rd-hit Sequence Finishers & 200% lethal KOs always execute cleanly!)
        const hitComboCap=ink&&!lethal200&&!m.isSuper&&!m.isSeqFinisher&&!isMultiFirst&&(nextCombo>=5||b.juggleHits>=3);
        const P=ink?physicsOf(b,this):null;
        const stickX=ink?(+b.keys.right-+b.keys.left):0;
        const stickY=ink?(+b.keys.down-+b.keys.up):0;
        if(hitComboCap){
          triggeredBlowout=true;
          a.chainSeq.length=0;a.flow=null;a.autoChase=0;
          b.juggle=0;b.juggleHits=0;b.groundBouncePending=false;b.wallBounced=true;
          b.knock=22;b.knockAir=true;b.invul=Math.max(b.invul,16);b.ground=false;b.onMainStage=false;b.onPlatform=null;b.stun=0;
          const blowKb=Math.max(104,computeKnockback(b.damagePct,damage,m.bkb||58,m.kbg||92,P.weight,kbMul,P.kbResist));
          this.applyLaunchWithDI(b,blowKb,38,knockDir,stickX,stickY);
        }
        // Continuous kinetic flow movement on specific combo routes (only when not blowing defender out!)
        if(!triggeredBlowout){
          if(routeFlow==='barrage')a.flow={kind:'barrage',frames:18,vx:a.dir*3.5};
          else if(routeFlow==='haymaker')a.flow={kind:'haymaker',frames:16,vx:a.dir*3.1};
          else if(routeFlow==='cyclone')a.flow={kind:'cyclone',frames:20,vx:a.dir*3.9};
          else if(routeFlow==='chase'&&a.ground)a.autoChase=ink?3:1;
          else if(routeFlow==='mixup')a.carry=a.dir*3.2;
        }

        // Charge Super Meter on combo hits (non-Super moves) and give comeback grit to defender
        if(!m.isSuper){
          const rawGain=Math.min(24,9+a.combo*4)+(counter?8:0);
          meterGain=Math.round((isMultiFirst?Math.min(10,Math.round(rawGain*.4)):isMultiFinal?(Math.min(20,Math.round(rawGain*.7))+routeMeter):(rawGain+routeMeter))*meterMul);
          a.superMeter=Math.min(100,a.superMeter+meterGain);
        }
        b.superMeter=Math.min(100,b.superMeter+(isMultiFirst?3:6));

        // Guard-Broken next hit -> Short Coma ("Koma") with animated circling birds!
        if(triggeredBlowout){
          // Blowout already launched defender far away to safely recover!
        }else if(lethal200){
          // GUARANTEED 200%+ KNOCKOUT LAUNCH: blasts opponent straight through the blast zone cleanly!
          a.chainSeq.length=0;a.flow=null;a.autoChase=0;
          b.juggle=0;b.juggleHits=0;b.groundBouncePending=false;b.clipboardFreeze=0;b.frozenFrames=0;b.dizzy=0;b.coma=false;b.guardBroken=0;
          if(m.pullBehind&&(b.x-a.x)*a.dir>-16)b.x=a.x-a.dir*20;
          const baseAng=m.launchAngle||(m.isSuper?40:(m.airLift||m.launch||m.isUpRecovery)?78:m.pullBehind?30:38);
          const rawResAng=resolveLaunchAngleDeg(baseAng,300,wasTargetGround);
          const overDeck=b.x>=this.mainStage.x1-18&&b.x<=this.mainStage.x2+18;
          let koAng=rawResAng;
          if(overDeck&&(rawResAng<34||rawResAng>146)){
            koAng=(m.groundPound||isMeteorHit)?44:38;
            if(m.groundPound||isMeteorHit){
              window.WWScreen?.onEvent?.('groundBounce',{f:b,x:b.x,side:aSide});
              this.signal('groundBounce',{x:b.x,f:b});
            }
          }
          const baseBkb200=m.isSuper?56:Math.max(m.bkb||44,48);
          const baseKbg200=m.isSuper?160:Math.max(m.kbg||132,138);
          const kbDmg200=isMultiFinal?Math.max(damage,Math.round(m.damage*0.68)):damage;
          const rawKb200=computeKnockback(b.damagePct,kbDmg200,baseBkb200,baseKbg200,P.weight,kbMul*(counter?1.15:1),P.kbResist);
          const solved=this.solveLethalKnockback(b,rawKb200,koAng,knockDir,stickX,stickY,this.mainStage,this.blastZone,P);
          this.applyLaunchWithDI(b,solved.kb,solved.angle,solved.dir,stickX,stickY,{maxHitstun:solved.maxHitstun});
          b.knock=Math.max(b.knock,24);b.knockAir=!b.ground;
          if(this.predictBlastKO(b,this.mainStage,this.blastZone)){
            finisherZoom=true;
            window.WWScreen?.onEvent?.('finisherZoom',{a,b,x,y,side:aSide,diag:b.lastLaunchDiag});
          }
        }else if(ink&&judgeVerdict?.freezeFrames){
          // Judge #8: 32f Clipboard Stasis Freeze!
          b.clipboardFreeze=judgeVerdict.freezeFrames;b.frozenFrames=judgeVerdict.freezeFrames;b.stun=Math.max(b.stun,judgeVerdict.freezeFrames);
          b.vx=0;b.vy=0;b.kbVx=0;b.kbVy=0;b.hitstun=0;b.juggle=0;
        }else if(ink&&judgeVerdict?.trip){
          // Judge #2: Low Trip Knockdown!
          b.knock=20;b.knockAir=false;b.juggle=0;b.stun=Math.max(b.stun,18);
        }else if(isMultiFirst){
          if(m.launch){
            b.juggle=34;b.ground=false;b.onMainStage=false;b.onPlatform=null;b.y=Math.min(b.y-1,(this.mainStage?this.mainStage.y:GROUND)-1);
            b.vy=-5.5;b.vx=knockDir*(m.riseHop===-1?-0.4:0.7);
          }else if(b.juggle>0||!b.ground){
            const stY=this.mainStage?this.mainStage.y:GROUND;
            b.juggle=Math.max(b.juggle,24);b.ground=false;b.onMainStage=false;b.onPlatform=null;b.y=Math.min(b.y-1,stY-2);
            b.vy=(b.y<stY-36)?-0.9:-2.6;b.vx=knockDir*0.45;
          }
        }else if(ink&&b.guardBroken>0&&b.hp-b.pendingDamage>0){
          b.guardBroken=0;b.guardHits=0;b.daze=0;b.dizzy=115;b.coma=true;
          b.juggle=0;b.knock=0;b.knockAir=false;b.hitstun=0;triggeredComa=true;
        }else{
          const doLaunch=(routeLaunch||(m.launch&&!m.down))&&!routeDown&&!m.groundPound&&!(ink&&m.charged>0);
          const juggleDecay=(ink&&nextCombo>=4)?0.78:1; // Hit-4 Skullgirls-style juggle decay
          if(isMeteorHit){
            b.juggle=0;b.juggleHits=0;b.knock=0;b.knockAir=false;b.ground=false;b.onMainStage=false;b.onPlatform=null;b.groundBouncePending=true;
            const spikeKb=Math.max(82,computeKnockback(b.damagePct,damage,m.bkb||46,m.kbg||88,P.weight,kbMul*(counter?1.15:1),P.kbResist));
            this.applyLaunchWithDI(b,spikeKb,278,knockDir,stickX,stickY);
          }else if(ink&&m.isDirBridge&&!m.launch){
            // Step-2 Directional Bridge (Side #2 / Down #2): keeps target tightly staged right in front of attacker for Step-3 Signature Finisher!
            b.knock=0;b.knockAir=false;b.hitstun=0;b.kbVx=0;b.kbVy=0;
            if(!b.ground){
              const stY=this.mainStage?this.mainStage.y:GROUND;
              b.juggle=Math.max(b.juggle,28);b.y=Math.min(b.y-1,stY-2);
              b.vy=(b.y<stY-34)?-1.0:-2.8;b.vx=knockDir*0.55;
            }
          }else if(m.groundPound){
            if(!b.ground){
              b.juggle=0;b.juggleHits=0;b.ground=false;b.onMainStage=false;b.onPlatform=null;b.groundBouncePending=true;
              if(ink){
                b.knock=0;b.knockAir=false;
                const gpKb=Math.max(76,computeKnockback(b.damagePct,damage,m.bkb||44,m.kbg||82,P.weight,kbMul,P.kbResist));
                this.applyLaunchWithDI(b,gpKb,275,knockDir,stickX,stickY);
              }else{
                b.knock=24;b.knockAir=true;
                b.vy=6.8;b.vx=knockDir*1.1;
              }
            }else{
              b.juggle=38;b.juggleHits=0;b.ground=false;b.onMainStage=false;b.onPlatform=null;b.y=Math.min(b.y-2,(this.mainStage?this.mainStage.y:GROUND)-2);
              if(ink){
                const seqKoSmash=!!(m.isSuper||(m.isSeqFinisher&&b.damagePct>=80));
                const gpKb=m.isSuper
                  ?Math.max(96,computeKnockback(b.damagePct,damage,48,152,P.weight,kbMul,P.kbResist))
                  :seqKoSmash
                    ?clamp(computeKnockback(b.damagePct,damage,m.bkb||50,m.kbg||142,P.weight,kbMul,P.kbResist),74,250)
                    :clamp(computeKnockback(b.damagePct,damage,m.bkb||42,m.kbg||62,P.weight,kbMul*juggleDecay,P.kbResist),56,114);
                this.applyLaunchWithDI(b,gpKb,m.isSuper?42:(seqKoSmash?48:(m.isSeqFinisher?68:78)),knockDir,stickX,stickY,seqKoSmash?{}:{minSpeed:6.6,minHitstun:28,noBalloon:true,decayScale:0.75});
                if(seqKoSmash){b.knock=Math.max(b.knock,22);b.knockAir=true;}
              }else{
                b.vy=-5.9;b.vx=knockDir*1.2;
              }
              window.WWScreen?.onEvent?.('groundBounce',{f:b,x:b.x,side:aSide});
              this.signal('groundBounce',{x:b.x,f:b});
            }
          }else if(m.airLift){
            b.juggle=38;b.juggleHits=Math.min(b.juggleHits+1,3);b.ground=false;b.onMainStage=false;b.onPlatform=null;
            if(ink){
              const upKb=clamp(computeKnockback(b.damagePct,damage,m.bkb||38,m.kbg||56,P.weight,kbMul*juggleDecay*(counter?1.15:1),P.kbResist),48,118);
              this.applyLaunchWithDI(b,upKb,m.launchAngle||78,knockDir,stickX,stickY,{minSpeed:6.0,minHitstun:26,noBalloon:true,decayScale:0.75});
            }else{
              b.y=Math.min(b.y-1,GROUND-2);b.vy=-5.6;b.vx=knockDir*1.2;
            }
          }else if(doLaunch){
            b.juggle=(routeFlow==='chase'||m.riseHop||m.seqUpwardSlam)?44:36;b.juggleHits=0;b.ground=false;b.onMainStage=false;b.onPlatform=null;
            if(ink){
              const upKoSmash=!!(m.seqUpwardSlam&&b.damagePct>=80);
              const lKb=upKoSmash
                ?clamp(computeKnockback(b.damagePct,damage,m.bkb||50,m.kbg||144,P.weight,kbMul,P.kbResist),74,230)
                :clamp(computeKnockback(b.damagePct,damage,m.bkb||(m.riseHop?52:42),m.kbg||58,P.weight,kbMul*juggleDecay*(counter?1.12:1),P.kbResist),50,122);
              const lAng=m.riseHop===-1?102:(m.launchAngle||76);
              this.applyLaunchWithDI(b,lKb,lAng,knockDir,stickX,stickY,upKoSmash?{}:{minSpeed:m.seqUpwardSlam?7.4:(m.riseHop?7.6:(routeFlow==='chase'?7.2:6.5)),minHitstun:36,noBalloon:true,decayScale:0.85});
              if(upKoSmash){b.knock=Math.max(b.knock,22);b.knockAir=true;}
            }else{
              b.y=Math.min(b.y-1,GROUND-1);
              b.vy=(routeFlow==='chase'||m.riseHop?-6.3:-5.7);b.vx=knockDir*(m.riseHop===-1?-0.6:1.35);
            }
          }else if(b.juggle>0&&!m.down&&!m.pullBehind&&!routeDown&&!(ink&&m.charged>0)&&!m.isSuper&&m.type!=='special'&&!m.isSeqFinisher&&!m.isUpRecovery&&m.angle!=='fwd'&&m.angle!=='back'&&!isMultiFinal&&!judgeNine&&b.juggleHits<4){
            b.juggleHits++;b.juggle=28;b.ground=false;b.onMainStage=false;b.onPlatform=null;
            if(ink){
              const jugKb=clamp(computeKnockback(b.damagePct,damage,m.bkb||34,m.kbg||54,P.weight,kbMul*juggleDecay*(counter?1.12:1),P.kbResist),42,108);
              this.applyLaunchWithDI(b,jugKb,m.launchAngle||68,knockDir,stickX,stickY);
            }else{
              b.y=Math.min(b.y-1,GROUND-2);b.vy=-4.5;b.vx=knockDir*1.45;
            }
          }else if(m.down||routeDown||judgeNine||(ink&&(judgeNum===6||m.moveAnim==='jab_3_finish'||m.moveAnim==='take_a_number_release'||m.moveAnim==='parry_riposte'||m.moveAnim==='dash_attack'||m.moveAnim==='ledge_attack'||m.isUpRecovery||isMultiFinal||m.charged>0||m.grab||m.isSuper||m.angle==='fwd'||m.angle==='back'))||!wasTargetGround){
            if(ink){
              let baseBkb=m.bkb||30,baseKbg=m.kbg||128,ang=m.launchAngle||38,launchOpts=undefined;
              if(judgeNine){baseBkb=62;baseKbg=156;ang=40;}
              else if(m.pullBehind){
                // APOLLO Lunar Gravity Slingshot: yanks opponent past Apollo and flings them BEHIND him away!
                if((b.x-a.x)*a.dir>-16)b.x=a.x-a.dir*20;
                baseBkb=54;baseKbg=118;ang=30;launchOpts={minSpeed:6.2};
              }
              else if(m.moveAnim==='take_a_number_release'){baseBkb=m.bkb||54;baseKbg=m.kbg||148;ang=36;}
              else if(m.charged>0){baseBkb=34+Math.round(m.charged*22);baseKbg=124+Math.round(m.charged*34);ang=m.launchAngle||38;}
              else if(m.isSuper){baseBkb=44;baseKbg=148;ang=40;}
              else if(isMultiFinal){baseBkb=m.bkb||32;baseKbg=m.kbg||134;ang=m.launchAngle||36;}
              else if(m.grab){baseBkb=30;baseKbg=96;ang=42;}
              else if(m.moveAnim==='jab_3_finish'){baseBkb=m.bkb||32;baseKbg=m.kbg||126;ang=36;}
              else if(m.isUpRecovery){baseBkb=m.bkb||30;baseKbg=m.kbg||96;ang=64;}
              else if(routeDown){baseBkb=32;baseKbg=126;ang=36;}
              else if(m.level==='low'&&m.down&&!m.isSuper){baseBkb=28;baseKbg=92;ang=34;}
              else if(!wasTargetGround&&!m.down){baseBkb=m.bkb||24;baseKbg=m.kbg||88;ang=m.launchAngle||44;}
              const kbDmg=isMultiFinal?Math.max(damage,Math.round(m.damage*0.68)):damage;
              const launchKb=computeKnockback(b.damagePct,kbDmg,baseBkb,baseKbg,P.weight,kbMul*(counter?1.15:1),P.kbResist);
              this.applyLaunchWithDI(b,launchKb,ang,knockDir,stickX,stickY,launchOpts);
              b.juggle=0;b.juggleHits=0;
              // Set finite knock flag ONLY during launch hitstun — stepKnockbackPhysics clears f.knock=0 the instant hitstun ends so players ALWAYS recover off-stage!
              if(m.down||routeDown||judgeNine||m.grab||launchKb>=TUMBLE_KB){b.knock=Math.max(b.knock,20);b.knockAir=!b.ground;}
              else{b.knock=0;b.knockAir=false;}
            }else{
              const airHit=!b.ground&&!m.down&&!routeDown;
              b.juggle=0;b.juggleHits=0;
              b.knock=24;b.knockAir=true;b.ground=false;b.onPlatform=null;b.y=Math.min(b.y-1,GROUND-1);
              b.vy=(m.grab?-5.4:m.rise?-5.8:airHit?-4.2:routeFlow==='barrage'?-4.1:-3.5);
              b.vx=knockDir*(m.grab?3.2:routeFlow==='barrage'?3.9:m.rise?1.8:2.2);
            }
          }else if(!ink&&routeFlow==='haymaker'&&!b.wallBounced&&(b.x<=34||b.x>=W-34)){
            b.wallBounced=true;b.juggle=34;b.juggleHits=0;b.ground=false;b.onPlatform=null;b.y=Math.min(b.y-2,GROUND-2);
            b.vx=-knockDir*2.5;b.vy=-5.3;
            window.WWScreen?.onEvent?.('wallBounce',{f:b,x:b.x<=34?17:W-17,y:b.y-36,side:aSide});
            this.signal('wallBounce',{x:b.x<=34?17:W-17,f:b});
          }
          if(ink&&!willAutoSuper&&this.mainStage&&this.blastZone&&this.predictBlastKO(b,this.mainStage,this.blastZone)){
            finisherZoom=true;
            window.WWScreen?.onEvent?.('finisherZoom',{a,b,x,y,side:aSide,diag:b.lastLaunchDiag});
          }
          // Raise Ink Circuit natural daze threshold to 76 and never overwrite an active launch/juggle with daze knock!
          const dazeCap=ink?76:34;
          const allowDazeKnock=!ink||(!doLaunch&&!b.juggle&&!m.airLift&&!m.groundPound&&!b.hitstun);
          if(b.daze>=dazeCap&&b.hp>0&&allowDazeKnock){b.dizzy=75+25*Math.floor(this.rand()*4);b.coma=true;b.knock=Math.max(b.knock,18);b.daze=0;triggeredComa=true;}
        }
        if(a===this.f[0]){this.score+=damage*50+(routeName?300:0);if(!this.firstHit)this.score+=500;this.hi=Math.max(this.hi,this.score);}
        this.firstHit=true;
      }else{
        if(perfectBlock){
          // 5f Perfect Parry: 0 shield pip lost, 0 chip damage, +10 meter, 8f Parry Riposte window!
          b.superMeter=Math.min(100,b.superMeter+10);
          b.parryRiposteWindow=9;
          this.matchStats.parries[bSide]++;
          if(b.id==='ryu'){b.guardHits=Math.max(0,(b.guardHits||0)-1);b.coffeeBuff=120;} // Coffee Alert passive
          if(b.guardHits>0)b.guardDecay=Math.max(b.guardDecay,130);
          if(h.projectile){if(h.shot)h.shot.blockCounted=true;}
          else a.blockCounted=true;
          window.WWScreen?.onEvent?.('parry',{f:b,a,x,y,side:bSide});
          this.signal('parry',{x,y,f:b,side:bSide});
        }else{
          b.superMeter=Math.min(100,b.superMeter+5);
          if(!m.isSuper)a.superMeter=Math.min(100,a.superMeter+Math.round(3*meterMul));
          // Shield Pip Damage: 1 pip on standard melee pokes; 2 pips on blocked shots/projectiles, gunfire bursts, charged attacks, 3rd finishers & Judge #3 (NOW SERVING shatters full guard!)
          if(ink&&(h.projectile?!h.shot?.blockCounted:!a.blockCounted)){
            if(h.projectile){if(h.shot)h.shot.blockCounted=true;}
            else a.blockCounted=true;
            const isGunShot=m.moveAnim==='soldier_rifle_shot'||m.moveAnim==='soldier_crouch_burst'||m.moveAnim==='ash_boomstick'||m.moveAnim==='bolt_captive_pierce'||m.shot||m.arcShot;
            let pips=1;
            if(m.breaksFullGuard)pips=3;
            else{
              if(h.projectile||isGunShot)pips=Math.max(pips,2);
              if(m.charged>=0.35)pips=Math.max(pips,2);
              if(m.guardDamage>=2)pips=Math.max(pips,m.guardDamage);
              if(a.id==='chunli'&&m.charged>0)pips=Math.max(pips,2);
              if(judgeVerdict?.shieldDmg>=2)pips+=1;
              if(modEff?.shieldPipsPerHit>1)pips=Math.max(pips,modEff.shieldPipsPerHit);
              if(a===this.f[0]&&p1Stamp?.shieldDmgMul>=1.5)pips+=1;
            }
            b.guardHits=(b.guardHits||0)+pips;b.guardDecay=pips>=2?165:130;
            if(b.guardHits>=3){
              b.guardHits=0;b.guardBroken=90;b.stun=24;b.blockStun=false;triggeredGuardBreak=true;
            }
          }
        }
      }
      // Auto-Trigger Super Special on Next Hit when charged to 100% (no Super button needed!)
      let autoSuper=false;
      const wouldKill=!blocked&&!stockNoHpKill&&(b.hp-b.pendingDamage<=0);
      if(ink&&!blocked&&!isMultiFirst&&!m.isSuper&&!m.charged&&!h.projectile&&a.ground&&prevMeter>=100){
        const sup=superOf(a);
        if(sup){
          autoSuper=true;
          if(wouldKill&&b.hp>0)b.pendingDamage=Math.max(0,b.hp-1);
          b.stun=Math.max(b.stun,(sup.start||10)+16);b.carry=knockDir*0.25;
          b.knock=0;b.knockAir=false;b.juggle=0;b.hitstun=0;b.tumble=false;b.ground=true;b.y=a.y;b.onPlatform=null;
          this.begin(a,sup,2);
        }
      }
      const isFinisher=!blocked&&!autoSuper&&((!stockNoHpKill&&(b.hp-b.pendingDamage<=0))||finisherZoom);
      const isLastMulti=!!(m.multi&&!h.projectile&&(isMultiFinal||(!isMultiNormal&&a.frame+m.multi>=m.start+m.active)));
      const multiTick=!!(m.multi&&!h.projectile&&!isMultiNormal&&a.hitCount>1&&!isLastMulti&&!isFinisher&&!triggeredBlowout);
      const blowoutHs=(ink&&triggeredBlowout)?2:0;
      const tipperHs=(ink&&!blocked&&h.tipper)?2:0;
      let baseHitstop=ink&&routeName&&!m.multi&&!isMeteorHit&&!m.charged&&!m.isSuper?Math.max(m.hitstop||3,5):(m.hitstop||6);
      if(isMeteorHit)baseHitstop=8;
      let rawFreeze=blocked?(perfectBlock?Math.max(ink?6:8,(m.blockstop||5)+2):(isMultiFirst?3:(triggeredGuardBreak?(ink?7:9):(m.blockstop||5)))):
        (isMultiFirst&&!isFinisher)?(m.firstHitstop||4):
        (baseHitstop+(multiTick?-1:0)+(counter?2:0)+routeHitstop+blowoutHs+tipperHs+(triggeredComa?(ink?2:4):0)+(isFinisher?(ink?3:7):0));
      if(judgeNine&&!blocked)rawFreeze=Math.max(rawFreeze,12);
      const maxFreeze=judgeNine?12:m.isSuper?11:(m.charged>0?9:(isMeteorHit?8:((isFinisher||triggeredBlowout||triggeredComa)?10:9)));
      const appliedFreeze=ink?clamp(rawFreeze,3,maxFreeze):rawFreeze;
      this.freeze=Math.max(this.freeze,appliedFreeze);
      this.fx.push({x,y,t:0,blocked});
      const side=aSide;
      const isHeavyHit=!blocked&&!multiTick&&(!isMultiFirst||isFinisher)&&(isMultiFinal||isFinisher||triggeredBlowout||triggeredComa||counter||judgeNine||isMeteorHit||(m.charged>0)||!!routeName||!!m.down||!!routeDown||!!m.grab||!!m.groundPound||!!m.launch||m.angle==='fwd'||m.angle==='back'||m.moveAnim==='jab_3_finish'||m.moveAnim==='take_a_number_release'||m.damage>=12||(!!m.isSuper&&(!m.multi||a.hitCount===1||isLastMulti)));
      const impactTier=isFinisher?'finisher':(isMultiFirst?'light':(isHeavyHit?'heavy':(multiTick?'light':(appliedFreeze>=(ink?4:7)||a.combo>=2||m.pose==='kick')?'medium':'light')));
      const charStyle=m.charStyle||styleSpecOf(a)?.tag||'';
      const multiHit=m.multiHit||(m.multi?Math.max(2,Math.ceil(m.active/m.multi)):1);
      const hitIdx=h.projectile?1:(a.hitCount||1);
      const projKind=h.shot?.projKind||m.projKind||'';
      if(!autoSuper&&prevMeter<100&&a.superMeter>=100)window.WWScreen?.onEvent?.('superReady',{side,f:a});
      if(routeName)window.WWScreen?.onEvent?.('route',{name:routeName,side,a,b});
      if(triggeredGuardBreak){window.WWScreen?.onEvent?.('guardBreak',{f:b,x,y,side:1-side});if(!ink)this.signal('guardBreak');}
      if(triggeredComa){window.WWScreen?.onEvent?.('coma',{f:b,x,y,side:1-side});this.signal('coma',{x,f:b});}
      window.WWScreen?.onEvent?.(blocked?'block':'hit',{
        x,y,dir,heavy:isHeavyHit,impactTier,hitstop:this.freeze,minCancel:m.minCancel||0,attackAngle:m.angle||'',
        moveAnim:m.moveAnim||m.id||'',multiHit,hitIdx,
        charged:m.charged||0,judgeNum,judgeNine,meteorSpike:isMeteorHit,projKind,tipper:!!h.tipper,reachSweetspot:!!h.reachSweetspot,whiffPunish:!!h.whiffPunish,finisherZoom,
        bellRing:!!m.bellRing,iaidoCut:!!m.iaidoCut,homeRun:!!m.homeRun,electricStun:!!m.electricStun,
        routeName,blowout:triggeredBlowout,charStyle,multiTick,
        perfectBlock,counter,counterHit:counter,firstHit:wasFirst,finisher:isFinisher,autoSuper,side,m,a,b,combo:a.combo,meterGain,superMeter:a.superMeter,guardHits:b.guardHits
      });
      if(ink){
        const hitMeta={x,y,a,b,m,side,heavy:isHeavyHit,impactTier,counter,perfectBlock,finisher:isFinisher,blowout:triggeredBlowout,guardBreak:triggeredGuardBreak,blocked,charged:m.charged||0,judgeNum,judgeNine,meteorSpike:isMeteorHit,bellRing:!!m.bellRing,projKind};
        const customSfx=m.sfx?(isMultiNormal?`${m.sfx}_${isMultiFirst?1:2}`:m.sfx):'';
        const sig=blocked?(perfectBlock?'perfectBlock':triggeredGuardBreak?'guardBreak':('block_'+Math.min(3,b.guardHits||1))):
          judgeNine?'judge_nine':
          isFinisher?'finisher':
          triggeredBlowout?'blowout':
          isMeteorHit?'meteor_spike':
          customSfx?customSfx:
          m.id==='super_ryu'?'taser':
          m.id==='super_zangief'?'stomp_heavy':
          m.id==='super_honda'?'rifle_shot':
          m.id==='super_blanka'?'alien_stab':
          m.id==='super_ken'?'bone_heavy':
          m.id==='super_bored'?'bored_super':
          m.id==='super_robber'?'sack_heavy':
          (m.id==='super_guile'||(a.id==='guile'&&m.pose==='punch'))?(isHeavyHit?'guitar_heavy':'guitar'):
          a.id==='honda'&&m.pose==='punch'?(isHeavyHit?'rifle_crack_heavy':'rifle_crack'):
          a.id==='blanka'&&m.pose==='punch'?(isHeavyHit?'alien_claw_hit_heavy':'alien_claw_hit'):
          a.id==='blanka'&&m.pose==='kick'?(isHeavyHit?'tail_whip_heavy':'tail_whip'):
          a.id==='ken'?(isHeavyHit?'bone_heavy':'bone'):
          a.id==='chunli'&&(m.pose==='punch'||m.id==='super_chunli')?(isHeavyHit?'coins_heavy':'coins'):
          a.id==='dhalsim'&&(m.pose==='punch'||m.id==='super_dhalsim')?(isHeavyHit?'robofist_heavy':'robofist'):
          a.id==='nib'&&(m.pose==='punch'||m.id==='super_nib')?(isHeavyHit?'chopstick_heavy':'chopstick'):
          a.id==='bored'&&m.pose==='punch'?(isHeavyHit?'bored_thud':'bored_slap'):
          a.id==='bored'&&m.pose==='kick'?(isHeavyHit?'bored_thud':'bored_shin'):
          a.id==='robber'&&m.pose==='punch'?(isHeavyHit?'sack_heavy':'sack_thump'):
          a.id==='bubba'&&m.pose==='punch'?(isHeavyHit?'shovel_heavy':'shovel_clang'):
          a.id==='knight'&&m.pose==='punch'?(isHeavyHit?'mace_heavy':'mace_clang'):
          a.id==='news'&&m.pose==='punch'?(isHeavyHit?'paper_heavy':'paper_slap'):
          a.id==='caveman'&&m.pose==='punch'?(isHeavyHit?'cave_quake':'rock_smash'):
          a.id==='swatter'&&m.pose==='punch'?(isHeavyHit?'swatter_heavy':'swatter_slap'):
          a.id==='ronin'&&m.pose==='punch'?(isHeavyHit?'ronin_heavy':'ronin_slash'):
          a.id==='axeman'&&m.pose==='punch'?(isHeavyHit?'axe_heavy':'axe_chop'):
          a.id==='monkey'&&m.pose==='punch'?(isHeavyHit?'monkey_heavy':'monkey_slap'):
          a.id==='ninja'&&m.pose==='punch'?(isHeavyHit?'ninja_heavy':'ninja_slash'):
          a.id==='paladin'&&m.pose==='punch'?(isHeavyHit?'paladin_heavy':'paladin_slash'):
          a.id==='priest'&&m.pose==='punch'?(isHeavyHit?'priest_heavy':'priest_smite'):
          a.id==='shaolin'?(isHeavyHit?'staff_heavy':'staff_crack'):
          a.id==='kaze'&&m.pose==='punch'?(isHeavyHit?'kaze_heavy':'kaze_slash'):
          a.id==='batter'&&m.pose==='punch'?((isHeavyHit||h.tipper)?'bat_homerun':'bat_crack'):
          a.id==='buster'&&m.pose==='punch'?(isHeavyHit?'buster_heavy':'buster_slash'):
          a.id==='aegis'&&m.pose==='punch'?(isHeavyHit?'shield_heavy':'shield_bash'):
          a.id==='lancer'&&m.pose==='punch'?(isHeavyHit?'lance_heavy':'lance_pierce'):
          a.id==='noir'&&m.pose==='punch'?(isHeavyHit?'noir_heavy':'noir_punch'):
          a.id==='sniper'?(isHeavyHit?'sniper_heavy':'sniper_shot'):
          a.id==='kingpin'?(isHeavyHit?'kingpin_heavy':'kingpin_slam'):
          a.id==='whip'&&m.pose==='punch'?(isHeavyHit?'whip_heavy':'whip_crack'):
          a.id==='breacher'&&m.pose==='punch'?(isHeavyHit?'rifle_shot':'shield_bash'):
          a.id==='demoman'?(isHeavyHit?'c4_boom':'demo_blast'):
          a.id==='recon'&&m.pose==='punch'?(isHeavyHit?'ninja_heavy':'ninja_slash'):
          a.id==='elektra'&&m.pose==='punch'?(isHeavyHit?'sai_heavy':'sai_cut'):
          a.id==='samus'?(isHeavyHit?'samus_laser':'samus_shot'):
          a.id==='yogamom'?(isHeavyHit?'yoga_heavy':'yoga_strike'):
          m.groundPound?'groundPound':
          m.pose==='kick'?(isHeavyHit?'hit_kick_heavy':impactTier==='light'?'hit_kick_light':'hit_kick'):(isHeavyHit?'hit_punch_heavy':impactTier==='light'?'hit_punch_light':'hit_punch');
        this.signal(sig,hitMeta);
        if(counter&&!blocked)this.signal('counterHit',hitMeta);
        if(triggeredBlowout)window.WWScreen?.onEvent?.('blowout',{f:b,x,y,side});
        if(!blocked&&b.id==='nib')this.signal('hashiSwear',{x:b.x,a,b,m});
      }else{
        this.signal(blocked?(triggeredGuardBreak?'guardBreak':'block'):m.groundPound?'groundPound':(m.damage>12||counter||routeDown||m.isSuper||triggeredComa||isFinisher)?'heavy':'hit');
      }
    }
    stepShots(a,b){
      const st=ink?this.mainStage:null;
      const bz=ink?this.blastZone:null;
      const deckY=st?st.y:GROUND;
      for(const p of this.shots){
        if(p.arc){
          const target=p.owner===a?b:a;
          // Wave 36 Smart Smash Projectiles: Boomerang Sickle/Shield, Homing Missile, Morph Ball Bomb, Remote C4 Mine, Recon Strike Drone, Ricochet Sniper!
          if(p.boomerang){
            p.vx-=p.dir*0.18;
            if(p.age>56&&Math.abs(p.x-p.owner.x)<20)p.dead=true;
          }
          if(p.homing&&target&&target.state!=='RESPAWN'){
            const wantY=this.fightHeight(target)-36;
            p.vy=clamp((wantY-p.y)*0.08,-2.2,2.2);
          }
          if(p.drone){
            p.y+=(Math.sin(p.age*0.24)*0.65);
          }
          if(p.c4&&p.stuck){
            p.vx=0;p.vy=0;p.gravity=0;p.age=(p.age||0)+1;
            if(p.fuse>0&&p.age>=p.fuse)p.dead=true;
            continue;
          }
          p.x+=p.vx;p.vy+=p.gravity;p.y+=p.vy;p.rot=(p.rot||0)+(p.vrot||0);p.age=(p.age||0)+1;
          if(p.morphBomb&&p.fuse>0&&p.age>=p.fuse){
            p.dead=true;
            window.WWScreen?.onEvent?.('projLand',{p,x:p.x,y:p.y,projKind:'morph_bomb',owner:p.owner,side:p.owner===a?0:1});
            this.signal('morph_bomb',{x:p.x,f:p.owner});
            // Samus Morph Ball Bomb-Jump: self-explosion lifts Samus cleanly upward for Smash recovery mixups!
            if(p.owner.id==='samus'&&Math.hypot(p.owner.x-p.x,(p.owner.y-16)-p.y)<36){
              p.owner.ground=false;p.owner.onMainStage=false;p.owner.vy=-7.0;p.owner.morphBall=14;
            }
            if(target&&!target.invul&&!target.knock&&target.state!=='RESPAWN'&&Math.hypot(target.x-p.x,(target.y-28)-p.y)<40){
              this.hit({a:p.owner,b:target,m:p.m,x:p.x,y:p.y,dir:target.x>=p.x?1:-1,projectile:true,shot:p});
            }
            continue;
          }
          const overDeck=!st||(p.x>=st.x1-4&&p.x<=st.x2+4);
          if(p.roll&&ink&&p.gravity===0&&!overDeck)p.gravity=0.26;
          if(!p.dead&&overDeck&&p.y>=deckY-4){
            if(p.c4){
              p.y=deckY-4;p.vx=0;p.vy=0;p.gravity=0;p.stuck=true;
            }else if(p.roll){
              p.y=deckY-10;p.vy=0;p.gravity=0;
            }else if(p.bounces>0){
              p.bounces--;p.y=deckY-5;
              if(p.ricochet){
                p.vy=-Math.max(4.4,Math.abs(p.vy)*0.95);p.vx*=1.02;
              }else{
                p.vy=-Math.max(1.8,Math.abs(p.vy)*0.48);p.vx*=0.74;
              }
              window.WWScreen?.onEvent?.('projBounce',{p,x:p.x,y:deckY-4,projKind:p.projKind,owner:p.owner,side:p.owner===a?0:1});
              const bCue=p.projKind==='moneybag'?'sack_ground':p.projKind==='grenade'||p.projKind==='flashbang'?'grenade_bounce':p.projKind==='cup'?'soda_splash':p.projKind==='maceball'?'mace_clang':p.projKind==='boulder'?'rock_smash':p.projKind==='newspaper'?'paper_slap':p.projKind==='flyingaxe'?'axe_chop':p.projKind==='sniper_round'?'sniper_shot':'land';
              this.signal(bCue,{x:p.x,f:p.owner,projKind:p.projKind});
            }else{
              p.y=deckY-4;p.dead=true;
              window.WWScreen?.onEvent?.('projLand',{p,x:p.x,y:deckY-4,projKind:p.projKind,owner:p.owner,side:p.owner===a?0:1});
              const lCue=p.projKind==='moneybag'?'sack_ground':
                p.projKind==='baguette'?'baguette_ground':
                p.projKind==='music'?'guitar_ground':
                p.projKind==='cup'?'soda_splash':
                p.projKind==='acid'?'alien_acid':
                p.projKind==='grenade'?'grenade_bounce':
                p.projKind==='flashbang'?'flashbang':
                p.projKind==='dirtclod'?'dirt_clod':
                p.projKind==='card'?'card_flick':
                p.projKind==='maceball'?'mace_clang':
                p.projKind==='newspaper'?'paper_slap':
                p.projKind==='boulder'?'rock_smash':
                (p.projKind==='paperclip'||p.projKind==='staple'||p.projKind==='red_pen'||p.projKind==='paper_plane')?'office_debris_ground':
                p.projKind==='chalk'?'bone_ground':'';
              if(lCue)this.signal(lCue,{x:p.x,f:p.owner,projKind:p.projKind});
              if((p.projKind==='grenade'||p.projKind==='flashbang')&&!target.invul&&!target.knock&&target.state!=='RESPAWN'&&Math.abs(p.x-target.x)<36&&target.y>=deckY-38){
                this.hit({a:p.owner,b:target,m:p.m,x:p.x,y:deckY-22,dir:p.dir,projectile:true,shot:p});
                if(p.projKind==='flashbang')target.stun=Math.max(target.stun||0,26);
              }
            }
          }
          if(!p.boomerang&&p.maxDist&&Math.abs(p.x-(p.startX||p.x))>p.maxDist)p.dead=true;
          if(p.boomerang&&p.age>110)p.dead=true;
        }else{
          p.x+=p.dir*p.speed;
        }
        if(p.hitCd>0)p.hitCd--;
      }
      for(let i=this.shots.length-1;i>=0;i--){
        const p=this.shots[i],target=p.owner===a?b:a;
        if(p.dead)continue;
        const other=(this.tick&1)&&this.shots.find(q=>q.owner!==p.owner&&Math.abs(q.x-p.x)<(p.radius||13)&&Math.abs(q.y-p.y)<14&&!q.dead);
        if(other){
          if(p.isSuper&&!other.isSuper){other.dead=true;this.fx.push({x:other.x,y:other.y,t:0,blocked:true});}
          else if(!p.isSuper&&other.isSuper){p.dead=true;this.fx.push({x:p.x,y:p.y,t:0,blocked:true});continue;}
          else{p.dead=other.dead=true;this.fx.push({x:p.x,y:p.y,t:0,blocked:true});continue;}
        }
        const feet=this.fightHeight(target);
        // Bored Guy Take a Number (Oil Panic): Absorb incoming projectiles into persistent ticket counter (0..3)!
        if(ink&&target.action&&target.action.absorbBox&&target.frame>=target.action.start&&target.frame<target.action.start+target.action.active&&Math.abs(p.x-target.x)<(target.action.range||46)&&p.y>=feet-74&&p.y<feet+8){
          p.dead=true;
          target.tickets=Math.min(3,(target.tickets||0)+1);
          target.ticketDamage=(target.ticketDamage||0)+(p.m?.damage||10);
          const tSide=target===a?0:1;
          this.fx.push({x:p.x,y:p.y,t:0,blocked:true});
          window.WWScreen?.onEvent?.('takeANumberAbsorb',{f:target,tickets:target.tickets,x:p.x,y:p.y,side:tSide});
          this.signal('takeANumberAbsorb',{x:p.x,y:p.y,f:target,tickets:target.tickets});
          continue;
        }
        // SIR AEGIS — Smash Ultimate Link/Hero Passive Hylian Shield: automatically blocks frontal enemy projectiles while standing/walking/crouching!
        if(ink&&target.id==='aegis'&&!target.action&&target.ground&&!target.stun&&!target.knock&&!p.c4&&!p.isSuper&&p.dir!==target.dir&&(p.x-target.x)*target.dir>-4&&Math.abs(p.x-target.x)<26&&p.y>=feet-64&&p.y<feet+4){
          p.dead=true;
          this.fx.push({x:p.x,y:p.y,t:0,blocked:true});
          window.WWScreen?.onEvent?.('parry',{f:target,a:p.owner,x:p.x,y:p.y,side:target===a?0:1});
          this.signal('shield_bash',{x:p.x,y:p.y,f:target});
          continue;
        }
        const rad=p.radius||16;
        if((p.isSuper||p.arc||!(this.tick&1))&&!p.hitCd&&(!p.c4||p.age>28)&&!target.invul&&!target.knock&&(!ink||target.state!=='RESPAWN')&&Math.abs(p.x-target.x)<rad&&p.y>=feet-(target.crouch?44:68)-8&&p.y<feet+4){
          this.hit({a:p.owner,b:target,m:p.m,x:p.x,y:p.y,dir:p.dir,projectile:true,shot:p});
          if(p.projKind==='flashbang')target.stun=Math.max(target.stun||0,26);
          if(p.hitsLeft>1){p.hitsLeft--;p.hitCd=8;}
          else p.dead=true;
        }
        if(ink&&bz){
          if(p.x<bz.left-32||p.x>bz.right+32||p.y>bz.bottom+32||p.y<bz.top-40)p.dead=true;
        }else if(p.x< -24||p.x>W+24)p.dead=true;
      }
      this.shots=this.shots.filter(p=>!p.dead);
    }
    battle(){
      const [a,b]=this.f;
      const cfgRules=ink?(this.ruleset||window.WWInkConfig?.get?.('gameplay.ruleset')||'hybrid'):'stamina';
      const isTraining=ink&&(this.mode==='training'||this.trainingMode);
      const cfgRulesPre=ink?(this.ruleset||window.WWInkConfig?.get?.('gameplay.ruleset')||'hybrid'):'stamina';
      const isLevels=ink&&this.mode==='levels'&&!!this.levelRun;
      const ringOutsEnabled=ink&&(window.WWInkConfig?.get?.('gameplay.ringOutEnabled')!==false)&&(window.WWInkConfig?.get?.('gameplay.ringOuts')!==false);
      const stockNoKill=ink&&(isLevels||cfgRulesPre==='stock')&&ringOutsEnabled;
      for(const fighter of this.f){
        if(fighter.pendingDamage){
          if(isTraining||stockNoKill)fighter.hp=Math.max(1,fighter.hp-fighter.pendingDamage);
          else fighter.hp=Math.max(-1,fighter.hp-fighter.pendingDamage);
          fighter.pendingDamage=0;
        }
        if(fighter.trail>fighter.hp)fighter.trail=Math.max(0,fighter.trail-1);
      }
      if(this.waveBanner&&this.waveBanner.frames>0){
        if(--this.waveBanner.frames<=0)this.waveBanner=null;
      }
      if(!isTraining&&isLevels&&!ringOutsEnabled&&(a.hp<0||b.hp<0)){
        const loserIdx=a.hp<0?0:1;
        if(!this.handleLevelStockLoss(loserIdx,''))return;
      }else if(!isTraining&&!isLevels&&(cfgRules!=='stock'||!ringOutsEnabled)){
        if(a.hp<0||b.hp<0||this.clock<=0){this.finishRound();return;}
      }else if(!isTraining&&this.clock<=0){
        if(isLevels){
          if(!this.handleLevelStockLoss(0,''))return;
        }else{this.finishRound();return;}
      }
      if(this.superFreeze){this.superFreeze--;return;}
      if(this.freeze){
        this.freeze--;
        // Hold input buffers and motion timers during hitstop for crisp 2-in-1 cancels.
        for(const fighter of this.f){
          for(const it of fighter.buffer)it.expire++;
          if(fighter.backUntil>=this.tick-1)fighter.backUntil++;
          if(fighter.downUntil>=this.tick-1)fighter.downUntil++;
          if(fighter.motionStates)for(const st of fighter.motionStates)if(st.next)st.until++;
        }
        // In Ink mode, keep FX & airborne projectiles alive during impact hold so ONLY colliding fighters pause cleanly!
        if(ink){
          this.fx=this.fx.filter(x=>++x.t<8);
          this.stepShots(a,b);
        }
        return;
      }
      if(ink)this.matchStats.matchFrames++;
      if(isTraining){
        this.clock=99*40;
        if(window.WWInkTraining?.step)window.WWInkTraining.step(this);
      }else{
        this.clock--;
        if(this.demo)this.ai(a,b);
        if(!this.versusMode)this.ai(b,a);
      }
      // Progression / Levels gust_wind modifier (periodic breeze across deck)
      const wInt=this.activeModifier?.effect?.windInterval||(this.activeModifier?.effect?.windEnabled?(this.activeModifier.effect.windPeriod||240):0);
      if(ink&&wInt>0){
        const wDur=this.activeModifier.effect.windDuration||96;
        const cyc=this.age%wInt;
        this.windActive=cyc<wDur;
        if(cyc===0)this.windDir=Math.floor(this.age/wInt)%2===0?1:-1;
        if(this.windActive){
          const wf=(this.activeModifier.effect.windForce||0.20)*this.windDir;
          for(const f of this.f){
            if(f.state!=='LEDGE_HANG'&&f.state!=='LEDGE_ACTION'&&f.state!=='RESPAWN')f.x+=wf;
          }
        }
      }
      this.motion(a,b);this.motion(b,a);
      if(ink){
        const skipPush=f=>f.state==='LEDGE_HANG'||f.state==='LEDGE_ACTION'||f.state==='RESPAWN'||f.state==='ROLL'||f.state==='SPOT_DODGE'||f.state==='AIR_DODGE';
        const ay=this.fightHeight(a),by=this.fightHeight(b),dy=Math.abs(ay-by);
        if(!skipPush(a)&&!skipPush(b)&&dy<46){
          const sep=(HEAVY_BODY.has(a.style)||HEAVY_BODY.has(b.style))?42:38;
          const dx=b.x-a.x,over=sep-Math.abs(dx);
          if(over>0){
            const s=dx>0?1:dx<0?-1:(a.dir||(a.x>W/2?-1:1));
            const fullSep=(a.ground&&b.ground)||dy<28||!!a.action?.hover||!!b.action?.hover;
            const push=fullSep?over:Math.min(over,10);
            const half=push/2;
            if(this.mainStage){
              const st=this.mainStage;
              const edgeProt=f=>f.ground&&!f.knock&&!f.hitstun&&!(f.stun>0&&!f.blockStun)&&(f.blockStun||f.proxGuard||f.crouch||!!f.action);
              a.x=edgeProt(a)?clamp(a.x-s*half,st.x1+4,st.x2-4):(a.x-s*half);
              b.x=edgeProt(b)?clamp(b.x+s*half,st.x1+4,st.x2-4):(b.x+s*half);
            }else{
              const ax=clamp(a.x-s*half,17,W-17),bx=clamp(b.x+s*half,17,W-17);
              a.x=ax;b.x=bx;
              if(fullSep){
                const rem=sep-Math.abs(bx-ax);
                if(rem>.01){
                  if(ax<=17.1||ax>=W-17.1)b.x=clamp(ax+s*sep,17,W-17);
                  else if(bx<=17.1||bx>=W-17.1)a.x=clamp(bx-s*sep,17,W-17);
                }
              }
            }
          }
        }
        this.checkStageEdge(a);this.checkStageEdge(b);
        a.hurtbox=this.computeHurtbox(a);b.hurtbox=this.computeHurtbox(b);
        a.hitboxes=this.computeHitboxes(a);b.hitboxes=this.computeHitboxes(b);
      }else if(Math.abs(this.fightHeight(a)-this.fightHeight(b))<36){
        const sep=(HEAVY_BODY.has(a.style)||HEAVY_BODY.has(b.style))?34:30;
        const dx=b.x-a.x,over=sep-Math.abs(dx);
        if(over>0){
          const s=dx>0?1:dx<0?-1:(a.x>W/2?-1:1);
          const push=(!a.ground||!b.ground)?Math.min(over,8):over;
          const half=push/2;
          const ax=clamp(a.x-s*half,17,W-17),bx=clamp(b.x+s*half,17,W-17);
          a.x=ax;b.x=bx;
          if(a.ground&&b.ground){
            const rem=sep-Math.abs(bx-ax);
            if(rem>.01){
              if(ax<=17.1||ax>=W-17.1)b.x=clamp(ax+s*sep,17,W-17);
              else if(bx<=17.1||bx>=W-17.1)a.x=clamp(bx-s*sep,17,W-17);
            }
          }
        }
      }
      this.fx=this.fx.filter(x=>++x.t<8);
      const aHit=this.contact(a,b),bHit=this.contact(b,a);if(aHit)this.hit(aHit);if(bHit)this.hit(bHit);
      this.stepShots(a,b);
      // Ink Mode: Blast-Zone Ring-Out KO & Off-Screen Danger Warning!
      if(ink&&this.mainStage&&this.blastZone&&ringOutsEnabled){
        const bz=this.blastZone;
        for(let i=0;i<2;i++){
          const f=this.f[i];
          if(f.state==='RESPAWN')continue;
          const nearWarn=(f.x<bz.left+24||f.x>bz.right-24||f.y>bz.bottom-24);
          if(nearWarn&&(this.tick%12)===0){
            window.WWScreen?.onEvent?.('ringOutWarning',{f,side:i,x:f.x,y:f.y});
          }
          let edge='';
          if(f.x<bz.left)edge='left';
          else if(f.x>bz.right)edge='right';
          else if(f.y>bz.bottom)edge='bottom';
          else if(f.y<bz.top&&(f.hitstun>6||f.tumble)&&(f.lastLaunchDiag?.kb||0)>=110)edge='top';
          if(edge){
            const winner=1-i;
            this.matchStats.ringOuts[winner]++;
            this.matchStats.koCount[winner]++;
            window.WWScreen?.onEvent?.('blastKO',{winner,loser:i,winnerId:this.f[winner].id,loserId:f.id,edge,x:f.x,y:f.y,side:winner});
            this.signal('blastKO',{winner,loser:i,winnerId:this.f[winner].id,loserId:f.id,edge,x:f.x,y:f.y});
            if(isTraining){
              this.respawnFighter(f,i,this.mainStage);
            }else if(isLevels){
              if(!this.handleLevelStockLoss(i,edge))return;
            }else if(cfgRules==='stock'){
              f.stocks=Math.max(0,(f.stocks||1)-1);
              if(f.stocks>0){
                this.respawnFighter(f,i,this.mainStage);
              }else{
                f.hp=-1;f.pendingDamage=0;
                this.finishRound({ringOut:true,winner,edge});
                return;
              }
            }else{
              f.hp=-1;f.pendingDamage=0;
              this.finishRound({ringOut:true,winner,edge});
              return;
            }
          }
        }
      }
      if(!isTraining&&!isLevels&&(cfgRules!=='stock'||!ringOutsEnabled)&&(a.hp<0||b.hp<0||this.clock<=0)&&!a.pendingDamage&&!b.pendingDamage)this.finishRound();
      else if(!isTraining&&!isLevels&&cfgRules==='stock'&&this.clock<=0)this.finishRound();
    }
    finishRound(opts){
      const [a,b]=this.f;
      const o=opts||{};
      const cfgRules=ink?(this.ruleset||window.WWInkConfig?.get?.('gameplay.ruleset')||'hybrid'):'stamina';
      this.timeOver=!o.ringOut&&this.clock<=0;
      this.ringOutWin=!!o.ringOut;
      this.ringOutEdge=o.edge||'';
      if(o.ringOut&&o.winner>=0){
        this.winner=o.winner;
      }else if(ink&&cfgRules==='stock'&&this.timeOver){
        if(a.stocks!==b.stocks)this.winner=a.stocks>b.stocks?0:1;
        else this.winner=a.damagePct===b.damagePct?-1:(a.damagePct<b.damagePct?0:1);
      }else{
        this.winner=a.hp===b.hp?-1:a.hp>b.hp?0:1;
      }
      this.perfect=this.winner===0&&a.hp===MAX_HP&&(a.damagePct||0)===0;
      if(this.winner>=0){
        this.wins[this.winner]++;
        if(ink&&!o.ringOut)this.matchStats.koCount[this.winner]++;
      }
      if(this.winner===0){this.score+=Math.ceil(this.clock/40)*100+Math.ceil(Math.max(0,a.hp))*50+(this.perfect?10000:0);this.hi=Math.max(this.score,this.hi);}
      window.WWScreen?.onEvent?.('ko',{winner:this.winner,winnerId:this.winner>=0?this.f[this.winner].id:'',loserId:this.winner>=0?this.f[1-this.winner].id:'',timeOver:this.timeOver,ringOut:this.ringOutWin,edge:this.ringOutEdge,x:this.winner>=0?this.f[1-this.winner].x:192});
      this.clear();this.shots=[];this.fx=[];this.change('roundover');this.signal('ko',{x:this.winner>=0?this.f[1-this.winner].x:192,winnerId:this.winner>=0?this.f[this.winner].id:'',loserId:this.winner>=0?this.f[1-this.winner].id:'',timeOver:this.timeOver,ringOut:this.ringOutWin});
    }
    afterRound(){
      if(ink&&this.mode==='levels'){
        if(this.winner===1){this.change('continue');this.signal('lose');return;}
        this.change('victory');return;
      }
      const cfgRules=ink?(this.ruleset||window.WWInkConfig?.get?.('gameplay.ruleset')||'hybrid'):'stamina';
      const roundsToWin=!ink?2:(cfgRules==='stock'?1:(window.WWInkConfig?.get?.('gameplay.roundsToWin')||2));
      if(Math.max(...this.wins)<roundsToWin){this.round++;this.setupRound();this.change('intro');this.signal('round');return;}
      if(!this.versusMode&&this.winner===1){this.change('continue');this.signal('lose');return;}
      this.change('victory');
    }
    afterMatch(){
      if(this.versusMode){
        if(ink&&this.mode==='versus'){
          this.rematch();return;
        }
        this.versusMode=false;
        if(this.winner===1){this.primaryPort=1-this.primaryPort;this.hero=this.opponent;this.selected=ROSTER.indexOf(this.hero);this.launchCampaign();}
        else this.nextMatch();return;
      }
      if(ink&&this.circuitRun&&window.WWInkProgression?.advanceRun){
        const res=window.WWInkProgression.advanceRun(this.circuitRun,{
          won:this.winner===0||this.phase==='bonus',
          matchStats:this.matchStats,
          perfect:this.perfect,
          roundTimeLeft:Math.ceil(this.clock/40)
        });
        const ev=res?.event||'next_bout';
        if(ev==='relay_next'){
          const carryHp=this.f[0]?Math.min(MAX_HP,Math.max(1,Math.round(this.f[0].hp+MAX_HP*0.4))):MAX_HP;
          const carryPct=this.f[0]?Math.max(0,Math.round((this.f[0].damagePct||0)*0.6)):0;
          this.syncCircuitNode();
          this.round=1;this.wins=[0,0];
          this.setupRound(true);
          this.f[0].hp=carryHp;this.f[0].trail=carryHp;this.f[0].damagePct=carryPct;
          this.change('versus');this.signal('versus');return;
        }
        if(ev==='boss_phase2'){
          this.syncCircuitNode();
          this.round=1;this.wins=[0,0];
          this.setupRound(true);
          this.change('versus');this.signal('versus');return;
        }
        if(ev==='circuit_complete'||this.circuitRun.completed){
          this.lastGrade=window.WWInkProgression.computeGrade?.(this.circuitRun)||null;
          window.WWInkProgression.saveRecord?.(this.circuitRun);
          this.change('ending');this.signal('finish');return;
        }
        if(ev==='stamp_offer'||ev==='branch_choice'||res?.needsBranchChoice||this.circuitRun.pendingStampChoices?.length){
          this.syncCircuitNode();
          this.change('circuitMap');return;
        }
        if(ev==='bonus_stage'){
          this.syncCircuitNode();
          this.startBonus(res.bonusType||'CAR');return;
        }
        this.syncCircuitNode();
        this.round=1;this.wins=[0,0];this.resetMatchStats();
        this.setupRound(true);this.change('versus');this.signal('versus');return;
      }
      this.stage++;
      if(this.stage>=this.route.length){this.change('ending');this.signal('finish');return;}
      if([3,6,9].includes(this.stage)){this.startBonus();return;}
      this.nextMatch();
    }
    startBonus(explicitType){
      this.bonusType=explicitType||(this.stage===3?'CAR':this.stage===6?'BARRELS':'DRUMS');this.bonusClock=24*60;this.bonusScore=0;this.bonusDone=0;this.bonusItems=[];
      this.mainStage=null;this.blastZone=null;
      this.f=[fighter(this.hero,95,1),fighter(this.opponent,215,-1)];this.platforms=[];this.fx=[];this.shots=[];this.freeze=0;
      if(this.bonusType==='CAR')this.bonusItems.push({x:188,y:GROUND,hp:120,max:120,r:87});
      else if(this.bonusType==='DRUMS')for(let j=0;j<5;j++)this.bonusItems.push({x:164+j*30,y:GROUND,hp:24,max:24,r:12});
      this.change('bonus');this.signal('bonus');
    }
    bonus(){
      if(this.bonusDone){
        if(++this.bonusDone>=70){
          if(ink&&this.circuitRun)this.afterMatch();
          else this.nextMatch();
        }
        return;
      }
      const a=this.f[0];this.bonusClock--;
      if(this.bonusType==='BARRELS'&&(this.age%78)===1)this.bonusItems.push({x:Math.round(65+this.rand()*255),y:76,hp:14,max:14,r:11,vy:0,roll:this.rand()<.5?-1:1});
      const nearest=this.bonusItems.filter(o=>o.hp>0).sort((x,y)=>Math.abs(x.x-a.x)-Math.abs(y.x-a.x))[0];
      this.f[1].x=nearest?nearest.x:200;
      if(this.demo)this.ai(a,this.f[1]);
      this.motion(a,this.f[1]);this.fx=this.fx.filter(x=>++x.t<8);
      for(const p of this.shots){
        if(p.arc){p.x+=p.vx;p.vy+=p.gravity;p.y+=p.vy;p.rot=(p.rot||0)+(p.vrot||0);p.age=(p.age||0)+1;if(p.y>=GROUND-4){if(p.roll){p.y=GROUND-10;p.vy=0;}else p.dead=true;}}
        else p.x+=p.dir*p.speed;
      }
      for(const o of this.bonusItems){
        if(o.hp<=0)continue;
        if(this.bonusType==='BARRELS'){o.vy+=.19;o.y=Math.min(GROUND,o.y+o.vy);if(o.y===GROUND)o.x+=o.roll*1.25;if(o.x<15||o.x>W-15)o.hp=0;}
        const m=a.action,proj=this.shots.find(p=>!p.dead&&Math.abs(p.x-o.x)<o.r+7&&Math.abs(p.y-(o.y-19))<31);
        const melee=m&&!m.shot&&!m.arcShot&&a.frame>=m.start&&a.frame<m.start+m.active&&!a.affected&&(o.x-a.x)*a.dir>=-o.r&&Math.abs(o.x-a.x)<m.range+o.r&&Math.abs(a.y-o.y)<58;
        if(proj||melee){
          const dmg=proj?proj.m.damage:m.damage;
          o.hp=Math.max(0,o.hp-dmg);this.bonusScore+=dmg*100;this.score+=dmg*100;
          if(proj)proj.dead=true;else a.affected=true;
          this.fx.push({x:o.x-a.dir*o.r,y:o.y-22,t:0,blocked:false});this.signal('heavy');
        }
      }
      this.shots=this.shots.filter(p=>!p.dead&&p.x>=-9&&p.x<=W+9);
      if(this.bonusClock<=0||this.bonusType!=='BARRELS'&&this.bonusItems.every(o=>o.hp<=0)){this.bonusDone=1;this.hi=Math.max(this.hi,this.score);this.signal('ko');}
    }
    step(){
      this.tick++;if(this.phase==='paused')return;this.age++;
      switch(this.phase){
        case 'attract':break;
        case 'stageSelect':break;
        case 'levelSelect':break;
        case 'circuitMap':break;
        case 'versus':if(this.age>=85){this.change('intro');this.signal('round');}break;
        case 'intro':if(this.age>=59){this.change('fight');this.signal('fight');}break;
        case 'fight':this.battle();break;
        case 'roundover':
          for(const f of this.f){
            if(ink&&this.mainStage){
              const overDeck=f.x>=this.mainStage.x1-8&&f.x<=this.mainStage.x2+8&&f.y<=this.mainStage.y+4;
              if(overDeck){
                f.y=Math.min(this.mainStage.y,f.y+2);
                if(f.y>=this.mainStage.y){f.ground=true;f.onMainStage=true;f.onPlatform=null;}
              }
            }else{
              f.y=Math.min(GROUND,f.y+2);
              if(ink&&f.y>=GROUND){f.ground=true;f.onPlatform=null;}
            }
          }
          if(this.age===40&&this.winner>=0)this.signal(this.winner===0?'win':'lose',{x:this.f[this.winner].x,winnerId:this.f[this.winner].id});
          if(this.age===70&&this.perfect)this.signal('perfect');
          if(this.age>=116)this.afterRound();break;
        case 'bonus':this.bonus();break;
        case 'victory':if(this.age>=240)this.afterMatch();break;
        case 'continue':
          if(this.demo&&this.age>=45){this.nextMatch();break;}
          if(this.age>=10*60){this.demo=false;this.change('gameover');}break;
        case 'gameover':if(this.age>=150)this.change('attract');break;
        case 'ending':if(this.age>=720){if(this.demo)this.demoMode();else this.change('attract');}break;
      }
    }
    tap(x,y){
      if(this.phase==='versus'){this.change('intro');this.signal('round');return;}
      if(this.phase==='intro'&&this.age>=12){this.change('fight');this.signal('fight');return;}
      if(this.phase!=='select')return;
      if(ink&&window.WWScreen?.sketchVariantAt){
        const sv=window.WWScreen.sketchVariantAt(x,y);
        if(sv>=0&&sv<=2){
          const curId=ROSTER[this.selectP2?this.p2Selected:this.selected];
          this.setCharSketch(curId,sv);
          this.signal('sketch_flip',{x});
          return;
        }
      }
      let n=-1;
      if(ink&&window.WWScreen?.selectIndexAt){
        n=window.WWScreen.selectIndexAt(x,y);
      }else if(ink){
        const top=84,stepX=21.5,stepY=19,cw=19.5,ch=17.5,cols=8,rows=6;
        const row=Math.floor((y-top)/stepY);
        if(row<0||row>=rows||y<top+row*stepY||y>top+row*stepY+ch)return;
        const rowLen=Math.min(cols,ROSTER.length-row*cols);
        const rowLeft=105;
        const col=Math.floor((x-rowLeft)/stepX);
        if(col<0||col>=rowLen||x<rowLeft+col*stepX||x>rowLeft+col*stepX+cw)return;
        n=row*cols+col;
      }else{
        const layout=window.WWScreen?[128,143,32,32,4,2]:[58,77,67,51,4,2];
        const [left,top,w,h,cols,rows]=layout,col=Math.floor((x-left)/w),row=Math.floor((y-top)/h);
        if(col<0||col>=cols||row<0||row>=rows)return;
        n=row*cols+col;
      }
      if(n<0||n>=ROSTER.length)return;
      if(this.selectP2){if(ROSTER[n]!==this.hero){this.p2Selected=n;this.vsStart();}}
      else if(ink&&this.mode==='levels'){
        this.choose(ROSTER[n]);
        this.hero=ROSTER[n];
        this.change('levelSelect');this.signal('select');
      }
      else if(ink&&(this.mode==='training'||this.mode==='versus')){
        this.choose(ROSTER[n]);
        this.hero=ROSTER[n];
        if(!this.opponent||this.opponent===this.hero||!ROSTER.includes(this.opponent)){
          this.opponent=this.mode==='training'?(this.hero==='bored'?'ryu':'bored'):(this.hero==='ken'?'ryu':'ken');
        }
        const ids=activeStageIds();
        if(!ids.includes(this.stageId)){this.stageId=ids[0];this.stageSelected=0;}
        this.change('stageSelect');this.signal('select');
      }
      else{this.choose(ROSTER[n]);this.launchCampaign();}
    }
    vsStart(){
      this.selectP2=false;this.versusMode=true;this.demo=false;this.opponent=ROSTER[this.p2Selected];if(ink)this.stageId=this.stageId||this.opponent;this.wins=[0,0];this.round=1;
      this.setupRound(true);this.change('versus');this.signal('versus');
    }
    key2(name,down){
      if(!down){this.p2Pressed.delete(name);if(this.isCtrlKey(name))this.ctrl(this.f[1],name,false);return;}
      if(this.p2Pressed.has(name))return;
      this.p2Pressed.add(name);
      if(name==='coin'){this.credits=Math.min(99,this.credits+1);this.signal('coin');return;}
      if(name==='start'&&!this.versusMode&&!this.selectP2&&['versus','fight','intro','roundover'].includes(this.phase)&&this.credits){
        this.credits--;this.savedOpponent=this.opponent;this.selectP2=true;this.p2Selected=ROSTER.indexOf(this.hero)===4?0:4;this.clear();this.change('select');return;
      }
      if(this.selectP2){
        if(name==='start'||ATTACK.includes(name)){if(ROSTER[this.p2Selected]!==this.hero)this.vsStart();return;}
        if(DIR.includes(name))this.p2Selected=selectionMove(this.p2Selected,name);
        this.signal('select');return;
      }
      if(this.versusMode&&['intro','fight'].includes(this.phase)&&this.isCtrlKey(name))this.ctrl(this.f[1],name,true);
    }
    drawF(f){
      if(window.WWScreen?.drawFighter)return window.WWScreen.drawFighter(this,f);
      const m=f.action,phase=this.phase==='paused'?this.oldPhase:this.phase,age=this.phase==='paused'?this.oldAge:this.age;
      let pose='idle',v=(this.tick%36)/36,variant='';
      if(phase==='roundover'&&this.winner>=0){pose=(this.f[this.winner]===f)?'win':'ko';v=clamp(age/23,0,1);}
      else if(f.knock){pose='ko';v=clamp((25-f.knock)/17,0,1);}
      else if(f.stun||f.dizzy){pose=f.blockStun&&!f.dizzy?'block':'hit';}
      else if(m){pose=m.pose;variant=m.id;
        if(m.normal&&m.stance==='crouch')pose='c'+pose;
        if(m.normal&&m.stance==='air')pose='j'+pose;
        v=f.frame<m.start?.37*f.frame/m.start:f.frame<m.start+m.active?.42+.18*(f.frame-m.start)/m.active:.62+.38*(f.frame-m.start-m.active)/m.recovery;
      }else if(f.proxGuard)pose='block';else if(!f.ground)pose='jump';else if(f.crouch)pose='crouch';else if(f.keys.left!==f.keys.right)pose='walk';
      const y=this.fightHeight(f);
      const sw=Math.max(8,Math.round(15-(GROUND-y)*.066));
      if(ink){box(this.g,f.x-sw,GROUND+1,sw*2,1,'#a4a4a4');box(this.g,f.x-sw+3,GROUND+2,sw*2-7,1,'#cccccc');}
      else {box(this.g,f.x-sw+4,GROUND-1,sw*2-8,4,'#52504a');box(this.g,f.x-sw,GROUND,sw*2,2,'#52504a');}
      const shake=!ink&&this.freeze&&f.stun&&!f.blockStun?((this.freeze&1)?2:-2):0;
      window.WWArt.fighter(this.g,Math.round(f.x+shake),Math.round(y),f.dir,f.id,pose,v,this.tick,variant);
      if(f.dizzy&&f.ground){
        for(let j=0;j<3;j++){const t=(this.tick*.11)+(j*2.0944),x=f.x+Math.cos(t)*12,h=y-76+Math.sin(t)*3;box(this.g,x,h,4,2,ink?'#222222':'#ffd953');box(this.g,x+2,h-2,2,2,ink?'#888888':'#fff2a0');}
      }
    }
    impacts(){
      if(window.WWScreen)return window.WWScreen.effects(this);
      const g=this.g;
      for(const p of this.shots){
        const x=p.x,y=p.y,flame=p.m.id==='yogafire'||p.m.id.includes('tiger'),boom=p.m.id==='sonicboom';
        const c=flame?'#ff9249':boom?'#dce870':'#68d9ff',edge=flame?'#b94b35':boom?'#548774':'#2972ba';
        box(g,x-9,y-3,18,6,edge);box(g,x-5,y-6,12,12,edge);box(g,x-7,y-2,14,5,c);box(g,x-4,y-5,8,10,c);
        box(g,x-2,y-3,5,6,'#fff4ce');box(g,x-p.dir*(12+(this.tick%4)),y-2,7,2,c);
      }
      for(const s of this.fx){const d=2+s.t,c=s.blocked?'#7fe4f0':'#ffe37a';
        for(let j=0;j<8;j++){const a=j*Math.PI/4;box(g,s.x+Math.cos(a)*d*1.8,s.y+Math.sin(a)*d*1.8,3,2,c);}
        if(s.t<3){box(g,s.x-6,s.y-1,13,3,'#fff8e0');box(g,s.x-1,s.y-6,3,13,'#fff8e0');}
      }
    }
    hud(){
      if(window.WWScreen?.hudDirect)return window.WWScreen.hud(this,this.g);
      if(!this.hudCanvas){
        this.hudCanvas=document.createElement('canvas');this.hudCanvas.width=W;this.hudCanvas.height=50;
        this.hudContext=this.hudCanvas.getContext('2d');
      }
      const a=this.f[0],b=this.f[1],clock=Math.max(0,Math.ceil(this.clock/40));
      const signature=[this.score,this.hi,this.versusMode,this.wins[0],this.wins[1],a.id,b.id,a.hp,b.hp,
        Math.ceil(a.trail*160/144),Math.ceil(b.trail*160/144),clock,
        this.phase==='fight'&&a.comboTime?a.combo:0,this.phase==='fight'&&b.comboTime?b.combo:0].join('|');
      if(signature!==this.hudSignature){
        this.hudSignature=signature;
        if(typeof nativeClear==='function')nativeClear(this.hudCanvas.id);
        else this.hudContext.clearRect(0,0,W,50);
        this.paintHud(this.hudContext);
      }
      this.g.drawImage(this.hudCanvas,0,0);
    }
    paintHud(g){
      if(window.WWScreen)return window.WWScreen.hud(this,g);
      for(let i=0;i<2;i++){
        const f=this.f[i],x=i?213:11,bw=160,toRight=i===1;
        const h=clamp(Math.ceil(f.hp*bw/144),0,bw),t=clamp(Math.ceil(f.trail*bw/144),0,bw);
        text(g,i?this.versusMode?'2P':'CPU':'1P',i?370:13,4,'#ffac63',1,i?'right':'left');
        if(!i)text(g,String(this.score).padStart(6,'0'),32,4,'#ffedd6');
        box(g,x-1,13,bw+2,12,'#252337');box(g,x,14,bw,9,'#eeaf7d');box(g,x,15,bw,7,'#9e463f');
        box(g,toRight?x:x+bw-t,15,t,7,'#e77943');box(g,toRight?x:x+bw-h,15,h,7,'#f6ce4f');box(g,toRight?x:x+bw-h,15,h,2,'#fff1a4');
        const tx=i?371:13,align=i?'right':'left';text(g,LABEL[f.id],tx+1,28,'#1b2532',1,align);text(g,LABEL[f.id],tx,27,'#fff1d0',1,align);
        for(let j=0;j<this.wins[i];j++){const xx=i?x+j*9:x+bw-6-j*9;box(g,xx,28,6,5,'#f4ab41');box(g,xx+1,27,4,2,'#ffe282');}
      }
      text(g,'HI '+String(this.hi).padStart(6,'0'),142,4,'#ffe0a1',1,'right');
      box(g,174,4,36,25,'#242234');text(g,'K.O.',192,5,'#ff7252',1,'center');text(g,String(Math.max(0,Math.ceil(this.clock/40))).padStart(2,'0'),192,15,'#ffdb76',2,'center');
      if(this.phase==='fight'){this.f.forEach((f,i)=>{if(f.comboTime)text(g,f.combo+' HIT COMBO',i?370:12,41,'#ffe69a',1,i?'right':'left');});}
    }
    line(s,y,scale=2,col='#ffde88'){
      if(window.WWScreen?.callout(this,s,y))return;
      const w=(s.length*5-1)*scale+14;
      box(this.g,192-w/2,y-4,w,6*scale+10,'#202431');title(this.g,s,192,y,scale,col);
    }
    drawSelect(){
      if(window.WWScreen)return window.WWScreen.select(this);
      const g=this.g;box(g,0,0,W,H,'#192b47');
      for(let y=0;y<H;y+=12)box(g,0,y,W,1,'#243b58');for(let x=0;x<W;x+=20)box(g,x,0,1,H,'#203751');
      g.drawImage(geography(),47,2);
      box(g,108,0,168,18,'#233347');title(g,this.selectP2?'CHALLENGER SELECT':'PLAYER SELECT',192,4,2);
      const selected=this.selectP2?this.p2Selected:this.selected,id=ROSTER[selected];
      for(const fighterId of ROSTER){const pos=PINS[fighterId]||[140,30];box(g,47+pos[0]-1,2+pos[1]-1,3,3,'#d7bb6f');}
      const pin=PINS[id]||[140,30],px=47+pin[0],py=2+pin[1];
      box(g,px-4,py,9,1,'#fff3ba');box(g,px,py-4,1,9,'#fff3ba');box(g,px-1,py-1,3,3,'#f06145');
      box(g,3,57,HOME[id].length*5+6,13,'#233347');text(g,HOME[id],6,60,'#ffdd88');
      ROSTER.forEach((id,i)=>{
        const row=ink?Math.floor(i/6):Math.floor(i/4);
        const rowLeft=row===3?120:106;
        const x=ink?rowLeft+(i%6)*29:58+(i%4)*67,y=ink?95+row*24:77+(i>>2)*51,on=i===selected;
        if(ink){box(g,x,y,27,22,on?'#ffd572':'#65778a');window.WWArt.portrait(g,x+2,y+1,id,1);return;}
        box(g,x,y,64,48,on?'#ffd572':'#65778a');box(g,x+2,y+2,60,44,on?'#4d3e43':'#273a4d');
        window.WWArt.portrait(g,x+19,y+4,id,1);text(g,LABEL[id],x+32,y+35,on?'#ffe997':'#eff0e3',1,'center');
        if(on){box(g,x,y,13,8,'#f2bd53');text(g,this.selectP2?'2P':'1P',x+1,y+1,'#263143');}
      });
      title(g,LABEL[id],192,ink?82:184,2);text(g,'ARROWS TO CHOOSE   ATTACK OR START TO CONFIRM',192,206,'#d6e0dc',1,'center');
    }
    drawVersus(){
      if(window.WWScreen)return window.WWScreen.versus(this);
      const g=this.g;box(g,0,0,W,H,'#1e2d46');
      for(let j=0;j<26;j++){box(g,j*17-38,0,5,H,'#243754');}
      title(g,this.versusMode?'NEW CHALLENGER':HOME[this.opponent],192,20,3);
      for(let i=0;i<2;i++){const x=i?247:60,id=this.f[i].id;
        box(g,x-3,57,78,86,'#9c927a');box(g,x-1,59,74,82,'#303344');window.WWArt.portrait(g,x,61,id,3);text(g,LABEL[id],x+36,151,'#fce8bd',2,'center');
      }
      title(g,'VS',192,100,3,'#ffd066');text(g,this.versusMode?'PLAYER 1   VS   PLAYER 2':'BATTLE '+(this.stage+1)+' OF '+this.route.length,192,182,'#bad9d4',1,'center');
      if(!this.versusMode){for(let i=0;i<11;i++)box(g,127+i*12,201,8,4,i<this.stage?'#d49546':i===this.stage?'#ffe7a2':'#586577');}
    }
    drawBonus(){
      const g=this.g;
      const arena=this.bonusType==='CAR'?'bonuscar':this.bonusType==='BARRELS'?'bonusbarrels':'bonusdrums';
      window.WWArt.stage(g,arena,this.tick);
      if(window.WWArt.bonusProp){
        for(const target of this.bonusItems)
          window.WWArt.bonusProp(g,this.bonusType,target.x,target.y,target.hp/target.max,this.tick);
      }
      this.drawF(this.f[0]);
      this.impacts();this.line('BONUS STAGE',8,2);text(g,'TIME '+Math.max(0,Math.ceil(this.bonusClock/60)),7,13,ink?'#252525':'#fff4c6');
      text(g,String(this.bonusScore),375,13,ink?'#252525':'#fff4c6',1,'right');if(this.bonusDone)this.line('BONUS '+this.bonusScore,77);
    }
    drawAttract(){
      if(window.WWScreen)return window.WWScreen.attract(this);
      const g=this.g;window.WWArt.stage(g,'ryu',this.tick);
      window.WWArt.fighter(g,72,GROUND,1,'ryu','idle',(this.tick%36)/36,this.tick);
      window.WWArt.fighter(g,313,GROUND,-1,'ken','idle',((this.tick+12)%36)/36,this.tick);
      if(window.WWTitle)window.WWTitle.draw(g,66,28,1);else title(g,'INK CIRCUIT',192,54,3);
      box(g,125,118,134,13,'#272b34');text(g,'THE WORLD WARRIOR',192,121,'#ffe6ae',1,'center');
      this.line(this.credits?'PRESS START':'INSERT COIN',149,2);
      text(g,'CREDIT '+String(this.credits).padStart(2,'0'),192,204,'#fff0cc',1,'center');
    }
    render(){
      window.WWScreen?.beginFrame?.(this);
      const g=this.g,phase=this.phase==='paused'?this.oldPhase:this.phase,age=this.phase==='paused'?this.oldAge:this.age;
      if(phase==='attract')this.drawAttract();
      else if(phase==='select')this.drawSelect();
      else if(phase==='stageSelect'){
        if(window.WWScreen?.stageSelect)window.WWScreen.stageSelect(this);
        else if(window.WWInkUI?.drawStageSelect)window.WWInkUI.drawStageSelect(this,g,window.WWScreen?.view);
        else{box(g,0,0,W,H,'#faf9f5');title(g,'STAGE SELECT',192,28,2,'#111111');text(g,(this.stageId||this.opponent).toUpperCase(),192,108,'#111111',2,'center');}
      }else if(phase==='levelSelect'){
        if(window.WWScreen?.levelSelect)window.WWScreen.levelSelect(this);
        else if(window.WWInkUI?.drawLevelSelect)window.WWInkUI.drawLevelSelect(this,g,window.WWScreen?.view);
        else{box(g,0,0,W,H,'#faf9f5');title(g,'LEVEL SELECT',192,28,2,'#111111');}
      }else if(phase==='circuitMap'){
        if(window.WWScreen?.circuitMap)window.WWScreen.circuitMap(this);
        else if(window.WWInkUI?.drawCircuitMap)window.WWInkUI.drawCircuitMap(this,g,window.WWScreen?.view);
        else{box(g,0,0,W,H,'#faf9f5');title(g,'INK CIRCUIT MAP',192,28,2,'#111111');}
      }else if(phase==='versus')this.drawVersus();
      else if(phase==='bonus')this.drawBonus();
      else if(phase==='ending'&&window.WWScreen)window.WWScreen.ending(this);
      else if((phase==='victory'||phase==='continue')&&window.WWScreen)window.WWScreen.postFight(this,phase);
      else if(phase==='gameover'&&window.WWScreen)window.WWScreen.gameOver(this);
      else if(phase==='ending'){
        window.WWArt.stage(g,this.hero,this.tick);window.WWArt.fighter(g,192,GROUND,1,this.hero,'win',1,this.tick);
        box(g,9,12,366,61,'#242b3a');title(g,'WORLD CHAMPION',192,19,3);text(g,ENDINGS[this.hero][0],192,49,'#fff1cf',1,'center');text(g,ENDINGS[this.hero][1],192,61,'#d9e0cb',1,'center');
        this.line('FINAL SCORE '+this.score,201,1);
      }else if(phase==='continue'){
        box(g,0,0,W,H,'#24283c');window.WWArt.portrait(g,155,25,this.hero,3);title(g,'CONTINUE',192,115,3);
        title(g,String(Math.max(0,10-Math.floor(age/60))),192,148,3);
        text(g,this.credits?'PRESS START':'INSERT COIN AND PRESS START',192,184,'#fbe4af',1,'center');
      }else{
        window.WWArt.stage(g,ink?(this.stageId||this.opponent):this.opponent,this.tick);this.drawF(this.f[0]);this.drawF(this.f[1]);this.impacts();this.hud();
        if(phase==='intro')this.line('ROUND '+this.round,79,3);
        else if(phase==='fight'&&age<22)this.line('FIGHT!',79,3);
        else if(phase==='roundover'){
          const label=age<38?(this.timeOver?'TIME OVER':this.ringOutWin?'RING OUT!':'K.O.'):(this.winner<0?'DRAW':LABEL[this.f[this.winner].id]+' WINS');
          this.line(label,78,label.length>9?2:3);
          if(this.perfect&&age>=65)this.line('PERFECT',114,2,'#ffe986');
        }
      }
      if(this.phase==='paused')this.line('PAUSED',94,3);
      window.WWScreen?.endFrame?.(this);
    }
    stats(){return {phase:this.phase,credits:this.credits,ticks:this.tick,stage:this.stage,stageId:ink?(this.stageId||this.opponent):this.opponent,selected:ROSTER[this.selected],round:this.round,wins:this.wins.slice(),winner:this.winner,
      hp:this.f.map(f=>f.hp),damagePct:this.f.map(f=>Math.round(f.damagePct||0)),stocks:this.f.map(f=>f.stocks||0),x:this.f.map(f=>Math.round(f.x)),y:this.f.map(f=>Math.round(f.y)),ids:this.f.map(f=>f.id),moves:this.f.map(f=>f.action?.id||''),lastMoves:this.f.map(f=>f.lastMove),hits:this.f.map(f=>f.hits),timer:Math.max(0,Math.ceil(this.clock/40)),score:this.score,projectiles:this.shots.length,mode:ink?this.mode:(this.versusMode?'versus':'arcade'),matchStats:this.matchStats};}
  }
  WWGame.roster=ROSTER.slice();WWGame.inkSelectOrder=INK_SELECT_ORDER.slice();WWGame.names={...LABEL};WWGame.homes={...HOME};WWGame.stagePlatforms=STAGE_PLATFORMS;
  window.WWGame=WWGame;
})();
