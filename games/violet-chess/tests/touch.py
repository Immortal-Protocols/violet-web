#!/usr/bin/env python3
import sys,os,time,struct,mmap
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
B=Path(os.environ["CHESS_QA"])
os_root=Path(os.environ.get("VIOLET_OS",Path.home()/"violetos"/"src"))
sys.path.insert(0,str(os_root/'targets/qemu'))
import home_grid
f=open(sys.argv[1],'r+b')
fb=mmap.mmap(f.fileno(),720*1600*4,offset=0x39450000)
audio=mmap.mmap(f.fileno(),11*4096,offset=0x9204000)
log=mmap.mmap(f.fileno(),65536,offset=0x9220000)
def output():
    i=struct.unpack_from('<I',log,4)[0]
    x=log[8:4096]
    if i>len(x):x=x[i%len(x):]+x[:i%len(x)]
    return x[:i].decode(errors='replace')
def until(word,seconds=40):
    end=time.time()+seconds
    while time.time()<end:
        if word in output():return
        time.sleep(.12)
    snap('fail')
    raise SystemExit(output()[-1300:])
def snap(name):
    (B/(name+'.raw')).write_bytes(fb[:])
    (B/'runtime.log').write_text(output())
def tap(x,y):
    os.write(1,bytes([9,x>>4,y>>4,((x&15)<<4)|(y&15),1,1]))
    time.sleep(.12);os.write(1,bytes(6));time.sleep(.45)
apps=home_grid.apps((ROOT/'dist/emulator/initfs.cpio').read_bytes())
print(apps,file=sys.stderr)
until("home: ready",85);time.sleep(1)
snap("home")
tap(*home_grid.icon(apps.index("chess"),apps))
until("chess: ready",35);time.sleep(1)
snap('guest')
tap(245,105);snap('nativeMenu');tap(245,105)
time.sleep(.2)

peak=0
for n,name in enumerate(['e2','e4','d7','d5','e4','d5','d8','d5']):
    i=ord(name[0])-97;j=8-int(name[1])
    edges=[0,21,47,67,87,108,131,161,195]
    y0=203;h=316;y=y0+edges[j+1]+121*(j+1)//8-10
    x=int(180+(i-3.5)*(33+8*(y-y0)/h))
    tap(x*2,y*2+72)
    if n%2==1:
        until_time=time.time()+[4.5,4.5,8.0,10.5][n//2]
        while time.time()<until_time:
            peak=max(peak,max(memoryview(audio)[4096:36864].cast('h')))
            time.sleep(.06)
print("QEMU PCM positive peak",peak,file=sys.stderr)
time.sleep(2)
snap('last')
tap(466,106);time.sleep(.6);snap('nativeUndo')
tap(355,108);time.sleep(.5);snap('nativeScenes')
