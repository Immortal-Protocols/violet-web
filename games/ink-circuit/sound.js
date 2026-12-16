// One bank of sample IDs keeps voice, SFX and stage cues consistent across platforms.
const WWAudioSamples = /*SAMPLE_TABLE*/;
const wwSampleNames=Object.keys(WWAudioSamples);
const wwIndex=(name)=>wwSampleNames.indexOf(name);
function wwScene(g){
  switch(g.phase){
    case 'paused':return -1;
    case 'attract':return wwIndex('title');
    case 'select':return wwIndex('select');
    case 'bonus':return wwIndex('bonus');
    case 'ending':case 'continue':case 'versus':case 'victory':case 'gameover':return wwIndex(g.phase);
    default:return wwIndex(g.opponent);
  }
}
function wwSoundName(cue,game){
  if(cue==='round')return 'voice_round'+Math.min(3,game?.round||1);
  const special={finish:'voice_win',win:'voice_win',lose:'voice_lose',fight:'voice_fight',ko:'voice_ko',bonus:'voice_bonus',perfect:'voice_perfect',start:'voice_select',select:'fx_cursor',versus:'fx_start',hadouken:'voice_hadouken',hadoken:'voice_hadouken',shoryuken:'voice_shoryuken',yoga:'voice_yoga',sonic:'voice_sonic',tiger:'voice_tiger'};
  return special[cue]||'fx_'+cue;
}
