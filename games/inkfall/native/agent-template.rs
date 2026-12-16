// Cargo adapter for Violet Agent. The package contains the full renderer,
// QuickJS, game script and pre-drawn cel bank for an offline phone build.
use std::env;
use std::path::{Path,PathBuf};
use std::process::Command;
use std::fs;

fn main() {
    let root=PathBuf::from(env::var("CARGO_MANIFEST_DIR").unwrap());
    let out=PathBuf::from(env::var("OUT_DIR").unwrap());
    let src=root.join("csrc");
    let target=env::var("TARGET").unwrap();
    assert_eq!(target,"aarch64-unknown-linux-musl","Build this package from the Violet Agent workspace.");
    let key=target.replace('-',"_");
    let cc=env::var(format!("CC_{key}")).unwrap_or_else(|_|"clang".into());
    let ar=env::var(format!("AR_{key}")).unwrap_or_else(|_|"llvm-ar".into());
    let flags=env::var(format!("CFLAGS_{key}")).unwrap_or_else(|_|"--target=aarch64-linux-musl -mcpu=cortex-a53 -mno-outline-atomics".into());
    let tc=env::var_os("VIOLET_TOOLCHAIN_DIR").map(PathBuf::from)
        .or_else(||Path::new(&cc).parent()?.parent().map(PathBuf::from)).expect("Violet Agent toolchain is required");
    let sysroot=tc.join("sysroot").join(&target);
    let n=fs::metadata(src.join("game.js")).unwrap().len()+1;
    fs::write(out.join("embedded.h"),format!("extern const unsigned char game_source[{n}];\n")).unwrap();
    let mut objects=Vec::new();
    for file in ["quickjs/quickjs.c","quickjs/libregexp.c","quickjs/libunicode.c","quickjs/cutils.c",
                 "quickjs/dtoa.c","ink-raster.c","ink-bridge.c","sound.c","handset.c","content.S"] {
        let obj=out.join(format!("{}.o",Path::new(file).file_stem().unwrap().to_string_lossy()));
        let mut c=Command::new(&cc);
        c.current_dir(&src).args(flags.split_whitespace()).args([
            "-O2","-fno-strict-aliasing","-fwrapv","-D_GNU_SOURCE","-DCONFIG_VERSION=\"2025-09-13\"",
            "-DINK_NATIVE_W=764","-DINK_NATIVE_H=360","-I.","-Iquickjs","-fPIE","-ffunction-sections","-fdata-sections"
        ]).arg("-I").arg(&out);
        if sysroot.is_dir(){
            c.arg(format!("--sysroot={}",sysroot.display())).arg("-isystem").arg(sysroot.join("include"));
        }
        if file=="handset.c" { c.arg("-Dmain=inkfall_run"); }
        assert!(c.arg("-c").arg(file).arg("-o").arg(&obj).status().unwrap().success(),"Unable to compile {file}");
        objects.push(obj);
    }
    assert!(Command::new(ar).arg("rcs").arg(out.join("libinkfall_runtime.a"))
        .args(&objects).status().unwrap().success());
    println!("cargo:rustc-link-search=native={}",out.display());
    println!("cargo:rustc-link-lib=static=inkfall_runtime");
    println!("cargo:rerun-if-changed=csrc");
}
