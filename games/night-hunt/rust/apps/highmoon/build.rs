fn main() {
    println!("cargo:rerun-if-changed=src/window.m");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("macos") {
        return;
    }
    let o = std::path::PathBuf::from(std::env::var_os("OUT_DIR").unwrap()).join("window.o");
    assert!(std::process::Command::new("clang")
        .args([
            "-fobjc-arc",
            "-O2",
            "-mmacosx-version-min=13.0",
            "-c",
            "src/window.m",
            "-o"
        ])
        .arg(&o)
        .status()
        .unwrap()
        .success());
    println!("cargo:rustc-link-arg={}", o.display());
    for k in ["AppKit", "CoreGraphics", "AudioToolbox", "Foundation"] {
        println!("cargo:rustc-link-lib=framework={k}")
    }
}
