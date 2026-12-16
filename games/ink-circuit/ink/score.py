"""Render Ink Circuit's original FM score and percussion to both game audio formats."""
import audioop
import importlib.util
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
spec = importlib.util.spec_from_file_location('native_music', ROOT/'arcade/pack-native-audio.py')
codec = importlib.util.module_from_spec(spec)
spec.loader.exec_module(codec)
import numpy as np

RATE = 16000
# Key, pulse, four-bar bass progression, lead figure and syncopation.
SONGS = [
    (43,126,[0,5,3,7],[0,3,7,10,7,5,3,2],0),
    (38,142,[0,3,5,7],[12,10,7,5,3,7,2,0],2),
    (39,110,[0,0,5,3],[7,0,3,5,10,7,5,0],4),
    (42,132,[0,2,5,0],[3,10,7,12,5,3,0,2],1),
    (45,120,[0,7,5,3],[0,7,12,14,10,7,5,3],3),
    (40,137,[0,5,7,2],[12,7,5,3,0,5,10,7],5),
    (36,115,[0,3,0,5],[0,2,3,7,10,3,5,2],2),
    (44,105,[0,5,3,2],[12,10,5,7,3,2,5,0],4),
    (38,146,[0,0,3,5],[0,0,7,3,5,10,7,3],5),
    (41,136,[0,5,7,3],[7,10,12,7,5,3,2,0],1),
    (35,126,[0,3,2,5],[0,3,5,7,12,7,3,0],3),
    (37,144,[0,2,3,7],[0,7,3,12,10,7,5,2],0),
]
def sine(cycles):
    return np.sin(2*np.pi*cycles)

def pitched(note, length, voice):
    t=np.arange(max(2,round(length*RATE)))/RATE
    freq=440*2**((note-69)/12)
    decay,ratio,index={'bass':(6,1,.32),'lead':(5,2,.18),'bell':(8,3.5,.26)}[voice]
    env=np.minimum(1,t/.005)*np.minimum(1,(length-t)/.025)*np.exp(-decay*t)
    return env*sine(freq*t+index*np.exp(-12*t)*sine(freq*ratio*t))

def drum(rng, voice):
    t=np.arange(round(RATE*(.22 if voice=='kick' else .15)))/RATE
    if voice=='kick':
        return .55*sine(48*t+2.2*(1-np.exp(-31*t)))*np.exp(-21*t)
    noise=rng.uniform(-1,1,len(t))
    high=np.diff(noise,prepend=0)
    if voice=='snare':
        return (.22*noise+.18*sine(158*t))*np.exp(-26*t)
    return .085*high*np.exp(-68*t)

def song(style, bars, seed):
    key,bpm,roots,figure,offset=style
    beat=60/bpm
    out=np.zeros(round(bars*4*beat*RATE),dtype=np.float32)
    rng=np.random.default_rng(seed)
    def place(position,samples,level=1):
        start=round(position*beat*RATE)
        count=min(len(samples),len(out)-start)
        if count>0:out[start:start+count]+=level*samples[:count]
    for bar in range(bars):
        at=bar*4
        root=key+roots[bar%4]
        for j in range(8):
            place(at+j/2,drum(rng,'hat'),.94 if j%2 else .62)
        for j in (0,2,3.5) if bar%4==3 else (0,2.5):
            place(at+j,drum(rng,'kick'))
        for j in (1,3):place(at+j,drum(rng,'snare'))
        for j,interval in zip([0,.75,1.5,2,2.75,3.5],[0,0,7,0,12,7]):
            place(at+j,pitched(root+interval,.46*beat,'bass'),.36)
        for j in (0,1,3,4,6,7):
            idx=(j+offset+bar//2)%8
            note=root+24+figure[idx]
            place(at+j*.5,pitched(note,(.73 if j in (1,4) else .42)*beat,'lead'),.20)
        for j in (.5,2.5):
            for interval in (3,7):place(at+j,pitched(root+12+interval,.52*beat,'bell'),.08)
    out[-120:]*=np.linspace(1,0,120)
    return np.tanh(out*1.35).astype('float32')

def effect(name,seed):
    rng=np.random.default_rng(seed)
    key=name.split('_',1)[1]
    if key in ('hit','heavy','block','throw','break','swing','jump','ko','special'):
        n=.33 if key in ('ko','heavy','break') else .16
        t=np.arange(round(n*RATE))/RATE
        low=(57+seed%71)*t+2.8*(1-np.exp(-25*t))
        return (.42*sine(low)+.54*rng.uniform(-1,1,len(t)))*np.exp(-5*t/n)
    notes={'coin':[76,83,88],'start':[59,66,71],'cursor':[79],'fight':[53,65,72],
           'win':[65,69,72,77],'lose':[65,62,57],'perfect':[67,71,74,79],
           'round1':[62],'round2':[62,65],'round3':[62,65,67]}
    motif=notes.get(key,[56+seed%11,63+seed%11])
    return np.concatenate([.59*pitched(n,.115,'bell') for n in motif])

def build():
    order=[*json.loads((ROOT/'samples.json').read_text()),'nib']
    web=bytearray();native=bytearray();wi={};ni={}
    for seed,name in enumerate(order):
        music=name in codec.MUSIC or name=='nib'
        if music:
            if name in codec.MUSIC and seed<12:style,bars=SONGS[seed],8
            else:
                i={'title':4,'select':5,'versus':8,'ending':7,'continue':2,'victory':1,'gameover':10,'bonus':9}.get(name,0)
                style,bars=SONGS[i],(2 if name in ('victory','gameover','versus') else 4)
            if name=='nib':style,bars=(46,131,[0,3,7,5],[0,12,7,3,10,12,5,2],3),8
            samples=song(style,bars,seed)
        else:samples=effect(name,seed).astype('float32')
        pcm=np.rint(np.clip(samples,-1,1)*32767).astype('<i2').tobytes()
        wav=audioop.ratecv(pcm,2,1,RATE,12000,None)[0]
        if len(wav)%4:wav+=bytes(2)
        adpcm,_=audioop.lin2adpcm(wav,2,None)
        wi[name]=[len(web),len(wav)//2];web.extend(adpcm)
        if music:encoded,count,frame=codec.encode(samples),len(samples),codec.FRAME_BYTES
        else:encoded,count,frame=adpcm,len(wav)//2,0
        ni[name]=[len(native),count,len(encoded),frame];native.extend(encoded)
    for prefix,buf,idx in [('',web,wi),('-native',native,ni)]:
        (HERE/('audio'+prefix+'.bin')).write_bytes(buf)
        (HERE/('samples'+prefix+'.json')).write_text(json.dumps(idx,separators=(',',':')))
    print(len(wi),'original instrumental cues;',len(native),'native bytes')

if __name__=='__main__':build()
