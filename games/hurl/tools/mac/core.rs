// Native export of the same frame and input interface used by the browser.
#![allow(dead_code)]
#[path="../../apps/hurl/src/math.rs"] mod math;
#[path="../../apps/hurl/src/audio.rs"] mod audio;
#[path="../../apps/hurl/src/world.rs"] mod world;
#[path="../../apps/hurl/src/game.rs"] mod game;
#[path="../../apps/hurl/src/render.rs"] mod render;
#[path="../../apps/hurl/src/actors.rs"] mod actors;
#[path="../../apps/hurl/src/material.rs"] mod material;
#[path="../../apps/hurl/src/effects.rs"] mod effects;
#[path="../../apps/hurl/src/controls.rs"] mod controls;
#[path="../../apps/hurl/src/web.rs"] mod core;

#[path="../../apps/hurl/src/light.rs"] mod light;

#[path = "../../apps/hurl/src/figure.rs"]
mod figure;

#[path="../../apps/hurl/src/navigation.rs"] mod navigation;

// The display sends whole cue batches. AudioQueue pulls stereo float frames
// on its own clock, independent of frame rate and hit pauses.
use audio::{mix::Mixer, Cue};
use std::sync::{Mutex,OnceLock};
static MIX:OnceLock<Mutex<Mixer>>=OnceLock::new();
fn output()->&'static Mutex<Mixer> {MIX.get_or_init(||Mutex::new(Mixer::new()))}
fn send_audio(events:&[Cue]){
    if events.is_empty(){return;}
    if let Ok(mut mix)=output().lock(){
        for &c in events{mix.play(c)}
    }
}
#[no_mangle]
pub extern "C" fn audio_start(){output();}
#[no_mangle]
pub extern "C" fn audio_clear(){if let Ok(mut m)=output().lock(){m.stop()}}
#[no_mangle]
pub unsafe extern "C" fn audio_fill(dst:*mut f32,len:usize){
    let samples=std::slice::from_raw_parts_mut(dst,len);
    if let Ok(mut m)=output().try_lock(){ m.render(samples); }else{samples.fill(0.)}
}
