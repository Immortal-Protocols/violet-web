import os,sys,subprocess
from pathlib import Path
p=Path.cwd()
sys.path.insert(0,str(p/'tools'))
import agent_build as agent,build_initfs as init,elf_check as gate
work=p/'apps'
cargo,env,arch=agent.environment(work,target_flags=True)
env["CARGO_HOME"]=os.environ['CARGO_HOME']
target=init.ARCHES[arch]['target']
cmd=[cargo,'build','--locked','--offline','--target',target,'--release','-p','ironclad','--features','violet/image-fonts']
subprocess.run(cmd,cwd=work,env=env,check=True)
raw=(work/'target'/target/'release/ironclad').read_bytes()
packed=agent.with_manifest(work/'open/ironclad',raw)
for data in [raw,packed]:gate.check({'ironclad': data},allow_fixed=False,arch=arch)
print(arch, len(raw),len(packed),packed[-22:])
out=work/'target'/target/'package/ironclad'
out.parent.mkdir(exist_ok=True)
out.write_bytes(packed)
out.chmod(0o755)
